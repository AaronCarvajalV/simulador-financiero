import requests
import json
import time
import os
from google import genai
import urllib3
from dotenv import load_dotenv

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Cargar variables de entorno desde .env
load_dotenv()

# IMPORTANTE: Configura tu llave en el archivo .env
LLAVE_API = os.getenv("GEMINI_API_KEY")

if not LLAVE_API:
    raise ValueError("❌ Error: Falta GEMINI_API_KEY en el archivo .env")

def cargar_configuracion():
    try:
        with open('bancos_config.json', 'r', encoding='utf-8') as archivo:
            return json.load(archivo)
    except FileNotFoundError:
        print("❌ Error: No se encontró el archivo bancos_config.json")
        return None

def extraer_datos_multimodales_ia(ruta_archivo, nombre_banco):
    """
    Sube el archivo HTML/PDF/JPG a Gemini y extrae el JSON estandarizado.
    """
    try:
        cliente = genai.Client(api_key=LLAVE_API)
        
        # Subimos el archivo (Gemini detecta automáticamente si es PDF, HTML o Imagen)
        archivo_subido = cliente.files.upload(file=ruta_archivo)
        
        prompt = f"""
        Eres un analista de datos financieros. Extrae TODAS las tasas de crédito listadas en este documento del {nombre_banco}.
        
        Devuelve SOLO un ARRAY de objetos JSON puros, donde cada objeto tenga esta estructura (usa null si un dato no está visible):
        [
            {{
                "nombre_comercial": string (El nombre exacto que usa el banco),
                "categoria_estandarizada": string (SOLO PUEDE SER UNA DE ESTAS 6: "consumo", "pyme", "microcredito", "hipotecario", "educativo", "inversion"),
                "tasa_interes_anual": float (La tasa efectiva o nominal de esa fila, en porcentaje. Ej: 10.50),
                "monto_minimo": int,
                "monto_maximo": int,
                "plazo_minimo": int (en meses),
                "plazo_maximo": int (en meses),
                "condiciones_especiales": string (Cualquier regla especial, como % de financiamiento, garantías. Sé breve.)
            }}
        ]
        
        REGLAS CRÍTICAS DE CATEGORIZACIÓN:
        - Si dice "Microcrédito", "Agrícola", "Pecuario", "Comunitario" o "Artesanos", clasifícalo como "microcredito".
        - Si dice "PYME", "Empresarial" o "Productivo" (que no sea microcrédito), clasifícalo como "pyme".
        - Si dice "Consumo", "Libre Inversión" o "Violeta", clasifícalo como "consumo".
        - Si dice "Vivienda", "Inmobiliario", "VIP", "VIS" o "Construye", clasifícalo como "hipotecario".
        - Si dice "Estudios", "Universidad" o "Maestría", clasifícalo como "educativo".
        - Si dice "Respaldado por póliza" o "Garantía de inversión", clasifícalo como "inversion".
        - Ignora por completo créditos "Corporativos" (ventas de varios millones) y tasas pasivas (inversiones del cliente).
        
        No uses formato markdown, ni agregues comentarios adicionales.
        """
        
        max_reintentos = 3
        for intento in range(max_reintentos):
            try:
                respuesta = cliente.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=[archivo_subido, prompt]
                )
                
                texto_limpio = respuesta.text.replace('```json', '').replace('```', '').strip()
                datos_extraidos = json.loads(texto_limpio)
                
                cliente.files.delete(name=archivo_subido.name)
                return datos_extraidos
                
            except Exception as e:
                error_str = str(e)
                if "503" in error_str:
                    print(f"   ⚠️ Servidor de IA ocupado (Intento {intento + 1}/{max_reintentos}). Esperando 5s...")
                    time.sleep(5)
                else:
                    cliente.files.delete(name=archivo_subido.name) 
                    print(f"   ⚠️ Error de procesamiento IA: {e}")
                    return None
                    
        cliente.files.delete(name=archivo_subido.name)
        return None

    except Exception as e:
        print(f"   ❌ Error crítico al conectar con la IA: {e}")
        return None

