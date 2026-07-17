import os
import json
import time
import requests
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import pdfplumber
from dotenv import load_dotenv
from groq import Groq

# Cargar variables de entorno
load_dotenv()


GROQ_API_KEY = os.getenv("GROQ_API_KEY")
API_AUTH_TOKEN = os.getenv("API_AUTH_TOKEN")
URL_LARAVEL = os.getenv("LARAVEL_API_URL", "http://simulador-bancario.test/api/tasas/batch")

try:
    cliente_groq = Groq(api_key=GROQ_API_KEY)
except Exception as e:
    print(f"❌ Error al inicializar Groq: {e}")

# Carpeta temporal para PDFs
TMP_DIR = "tmp_pdfs"
if not os.path.exists(TMP_DIR):
    os.makedirs(TMP_DIR)

def rastrear_y_descargar_pdf(url_transparencia, nombre_banco):
    print(f"🌐 Visitando página de transparencia: {url_transparencia}")
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        res = requests.get(url_transparencia, headers=headers, timeout=15)
        res.raise_for_status()
        
        soup = BeautifulSoup(res.text, 'html.parser')
        enlaces = soup.find_all('a', href=True)
        
        pdf_url = None
        # Heurística: buscar enlaces a PDFs que contengan palabras clave
        for a in enlaces:
            href = a['href'].lower()
            texto = a.get_text().lower()
            if '.pdf' in href:
                if 'tarifario' in href or 'tarifario' in texto or 'tasa' in href or 'tasa' in texto or 'remuneracion' in href or 'remuneracion' in texto:
                    pdf_url = a['href']
                    break
        
        # Si no encontramos uno con palabra clave, agarramos el primer PDF que encontremos
        if not pdf_url:
            for a in enlaces:
                if '.pdf' in a['href'].lower():
                    pdf_url = a['href']
                    break
                    
        if not pdf_url:
            print(f"   ⚠️ No se encontró ningún PDF en la página de {nombre_banco}.")
            return None, None
            
        pdf_url_absoluta = urljoin(url_transparencia, pdf_url)
        print(f"   📥 PDF encontrado: {pdf_url_absoluta}")
        
        # Descargar el PDF
        pdf_res = requests.get(pdf_url_absoluta, headers=headers, stream=True, timeout=30)
        pdf_res.raise_for_status()
        
        ruta_local = os.path.join(TMP_DIR, f"{nombre_banco.replace(' ', '_')}.pdf")
        with open(ruta_local, 'wb') as f:
            for chunk in pdf_res.iter_content(chunk_size=8192):
                f.write(chunk)
                
        print(f"   ✅ PDF descargado temporalmente en: {ruta_local}")
        return ruta_local, pdf_url_absoluta

    except Exception as e:
        print(f"   ❌ Error descargando PDF de {nombre_banco}: {e}")
        return None, None

def extraer_texto_pdf(ruta_pdf):
    texto_completo = ""
    try:
        with pdfplumber.open(ruta_pdf) as pdf:
            for i, pagina in enumerate(pdf.pages):
                texto = pagina.extract_text()
                if texto:
                    texto_completo += f"\n--- PÁGINA {i+1} ---\n{texto}"
    except Exception as e:
        print(f"❌ Error leyendo PDF {ruta_pdf}: {e}")
    return texto_completo

def enviar_a_laravel(creditos):
    headers = {
        "Content-Type": "application/json",
        "X-API-Token": API_AUTH_TOKEN,
        "X-Source": "pdf_scraper"
    }
    try:
        respuesta = requests.post(URL_LARAVEL, json=creditos, headers=headers, timeout=10)
        if respuesta.status_code in [200, 201]:
            print("✅ ¡Éxito! Laravel validó y actualizó (Upsert) los datos del tarifario correctamente.")
        else:
            print(f"⚠️ Laravel rechazó la petición (Código {respuesta.status_code}). Detalle: {respuesta.text}")
    except Exception as e:
        print(f"❌ Error de conexión con Laravel: {e}")

def limpiar_datos_logicos(creditos):
    for c in creditos:
        p_max = c.get('plazo_maximo')
        if p_max is not None and isinstance(p_max, (int, float)):
            if p_max <= 10 and c.get('categoria_estandarizada') != 'microcredito':
                c['plazo_maximo'] = int(p_max * 12)
        m_max = c.get('monto_maximo')
        if m_max is not None and isinstance(m_max, (int, float)):
            if m_max < 500: c['monto_maximo'] = None
        tasa = c.get('tasa_interes_anual')
        if tasa is not None and isinstance(tasa, (int, float)):
            if tasa > 100 or tasa < 0: c['tasa_interes_anual'] = None
    return creditos

