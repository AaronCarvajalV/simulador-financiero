# REGLAS MAESTRAS DEL PROYECTO — ETL FINANCIERO

## Baseline de Producción y Protocolo Obligatorio para Futuras Modificaciones

Estas reglas son de cumplimiento obligatorio para cualquier modificación, extensión, refactorización o incorporación de nuevos bancos al proyecto.

El objetivo principal es preservar la confiabilidad actual del sistema ETL financiero y evitar que futuras modificaciones vuelvan a introducir duplicados, sobreextracción, pérdida de tasas, contaminación entre productos o acumulación histórica de registros.

---

# 1. ESTADO BASELINE — NO ALTERAR

El sistema actual se considera una versión estable y certificada.

Estado de referencia:

* Bancos activos: 2
  * Banco Pichincha
  * Banco del Pacífico
* Ofertas activas: 38
  * Banco Pichincha: 26
  * Banco del Pacífico: 12
* Duplicados activos detectados: 0
* Idempotencia: certificada
* Protección contra degradación de tasas: certificada
* Soft-delete mediante `active`: certificado
* Reactivación de ofertas: certificada
* Sincronización por lote: certificada
* Identidad estable de ofertas: certificada

Este estado constituye el **BASELINE OFICIAL**.

Ninguna modificación futura puede alterar el comportamiento certificado del sistema para los bancos existentes.

---

# 2. REGLA ABSOLUTA: EL SCRAPER DE EXTRACCIÓN ESTÁ CONGELADO

NO modificar salvo autorización explícita:

* `llm_extractor.py`
* prompts utilizados para extracción
* reglas de interpretación de páginas
* reglas de limpieza
* clasificación `PRODUCT_PAGE / CATALOG_PAGE`
* modelos Pydantic utilizados para validar la extracción
* normalización de datos
* lógica de identificación de tasas
* filtros contra banners, FAQs, recomendaciones o contenido periférico
* lógica de extracción de información financiera

Agregar nuevos bancos **NO** debe utilizarse como justificación para modificar la lógica de extracción existente.

Si un problema aparece exclusivamente con un banco nuevo, primero debe determinarse si puede resolverse mediante configuración, URLs, parámetros o reglas específicas de integración sin modificar el comportamiento global del scraper.

---

# 3. IDENTIDAD DE OFERTAS

La identidad de una oferta depende del tipo de página.

## PRODUCT_PAGE

Para una página dedicada a un único producto:
```text
IDENTIDAD = banco + url_origen
```
El `nombre_comercial` NO constituye la identidad primaria.

Si el LLM cambia:
```text
"Crédito de Línea Abierta"
```
por:
```text
"Préstamo Línea Abierta"
```
debe actualizarse la misma entidad.
Está prohibido crear una segunda oferta únicamente porque cambió el nombre.

---

## CATALOG_PAGE

Para una página que legítimamente contiene múltiples productos:
```text
IDENTIDAD = banco + url_origen + nombre_comercial
```
Una `CATALOG_PAGE` puede producir múltiples ofertas legítimas.

NO imponer:
```text
1 URL = 1 oferta
```
Una única URL puede contener:
```text
1 URL
 ├── Producto A
 ├── Producto B
 ├── Producto C
 └── Producto D
```
siempre que existan como ofertas comerciales independientes en la fuente.

---

# 4. REGLA CRÍTICA SOBRE TASAS

Las tasas son datos financieros utilizados posteriormente por el motor de amortización.
Por lo tanto, una tasa numérica válida tiene prioridad absoluta sobre estados no numéricos.

Nunca permitir:
```text
numeric → NULL
numeric → not_published
numeric → unknown
```
Ejemplo:
Si la base de datos contiene:
```text
tasa_interes_anual = 13.0
tasa_tipo = numeric
```
y una nueva ejecución devuelve:
```text
tasa_interes_anual = null
tasa_tipo = not_published
```
NO sobrescribir el valor existente.
Debe conservarse:
```text
13.0
numeric
```
El sistema nunca debe destruir información financiera válida debido a una extracción incompleta posterior.

---

# 5. TASAS CONFLICTIVAS

Nunca resolver automáticamente un conflicto financiero mediante una suposición.

Si dos fuentes aparentemente pertenecientes al mismo producto indican:
```text
13.0%
```
y:
```text
7.5%
```
NO elegir arbitrariamente una.

Primero determinar:
1. si realmente hablan del mismo producto;
2. si una pertenece a un banner;
3. si una corresponde a una recomendación;
4. si una corresponde a otra modalidad;
5. si una es una tasa preferencial;
6. si existe diferencia entre tasa publicada y tasa referencial.

Si no puede determinarse de forma segura, conservar la información y reportar el conflicto.

---

# 6. NO CONFUNDIR ATRIBUTOS CON PRODUCTOS

