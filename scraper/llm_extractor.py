import os
import json
import time
import re
from typing import Optional, List, Dict, Any, Tuple
from bs4 import BeautifulSoup, NavigableString, Tag
from groq import Groq
from google import genai
from google.genai import types
from models import validar_y_normalizar_creditos

class LLMExtractor:
    """
    Motor de extracción por Bloques de Productos (Product Block Extraction - PBE)
    alineado con la filosofía de Catálogo Completo (Soporte para ofertas con información incompleta o tasa relativa).
    """
    def __init__(self):
        self.groq_key = os.getenv("GROQ_API_KEY")
        self.gemini_key = os.getenv("GEMINI_API_KEY")
        
        self.cliente_groq = Groq(api_key=self.groq_key) if self.groq_key else None
        self.cliente_gemini = genai.Client(api_key=self.gemini_key) if self.gemini_key else None

    @staticmethod
    def clasificar_tipo_pagina(url_origen: str, sopa: Optional[BeautifulSoup] = None) -> str:
        url = (url_origen or "").lower().strip()
        if any(kw in url for kw in ["/detalle-catalogo/", "/personas/creditos", "/personas/prestamos", "/creditos-hipotecarios", "/banca-personas/creditos", "/creditos-y-tarjetas", "catalogo", "catalog"]):
            return "CATALOG_PAGE"
        if any(kw in url for kw in ["/detalle-producto/", "/credito-agil", "/credito-pacifico", "prestamo-", "credito-en-linea", "credito-miti-miti", "credimax-", "credito-1x30", "credito-personal"]):
            return "PRODUCT_PAGE"
            
        if sopa:
            h1 = sopa.find('h1')
            title = sopa.find('title')
            texto_t = (h1.get_text() if h1 else (title.get_text() if title else "")).lower()
            if any(w in texto_t for w in ["nuestros créditos", "conoce nuestros préstamos", "catálogo", "tipos de crédito", "todos los créditos"]):
                return "CATALOG_PAGE"
            if any(w in texto_t for w in ["préstamo", "crédito", "credimax", "hipoteca", "vivienda"]) and not any(w in texto_t for w in ["nuestros", "tipos", "catálogo", "todos"]):
                return "PRODUCT_PAGE"
            
        return "UNKNOWN"

    @staticmethod
    def extraer_bloques_productos(html_content: bytes, url_origen: str = "") -> Tuple[str, Dict[str, Any]]:
        """
        Analiza el HTML utilizando jerarquía DOM, contenedores estructurales repetitivos y clasificación de página
        (PRODUCT_PAGE vs CATALOG_PAGE) para aislar el contexto principal y depurar deterministamente secciones relacionadas o FAQs.
        """
        html_orig_kb = round(len(html_content) / 1024, 2)
        sopa = BeautifulSoup(html_content, "html.parser")
        
        page_type = LLMExtractor.clasificar_tipo_pagina(url_origen, sopa)
        
        # Conteo inicial de tasas candidatas en el DOM original
        texto_orig_completo = sopa.get_text(separator=' ', strip=True)
        tasas_candidatas = re.findall(r'(\d+(?:[\.,]\d+)?\s*\%)', texto_orig_completo)
        
        # 1. Eliminación agresiva de ruido global irrelevante
        for tag in sopa(["script", "style", "svg", "nav", "footer", "header", "aside", "select", "textarea", "button", "iframe", "noscript", "canvas"]):
            tag.extract()

        for elem in sopa.find_all(class_=lambda c: c and any(kw in str(c).lower() for kw in ['banner', 'cookie', 'popup', 'modal', 'menu', 'ad-', 'newsletter', 'breadcrumb'])):
            if elem.name in ['body', 'html', 'main'] or len(elem.get_text(strip=True)) > 1000 or any(c in str(elem.get('class', '')).lower() for c in ['main', 'content', 'container', 'page', 'wrapper']):
                continue
            elem.extract()

        # 2. Aislamiento determinista de contexto (Depurar productos relacionados, FAQs, carruseles secundarios - Reglas 8, 9, 18, 26, 28)
        productos_secundarios_detectados = 0
        descartado_faq = 0
        descartados_relacionado = 0
        tasas_rechazadas = 0
        
        kws_relacionados = ["productos relacionados", "también te puede interesar", "recomendados", "descubre otros productos", "otros préstamos", "te podría interesar", "productos que te pueden interesar"]
        kws_faqs = ["preguntas frecuentes", "faq", "¿por qué suben", "dudas frecuentes", "centro de ayuda"]
        
        # Extirpación por clases/ IDs en contenedores
        for cont in sopa.find_all(lambda e: e.name in ['section', 'div', 'article'] and any(kw in str(e.get('class', '')).lower() + str(e.get('id', '')).lower() for kw in ['related', 'relacionado', 'faq', 'preguntas', 'recommend', 'recomendado', 'carrusel-secundario'])):
            t_elem = cont.get_text(separator=' ', strip=True)
            t_tasas = re.findall(r'(\d+(?:[\.,]\d+)?\s*\%)', t_elem)
            if any(kw in str(cont.get('class', '')).lower() + str(cont.get('id', '')).lower() for kw in ['faq', 'preguntas']):
                descartado_faq += 1
            else:
                descartados_relacionado += 1
                productos_secundarios_detectados += 1
                for ts in t_tasas:
                    print(f"     🛡️ [Auditoría Tasa] Candidata '{ts}' en sección 'Productos Relacionados/FAQ' -> RECHAZADA (No pertenece al contexto del producto principal).")
            tasas_rechazadas += len(t_tasas)
            cont.extract()
            
        # Extirpación de secciones precedidas por encabezados secundarios
        for h in sopa.find_all(['h1', 'h2', 'h3', 'h4', 'h5', 'strong']):
            th = h.get_text(separator=' ', strip=True).lower()
            if any(kr in th for kr in kws_relacionados + kws_faqs):
                es_faq = any(kf in th for kf in kws_faqs)
                if es_faq:
                    descartado_faq += 1
                else:
                    descartados_relacionado += 1
                    productos_secundarios_detectados += 1
                parent_cont = h.find_parent(['section', 'article']) or h.parent
                if parent_cont and parent_cont != sopa:
                    t_elem = parent_cont.get_text(separator=' ', strip=True)
                    t_tasas = re.findall(r'(\d+(?:[\.,]\d+)?\s*\%)', t_elem)
                    for ts in t_tasas:
                        print(f"     🛡️ [Auditoría Tasa] Candidata '{ts}' bajo encabezado '{h.get_text(strip=True)}' -> RECHAZADA (Evitando contaminación de contexto).")
                    tasas_rechazadas += len(t_tasas)
                    parent_cont.extract()

        palabras_financieras = [
            'tasa', 'interés', 'interes', 'monto', 'plazo', 'financiamiento', 'cuota', 'gracia', 
            'año', 'años', 'meses', 'garante', 'hipotecario', 'hipoteca', 'pyme', 'vivienda', 
            'consumo', 'vehicular', 'microcredito', 'inversion', 'consultorios', 'terreno',
            'remodelacion', 'ampliacion', 'migrantes', 'casa propia', '%', '$', 'hasta', 'desde',
            'preferencial', 'segmento', 'evaluación', 'evaluacion'
        ]

        def es_bloque_relevante(texto: str) -> bool:
            if not texto or len(texto.strip()) < 35:
                return False
            texto_lw = texto.lower()
            conteo_kws = sum(1 for kw in palabras_financieras if kw in texto_lw)
            return conteo_kws >= 2

        bloques_capturados = []
        nodos_capturados_ids = set()

        # ESTRATEGIA 1: Contenedores Estructurales y Semánticos (Cards, Tabs, Acordeones, Paneles, Secciones)
        candidatos_estructurales = sopa.find_all(lambda el: el.name in ['div', 'article', 'section', 'li', 'details'] and (
            el.name in ['article', 'section'] or any(
                kw in str(el.get('class', '')).lower() + str(el.get('id', '')).lower() + str(el.get('role', '')).lower()
                for kw in ['panel', 'card', 'tab-', 'tabs-', 'tabpane', 'accor', 'item', 'box', 'caja', 'producto', 'oferta', 'detalle', 'slide', 'caracteristica', 'feature', 'beneficio', 'info', 'desc', 'contenido', 'resumen', 'datos', 'block', 'credito']
            )
        ))

        # Filtrar contenedores padre redundantes para quedarnos con los paneles/bloques más granulares y específicos
        contenedores_filtrados = []
        for cont in candidatos_estructurales:
            texto_cont = re.sub(r'\s+', ' ', cont.get_text(separator=' ', strip=True)).strip()
            if not es_bloque_relevante(texto_cont):
                continue
            
            hijos_relevantes = [
                hijo for hijo in cont.find_all(lambda e: e in candidatos_estructurales and e is not cont)
                if es_bloque_relevante(hijo.get_text(strip=True))
            ]
            cubrimiento = sum(len(h.get_text(strip=True)) for h in hijos_relevantes) / max(len(texto_cont), 1)
            
            if (not hijos_relevantes or cubrimiento < 0.60) and len(texto_cont) < 6000:
                contenedores_filtrados.append((cont, texto_cont))
                nodos_capturados_ids.add(id(cont))
                for child in cont.descendants:
                    nodos_capturados_ids.add(id(child))

        for cont, texto_limpio in contenedores_filtrados:
            # Buscar título interno del bloque (h1-h6, strong, b, o la primera línea significativa)
            titulo = None
            elem_titulo = cont.find(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b'])
            if elem_titulo:
                titulo = elem_titulo.get_text(separator=' ', strip=True)
            if not titulo or len(titulo) < 4:
                titulo = texto_limpio.split('.')[0][:70].strip()
            
            if not any(texto_limpio in b['contenido'] or b['contenido'] in texto_limpio for b in bloques_capturados):
                bloques_capturados.append({
                    "titulo": titulo[:80],
                    "contenido": texto_limpio[:2500]
                })

        # ESTRATEGIA 2: Descomposición guiada por encabezados (para páginas con párrafos fluidos no cubiertos arriba)
        encabezados = sopa.find_all(['h1', 'h2', 'h3', 'h4'])
        
        for idx, enc in enumerate(encabezados):
            if id(enc) in nodos_capturados_ids:
                continue
            titulo = enc.get_text(separator=' ', strip=True)
            if not titulo or len(titulo) < 3 or any(ex in titulo.lower() for ex in ['menú', 'buscar', 'contacto', 'aviso', 'pie', 'navegación']):
                continue
            
            contenido_bloque = [titulo]
            nivel_actual = int(enc.name[1])
            
            curr = enc.next_sibling
            while curr:
                if id(curr) in nodos_capturados_ids:
                    curr = curr.next_sibling
                    continue
                if isinstance(curr, Tag):
                    if curr.name in ['h1', 'h2', 'h3', 'h4']:
                        nivel_siguiente = int(curr.name[1])
                        if nivel_siguiente <= nivel_actual:
                            break
                    texto_elem = curr.get_text(separator=' ', strip=True)
                    if texto_elem:
                        contenido_bloque.append(texto_elem)
                elif isinstance(curr, NavigableString):
                    texto_str = curr.strip()
                    if texto_str:
                        contenido_bloque.append(texto_str)
                curr = curr.next_sibling
            
            texto_completo_bloque = " \n ".join(contenido_bloque).strip()
            texto_limpio_bloque = re.sub(r'\s+', ' ', texto_completo_bloque).strip()
            
            if es_bloque_relevante(texto_limpio_bloque):
                if not any(texto_limpio_bloque in b['contenido'] or b['contenido'] in texto_limpio_bloque for b in bloques_capturados):
                    bloques_capturados.append({
                        "titulo": titulo[:80],
                        "contenido": texto_limpio_bloque[:2500]
                    })

        # ESTRATEGIA 3: Tablas financieras aisladas y fallback general si el sitio es minimalista
        for tabla in sopa.find_all('table'):
            if id(tabla) in nodos_capturados_ids:
                continue
            texto_tabla = re.sub(r'\s+', ' ', tabla.get_text(separator=' ', strip=True)).strip()
            if es_bloque_relevante(texto_tabla) and not any(texto_tabla in b['contenido'] for b in bloques_capturados):
                bloques_capturados.append({
                    "titulo": "Tabla de Tasas Financieras",
                    "contenido": texto_tabla[:2500]
                })

        if not bloques_capturados:
            texto_general = re.sub(r'\s+', ' ', sopa.get_text(separator=' ', strip=True)).strip()
            if len(texto_general) > 50:
                bloques_capturados.append({
                    "titulo": "Información General del Portal Crediticio",
                    "contenido": texto_general[:7000]
                })

        # Formatea cada bloque como una unidad autónoma indisociable
        líneas_salida = []
        for i, blq in enumerate(bloques_capturados, 1):
            líneas_salida.append(f"======================================================================")
            líneas_salida.append(f"[BLOQUE CANDIDATO {i}: {blq['titulo']}]")
            líneas_salida.append(f"Contenido del bloque:")
            líneas_salida.append(blq['contenido'])
            líneas_salida.append(f"======================================================================\n")

        texto_puro_bloques = "\n".join(líneas_salida).strip()
        html_clean_kb = round(len(texto_puro_bloques) / 1024, 2)
        tokens_aprox = max(1, len(texto_puro_bloques) // 4)

        metricas = {
            "page_type": page_type,
            "html_orig_kb": html_orig_kb,
            "html_clean_kb": html_clean_kb,
            "bloques_candidatos": len(bloques_capturados),
            "tokens_aprox": tokens_aprox,
            "productos_principales_detectados": 0,
            "productos_secundarios_detectados": productos_secundarios_detectados,
            "descartados_faq": descartado_faq,
            "descartados_slogan": 0,
            "descartados_relacionado": descartados_relacionado,
            "descartados_navegacion": 0,
            "descartados_pasivo": 0,
            "descartados_irrelevante": 0,
            "tasas_candidatas_encontradas": len(tasas_candidatas),
            "tasas_aceptadas": 0,
            "tasas_rechazadas_otro_producto": tasas_rechazadas,
            "productos_detectados_llm": 0,
            "productos_validados_pydantic": 0,
            "tasa_numeric": 0,
            "tasa_relative": 0,
            "tasa_not_published": 0,
            "tasa_unknown": 0,
            "productos_descartados": 0
        }

        return texto_puro_bloques, metricas

    @staticmethod
    def limpiar_html_determinista(html_content: bytes) -> str:
        """
        Método de compatibilidad hacia atrás que devuelve únicamente el texto limpio.
        """
        texto, _ = LLMExtractor.extraer_bloques_productos(html_content, "")
        return texto

    def extraer_creditos_ia(self, texto_relevante: str, banco_nombre: str, url_origen: str, es_pdf: bool = False, metricas_base: Optional[Dict[str, Any]] = None) -> Tuple[List[dict], Dict[str, Any]]:
        """
        Invocación de motores IA con reglas de catalogación exhaustiva y clasificación del tipo de tasa (tasa_tipo).
        """
        if metricas_base is None:
            metricas_base = {
                "page_type": "CATALOG_PAGE" if es_pdf else "UNKNOWN",
                "html_orig_kb": 0.0,
                "html_clean_kb": round(len(texto_relevante)/1024, 2),
                "bloques_candidatos": 1,
                "tokens_aprox": max(1, len(texto_relevante)//4),
                "productos_principales_detectados": 0, "productos_secundarios_detectados": 0,
                "descartados_faq": 0, "descartados_slogan": 0, "descartados_relacionado": 0,
                "descartados_navegacion": 0, "descartados_pasivo": 0, "descartados_irrelevantes": 0,
                "tasas_candidatas_encontradas": 0, "tasas_aceptadas": 0, "tasas_rechazadas_otro_producto": 0,
                "productos_detectados_llm": 0, "productos_validos_pydantic": 0,
                "tasa_numeric": 0, "tasa_relative": 0, "tasa_not_published": 0, "tasa_unknown": 0, "productos_descartados": 0
            }

        if not texto_relevante or len(texto_relevante.strip()) < 20:
            return [], metricas_base

        num_candidatos = metricas_base.get("bloques_candidatos", 1)
        page_type = metricas_base.get("page_type", "CATALOG_PAGE" if es_pdf else "UNKNOWN")

        instruccion_contexto = ""
        if page_type == "PRODUCT_PAGE":
            instruccion_contexto = (
                "🚨 MODO ALTO CONTEXTO - PRODUCT_PAGE (Página específica dedicada a UN SOLO producto principal):\n"
                "- TU OBLIGACIÓN ES EXTRAER EXACTAMENTE 1 PRODUCTO PRINCIPAL que represente la oferta de esta página.\n"
                "- IGNORA ROTUNDAMENTE productos relacionados, recomendaciones ('también te puede interesar'), eslogans, artículos o preguntas frecuentes (FAQs).\n"
                "- REGLA DE ORO DE CONFLICTO Y PERTENENCIA DE TASAS: Si el producto principal es por ejemplo 'Crédito de línea abierta' con tasa 13%, NO le asignes bajo ninguna circunstancia tasas de otros productos (como 7.50% de hipotecario o relacionado) ni mezcles tasas de diferentes ofertas.\n"
            )
        elif page_type == "CATALOG_PAGE":
            instruccion_contexto = (
                "📊 MODO ALTO CONTEXTO - CATALOG_PAGE (Página de catálogo o categoría que legítimamente contiene múltiples productos):\n"
                "- Extrae los N productos principales descritos en los bloques del catálogo.\n"
                "- AISLAMIENTO DE ÁMBITO (SCOPE): Cada tarjeta u oferta es una unidad estanca. Los atributos (tasa, monto, plazo) de la Tarjeta A pertenecen solo al Producto A, nunca al Producto B.\n"
                "- NO conviertas eslogans de marketing, preguntas frecuentes (FAQs), botones ni productos de inversión pasiva (plazos fijos/cuentas) en ofertas de crédito.\n"
            )
        else:
            instruccion_contexto = (
                "⚖️ MODO ALTO CONTEXTO - UNKNOWN (Tipo de página ambiguo):\n"
                "- Sé conservador: extrae únicamente ofertas que demuestren ser productos crediticios reales y bien delimitados, ignorando eslogans, FAQs y publicidad cruzada.\n"
            )

        prompt_sistema = "Eres un analista experto en productos bancarios en Ecuador. Tu misión es construir un catálogo completo y confiable de ofertas financieras, preservando exactamente la información publicada por cada banco aunque esté incompleta. Devuelves ÚNICAMENTE JSON válido: {\"creditos\": [ {...} ]} sin comentarios ni markdown."
        
        prompt_usuario = f"""
Banco: {banco_nombre}
URL del Producto: {url_origen}
Tipo de Fuente: {"Tarifario PDF (Tasas Activas)" if es_pdf else f"Página Crediticia (Clasificación: {page_type})"}

{instruccion_contexto}

Se te presentan {num_candidatos} BLOQUES CANDIDATOS. Analiza CADA BLOQUE de manera independiente para extraer todos los productos crediticios descritos en formato JSON.

NUEVA FILOSOFÍA DE CATÁLOGO (REGLAS DE ORO - ¡JAMÁS DESCARTAR OFERTAS VÁLIDAS POR FALTA DE DATOS!):
1. PRESERVA LA UNIDAD DEL BLOQUE: Un bloque representa un producto y sus propios atributos (tasa, monto, plazo, requisitos). JAMÁS mezcles plazos, montos o condiciones del Bloque A en el Bloque B.
2. PRODUCTOS INDEPENDIENTES CON MISMA TASA: Si dos o más bloques tienen exactamente la misma tasa de interés (por ejemplo 9.0% o 4.87%), SIGUEN SIENDO PRODUCTOS DISTINTOS (ej. "Vivienda Vacacional", "Remodelación", "Terreno"). Extrae cada uno como un objeto JSON independiente. No los consolides ni ignores ninguno.
3. TIPICIDAD DE TASA (CAMPO 'tasa_tipo') Y TASA NUMÉRICA:
   - Si la fuente publica una tasa numérica (ej: "Tasa 4.87%"), devuelve "tasa_interes_anual": 4.87 y "tasa_tipo": "numeric".
   - Si la fuente publica una tasa relativa que no se puede convertir a número (ej: "Tasa preferencial", "1 punto menos del segmento", "Tasa según segmento"), NO INVENTES NÚMEROS. Devuelve "tasa_interes_anual": null, "tasa_tipo": "relative" y pon el texto de la tasa en 'condiciones_especiales'.
   - Si el producto es una oferta crediticia real pero la página no publica la tasa, NO LA DESCARTES NI INVENTES. Devuelve "tasa_interes_anual": null y "tasa_tipo": "not_published".
   - Si es ambiguo o desconocido, devuelve "tasa_interes_anual": null y "tasa_tipo": "unknown".
4. CAMPOS OPCIONALES Y NO INVENCIÓN: Si no se publica monto mínimo/máximo o plazo, devuélvelos como null. ¡JAMÁS INVENTES PLAZOS NI MONTOS!
5. CONDICIONES Y FINANCIAMIENTO: En 'condiciones_especiales', redacta en texto plano con viñetas ('\\n- ...') los requisitos, porcentajes de financiamiento o notas de tasa relativa. Prohibido devolver arreglos de strings.
6. EXCLUSIÓN DE RUIDO Y PRODUCTOS PASIVOS: Ignora y NO extraigas como productos: (a) Eslogans de marketing o ventajas (ej. "Tasa insuperable", "100% digital", "Puedes financiar tus estudios y viajes"), (b) Preguntas frecuentes (FAQ) o artículos informativos (ej. "¿Qué provoca que bajen las tasas?"), (c) Subtítulos de requisitos sueltos que no son ofertas (ej. "Requisitos para solicitar"), (d) Productos de captación o inversión pasiva (ej. "Depósito a plazo fijo", "Pólizas de inversión", "Cuentas de ahorro"). SOLO extrae productos de CRÉDITO/PRÉSTAMO legítimos.
7. EVITAR DUPLICADOS DE CARRUSELES CRUZADOS: Si estás en una página específica de un producto (ej. crédito educativo o hipotecario), ignora bloques publicitarios al final de la página o en laterales que promuevan otros créditos distintos no relacionados con el tema de la página (ej. recomendaciones de préstamos de consumo o tarjetas en una página hipotecaria).

Esquema por objeto dentro de 'creditos':
- nombre_comercial (String): Nombre comercial oficial y propio del producto de crédito.
  PRIORIDAD OBLIGATORIA:
  1. Preferir el nombre explícito del producto encontrado en etiquetas HTML de título como <h1>, <h2> o <h3>, cuando exista.
  2. Preferir nombres de marca o nombres comerciales breves utilizados por la institución financiera.
  3. El nombre debe identificar al PRODUCTO, no una característica del producto.
  4. NUNCA utilizar como nombre_comercial: límites de monto, tasas, plazos, porcentajes, slogans, frases promocionales, criterios de cálculo, requisitos, beneficios, descripciones secundarias, subtítulos explicativos, ni textos como "Crédito hasta $X", "Crédito desde $X hasta $Y", "Según capacidad de pago", o "Según valor de activos".
  5. Si una tarjeta contiene un título comercial y debajo una descripción monetaria o explicativa, utilizar SIEMPRE el título comercial.
  6. No inventar ni normalizar creativamente nombres que no aparezcan en la fuente.
  7. Mantener el nombre comercial tal como aparece en la fuente oficial, realizando únicamente una limpieza mínima de espacios o caracteres HTML.
- categoria_estandarizada: Una de: "consumo", "pyme", "microcredito", "hipotecario", "educativo", "vivienda", "vehicular", "inversion", "otro".
- tasa_interes_anual: Float (ej: 15.6) o null si es relativa, no publicada o desconocida.
- tasa_tipo: Una de: "numeric", "relative", "not_published", "unknown".
- monto_minimo: Monto mínimo en USD (Float) o null.
- monto_maximo: Monto máximo en USD (Float) o null.
- plazo_minimo: Plazo mínimo en MESES (Int) o null.
- plazo_maximo: Plazo máximo en MESES (Int) o null. Si está en años, multiplica por 12.
- condiciones_especiales: String en texto plano con viñetas ('\\n').

Texto Analizado (Segmentado en Bloques):
{texto_relevante}
"""

        datos_crudos_json = None
        usar_gemini_respaldo = False

        # 1. INTENTO PRIMARIO: GROQ
        if self.cliente_groq:
            for modelo_groq in ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]:
                try:
                    if modelo_groq == "llama-3.3-70b-versatile":
                        print("     ⚡ Agente Estructurador (Groq): Analizando bloques e identificando ofertas del catálogo...")
                    res_groq = self.cliente_groq.chat.completions.create(
                        model=modelo_groq,
                        messages=[
                            {"role": "system", "content": prompt_sistema},
                            {"role": "user", "content": prompt_usuario}
                        ],
                        response_format={"type": "json_object"},
                        temperature=0.1,
                        max_tokens=4096
                    )
                    contenido_groq = res_groq.choices[0].message.content
                    parsed_groq = json.loads(contenido_groq)
                    datos_crudos_json = parsed_groq.get("creditos", []) if isinstance(parsed_groq, dict) else parsed_groq
                    
                    if num_candidatos >= 3 and len(datos_crudos_json) < (num_candidatos // 2):
                        print(f"     ⚠️ Sub-extracción detectada (Groq identificó {len(datos_crudos_json)} de {num_candidatos} bloques candidatos). Conmutando a Agente Semántico para auditoría completa...")
                        usar_gemini_respaldo = True
                    break
                except Exception as e:
                    if modelo_groq == "llama-3.1-8b-instant":
                        print(f"     ⚠️ Falló modelo Groq ({str(e)[:40]}...). Conmutando a Gemini...")
                        usar_gemini_respaldo = True
        else:
            usar_gemini_respaldo = True

        # 2. INTENTO DE RESPALDO: GEMINI
        if (not datos_crudos_json or len(datos_crudos_json) == 0 or usar_gemini_respaldo) and self.cliente_gemini:
            print("     🧠 Agente Semántico (Gemini): Ejecutando análisis profundo para máxima cobertura de catálogo...")
            for modelo_gemini in ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]:
                try:
                    res_gemini = self.cliente_gemini.models.generate_content(
                        model=modelo_gemini,
                        contents=prompt_sistema + "\n" + prompt_usuario,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.1
                        )
                    )
                    contenido_gemini = res_gemini.text
                    parsed_gemini = json.loads(contenido_gemini)
                    candidatos_gemini = parsed_gemini.get("creditos", []) if isinstance(parsed_gemini, dict) else parsed_gemini
                    
                    if not datos_crudos_json or len(candidatos_gemini) >= len(datos_crudos_json):
                        datos_crudos_json = candidatos_gemini
                        print(f"     ✨ Gemini ({modelo_gemini}) enriqueció la captura: {len(datos_crudos_json)} productos recuperados.")
                    break
                except Exception as e:
                    if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                        print(f"     ⏳ Cuota/RPM alcanzada para {modelo_gemini}, intentando modelo alternativo...")
                        continue
                    elif modelo_gemini == "gemini-flash-lite-latest":
                        print(f"     ❌ Error de extracción IA Gemini: {str(e)[:50]}")

        if not datos_crudos_json:
            datos_crudos_json = []

        metricas_base["productos_detectados_llm"] = len(datos_crudos_json)

        descartes_pydantic = {}
        creditos_validados = validar_y_normalizar_creditos(datos_crudos_json, banco_nombre, url_origen, conteo_descartes=descartes_pydantic)
        
        # Integrar métricas de rechazo por dominio
        metricas_base["descartados_faq"] = metricas_base.get("descartados_faq", 0) + descartes_pydantic.get("faq", 0)
        metricas_base["descartados_slogan"] = metricas_base.get("descartados_slogan", 0) + descartes_pydantic.get("slogan", 0)
        metricas_base["descartados_relacionado"] = metricas_base.get("descartados_relacionado", 0) + descartes_pydantic.get("related product", 0)
        metricas_base["descartados_navegacion"] = metricas_base.get("descartados_navegacion", 0) + descartes_pydantic.get("navegación", 0)
        metricas_base["descartados_pasivo"] = metricas_base.get("descartados_pasivo", 0) + descartes_pydantic.get("pasivo", 0)
        metricas_base["descartados_irrelevantes"] = metricas_base.get("descartados_irrelevantes", 0) + descartes_pydantic.get("contenido irrelevante", 0)

        # Protección PRODUCT_PAGE: Garantizar 1 URL -> 1 PRODUCTO PRINCIPAL
        page_t = metricas_base.get("page_type", "UNKNOWN")
        if page_t == "PRODUCT_PAGE" and len(creditos_validados) > 1:
            print(f"     🛡️ [Protección PRODUCT_PAGE] Se extrajeron {len(creditos_validados)} productos de una URL específica. Depurando productos relacionados...")
            mejor_pr = creditos_validados[0]
            mejor_pje = -1
            slugs = url_origen.lower().replace('-', ' ').split('/')[-1].split()
            for cd in creditos_validados:
                pts = 0
                nc = cd.get("nombre_comercial", "").lower()
                if any(s in nc for s in slugs if len(s) > 3):
                    pts += 10
                if cd.get("tasa_interes_anual") is not None:
                    pts += 5
                elif cd.get("tasa_tipo") in ["numeric", "relative", "not_published"]:
                    pts += 2
                if pts > mejor_pje:
                    mejor_pje = pts
                    mejor_pr = cd
            
            prods_rechazados = [cr for cr in creditos_validados if cr != mejor_pr]
            for pr in prods_rechazados:
                print(f"     ✂️ Depurado producto secundario en PRODUCT_PAGE: '{pr.get('nombre_comercial')}'")
                if pr.get("tasa_interes_anual") is not None:
                    metricas_base["tasas_rechazadas_otro_producto"] = metricas_base.get("tasas_rechazadas_otro_producto", 0) + 1
                metricas_base["productos_secundarios_detectados"] = metricas_base.get("productos_secundarios_detectados", 0) + 1
                metricas_base["descartados_relacionado"] = metricas_base.get("descartados_relacionado", 0) + 1
            creditos_validados = [mejor_pr]

        for c in creditos_validados:
            c["tipo_pagina"] = page_t

        metricas_base["productos_validos_pydantic"] = len(creditos_validados)
        metricas_base["productos_principales_detectados"] = len(creditos_validados)
        metricas_base["tasas_aceptadas"] = sum(1 for c in creditos_validados if c.get("tasa_tipo") == "numeric")

        metricas_base["tasa_numeric"] = sum(1 for c in creditos_validados if c.get("tasa_tipo") == "numeric")
        metricas_base["tasa_relative"] = sum(1 for c in creditos_validados if c.get("tasa_tipo") == "relative")
        metricas_base["tasa_not_published"] = sum(1 for c in creditos_validados if c.get("tasa_tipo") == "not_published")
        metricas_base["tasa_unknown"] = sum(1 for c in creditos_validados if c.get("tasa_tipo") == "unknown")
        metricas_base["productos_descartados"] = max(0, len(datos_crudos_json) - len(creditos_validados))

        return creditos_validados, metricas_base
