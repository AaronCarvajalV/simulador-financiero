import re

with open('scraper_tarifarios_pdf.py', 'r') as f:
    content = f.read()

groq_logic = """
    intentos = 3
    for intento in range(intentos):
        try:
            print(f"🧠 Enviando {len(texto_pdf)} caracteres a Groq (Llama-3.3-70b)...")
            respuesta = cliente_groq.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": prompt_sistema},
                    {"role": "user", "content": prompt_usuario}
                ],
                temperature=0.1,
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
"""

content = re.sub(r'    intentos = 3.*?return None', groq_logic.strip(), content, flags=re.DOTALL)

with open('scraper_tarifarios_pdf.py', 'w') as f:
    f.write(content)

print("Groq implementado.")
