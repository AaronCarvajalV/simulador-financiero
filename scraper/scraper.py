import requests
from bs4 import BeautifulSoup
import json
import time
import os
import tempfile
from google import genai
from google.genai import types
from groq import Groq
import urllib3
from dotenv import load_dotenv

# Desactiva las advertencias de seguridad si algún banco tiene certificados SSL vencidos
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Cargar variables de entorno desde .env
load_dotenv()

# ==========================================
# 🔑 CONFIGURACIÓN PRINCIPAL
# ==========================================
LLAVE_API = os.getenv("GEMINI_API_KEY")
LLAVE_API2 = os.getenv("GROQ_API_KEY")
API_AUTH_TOKEN = os.getenv("API_AUTH_TOKEN")
URL_LARAVEL = os.getenv("LARAVEL_API_URL", "http://simulador-bancario.test/api/tasas/batch")

# Validar que las keys existan
if not LLAVE_API or not LLAVE_API2:
    raise ValueError("❌ Error: Faltan API keys en el archivo .env. Copia .env.example a .env y configura tus keys.")

if not API_AUTH_TOKEN:
    raise ValueError("❌ Error: Falta API_AUTH_TOKEN en el archivo .env. Este token es requerido para autenticar con Laravel.")

def cargar_configuracion():
    try:
        with open('bancos_config.json', 'r', encoding='utf-8') as archivo:
            return json.load(archivo)
    except FileNotFoundError:
        print("❌ Error: No se encontró el archivo bancos_config.json")
        return None

def enviar_a_laravel(creditos):
    headers = {
        "Content-Type": "application/json",
        "X-API-Token": API_AUTH_TOKEN
    }
    try:
        respuesta = requests.post(URL_LARAVEL, json=creditos, headers=headers, timeout=10)
        
        if respuesta.status_code in [200, 201]:
            print("✅ ¡Éxito! Laravel validó y almacenó los datos correctamente.")
        else:
            print(f"⚠️ Laravel rechazó la petición (Código {respuesta.status_code}).")
            print(f"Detalle del servidor: {respuesta.text}")
    except Exception as e:
        print(f"❌ Error crítico de conexión con Laravel: {e}")
        print("¿Está encendido el servidor 'php artisan serve'?")