Los siguientes elementos NO deben convertirse automáticamente en ofertas independientes:
* requisitos;
* garantías;
* beneficios;
* slogans;
* características;
* condiciones;
* promociones;
* porcentajes aislados;
* montos aislados;
* plazos aislados;
* preguntas frecuentes;
* explicaciones educativas;
* banners;
* recomendaciones;
* productos relacionados;
* navegación secundaria.

Ejemplo:
```text
"Puedes financiar hasta $250.000"
```
no constituye por sí mismo un producto. Igualmente:
```text
"Requisitos para solicitar"
```
no constituye una oferta crediticia.

---

# 7. AISLAMIENTO DE PRODUCT_PAGE

Una `PRODUCT_PAGE` representa principalmente el producto de esa URL.

Contenido periférico como:
```text
Te puede interesar...
También puedes...
Conoce nuestro crédito...
Crédito recomendado...
```
no debe contaminar la oferta principal.

Ejemplo:
Página:
```text
Préstamo Línea Abierta
Tasa: 13%
```
y posteriormente:
```text
Te puede interesar:
Crédito Hipotecario
Tasa: 7.5%
```
El 7.5% NO pertenece al producto Línea Abierta. Debe ignorarse como información financiera de la oferta principal.

---

# 8. PRODUCTOS SIMILARES NO SON NECESARIAMENTE DUPLICADOS

NO fusionar ofertas únicamente porque compartan:
* misma tasa;
* mismo monto;
* mismo plazo;
* mismos requisitos;
* misma categoría;
* mismo banco.

Ejemplo:
```text
Crédito para vivienda
Crédito para construcción
Crédito para terreno
Crédito para remodelación
```
pueden compartir una tasa y seguir siendo productos completamente distintos. La finalidad comercial y las condiciones de acceso son determinantes.

---

# 9. ACTIVE / CICLO DE VIDA

Las ofertas no deben eliminarse físicamente durante la sincronización normal.

Si una oferta previamente existente deja de aparecer:
```text
active = false
```
No realizar DELETE destructivo.

Si vuelve a aparecer:
```text
active = true
```
Debe reutilizarse la entidad existente. Nunca crear:
```text
Producto A
Producto A #2
```
por la reaparición de una oferta.

---

# 10. IDEMPOTENCIA

Una ejecución repetida con exactamente los mismos datos debe producir:
```text
INSERT = 0
```
y:
```text
UPDATE / NO-OP
```
sin incrementar artificialmente el catálogo. El sistema debe poder ejecutarse 1 vez, 10 veces o 100 veces sin generar duplicados por repetición.

---

# 11. SINCRONIZACIÓN DE BANCOS

Cuando se agregue un nuevo banco:
1. No modificar la lógica global del scraper.
2. Añadir únicamente su configuración.
3. Añadir sus URLs válidas.
4. Ejecutar el scraper únicamente para ese banco.
5. Revisar los resultados.
6. Verificar que las ofertas sean comercialmente legítimas.
7. Verificar tasas y `tasa_tipo`.
8. Verificar que no existan duplicados.
9. Ejecutar una segunda vez.
10. Confirmar idempotencia.
11. Confirmar que el banco anterior no haya cambiado inesperadamente.
12. Solo después considerar el banco incorporado como estable.

---

# 12. INCORPORACIÓN INCREMENTAL

NO incorporar múltiples bancos nuevos simultáneamente durante la primera etapa.

Procedimiento obligatorio:
```text
Banco nuevo ➔ Configuración ➔ Scraping ➔ Auditoría ➔ Corrección únicamente si es necesaria ➔ Segunda ejecución ➔ Prueba de idempotencia ➔ Certificación ➔ Siguiente banco
```
Esto permite identificar inmediatamente el origen de cualquier anomalía.

---

# 13. BASE DE DATOS

La base de datos debe considerarse como un sistema con ciclo de vida.
No asumir que `cantidad de filas = cantidad de ofertas actuales`. Las filas `active = false` representan historial y no deben aparecer en el catálogo público. La consulta pública debe utilizar `where('active', true)`.

---

# 14. CACHE

`.cache_db.json` debe mantenerse sincronizado con las URLs actualmente configuradas.
No reutilizar automáticamente URLs históricas eliminadas de la configuración. Si se elimina una URL de configuración, verificar que su estado de caché no vuelva a introducir datos históricos en el pipeline.

---

# 15. REGLA DE NO REGRESIÓN

Antes de aprobar cualquier modificación, verificar como mínimo los siguientes invariantes:
* **Invariante 1:** Repetir una ejecución no aumenta las ofertas.
* **Invariante 2:** Cambiar el nombre de una `PRODUCT_PAGE` no crea otra entidad.
* **Invariante 3:** Un `NULL` no destruye una tasa numérica válida.
* **Invariante 4:** Una oferta desaparecida pasa a `active = false`.
* **Invariante 5:** Una oferta reaparecida vuelve a `active = true`.
* **Invariante 6:** Una `CATALOG_PAGE` puede contener múltiples productos legítimos.
* **Invariante 7:** Una `PRODUCT_PAGE` no incorpora banners, FAQs o recomendaciones como productos.
* **Invariante 8:** El scraper existente conserva exactamente su comportamiento.
* **Invariante 9:** Agregar un banco nuevo no modifica ni contamina los bancos existentes.
* **Invariante 10:** El frontend solo expone ofertas `active = true`.