def enviar_a_laravel(datos):
    if not datos: return
    url_api = 'http://simulador-bancario.test/api/tasas/actualizar'
    try:
        respuesta = requests.post(url_api, json=datos, timeout=10)
        if respuesta.status_code == 200:
            print("✅ ¡Éxito! Bóveda de Laravel actualizada.")
        else:
            print(f"❌ Laravel rechazó los datos: {respuesta.status_code} - {respuesta.text}")
    except Exception as e:
        print(f"❌ Error de conexión a Laravel: {e}")

def iniciar_extraccion_masiva():
    config = cargar_configuracion()
    if not config: return

    cabeceras = {'User-Agent': 'Mozilla/5.0'}
    datos_totales = []

    print("🕷️🧠 INICIANDO ARAÑA COGNITIVA MULTIMODAL v6.0 (Descarga Automática de Archivos)")
    
    for banco in config['bancos']:
        nombre_banco = banco['nombre']
        print(f"\n🏦 Analizando: {nombre_banco}")
        
        for credito in banco['creditos']:
            url = credito['url']
            print(f"  👉 Visitando URL: {url}")
            
            try:
                # 1. Obtenemos la respuesta del servidor (puede ser HTML, PDF o Imagen)
                respuesta = requests.get(url, headers=cabeceras, verify=False, timeout=15)
                
                if respuesta.status_code == 200:
                    # 2. Analizamos qué tipo de archivo nos devolvió el banco
                    tipo_contenido = respuesta.headers.get('Content-Type', '').lower()
                    
                    nombre_archivo_temp = ""
                    
                    # 3. Lógica de Guardado Inteligente
                    if 'application/pdf' in tipo_contenido:
                        print("     📄 Se detectó un documento PDF. Descargando...")
                        nombre_archivo_temp = "temp_tarifario.pdf"
                        with open(nombre_archivo_temp, 'wb') as f: # 'wb' = Write Binary
                            f.write(respuesta.content)
                    
                    elif 'image' in tipo_contenido:
                        print("     🖼️ Se detectó una imagen. Descargando...")
                        nombre_archivo_temp = "temp_imagen.jpg"
                        with open(nombre_archivo_temp, 'wb') as f:
                            f.write(respuesta.content)
                            
                    else:
                        print("     🌐 Se detectó una página web HTML. Guardando texto...")
                        nombre_archivo_temp = "temp_pagina_banco.html"
                        with open(nombre_archivo_temp, 'w', encoding='utf-8') as f:
                            f.write(respuesta.text)
                    
                    # 4. Le pasamos el archivo descargado al Cerebro
                    print("     🤖 Estandarizando datos con la IA...")
                    datos_ia = extraer_datos_multimodales_ia(nombre_archivo_temp, nombre_banco)
                    
                    # 5. Borramos el archivo local para mantener tu PC limpia
                    if os.path.exists(nombre_archivo_temp):
                        os.remove(nombre_archivo_temp)
                    
                    if datos_ia:
                        print(f"     ✅ La IA encontró {len(datos_ia)} productos. Filtrando mejores tasas...")
                        
                        mejores_tasas = {}
                        for item in datos_ia:
                            if item.get('tasa_interes_anual') is None: continue
                            categoria = item['categoria_estandarizada']
                            if categoria not in mejores_tasas or item['tasa_interes_anual'] < mejores_tasas[categoria]['tasa_interes_anual']:
                                mejores_tasas[categoria] = item
                        
                        for mejor in mejores_tasas.values():
                            datos_totales.append({
                                "banco_nombre": nombre_banco,
                                "tipo_credito": mejor['categoria_estandarizada'],
                                "tasa_interes_anual": mejor['tasa_interes_anual'],
                                "monto_minimo": mejor.get('monto_minimo'),
                                "monto_maximo": mejor.get('monto_maximo'),
                                "plazo_minimo": mejor.get('plazo_minimo'),
                                "plazo_maximo": mejor.get('plazo_maximo'),
                                "requisitos_clave": mejor.get('condiciones_especiales') or f"Producto: {mejor['nombre_comercial']}"
                            })
                    else:
                        print("     ⚠️ La IA no encontró datos o hubo un error al parsear.")
            except Exception as e:
                print(f"     ❌ Error al acceder a la web/archivo: {e}")
            time.sleep(2) 

    print(f"\n🚀 Transmitiendo {len(datos_totales)} tasas ganadoras a Laravel...")
    enviar_a_laravel(datos_totales)

if __name__ == "__main__":
    iniciar_extraccion_masiva()