def extraer_datos_multimodales_ia(ruta_archivo, nombre_banco, mime_type='text/plain'):
    try:
        cliente_gemini = genai.Client(api_key=LLAVE_API)
        cliente_groq = Groq(api_key=LLAVE_API2)

        # ==========================================
        # AGENTE 1: GEMINI (El Lector Pesado)
        # ==========================================
        print("     🧠 Agente 1 (Gemini): Leyendo documento y extrayendo datos crudos...")
        archivo_subido = cliente_gemini.files.upload(
            file=ruta_archivo,
            config=types.UploadFileConfig(mime_type=mime_type)
        )
        
        prompt_lector = f"""
        Lee este documento financiero de {nombre_banco}. Encuentra y extrae todos los datos 
        numéricos crudos sobre préstamos y créditos (tasas de interés, plazos en meses/años, 
        montos máximos/mínimos, y condiciones).
        Devuelve solo un resumen exhaustivo en texto plano de los datos encontrados.
        """
        
        # Agregamos reintentos para Gemini por si la API gratuita está saturada
        max_reintentos = 3
        datos_crudos = None
        
        for intento in range(max_reintentos):
            try:
                respuesta_lectura = cliente_gemini.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=[archivo_subido, prompt_lector]
                )
                datos_crudos = respuesta_lectura.text
                break # Si tiene éxito, salimos del bucle
            except Exception as e:
                error_mensaje = str(e).upper()
                if "429" in error_mensaje or "503" in error_mensaje:
                    espera = 20
                    print(f"        ⏳ Gemini saturado. Reintentando en {espera}s...")
                    time.sleep(espera)
                else:
                    raise e
                    
        # Limpieza: Borramos el archivo de los servidores de Google para proteger los datos
        cliente_gemini.files.delete(name=archivo_subido.name)

        if not datos_crudos or len(datos_crudos) < 10:
            print("     ⚠️ Gemini no encontró datos relevantes en el archivo.")
            return None

        # ==========================================
        # AGENTE 2: GROQ / LLAMA 3 (El Clasificador Ultrarrápido)
        # ==========================================
        print("     ⚡ Agente 2 (Groq/Llama3): Estructurando JSON a alta velocidad...")
        prompt_clasificador = f"""
        Toma estos datos crudos de {nombre_banco} y conviértelos en una lista de objetos JSON.
        Campos requeridos por cada objeto: nombre_comercial, categoria_estandarizada, tasa_interes_anual, monto_minimo, monto_maximo, plazo_minimo, plazo_maximo, condiciones_especiales.
        
        REGLAS VITALES DE TIPADO (¡RESPETA ESTO ESTRICTAMENTE!):
        1. categoria_estandarizada: String. Solo permite "consumo", "pyme", "microcredito", "hipotecario" o "educativo".
        2. numéricos (tasa, montos, plazos): Deben ser un número (Float/Int) o null. PROHIBIDO usar arrays o strings para los números.
        3. condiciones_especiales: String. Debe ser una ÚNICA cadena de texto. Si hay múltiples requisitos, únelos con un punto y coma (;). PROHIBIDO enviar un array o lista en este campo.
        4. Si un dato no existe, asigna el valor null (sin comillas).
        
        Datos crudos extraídos:
        {datos_crudos}
        """

        respuesta_json = cliente_groq.chat.completions.create(
            model="llama-3.1-8b-instant", # Modelo gratuito y súper rápido
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": "Eres una API que devuelve exclusivamente código JSON válido. Tu respuesta debe contener un array de objetos bajo la clave 'creditos'."},
                {"role": "user", "content": prompt_clasificador}
            ]
        )
        
        resultado_texto = respuesta_json.choices[0].message.content
        
        # Manejo robusto de errores de parsing JSON
        try:
            json_final = json.loads(resultado_texto)
            
            # Groq puede devolver un dict con clave "creditos" o directamente una lista
            if isinstance(json_final, dict):
                return json_final.get("creditos", [])
            elif isinstance(json_final, list):
                return json_final
            else:
                print(f"   ❌ Formato JSON inesperado: {type(json_final)}")
                return None
                
        except json.JSONDecodeError as e:
            print(f"   ❌ Groq devolvió JSON inválido: {e}")
            print(f"   Respuesta recibida: {resultado_texto[:200]}...")
            return None
        
    except Exception as e:
        print(f"   ❌ Error en el flujo Multi-Agente: {e}")
        return None