---

# 16. PROTOCOLO ANTE CUALQUIER PROBLEMA

Si aparece una anomalía: **NO CORREGIR AUTOMÁTICAMENTE**.
Primero determinar: ¿El problema está en la fuente? ¿En la configuración? ¿Es una oferta legítimamente múltiple? ¿Es un registro histórico? ¿Es un problema de persistencia, identidad o caché? Solo modificar la lógica global de extracción si existe evidencia clara de que el problema no puede resolverse en otra capa y existe autorización explícita.

---

# 17. REGLA DE CONSERVACIÓN

Ante la duda: **CONSERVAR**.
No eliminar ni fusionar una oferta simplemente porque parezca similar. La eliminación o consolidación requiere evidencia suficiente de que institución, finalidad, oferta comercial e identidad son realmente equivalentes.

---

# 18. OBJETIVO DEL SISTEMA

El objetivo NO es minimizar el número de registros. El objetivo es:
> **Obtener todas las ofertas comerciales legítimas disponibles en las fuentes configuradas, evitar duplicaciones, conservar información financiera válida y proporcionar al motor de amortización datos confiables y matemáticamente utilizables.**

Por lo tanto:
```text
MENOS REGISTROS ≠ MEJOR SISTEMA
MÁS REGISTROS ≠ ERROR
```
siempre que representen ofertas comerciales legítimas e independientes.

---

# 19. RESTRICCIÓN PARA FUTUROS AGENTES

Antes de modificar cualquier archivo, el agente debe:
1. Inspeccionar la arquitectura actual.
2. Identificar qué capa requiere realmente el cambio.
3. Evitar modificar capas congeladas.
4. Explicar qué archivos pretende modificar.
5. Verificar que el cambio no rompe las invariantes.
6. Ejecutar pruebas antes y después.
7. Reportar INSERT, UPDATE, NO-OP y cambios de `active`.
8. Reportar cualquier anomalía encontrada.
9. No ejecutar DELETE destructivos sin autorización explícita.
10. No alterar la lógica financiera ni las reglas de extracción para resolver problemas que pertenezcan a otra capa.

---

# 20. PROCEDIMIENTO PARA AGREGAR UN NUEVO BANCO

Cuando se solicite incorporar un banco nuevo, ejecutar exclusivamente este flujo:
1. Inspeccionar configuración actual.
2. Añadir el nuevo banco.
3. Añadir únicamente URLs oficiales relevantes.
4. No modificar scraper ni prompts.
5. Ejecutar extracción del nuevo banco.
6. Auditar todas las ofertas obtenidas.
7. Identificar posibles duplicados.
8. Identificar posibles atributos mal interpretados como productos.
9. Verificar tasas y `tasa_tipo`.
10. Verificar `PRODUCT_PAGE` vs `CATALOG_PAGE`.
11. Persistir.
12. Ejecutar nuevamente el mismo banco.
13. Confirmar `INSERT = 0` en la segunda ejecución.
14. Confirmar que los bancos existentes permanezcan invariantes.
15. Confirmar que el frontend solo muestre `active = true`.
16. Emitir informe de incorporación.
17. Solo después continuar con el siguiente banco.

---

# ESTADO FINAL ESPERADO

La arquitectura debe conservar permanentemente esta separación:

```text
FUENTES
    ↓
SCRAPER CONGELADO
    ↓
DATOS EXTRAÍDOS
    ↓
VALIDACIÓN
    ↓
IDENTIDAD ESTABLE
    ↓
PERSISTENCIA
    ↓
CICLO DE VIDA ACTIVE
    ↓
CATÁLOGO ACTIVO
    ↓
SIMULADOR
    ↓
AMORTIZACIÓN
```

La extracción determina qué encontró la fuente. La persistencia determina si esa oferta ya existe. El ciclo de vida determina si está vigente. El motor financiero utiliza únicamente datos válidos. Ninguna capa debe asumir responsabilidades que pertenecen a otra.

## REGLA MAESTRA

Ante cualquier modificación futura:
> **Preservar primero. Cambiar después.**
> **No modificar una capa estable para resolver un problema que pertenece a otra capa.**
> **No sacrificar la exactitud financiera por reducir el número de registros.**
> **No introducir cambios globales para solucionar un caso particular de un banco nuevo.**

Estas reglas constituyen el contrato de estabilidad del ETL y deben respetarse en todas las futuras incorporaciones, refactorizaciones y mejoras del proyecto.
