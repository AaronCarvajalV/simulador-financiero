import re

with open('scraper_tarifarios_pdf.py', 'r') as f:
    content = f.read()

# Replace imports
imports = """import os
import json
import time
import requests
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import pdfplumber
from dotenv import load_dotenv
from groq import Groq
"""
content = re.sub(r'import os.*?from google.genai import types\n', imports, content, flags=re.DOTALL)

# Replace GEMINI initialization with GROQ
init_groq = """
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
API_AUTH_TOKEN = os.getenv("API_AUTH_TOKEN")
URL_LARAVEL = os.getenv("LARAVEL_API_URL", "http://simulador-bancario.test/api/tasas/batch")

try:
    cliente_groq = Groq(api_key=GROQ_API_KEY)
except Exception as e:
    print(f"❌ Error al inicializar Groq: {e}")
"""
content = re.sub(r'GEMINI_API_KEY.*?print\(f"❌ Error al inicializar Gemini: \{e\}"\)\n', init_groq, content, flags=re.DOTALL)

# Replace generate_content logic
# We need to find the try-except block of Gemini and replace it with Groq.
# We will use llama-3.3-70b-versatile since it supports JSON mode and large context.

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
                break
"""

content = re.sub(r'    intentos = 3\n    for intento in range\(intentos\):.*?print\(f"❌ Error en API Gemini.*?break', groq_logic.strip(), content, flags=re.DOTALL)

with open('scraper_tarifarios_pdf.py', 'w') as f:
    f.write(content)

print("Scraper PDF migrado a Groq exitosamente.")
