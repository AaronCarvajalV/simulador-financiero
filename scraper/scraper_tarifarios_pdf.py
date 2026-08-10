import os
import json
import time
import requests
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import pdfplumber
import urllib3
from dotenv import load_dotenv

from cache_manager import CacheManager
from llm_extractor import LLMExtractor
from scraper import enviar_a_laravel

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
load_dotenv()

TMP_DIR = os.path.join(os.path.dirname(__file__), "tmp_pdfs")
if not os.path.exists(TMP_DIR):
    os.makedirs(TMP_DIR)

def rastrear_y_descargar_pdf(url_transparencia, nombre_banco):
    print(f"🌐 Visitando página de transparencia: {url_transparencia}")
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36'}
        res = requests.get(url_transparencia, headers=headers, verify=False, timeout=20)
        if res.status_code != 200:
            print(f"   ⚠️ Status {res.status_code} al consultar transparencia de {nombre_banco}.")
            return None, None
            
        soup = BeautifulSoup(res.text, 'html.parser')
        enlaces = soup.find_all('a', href=True)
        
        pdf_url = None
        # Heurística para localizar tarifario de tasas activas
        for a in enlaces:
            href = a['href'].lower()
            texto = a.get_text().lower()
            if '.pdf' in href:
                if 'tarifario' in href or 'tarifario' in texto or 'tasa' in href or 'tasa' in texto or 'activa' in texto:
                    pdf_url = a['href']
                    break
        
        if not pdf_url:
            for a in enlaces:
                if '.pdf' in a['href'].lower():
                    pdf_url = a['href']
                    break
                    
        if not pdf_url:
            print(f"   ⚠️ No se encontró enlace a PDF de tasas para {nombre_banco}.")
            return None, None
            
        pdf_url_absoluta = urljoin(url_transparencia, pdf_url)
        print(f"   📥 Tarifario PDF detectado: {pdf_url_absoluta}")
        
        pdf_res = requests.get(pdf_url_absoluta, headers=headers, verify=False, stream=True, timeout=30)
        if pdf_res.status_code != 200:
            return None, None
            
        ruta_local = os.path.join(TMP_DIR, f"{nombre_banco.replace(' ', '_')}.pdf")
        with open(ruta_local, 'wb') as f:
            for chunk in pdf_res.iter_content(chunk_size=8192):
                f.write(chunk)
                
        return ruta_local, pdf_url_absoluta

    except Exception as e:
        print(f"   ❌ Error descargando PDF de {nombre_banco}: {e}")
        return None, None

def extraer_texto_pdf(ruta_pdf):
    texto_completo = ""
    try:
        with pdfplumber.open(ruta_pdf) as pdf:
            # Concentrarnos en las primeras 12 páginas para evitar documentos legales de miles de hojas sin relevancia
            for i, pagina in enumerate(pdf.pages[:12]):
                texto = pagina.extract_text()
                if texto:
                    # Filtrar tablas y líneas que contengan números o porcentajes de préstamos/créditos
                    texto_completo += f"\n--- PÁG {i+1} ---\n{texto}"
    except Exception as e:
        print(f"❌ Error leyendo PDF {ruta_pdf}: {e}")
    return texto_completo[:15000]

def main():
    print("🚀 Iniciando Scrapeo y Extracción Dinámica de Tarifarios PDF con Detección de Cambios")
    
    try:
        with open("bancos_pdf_config.json", "r", encoding="utf-8") as f:
            config = json.load(f)
            bancos = config.get("bancos_pdf", [])
    except Exception as e:
        print(f"❌ Error leyendo bancos_pdf_config.json: {e}")
        return

    cache = CacheManager()
    extractor = LLMExtractor()
    datos_totales = []
    
    for banco in bancos:
        nombre = banco["nombre"]
        url_trans = banco["url_transparencia"]
        print(f"\n============================================\n🏦 Tarifarios de: {nombre}")
        
        ruta_pdf, url_pdf_origen = rastrear_y_descargar_pdf(url_trans, nombre)
        
        if ruta_pdf and os.path.exists(ruta_pdf):
            texto = extraer_texto_pdf(ruta_pdf)
            if not texto or len(texto.strip()) < 50:
                print("   ⚠️ PDF vacío o ilegible (puede ser imagen escaneda o protegido).")
                if os.path.exists(ruta_pdf): os.remove(ruta_pdf)
                continue
                
            # Verificar si el tarifario PDF tuvo cambios de contenido respecto a la ejecución previa
            hubo_cambios, datos_cached = cache.verificar_cambio(url_pdf_origen, None, None, texto)
            
            if not hubo_cambios and datos_cached is not None:
                print("   ⚡ Caché Hit (Hash SHA-256 Idéntico en PDF): El tarifario oficial no ha sido modificado. Omite LLM.")
                datos_totales.extend(datos_cached)
                os.remove(ruta_pdf)
                continue

            print(f"   🔍 Analizando tarifario de {len(texto)} caracteres con Motor IA...")
            resultados, metricas = extractor.extraer_creditos_ia(texto, nombre, url_pdf_origen, es_pdf=True)
            print(f"   📊 [Métricas Tarifario PDF]: Tokens aprox: {metricas.get('tokens_aprox', 0)} | Productos IA: {metricas.get('productos_detectados_llm', 0)} | Válidos: {metricas.get('productos_validos_pydantic', 0)}")
            
            if resultados:
                print(f"   ✅ Se extrajeron y validaron {len(resultados)} ofertas del tarifario.")
                cache.actualizar_cache(url_pdf_origen, None, None, texto, resultados)
                datos_totales.extend(resultados)
            else:
                print("   ⚠️ No se pudieron extraer tasas activas del documento.")
                
            if os.path.exists(ruta_pdf):
                os.remove(ruta_pdf)
            print("   🗑️ PDF temporal limpiado.")
            
    if datos_totales:
        enviar_a_laravel(datos_totales, source="pdf_scraper")
        print(f"\n✅ FASE TARIFARIO PDF COMPLETADA. Total de productos enviados (Upsert) a Laravel: {len(datos_totales)}")
    else:
        print("\n⚠️ No se recolectó información en la fase PDF.")

if __name__ == "__main__":
    main()
