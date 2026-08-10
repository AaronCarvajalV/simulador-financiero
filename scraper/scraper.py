import os
import sys
import json
import time
import argparse
import requests
try:
    from curl_cffi import requests as cffi_requests
except ImportError:
    cffi_requests = None

import urllib3
from dotenv import load_dotenv

from cache_manager import CacheManager
from llm_extractor import LLMExtractor

# Desactiva las advertencias de SSL para bancos locales
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
load_dotenv()

API_AUTH_TOKEN = os.getenv("API_AUTH_TOKEN")
URL_LARAVEL = os.getenv("LARAVEL_API_URL", "http://simulador-bancario.test/api/tasas/batch")

if not API_AUTH_TOKEN:
    raise ValueError("❌ Error: Falta API_AUTH_TOKEN en el archivo .env.")

def cargar_configuracion():
    try:
        with open('bancos_config.json', 'r', encoding='utf-8') as archivo:
            return json.load(archivo)
    except FileNotFoundError:
        print("❌ Error: No se encontró el archivo bancos_config.json")
        return None

def enviar_a_laravel(creditos, source="web_scraper"):
    headers = {
        "Content-Type": "application/json",
        "X-API-Token": API_AUTH_TOKEN,
        "X-Source": source
    }
    try:
        print(f"\n📤 Enviando lote a Laravel ({URL_LARAVEL})...")
        print(f"   Número de registros enviados a Laravel: {len(creditos)}")
        respuesta = requests.post(URL_LARAVEL, json=creditos, headers=headers, timeout=25)
        
        if respuesta.status_code in [200, 201]:
            data = respuesta.json()
            ins = data.get('insertados', 0)
            upd = data.get('actualizados', 0)
            noop = data.get('sin_cambios', 0)
            print(f"   ✅ ¡Éxito en Persistencia! Respuesta Laravel: {data.get('message', 'Guardado correctamente')}")
            print(f"   INSERT: {ins} | UPDATE: {upd} | NO-OP: {noop}")
            return data
        else:
            print(f"⚠️ Laravel rechazó la petición (Código {respuesta.status_code}). Detalle: {respuesta.text}")
            return None
    except Exception as e:
        print(f"❌ Error crítico de conexión con Laravel: {e}")
        return None

