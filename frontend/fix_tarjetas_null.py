import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# We need to find the bottom section of TarjetaBanco and replace it
# The section is:
#         <div className="flex items-end justify-between pt-2">
#           <div>
#             <div className={`text-4xl font-bold text-black tracking-tight dark:text-white`}>
#               {banco.tasa_interes_anual}%
#             </div>
#             <div className={`text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400`}>
#               Tasa Anual
#             </div>
#           </div>
#           <button 
#             onClick={() => onSelect(banco.tasa_interes_anual)}
#             className={`font-bold py-3 px-6 rounded-xl transition-all shadow-lg bg-black hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-200 dark:text-black transition-all`}
#           >
#             Simular →
#           </button>
#         </div>

# The regex approach might be tricky if the formatting changed slightly. Let's find the specific block.
pattern = r'<div className="flex items-end justify-between pt-2">.*?Simular →\s*</button>\s*</div>'

replacement = """<div className="flex items-end justify-between pt-2 mt-4">
          <div>
            <div className={`text-3xl font-bold text-black tracking-tighter dark:text-white`}>
              {banco.tasa_interes_anual ? `${banco.tasa_interes_anual}%` : 'Tasa No Disponible'}
            </div>
            <div className={`text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 mt-1`}>
              {banco.tasa_interes_anual ? 'Tasa Anual' : 'Revisar portal oficial'}
            </div>
          </div>
          {banco.tasa_interes_anual ? (
            <button 
              onClick={() => onSelect(banco.tasa_interes_anual)}
              className={`font-medium py-3 px-6 rounded-xl transition-all shadow-lg bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 transform hover:-translate-y-0.5`}
            >
              Simular →
            </button>
          ) : (
            <a 
              href={banco.url_origen || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-block font-medium py-3 px-6 rounded-xl transition-all shadow-md border border-gray-200 bg-white text-black hover:bg-gray-50 dark:border-gray-700 dark:bg-[#111] dark:text-white dark:hover:bg-[#222] transform hover:-translate-y-0.5`}
            >
              Más info ↗
            </a>
          )}
        </div>"""

if re.search(pattern, content, flags=re.DOTALL):
    content = re.sub(pattern, replacement, content, flags=re.DOTALL)
    with open('src/App.jsx', 'w') as f:
        f.write(content)
    print("Reemplazo exitoso.")
else:
    print("No se encontró el patrón exacto. Abortando reemplazo para evitar daños.")