def iniciar_extraccion_masiva():
    config = cargar_configuracion()
    if not config: return
    
    # Headers más realistas para evitar bloqueos
    cabeceras = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'es-EC,es;q=0.9,en-US;q=0.8,en;q=0.7',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Cache-Control': 'max-age=0'
    }
    
    datos_totales = []

    print("🕷️🧠 ARAÑA v7.0: Arquitectura Multi-Agente Híbrida (Gemini + Groq)")
    
    for banco in config['bancos']:
        print(f"\n🏦 Banco: {banco['nombre']}")
        for credito in banco['creditos']:
            url = credito.get('url', '').strip()
            if not url: continue
            
            print(f"  👉 Visitando: {url}")
            
            # Sistema de reintentos con backoff
            max_reintentos = 3
            respuesta = None
            
            for intento in range(max_reintentos):
                try:
                    time.sleep(3 + intento * 2)  # Delay creciente: 3s, 5s, 7s
                    respuesta = requests.get(url, headers=cabeceras, verify=False, timeout=60)
                    
                    if respuesta.status_code == 200:
                        break
                    else:
                        print(f"     ⚠️ Status {respuesta.status_code}, reintentando...")
                        
                except requests.exceptions.Timeout:
                    print(f"     ⏱️ Timeout (intento {intento + 1}/{max_reintentos}), reintentando...")
                    if intento == max_reintentos - 1:
                        print("     ❌ Error: Timeout después de 3 intentos")
                        continue
                        
                except requests.exceptions.ConnectionError as e:
                    print(f"     🔌 Connection error (intento {intento + 1}/{max_reintentos}): {str(e)[:50]}")
                    if intento == max_reintentos - 1:
                        print("     ❌ Error: Connection reset después de 3 intentos")
                        continue
                    
                except Exception as e:
                    print(f"     ❌ Error inesperado: {e}")
                    break
            
            # Si después de los reintentos no hay respuesta válida, saltar
            if respuesta is None or respuesta.status_code != 200:
                print("     ⚠️ No se extrajeron datos válidos.")
                continue
                
            try:
                tipo_contenido = respuesta.headers.get('Content-Type', '').lower()
                
                # Usar tempfile para evitar colisiones
                with tempfile.NamedTemporaryFile(delete=False, suffix='.tmp') as tmp:
                    nombre_archivo_temp = tmp.name
                
                try:
                    mime_type = 'text/plain'
                    if 'application/pdf' in tipo_contenido:
                        print("     📄 PDF detectado. Pasando directo al Agente 1 (Gemini)...")
                        with open(nombre_archivo_temp, 'wb') as f:
                            f.write(respuesta.content)
                        mime_type = 'application/pdf'
                    else:
                        print("     🌐 HTML detectado. Aplicando extracción focalizada...")
                        sopa = BeautifulSoup(respuesta.content, 'html.parser')
                        
                        # 1. Limpieza base agresiva
                        for tag in sopa(["script", "style", "svg", "nav", "footer", "header", "aside", "form", "button", "iframe"]): 
                            tag.extract()
                            
                        # 2. FILTRO POSITIVO: Contenedores de alto valor
                        bloques_relevantes = []
                        
                        for tabla in sopa.find_all('table'):
                            bloques_relevantes.append(tabla.get_text(separator=' ', strip=True))
                            
                        for lista in sopa.find_all(['ul', 'ol']):
                            bloques_relevantes.append(lista.get_text(separator=' ', strip=True))
                            
                        palabras_clave = ['tasa', 'interés', 'monto', 'plazo', 'financiamiento', 'hasta', 'desde', 'meses']
                        for elemento in sopa.find_all(['p', 'div', 'h2', 'h3']):
                            texto_elemento = elemento.get_text(separator=' ', strip=True)
                            texto_limpio_lower = texto_elemento.lower()
                            
                            if any(palabra in texto_limpio_lower for palabra in palabras_clave) and any(char.isdigit() for char in texto_elemento):
                                if len(texto_elemento) < 500: 
                                    bloques_relevantes.append(texto_elemento)

                        texto_final_puro = ' | '.join(list(set(bloques_relevantes)))
                        
                        # Si el filtro positivo fue demasiado estricto, usamos un plan B
                        if len(texto_final_puro) < 50:
                            texto_final_puro = ' '.join(sopa.get_text().split())
                        
                        with open(nombre_archivo_temp, 'w', encoding='utf-8') as f:
                            # 4000 caracteres de datos puros y comprimidos
                            f.write(texto_final_puro[:4000]) 
                    
                    # Delay para evitar rate limiting de Gemini
                    time.sleep(2)
                    
                    # El balón pasa a nuestra nueva función de dos cerebros (Gemini + Groq)
                    datos_ia = extraer_datos_multimodales_ia(nombre_archivo_temp, banco['nombre'], mime_type)
                    
                    if datos_ia:
                        print(f"     ✅ Extraídos {len(datos_ia)} productos correctamente.")
                        # Aseguramos que ningún JSON vaya sin el nombre de la institución
                        for item in datos_ia:
                            item['banco_nombre'] = banco['nombre']
                        datos_totales.extend(datos_ia)
                    else:
                        print("     ⚠️ No se extrajeron datos válidos.")
                finally:
                    # Limpieza garantizada del archivo temporal
                    if os.path.exists(nombre_archivo_temp):
                        os.remove(nombre_archivo_temp)
                            
            except Exception as e:
                print(f"     ❌ Error de red: {e}")

    print(f"\n🚀 Recolección terminada. Total items recolectados: {len(datos_totales)}")
    
    # Finalmente, enviamos toda la data estructurada a la API de Laravel
    if len(datos_totales) > 0:
        enviar_a_laravel(datos_totales)
    else:
        print("No hay datos para enviar al servidor.")

if __name__ == "__main__":
    iniciar_extraccion_masiva()
