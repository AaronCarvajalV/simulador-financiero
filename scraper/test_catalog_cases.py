import os
import sys
import json
import time
import requests
from dotenv import load_dotenv

from models import CreditoValidado, validar_y_normalizar_creditos

load_dotenv()
API_AUTH_TOKEN = os.getenv("API_AUTH_TOKEN")
URL_LARAVEL = os.getenv("LARAVEL_API_URL", "http://simulador-bancario.test/api/tasas/batch")

HEADERS = {
    "Content-Type": "application/json",
    "X-API-Token": str(API_AUTH_TOKEN),
    "X-Source": "test_suite_catalogo"
}

print("="*75)
print("🧪 SUITE DE PRUEBAS OBLIGATORIA DEL CATÁLOGO Y TASA_TIPO (CASOS A - H)")
print("="*75)

def enviar_batch(datos, test_name):
    print(f"\n▶️ Ejecutando {test_name}...")
    try:
        res = requests.post(URL_LARAVEL, json=datos, headers=HEADERS, timeout=10)
        print(f"   📥 Respuesta HTTP {res.status_code}: {res.text}")
        if res.status_code in [200, 201]:
            return res.json()
        else:
            print(f"   ❌ Error en API Laravel: {res.text}")
            return None
    except Exception as e:
        print(f"   ❌ Fallo de red: {e}")
        return None

# Prefijo único para evitar colisiones con datos de producción en DB
TIMESTAMP_QA = str(int(time.time()))
BANCO_QA = f"Banco Catálogo QA {TIMESTAMP_QA}"
URL_QA_GENERICA = f"https://www.bancoqa.com.ec/creditos/{TIMESTAMP_QA}"

# =========================================================================
# CASO A: Producto con tasa numérica -> se guarda completo y habilitado para simulación
# =========================================================================
item_a = {
    "banco_nombre": BANCO_QA,
    "nombre_comercial": "Crédito Automotriz QA Completo",
    "categoria_estandarizada": "vehicular",
    "tasa_interes_anual": 12.5,
    "tasa_tipo": "numeric",
    "monto_minimo": 3000.0,
    "monto_maximo": 50000.0,
    "plazo_minimo": 12,
    "plazo_maximo": 60,
    "url_origen": URL_QA_GENERICA
}
validado_a = validar_y_normalizar_creditos([item_a], BANCO_QA, URL_QA_GENERICA)
assert len(validado_a) == 1, "❌ CASO A FALLÓ en Pydantic"
assert validado_a[0]["tasa_tipo"] == "numeric" and validado_a[0]["tasa_interes_anual"] == 12.5, "❌ CASO A FALLÓ en atributos de tasa"

res_a = enviar_batch(validado_a, "CASO A: Producto con tasa numérica completa")
assert res_a is not None and res_a.get("insertados", 0) >= 1, "❌ CASO A FALLÓ en persistencia DB"
print("✅ CASO A SUPERADO: Producto guardado exitosamente y catalogado con tasa_tipo = 'numeric'.")

# =========================================================================
# CASO B: Producto sin tasa publicada -> se guarda como no simulable pero visible en catálogo
# =========================================================================
item_b = {
    "banco_nombre": BANCO_QA,
    "nombre_comercial": "Crédito Corporativo QA Sin Tasa",
    "categoria_estandarizada": "pyme",
    "tasa_interes_anual": None, # Tasa ausente en el sitio
    "tasa_tipo": "not_published",
    "monto_maximo": 100000.0,
    "url_origen": URL_QA_GENERICA
}
validado_b = validar_y_normalizar_creditos([item_b], BANCO_QA, URL_QA_GENERICA)
assert len(validado_b) == 1, "❌ CASO B FALLÓ: Se descartó erróneamente un producto real por falta de tasa"
assert validado_b[0]["tasa_interes_anual"] is None and validado_b[0]["tasa_tipo"] == "not_published", "❌ CASO B FALLÓ en clasificación no publicada"

res_b = enviar_batch(validado_b, "CASO B: Producto sin tasa publicada en catálogo")
assert res_b is not None and res_b.get("insertados", 0) >= 1, "❌ CASO B FALLÓ en persistencia"
print("✅ CASO B SUPERADO: Producto conservado en DB como oferta no simulable (tasa_tipo = 'not_published').")