def iniciar_extraccion_masiva(bancos_to_process=None):
    if bancos_to_process is None:
        config = cargar_configuracion()
        if not config: return
        bancos_to_process = config.get("bancos", [])
    
    cache = CacheManager()
    extractor = LLMExtractor()

    cabeceras_base = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-EC,es;q=0.9,en-US;q=0.8,en;q=0.7',
        'Connection': 'keep-alive'
    }
    
    datos_totales = []
    
    # Contadores globales de diagnóstico (FASE 2 - Regla 31)
    stats = {
        "urls_procesadas": 0,
        "urls_con_cambios": 0,
        "urls_sin_cambios": 0,
        "PRODUCT_PAGE": 0,
        "CATALOG_PAGE": 0,
        "UNKNOWN": 0,
        "productos_principales_detectados": 0,
        "productos_secundarios_detectados": 0,
        "descartados_faq": 0,
        "descartado_slogan": 0,
        "descartado_relacionado": 0,
        "descartadas_navegacion": 0,
        "descartados_pasivo": 0,
        "descartados_irrelevante": 0,
        "tasas_candidatas_encontradas": 0,
        "tasas_aceptadas": 0,
        "tasas_rechazadas_otro_producto": 0,
        "candidatos_detectados": 0,
        "productos_extraidos": 0,
        "productos_validaos": 0,
        "tasa_numeric": 0,
        "tasa_relative": 0,
        "tasa_not_published": 0,
        "tasa_unknown": 0,
        "productos_descartados": 0
    }
    
    print("🕷️⚡ ARAÑA v9.0: Catálogo Completo + Tipicidad de Tasas + Contexto de Producto (FASE 2) + Caché SHA-256")
    
    for banco in bancos_to_process:
        banco_nombre = banco['nombre']
        print(f"\n🏦 Banco: {banco_nombre}")
        
        for credito in banco['creditos']:
            url = credito.get('url', '').strip()
            if not url: continue
            
            stats["urls_procesadas"] += 1
            print(f"  👉 Visitando: {url}")
            
            cabeceras = cabeceras_base.copy()
            cabeceras.update(cache.get_http_headers(url))
            
            max_reintentos = 3
            respuesta = None
            
            for intento in range(max_reintentos):
                try:
                    respuesta = requests.get(url, headers=cabeceras, verify=False, timeout=20)
                    if respuesta.status_code == 200 and ("Radware Bot Manager" in respuesta.text or ("<title>Radware" in respuesta.text)):
                        if cffi_requests:
                            print(f"     🛡️ WAF Anti-Bot (Radware) detectado en {url}. Aplicando conmutación a impersonación TLS (curl_cffi)...")
                            res_cffi = cffi_requests.get(url, impersonate="chrome124", timeout=20)
                            if res_cffi.status_code == 200:
                                respuesta = res_cffi
                    if respuesta.status_code in [200, 304]:
                        break
                    else:
                        print(f"     ⚠️ Status {respuesta.status_code}, reintentando ({intento+1}/{max_reintentos})...")
                        time.sleep(2 ** intento)
                except requests.exceptions.RequestException as e:
                    print(f"     ⏱️ Error de red/timeout ({intento+1}/{max_reintentos}): {str(e)[:40]}")
                    time.sleep(2 ** intento)
            
            if not respuesta:
                print("     ⚠️ No se pudo conectar con la página tras los reintentos. Se conserva información anterior en DB (Regla 12).")
                continue

            if respuesta.status_code == 304:
                print("     ⚡ Caché Hit (HTTP 304 Not Modified): Página intacta en el servidor. Omite llamada a LLM.")
                stats["urls_sin_cambios"] += 1
                pt = LLMExtractor.clasificar_tipo_pagina(url, None)
                if pt in ["PRODUCT_PAGE", "CATALOG_PAGE", "UNKNOWN"]: stats[pt] += 1
                else: stats["UNKNOWN"] += 1
                datos_cached = cache.get_cached_creditos(url)
                if datos_cached:
                    for c in datos_cached: c["tipo_pagina"] = pt
                    datos_totales.extend(datos_cached)
                    stats["productos_validaos"] += len(datos_cached)
                    stats["productos_principales_detectados"] += len(datos_cached)
                    stats["tasas_aceptadas"] += sum(1 for c in datos_cached if c.get("tasa_interes_anual") is not None or c.get("tasa_tipo") == "numeric")
                    for item in datos_cached:
                        tipo = item.get("tasa_tipo", "numeric" if item.get("tasa_interes_anual") else "not_published")
                        if tipo == "numeric": stats["tasa_numeric"] += 1
                        elif tipo == "relative": stats["tasa_relative"] += 1
                        elif tipo == "not_published": stats["tasa_not_published"] += 1
                        else: stats["tasa_unknown"] += 1
                continue
                
            if respuesta.status_code != 200:
                print(f"     ⚠️ Respuesta no válida (Código {respuesta.status_code}).")
                continue
                
            etag = respuesta.headers.get("ETag")
            last_mod = respuesta.headers.get("Last-Modified")
            tipo_contenido = respuesta.headers.get('Content-Type', '').lower()
            
            try:
                if 'application/pdf' in tipo_contenido:
                    print("     📄 Documento PDF directo. Omitido en scraper web (se procesa con scraper PDF).")
                    continue

                # Paso 1: Extracción por Bloques de Productos y Depuración por Contexto (FASE 2)
                texto_bloques, metricas = extractor.extraer_bloques_productos(respuesta.content, url)
                
                # Paso 2: Validación en Caché SHA-256
                hubo_cambios, datos_cached = cache.verificar_cambio(url, etag, last_mod, texto_bloques)
                if not hubo_cambios and datos_cached is not None:
                    print("     ⚡ Caché Hit (Hash SHA-256 Idéntico): Contenido sin cambios. Omite llamada a LLM.")
                    stats["urls_sin_cambios"] += 1
                    pt = metricas.get("page_type", "UNKNOWN")
                    if pt in ["PRODUCT_PAGE", "CATALOG_PAGE", "UNKNOWN"]: stats[pt] += 1
                    else: stats["UNKNOWN"] += 1
                    for c in datos_cached: c["tipo_pagina"] = pt
                    datos_totales.extend(datos_cached)
                    stats["productos_validaos"] += len(datos_cached)
                    stats["productos_principales_detectados"] += len(datos_cached)
                    stats["tasas_aceptadas"] += sum(1 for c in datos_cached if c.get("tasa_interes_anual") is not None or c.get("tasa_tipo") == "numeric")
                    for item in datos_cached:
                        tipo = item.get("tasa_tipo", "numeric" if item.get("tasa_interes_anual") else "not_published")
                        if tipo == "numeric": stats["tasa_numeric"] += 1
                        elif tipo == "relative": stats["tasa_relative"] += 1
                        elif tipo == "not_published": stats["tasa_not_published"] += 1
                        else: stats["tasa_unknown"] += 1
                    continue

                stats["urls_con_cambios"] += 1
                print(f"     🔍 Procesando página (Hash modificado/nuevo)...")
                
                # Paso 3: Invocación LLM con filosofía de catálogo y preservación de contexto
                datos_ia, metricas = extractor.extraer_creditos_ia(
                    texto_bloques, 
                    banco_nombre, 
                    url, 
                    es_pdf=False, 
                    metricas_base=metricas
                )
                
                pt = metricas.get("page_type", "UNKNOWN")
                if pt in ["PRODUCT_PAGE", "CATALOG_PAGE", "UNKNOWN"]: stats[pt] += 1
                else: stats["UNKNOWN"] += 1

                stats["candidatos_detectados"] += metricas.get("bloques_candidatos", 0)
                stats["productos_extraidos"] += metricas.get("productos_detectados_llm", 0)
                stats["productos_validaos"] += metricas.get("productos_validos_pydantic", 0)
                stats["tasa_numeric"] += metricas.get("tasa_numeric", 0)
                stats["tasa_relative"] += metricas.get("tasa_relative", 0)
                stats["tasa_not_published"] += metricas.get("tasa_not_published", 0)
                stats["tasa_unknown"] += metricas.get("tasa_unknown", 0)
                stats["productos_descartados"] += metricas.get("productos_descartados", 0)

                stats["productos_principales_detectados"] += metricas.get("productos_principales_detectados", len(datos_ia if datos_ia else []))
                stats["productos_secundarios_detectados"] += metricas.get("productos_secundarios_detectados", 0)
                stats["descartados_faq"] += metricas.get("descartados_faq", 0)
                stats["descartado_slogan"] += metricas.get("descartados_slogan", 0)
                stats["descartado_relacionado"] += metricas.get("descartados_relacionado", 0)
                stats["descartadas_navegacion"] += metricas.get("descartados_navegacion", 0)
                stats["descartados_pasivo"] += metricas.get("descartados_pasivo", 0)
                stats["descartados_irrelevante"] += metricas.get("descartados_irrelevantes", 0)
                stats["tasas_candidatas_encontradas"] += metricas.get("tasas_candidatas_encontradas", 0)
                stats["tasas_aceptadas"] += metricas.get("tasas_aceptadas", 0)
                stats["tasas_rechazadas_otro_producto"] += metricas.get("tasas_rechazadas_otro_producto", 0)
                
                # Reporte de Métricas en consola
                print(f"     📊 [Métricas Página - {pt}]: Bloques: {metricas.get('bloques_candidatos', 0)} | Válidos (Principales): {len(datos_ia if datos_ia else [])} | Secundarios Descartados: {metricas.get('productos_secundarios_detectados', 0)}")
                print(f"        Desglose Tasa: Numérica={metricas.get('tasa_numeric', 0)}, Relativa={metricas.get('tasa_relative', 0)}, No Publicada={metricas.get('tasa_not_published', 0)}, Desconocida={metricas.get('tasa_unknown', 0)}")

                if datos_ia and len(datos_ia) > 0:
                    cache.actualizar_cache(url, etag, last_mod, texto_bloques, datos_ia)
                    datos_totales.extend(datos_ia)
                else:
                    print("     ⚠️ No se encontraron productos financieros válidos en este enlace tras Pydantic.")
            except Exception as e:
                print(f"     ❌ Error en procesamiento de página: {e}")

        print(f"\n🚀 Recolección Web Completada. Total ofertas comerciales recopiladas para el catálogo: {len(datos_totales)}")
    
    ins = 0; upd = 0; noop = 0
    if len(datos_totales) > 0:
        res_db = enviar_a_laravel(datos_totales, source="web_scraper")
        if res_db:
            ins = res_db.get("insertados", 0)
            upd = res_db.get("actualizados", 0)
            noop = res_db.get("sin_cambios", 0)
    else:
        print("No hay datos nuevos o almacenados para enviar a Laravel.")

    # REPORTE OBLIGATORIO DE DIAGNÓSTICO (FASE 2)
    print("\n" + "="*70)
    print("📊 [MÉTRICAS GLOBALES DE DIAGNÓSTICO DEL SCRAPER ETL - FASE 2]")
    print(f"   URLs procesadas: {stats['urls_procesadas']}")
    print(f"   PRODUCT_PAGE: {stats['PRODUCT_PAGE']}")
    print(f"   CATALOG_PAGE: {stats['CATALOG_PAGE']}")
    print(f"   UNKNOWN: {stats['UNKNOWN']}")
    print(f"\n   Productos principales detectados: {stats['productos_principales_detectados']}")
    print(f"   Productos secundarios detectados: {stats['productos_secundarios_detectados']}")
    print("   Productos descartados por ser:")
    print(f"       - FAQ: {stats['descartados_faq']}")
    print(f"       - slogan: {stats['descartado_slogan']}")
    print(f"       - related product: {stats['descartado_relacionado']}")
    print(f"       - navegación: {stats['descartadas_navegacion']}")
    print(f"       - pasiva: {stats['descartados_pasivo']}")
    print(f"       - contenido irrelevante: {stats['descartados_irrelevante']}")
    print(f"\n   Tasas candidatas encontradas: {stats['tasas_candidatas_encontradas']}")
    print(f"   Tasas aceptadas: {stats['tasas_aceptadas']}")
    print(f"   Tasas rechazadas por pertenecer a otro producto: {stats['tasas_rechazadas_otro_producto']}")
    print(f"\n   Productos finales (Válidos): {stats['productos_validaos']}")
    print(f"\n   Desglose por tipo de tasa:")
    print(f"       - Tasa numérica: {stats['tasa_numeric']}")
    print(f"       - Tasa relativa: {stats['tasa_relative']}")
    print(f"       - Sin tasa publicada: {stats['tasa_not_published']}")
    print(f"       - Desconocidas: {stats['tasa_unknown']}")
    print(f"\n   Persistencia en Laravel:")
    print(f"       INSERT: {ins}")
    print(f"       UPDATE: {upd}")
    print(f"       NO-OP: {noop}")
    print("="*70 + "\n")

