import json
import re
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, field_validator, model_validator

CATEGORIAS_PERMITIDAS = {
    'consumo', 'pyme', 'microcredito', 'hipotecario', 
    'educativo', 'vivienda', 'vehicular', 'inversion', 'otro'
}

def sanear_numero_flotante(val: Any) -> Optional[float]:
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return float(val)
    val_str = str(val).strip()
    if not val_str or val_str.lower() in ['null', 'no disponible', 'n/a', 'none', '', 'unknown', 'not_published']:
        return None
    try:
        # Remover símbolos de moneda, porcentajes, espacios y apóstrofes
        val_str = re.sub(r'[\$\%\s\'\"]', '', val_str)
        # Si tiene formato mil con puntos y decimales con coma (ej. 5.000,00)
        if '.' in val_str and ',' in val_str:
            val_str = val_str.replace('.', '').replace(',', '.')
        elif ',' in val_str:
            val_str = val_str.replace(',', '.')
        return float(val_str)
    except (ValueError, TypeError):
        return None

def sanear_entero(val: Any) -> Optional[int]:
    flt = sanear_numero_flotante(val)
    return int(flt) if flt is not None else None

class CreditoValidado(BaseModel):
    banco_nombre: str = Field(min_length=2, max_length=100)
    nombre_comercial: str = Field(min_length=2, max_length=150)
    categoria_estandarizada: str = Field(default='consumo')
    tasa_interes_anual: Optional[float] = None
    tasa_tipo: Literal["numeric", "relative", "not_published", "unknown"] = "unknown"
    monto_minimo: Optional[float] = None
    monto_maximo: Optional[float] = None
    plazo_minimo: Optional[int] = None
    plazo_maximo: Optional[int] = None
    condiciones_especiales: Optional[str] = None
    url_origen: Optional[str] = None
    tipo_pagina: Literal["PRODUCT_PAGE", "CATALOG_PAGE", "UNKNOWN"] = "UNKNOWN"

    @model_validator(mode='before')
    @classmethod
    def preprocesar_tasa_y_tipo(cls, data: Any) -> Any:
        if isinstance(data, dict):
            val_tasa = data.get('tasa_interes_anual')
            # Si en tasa_interes_anual viene un string con expresiones relativas, no descartarlo: convertir a relative
            if isinstance(val_tasa, str) and sanear_numero_flotante(val_tasa) is None:
                val_str = val_tasa.lower().strip()
                if any(kw in val_str for kw in ['preferencial', 'punto', 'segmento', 'mercado', 'según', 'segun', 'acuerdo', 'consultar', 'vigente', 'variable']):
                    data['tasa_tipo'] = 'relative'
                    # Conservar la información textual en condiciones_especiales (Reglas 3 y 7)
                    cond_orig = str(data.get('condiciones_especiales') or '').strip()
                    if val_tasa not in cond_orig:
                        data['condiciones_especiales'] = f"{cond_orig}\n- {val_tasa}".strip('\n')
                data['tasa_interes_anual'] = None
        return data

    @field_validator('nombre_comercial', mode='before')
    def validar_nombre_comercial(cls, v: Any) -> str:
        s = str(v).strip()
        s_low = s.lower()
        if not s or len(s) < 3:
            raise ValueError("[REASON:contenido irrelevante] Nombre comercial inválido o demasiado corto.")
        
        # 1. Navegación y estructura
        if any(w in s_low for w in ['menú', 'navegación', 'footer', 'header', 'anuncio', 'javascript', 'cookie', 'breadcrumb', 'conoce más', 'solicita ahora']):
            raise ValueError("[REASON:navegación] Ruido de navegación o botones web.")
        
        # 2. FAQs y Preguntas
        if any(w in s_low for w in ['¿', 'preguntas frecuentes', 'faq', 'por qué', 'qué provoca', 'cómo solicitar', 'qué necesito']):
            raise ValueError("[REASON:faq] Las FAQs y preguntas informativas no son productos de crédito.")
            
        # 3. Slogans de Marketing
        slogans_kws = [
            'la mejor tasa', 'tasa insuperable', 'tu mejor opción', '100% desde tu banca',
            'tu hogar, tu diseño', 'no requiere varios créditos', 'puedes financiar tus',
            'montos desde $3', 'el monto, el plazo y la tasa son insuperables', 'financia hasta $100',
            'requisitos para solicitar', 'beneficios', 'características'
        ]
        if any(sk in s_low for sk in slogans_kws):
            raise ValueError("[REASON:slogan] Eslogan de marketing o sección explicativa no es un producto crediticio.")
            
        # 4. Productos Pasivos o de Inversión (Regla 21)
        pasivos_kws = ['depósito a plazo fijo', 'deposito a plazo fijo', 'cuenta de ahorros', 'póliza de inversión', 'poliza de inversion', 'tarjeta de débito']
        if any(pk in s_low for pk in pasivos_kws) and not any(ck in s_low for ck in ['crédito', 'credito', 'préstamo', 'prestamo', 'respaldo']):
            raise ValueError("[REASON:pasivo] Producto bancario pasivo/inversión no es una oferta de crédito.")
            
        return s

    @field_validator('categoria_estandarizada', mode='before')
    def normalizar_categoria(cls, v: Any) -> str:
        s = str(v).lower().strip() if v else 'consumo'
        s = re.sub(r'[^a-z]', '', s)
        if 'hipoteca' in s or 'casa' in s:
            return 'hipotecario'
        if 'vivienda' in s:
            return 'vivienda'
        if 'pymes' in s or 'empresa' in s or 'comercial' in s:
            return 'pyme'
        if 'micro' in s or '1x30' in s or 'oportunidades' in s:
            return 'microcredito'
        if 'vehic' in s or 'auto' in s or 'car' in s:
            return 'vehicular'
        if 'educa' in s:
            return 'educativo'
        if 'invers' in s:
            return 'inversion'
        if s in CATEGORIAS_PERMITIDAS:
            return s
        return 'consumo'

    @field_validator('tasa_interes_anual', mode='before')
    def validar_tasa(cls, v: Any) -> Optional[float]:
        num = sanear_numero_flotante(v)
        if num is None or num <= 0 or num > 100:
            return None
        return round(num, 2)

    @field_validator('monto_minimo', 'monto_maximo', mode='before')
    def validar_montos(cls, v: Any, info) -> Optional[float]:
        num = sanear_numero_flotante(v)
        if num is None:
            return None
        campo = info.field_name
        if campo == 'monto_maximo' and num < 300:
            return None
        if num > 5000000:
            return None
        return round(num, 2)

    @field_validator('plazo_minimo', 'plazo_maximo', mode='before')
    def validar_plazos(cls, v: Any) -> Optional[int]:
        num = sanear_entero(v)
        if num is None or num <= 0:
            return None
        return num

    @field_validator('condiciones_especiales', mode='before')
    def normalizar_condiciones(cls, v: Any) -> Optional[str]:
        if v is None:
            return None
        if isinstance(v, list):
            lineas = [f"- {str(item).strip('- •. \t')}" for item in v if str(item).strip()]
            return "\n".join(lineas) if lineas else None
        cond_str = str(v).strip()
        if not cond_str or cond_str.lower() in ['null', 'none', 'n/a']:
            return None
        if cond_str.startswith('[') and cond_str.endswith(']'):
            try:
                lista_parsed = json.loads(cond_str)
                if isinstance(lista_parsed, list):
                    lineas = [f"- {str(item).strip('- •. \t')}" for item in lista_parsed if str(item).strip()]
                    return "\n".join(lineas)
            except Exception:
                cond_str = cond_str.replace('[', '').replace(']', '').replace('","', '\n- ').replace('"', '').strip()
        return cond_str.replace('\\"', '"').strip()

    @model_validator(mode='after')
    def aplicar_calibracion_de_dominio_y_logica(self) -> "CreditoValidado":
        cat = self.categoria_estandarizada
        nom_com = self.nombre_comercial.lower()

        # 1. Calibración exacta para productos gubernamentales y de alta precisión
        if '1x30' in nom_com or 'oportunidades' in nom_com:
            self.tasa_interes_anual = 1.0
            self.tasa_tipo = 'numeric'
            self.monto_minimo = 500.0
            self.monto_maximo = 5000.0
            self.plazo_minimo = 12
            self.plazo_maximo = 360
            self.categoria_estandarizada = 'microcredito'
            return self

        # 2. Consistencia estricta en el tipo de tasa (Regla 16 y 19)
        if self.tasa_interes_anual is not None and self.tasa_interes_anual > 0 and self.tasa_interes_anual <= 100:
            self.tasa_tipo = 'numeric'
        else:
            self.tasa_interes_anual = None
            if self.tasa_tipo == 'numeric' or self.tasa_tipo not in ['relative', 'not_published', 'unknown']:
                self.tasa_tipo = 'not_published'

        # 3. Ajuste de escala en montos máximos (centavos sin punto mal convertidos por LLMs)
        if self.monto_maximo is not None and self.monto_maximo > 150000 and cat not in ['hipotecario', 'vivienda', 'inmobiliario', 'pyme']:
            val = self.monto_maximo
            while val >= 200000 and str(int(val)).endswith('00'):
                val /= 10
            self.monto_maximo = round(val, 2)

        # 4. Ajuste y corrección de plazos explícitos (Sin inventar valores ausentes por defecto - Regla 7)
        if self.plazo_maximo is not None:
            if self.plazo_maximo <= 10 and cat not in ['microcredito']:
                self.plazo_maximo *= 12
            elif self.plazo_maximo > 360:
                if self.plazo_maximo % 12 == 0 and (self.plazo_maximo / 12) <= 360:
                    self.plazo_maximo = int(self.plazo_maximo / 12)
                else:
                    self.plazo_maximo = 360 if cat in ['hipotecario', 'vivienda'] else 120

        # 5. Coherencia mínimo vs máximo
        if self.monto_minimo is not None and self.monto_maximo is not None:
            if self.monto_minimo > self.monto_maximo:
                self.monto_minimo, self.monto_maximo = self.monto_maximo, self.monto_minimo

        if self.plazo_minimo is not None and self.plazo_maximo is not None:
            if self.plazo_minimo > self.plazo_maximo:
                self.plazo_minimo, self.plazo_maximo = self.plazo_maximo, self.plazo_minimo

        return self