def analizar_tarifario_con_gemini(texto_pdf, nombre_banco, url_origen):
    print(f"🧠 Enviando {len(texto_pdf)} caracteres a Gemini 2.5 Flash...")
    prompt_sistema = "Eres un analista financiero automatizado. Devuelves EXCLUSIVAMENTE JSON válido. Formato: {'creditos': [{...}]} sin markdown."
    prompt_usuario = f"""
    A continuación tienes el texto del TARIFARIO OFICIAL de {nombre_banco}. Busca la sección de Préstamos/Créditos/Tasas Activas. Extrae TODOS los tipos de crédito.
    Campos requeridos: nombre_comercial, categoria_estandarizada, tasa_interes_anual, monto_minimo, monto_maximo, plazo_minimo, plazo_maximo, condiciones_especiales.
    REGLAS VITALES:
    1. categoria_estandarizada: SOLO "consumo", "pyme", "microcredito", "hipotecario", "educativo", "inversion".
    2. Montos, plazos y tasas deben ser Float/Int o null.
    3. Si el plazo máximo está en años, MULTIPLÍCALO POR 12 (ej: "hasta 5 años" -> 60).
    4. condiciones_especiales: String único.
    5. Si falta un dato numérico, usa null sin comillas.
    Texto del tarifario: {texto_pdf[:12000]}
    """
    
    intentos = 3
    for intento in range(intentos):
        try:
            print(f"🧠 Esperando 62 segundos para resetear la cuota TPM de Groq...")
            time.sleep(62)
            print(f"🧠 Enviando {len(texto_pdf[:12000])} caracteres a Groq (Llama-3.1-8b)...")
            respuesta = cliente_groq.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {"role": "system", "content": prompt_sistema},
                    {"role": "user", "content": prompt_usuario}
                ],
                temperature=0.1,
                max_tokens=800,
                response_format={"type": "json_object"}
            )
            
            contenido = respuesta.choices[0].message.content
            datos = json.loads(contenido)
            creditos = datos.get("creditos", [])
            if not creditos and isinstance(datos, list): creditos = datos
            for c in creditos:
                c['banco_nombre'] = nombre_banco
                c['url_origen'] = url_origen
            return limpiar_datos_logicos(creditos)
            
        except Exception as e:
            if '429' in str(e) or 'Rate limit' in str(e) or 'Quota' in str(e):
                espera = 15
                print(f"   ⏳ Límite de tasa de Groq alcanzado (Intento {intento+1}/{intentos}). Esperando {espera} segundos...")
                time.sleep(espera)
            else:
                print(f"❌ Error en API Groq: {e}")
                return None
                
    print("❌ Gemini falló repetidamente por límites de cuota.")
    return None

def main():
    print("🚀 Iniciando Búsqueda y Scrapeo Dinámico de Tarifarios PDF")
    
    try:
        with open("bancos_pdf_config.json", "r", encoding="utf-8") as f:
            config = json.load(f)
            bancos = config.get("bancos_pdf", [])
    except Exception as e:
        print(f"❌ Error leyendo bancos_pdf_config.json: {e}")
        return

    datos_totales = []
    
    for banco in bancos:
        nombre = banco["nombre"]
        url_trans = banco["url_transparencia"]
        print(f"\n============================================\n🏦 Analizando: {nombre}")
        
        # 1. Buscar y descargar PDF
        ruta_pdf, url_pdf_origen = rastrear_y_descargar_pdf(url_trans, nombre)
        
        if ruta_pdf and os.path.exists(ruta_pdf):
            # 2. Extraer texto
            texto = extraer_texto_pdf(ruta_pdf)
            if texto:
                print(f"   ✅ Texto extraído: {len(texto)} caracteres.")
                # 3. Analizar con Gemini
                resultados = analizar_tarifario_con_gemini(texto, nombre, url_pdf_origen)
                if resultados:
                    print(f"   ✅ Se extrajeron {len(resultados)} productos de crédito.")
                    datos_totales.extend(resultados)
                else:
                    print("   ⚠️ No se encontraron créditos o Gemini falló al estructurar.")
            
            # 4. Eliminar PDF temporal para ahorrar espacio
            os.remove(ruta_pdf)
            print("   🗑️ PDF temporal eliminado.")
            
    if datos_totales:
        enviar_a_laravel(datos_totales)
        print(f"\n✅ FASE PDF COMPLETADA. Total de productos enviados (Upsert) a Laravel: {len(datos_totales)}")
    else:
        print("\n⚠️ No se procesó ningún dato.")

if __name__ == "__main__":
    main()