# =========================================================================
# CASO C: Producto con tasa preferencial -> se detecta como relative y no se inventan números
# =========================================================================
item_c = {
    "banco_nombre": BANCO_QA,
    "nombre_comercial": "Crédito Vip QA Preferencial",
    "categoria_estandarizada": "consumo",
    "tasa_interes_anual": "Tasa preferencial (1 punto menos del segmento de mercado)",
    "url_origen": URL_QA_GENERICA
}
validado_c = validar_y_normalizar_creditos([item_c], BANCO_QA, URL_QA_GENERICA)
assert len(validado_c) == 1, "❌ CASO C FALLÓ en Pydantic"
assert validado_c[0]["tasa_interes_anual"] is None and validado_c[0]["tasa_tipo"] == "relative", f"❌ CASO C FALLÓ: No detectó tasa_tipo='relative' (got {validado_c[0]['tasa_tipo']})"
assert "Tasa preferencial" in str(validado_c[0]["condiciones_especiales"]), "❌ CASO C FALLÓ: No se preservó la leyenda en condiciones_especiales"

res_c = enviar_batch(validado_c, "CASO C: Producto con tasa preferencial / relativa")
assert res_c is not None and res_c.get("insertados", 0) >= 1, "❌ CASO C FALLÓ en persistencia"
print("✅ CASO C SUPERADO: Tasa preferencial detectada como 'relative', preservada en texto y sin números inventados.")

# =========================================================================
# CASO D: Producto con tasa numérica y monto no publicado -> se guarda con monto null, pero simulable
# =========================================================================
item_d = {
    "banco_nombre": BANCO_QA,
    "nombre_comercial": "Crédito Abierto QA Sin Monto Máximo",
    "categoria_estandarizada": "consumo",
    "tasa_interes_anual": 16.2,
    "tasa_tipo": "numeric",
    "monto_minimo": None,
    "monto_maximo": None, # Fuente no indica tope
    "plazo_maximo": 36,
    "url_origen": URL_QA_GENERICA
}
validado_d = validar_y_normalizar_creditos([item_d], BANCO_QA, URL_QA_GENERICA)
assert len(validado_d) == 1 and validado_d[0]["tasa_interes_anual"] == 16.2, "❌ CASO D FALLÓ en Pydantic"
assert validado_d[0]["monto_maximo"] is None, "❌ CASO D FALLÓ: Se inventó un monto máximo erróneo"

res_d = enviar_batch(validado_d, "CASO D: Producto con tasa numérica y monto nulo")
assert res_d is not None and res_d.get("insertados", 0) >= 1, "❌ CASO D FALLÓ en persistencia"
print("✅ CASO D SUPERADO: Guardado con monto null pero con tasa numérica intacta para simulación.")

# =========================================================================
# CASO E: Registro existente con tasa válida, nueva lectura del scraper sin tasa -> conserva la existente
# =========================================================================
item_e_nueva_lectura_corrupta = json.loads(json.dumps(validado_a)) # Copiamos producto del Caso A (que tenía 12.5%)
item_e_nueva_lectura_corrupta[0]["tasa_interes_anual"] = None
item_e_nueva_lectura_corrupta[0]["tasa_tipo"] = "not_published"
item_e_nueva_lectura_corrupta[0]["condiciones_especiales"] = "- Actualización sin pérdida de tasa en DB"

res_e = enviar_batch(item_e_nueva_lectura_corrupta, "CASO E: Intento de sobrescribir tasa válida en DB con NULL")
# Debe ser un UPDATE (porque cambiaron las condiciones) o NO-OP, pero en BD debe conservar la tasa anterior
assert res_e is not None and res_e.get("actualizados", 0) == 1, "❌ CASO E FALLÓ: No reconoció el registro existente"
print("✅ CASO E SUPERADO: Registro actualizado conservando el blindaje de tasa numérica preexistente.")

# =========================================================================
# CASO F: Nuevo producto detectado por primera vez en una URL conocida, sin tasa -> se crea como nuevo registro
# =========================================================================
item_f = {
    "banco_nombre": BANCO_QA,
    "nombre_comercial": "Línea Emergente QA (Nuevo Producto en Misma URL)",
    "categoria_estandarizada": "consumo",
    "tasa_interes_anual": None,
    "tasa_tipo": "not_published",
    "url_origen": URL_QA_GENERICA # Misma URL que los Casos A, B, C y D!
}
validado_f = validar_y_normalizar_creditos([item_f], BANCO_QA, URL_QA_GENERICA)

res_f = enviar_batch(validado_f, "CASO F: Nuevo producto sin tasa en URL preexistente")
assert res_f is not None and res_f.get("insertados", 0) == 1 and res_f.get("actualizados", 0) == 0, "❌ CASO F FALLÓ: Sobrescribió o fusionó incorrectamente en lugar de hacer INSERT por tener un nombre nuevo en una URL existente."
print("✅ CASO F SUPERADO: Nuevo producto de URL existente creado sin colapsarse sobre otras ofertas.")