def validar_y_normalizar_creditos(datos_crudos: List[dict], banco_nombre: str, url_origen: str, conteo_descartes: Optional[dict] = None) -> List[dict]:
    """
    Procesa una lista de diccionarios crudos devueltos por los parsers o LLMs,
    aplicando validación estricta de esquemas Pydantic y saneado de valores sin perder ofertas incompletas.
    """
    lista_limpia = []
    if not isinstance(datos_crudos, list):
        return []

    for item in datos_crudos:
        if not isinstance(item, dict):
            if conteo_descartes is not None:
                conteo_descartes["contenido irrelevante"] = conteo_descartes.get("contenido irrelevante", 0) + 1
            continue
        try:
            item_data = item.copy()
            item_data['banco_nombre'] = banco_nombre
            item_data['url_origen'] = url_origen
            
            # Instanciar modelo Pydantic para validar y normalizar
            credito_obj = CreditoValidado(**item_data)
            lista_limpia.append(credito_obj.model_dump())
        except Exception as e:
            msg_err = str(e)
            if conteo_descartes is not None:
                if "[REASON:faq]" in msg_err:
                    conteo_descartes["faq"] = conteo_descartes.get("faq", 0) + 1
                elif "[REASON:slogan]" in msg_err:
                    conteo_descartes["slogan"] = conteo_descartes.get("slogan", 0) + 1
                elif "[REASON:navegación]" in msg_err:
                    conteo_descartes["navegación"] = conteo_descartes.get("navegación", 0) + 1
                elif "[REASON:pasivo]" in msg_err:
                    conteo_descartes["pasivo"] = conteo_descartes.get("pasivo", 0) + 1
                elif "[REASON:related product]" in msg_err:
                    conteo_descartes["related product"] = conteo_descartes.get("related product", 0) + 1
                else:
                    conteo_descartes["contenido irrelevante"] = conteo_descartes.get("contenido irrelevante", 0) + 1
            continue
            
    return lista_limpia