def main():
    parser = argparse.ArgumentParser(description="Scraper ETL Financiero v9.0 - Ejecución Selectiva por Banco")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--bank", type=str, help="Ejecuta un banco individual")
    group.add_argument("--banks", type=str, help="Ejecuta múltiples bancos explícitos separados por coma")
    group.add_argument("--all", action="store_true", help="Ejecuta todos los bancos configurados en bancos_config.json")

    args = parser.parse_args()
    config = cargar_configuracion()
    if not config:
        sys.exit(1)

    bancos_disponibles = {b['nombre']: b for b in config.get('bancos', [])}
    bancos_seleccionados = []

    if args.bank:
        nombre_req = args.bank.strip()
        if nombre_req not in bancos_disponibles:
            print(f"❌ Error: El banco '{nombre_req}' no se encuentra en la configuración (bancos_config.json).")
            print("Bancos disponibles:")
            for b_nom in bancos_disponibles.keys():
                print(f"  - {b_nom}")
            sys.exit(1)
        banco = bancos_disponibles[nombre_req]
        bancos_seleccionados.append(banco)
        urls_count = len(banco.get('creditos', []))
        print("==================================================")
        print("SCRAPER V9.0")
        print("Modo: BANCO INDIVIDUAL")
        print(f"Banco seleccionado: {banco['nombre']}")
        print(f"URLs a procesar: {urls_count}")
        print("==================================================")

    elif args.banks:
        nombres_req = [n.strip() for n in args.banks.split(",") if n.strip()]
        for nombre_req in nombres_req:
            if nombre_req not in bancos_disponibles:
                print(f"❌ Error: El banco '{nombre_req}' no se encuentra en la configuración (bancos_config.json).")
                print("Bancos disponibles:")
                for b_nom in bancos_disponibles.keys():
                    print(f"  - {b_nom}")
                sys.exit(1)
            bancos_seleccionados.append(bancos_disponibles[nombre_req])
        urls_count = sum(len(b.get('creditos', [])) for b in bancos_seleccionados)
        print("==================================================")
        print("SCRAPER V9.0")
        print("Modo: BANCOS SELECCIONADOS")
        print("Bancos:")
        for b in bancos_seleccionados:
            print(f"- {b['nombre']}")
        print()
        print(f"URLs totales: {urls_count}")
        print("==================================================")

    elif args.all:
        bancos_seleccionados = config.get('bancos', [])
        urls_count = sum(len(b.get('creditos', [])) for b in bancos_seleccionados)
        print("==================================================")
        print("SCRAPER V9.0")
        print("Modo: TODOS LOS BANCOS")
        print(f"Bancos totales: {len(bancos_seleccionados)}")
        print(f"URLs totales: {urls_count}")
        print("==================================================")

    iniciar_extraccion_masiva(bancos_seleccionados)

if __name__ == "__main__":
    main()

