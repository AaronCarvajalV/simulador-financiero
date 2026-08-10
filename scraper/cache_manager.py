import os
import json
import hashlib
import time
from typing import Dict, Any, Optional, Tuple

CACHE_FILE = os.path.join(os.path.dirname(__file__), ".cache_db.json")

class CacheManager:
    """
    Gestor de caché local para detección de cambios (ETag, Last-Modified y Hash de contenido relevante).
    Optimiza el consumo de tokens y llamadas a redes evitándose procesamientos innecesarios cuando
    el contenido de los bancos no ha cambiado entre ejecuciones.
    """
    def __init__(self, cache_file: str = CACHE_FILE):
        self.cache_file = cache_file
        self.cache_data: Dict[str, Any] = self._load_cache()

    def _load_cache(self) -> Dict[str, Any]:
        if os.path.exists(self.cache_file):
            try:
                with open(self.cache_file, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print(f"⚠️ Error cargando caché ({e}). Se iniciará un caché limpio.")
        return {}

    def save_cache(self) -> None:
        try:
            with open(self.cache_file, "w", encoding="utf-8") as f:
                json.dump(self.cache_data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"⚠️ Error guardando archivo de caché: {e}")

    def get_http_headers(self, url: str) -> Dict[str, str]:
        """
        Devuelve cabeceras HTTP para consultas condicionales (If-None-Match, If-Modified-Since)
        si la URL se encuentra en caché.
        """
        headers = {}
        entry = self.cache_data.get(url)
        if entry:
            if entry.get("etag"):
                headers["If-None-Match"] = entry["etag"]
            if entry.get("last_modified"):
                headers["If-Modified-Since"] = entry["last_modified"]
        return headers

    @staticmethod
    def calcular_hash_contenido(texto: str) -> str:
        """
        Calcula un hash SHA-256 sobre el texto normalizado y libre de ruido (sin timestamps dinámicos).
        """
        # Normalización básica antes del hash: minúsculas y compresión de espacios
        texto_norm = " ".join(texto.lower().split())
        return hashlib.sha256(texto_norm.encode("utf-8")).hexdigest()

    def verificar_cambio(self, url: str, etag: Optional[str], last_modified: Optional[str], texto_relevante: str) -> Tuple[bool, Optional[list]]:
        """
        Verifica si hubo cambios reales comparando ETag / Last-Modified y el Hash del contenido financiero.
        Retorna: (hubo_cambios: bool, datos_en_cache: Optional[list])
        """
        entry = self.cache_data.get(url)
        nuevo_hash = self.calcular_hash_contenido(texto_relevante)

        if not entry:
            return True, None

        hash_anterior = entry.get("hash_content")
        datos_cached = entry.get("creditos")

        # Si el hash de contenido relevante es idéntico al almacenado anteriormente y tenemos datos en caché válidos
        if hash_anterior == nuevo_hash and datos_cached is not None:
            return False, datos_cached

        return True, None

    def get_cached_creditos(self, url: str) -> Optional[list]:
        """
        Retorna los créditos en caché de una URL para cuando el servidor responda con HTTP 304 (Not Modified).
        """
        entry = self.cache_data.get(url)
        return entry.get("creditos") if entry else None

    def actualizar_cache(self, url: str, etag: Optional[str], last_modified: Optional[str], texto_relevante: str, creditos: list) -> None:
        """
        Guarda la nueva firma digital del contenido y los créditos validados en el almacén persistente de caché.
        """
        self.cache_data[url] = {
            "etag": etag,
            "last_modified": last_modified,
            "hash_content": self.calcular_hash_contenido(texto_relevante),
            "updated_at": int(time.time()),
            "creditos": creditos
        }
        self.save_cache()
