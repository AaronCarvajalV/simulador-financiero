import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# 1. Main background
content = content.replace(
    'bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 text-gray-900 dark:bg-[#061a0f] dark:text-white',
    'bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50'
)

# 2. Remove blobs
# Blobs are between {/* Fondo modo oscuro */} and {/* Contenido principal */}
blob_pattern = r'\{\/\* Fondo modo oscuro \*\/}.*?\{\/\* Contenido principal \*\/\}'
content = re.sub(blob_pattern, '{/* Contenido principal */}', content, flags=re.DOTALL)

# 3. Gradients on text
content = content.replace('bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent', 'text-slate-900 tracking-tight')
content = content.replace('bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent', 'text-emerald-600 tracking-tight')
content = content.replace('bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent', 'text-blue-600 tracking-tight')
content = content.replace('bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent', 'text-emerald-600 tracking-tight')
content = content.replace('bg-gradient-to-r from-emerald-400 to-blue-400', 'text-emerald-500')

# 4. Glassmorphism panels
# Search for: bg-white/70 backdrop-blur-xl border border-white/50 shadow-lg hover:shadow-2xl dark:bg-slate-900/80 dark:border-slate-800 dark:shadow-emerald-900/20
content = content.replace(
    'bg-white/70 backdrop-blur-xl border border-white/50 shadow-lg hover:shadow-2xl dark:bg-slate-900/80 dark:border-slate-800 dark:shadow-emerald-900/20',
    'bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-slate-700'
)
# And similar patterns in other divs
content = content.replace(
    'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl shadow-emerald-200/20 dark:bg-slate-900/80 dark:border-slate-800 dark:shadow-emerald-900/20',
    'bg-white border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800'
)
content = content.replace(
    'bg-white/70 backdrop-blur-xl border border-white/50 shadow-xl dark:bg-slate-900/80 dark:border-slate-800 dark:shadow-xl dark:shadow-slate-900/50',
    'bg-white border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800'
)

# 5. Buttons
content = content.replace(
    'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-emerald-500/50 dark:shadow-emerald-900/50',
    'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-600 transition-colors'
)
content = content.replace(
    'bg-gradient-to-r from-emerald-500 to-blue-500 hover:from-emerald-600 hover:to-blue-600 text-white shadow-lg shadow-emerald-500/30 dark:bg-emerald-600 dark:hover:bg-emerald-700',
    'bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors'
)

# 6. TarjetaBanco 3D hover
# The transform style is: transform: isHovered ? 'perspective(1000px) rotateX(2deg) rotateY(-2deg) translateY(-8px)' : 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)',
# Let's just remove the style block from TarjetaBanco.
tarjeta_style = r'style=\{\{\s*animationDelay:.*?transition:.*?\}\}'
content = re.sub(tarjeta_style, 'style={{ animationDelay: `${index * 100}ms` }}', content, flags=re.DOTALL)
# And the absolute inset gradient border
content = re.sub(r'<div className="absolute inset-0 rounded-3xl bg-gradient-to-br.*?</div>', '', content, flags=re.DOTALL)

# 7. Rounded 3xl to 2xl
content = content.replace('rounded-3xl', 'rounded-2xl')

# 8. Minor cleanups
content = content.replace('shadow-2xl', 'shadow-sm')
content = content.replace('shadow-xl', 'shadow-sm')
content = content.replace('text-gray-900', 'text-slate-900')
content = content.replace('text-gray-800', 'text-slate-800')
content = content.replace('text-gray-700', 'text-slate-700')
content = content.replace('text-gray-600', 'text-slate-600')
content = content.replace('text-gray-500', 'text-slate-500')
content = content.replace('text-gray-400', 'text-slate-400')
content = content.replace('border-gray-200', 'border-slate-200')
content = content.replace('border-gray-100', 'border-slate-200')

with open('src/App.jsx', 'w') as f:
    f.write(content)

print("Fintech Refactoring completed")