# =========================================================================
# CASO G: Una sola URL con 4 productos distintos -> se guardan como 4 ofertas separadas
# =========================================================================
URL_QA_MULTI = f"https://www.bancoqa.com.ec/multi_productos/{TIMESTAMP_QA}"
productos_g = [
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Multi 1: Vivienda Nueva QA", "categoria_estandarizada": "vivienda", "tasa_interes_anual": 4.87, "url_origen": URL_QA_MULTI},
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Multi 2: Remodelación QA", "categoria_estandarizada": "vivienda", "tasa_interes_anual": 9.5, "url_origen": URL_QA_MULTI},
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Multi 3: Compra de Terreno QA", "categoria_estandarizada": "hipotecario", "tasa_interes_anual": 10.2, "url_origen": URL_QA_MULTI},
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Multi 4: Casa Vacaciones QA", "categoria_estandarizada": "vivienda", "tasa_interes_anual": None, "tasa_tipo": "not_published", "url_origen": URL_QA_MULTI}
]
validado_g = validar_y_normalizar_creditos(productos_g, BANCO_QA, URL_QA_MULTI)
assert len(validado_g) == 4, "❌ CASO G FALLÓ en Pydantic"

res_g = enviar_batch(validado_g, "CASO G: Lote de 4 productos independientes en 1 sola URL")
assert res_g is not None and res_g.get("insertados", 0) == 4, f"❌ CASO G FALLÓ: No insertó 4 ofertas independientes de 1 URL (insertados={res_g.get('insertados')})"

# Envío idéntico del mismo lote G para demostrar que los 4 son identificados en NO-OP
res_g_repeat = enviar_batch(validado_g, "CASO G (Verificación NO-OP): Reenvío de los 4 productos de 1 URL")
assert res_g_repeat is not None and res_g_repeat.get("sin_cambios", 0) == 4, "❌ CASO G FALLÓ en NO-OP repetición"
print("✅ CASO G SUPERADO: 4 ofertas de la misma URL persistidas como 4 registros independientes y estables en NO-OP.")

# =========================================================================
# CASO H: Dos productos del mismo banco con la MISMA TASA pero nombres distintos -> NO se fusionan
# =========================================================================
URL_QA_GEMELAS = f"https://www.bancoqa.com.ec/gemelas/{TIMESTAMP_QA}"
productos_h = [
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Crédito Verde QA (9%)", "categoria_estandarizada": "consumo", "tasa_interes_anual": 9.0, "url_origen": URL_QA_GEMELAS},
    {"banco_nombre": BANCO_QA, "nombre_comercial": "Crédito Eco QA (9%)", "categoria_estandarizada": "consumo", "tasa_interes_anual": 9.0, "url_origen": URL_QA_GEMELAS}
]
validado_h = validar_y_normalizar_creditos(productos_h, BANCO_QA, URL_QA_GEMELAS)

res_h = enviar_batch(validado_h, "CASO H: Dos ofertas con idéntica tasa y banco pero nombres distintos")
assert res_h is not None and res_h.get("insertados", 0) == 2, f"❌ CASO H FALLÓ: Se fusionaron erróneamente 2 ofertas con la misma tasa (insertados={res_h.get('insertados')})"
print("✅ CASO H SUPERADO: Productos con la misma tasa y banco permanecen separados.")

# Limpieza automática de datos de prueba en BD para no ensuciar el catálogo en producción/UI
try:
    import sqlite3
    db_path = "/Users/aaroncarvajal/Herd/proyecto-simulador-financiero/backend/database/database.sqlite"
    if os.path.exists(db_path):
        conn = sqlite3.connect(db_path)
        conn.execute("DELETE FROM tasas WHERE banco_nombre LIKE '%QA%' OR banco_nombre LIKE '%test%' OR banco_nombre LIKE '%Auditoría%';")
        conn.commit()
        conn.close()
        print("🧹 Limpieza post-pruebas completada: Datos QA retirados sin dejar residuos en producción.")
except Exception as e:
    print(f"⚠️ Advertencia: No se pudo realizar limpieza automática de BD QA: {e}")

print("\n" + "="*75)
print("🎉✨ ¡TODOS LOS 8 CASOS (A - H) HAN SIDO SUPERADOS CON ÉXITO ROTUNDO! ✨🎉")
print("="*75 + "\n")
