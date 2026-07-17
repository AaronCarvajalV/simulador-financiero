import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Import the new component at the top
if 'ParticleBurstBackground' not in content:
    content = content.replace("import { useState, useEffect, useMemo, useCallback, memo } from 'react';", 
                              "import { useState, useEffect, useMemo, useCallback, memo } from 'react';\nimport ParticleBurstBackground from './components/ParticleBurstBackground';")

# 1. Main Root Container
content = content.replace('min-h-screen font-sans relative overflow-hidden transition-colors duration-500 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50', 
                          'min-h-screen font-sans relative overflow-hidden transition-colors duration-500 bg-transparent text-black dark:text-white')

# Insert the component in the main div, right after {/* Contenido principal */}
# We need to pass isDarkMode boolean to it. We have `temaOscuro` in state.
if '<ParticleBurstBackground isDarkMode={temaOscuro} />' not in content:
    content = content.replace('{/* Contenido principal */}', 
                              '{/* Contenido principal */}\n      <ParticleBurstBackground isDarkMode={temaOscuro} />')

# 2. Typography
content = content.replace('text-4xl md:text-5xl font-extrabold mb-6 text-slate-900 tracking-tight dark:text-white', 
                          'text-5xl md:text-7xl font-medium mb-6 text-black tracking-tighter dark:text-white text-center')
content = content.replace('text-xl text-slate-600 max-w-2xl mx-auto dark:text-slate-400', 
                          'text-xl text-gray-500 max-w-2xl mx-auto dark:text-gray-400 font-normal tracking-tight')

# 3. NavBar
content = content.replace('border-b transition-colors duration-500 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-lg dark:bg-black/20 dark:border-white/10', 
                          'transition-colors duration-500 bg-transparent')
content = content.replace('bg-slate-900 dark:bg-gradient-to-br dark:from-emerald-400 dark:to-emerald-600', 
                          'bg-black dark:bg-white text-white dark:text-black') # Logo S

# 4. Buttons (Pill shape and Antigravity styling)
content = content.replace('rounded-xl', 'rounded-full')
content = content.replace('rounded-2xl', 'rounded-[2rem]') # Large cards

# Replace specific button classes
# Primary button
content = content.replace('bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500 dark:hover:bg-emerald-600 transition-colors', 
                          'bg-black hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-200 dark:text-black transition-all')
# Secondary / Download button
content = content.replace('bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors', 
                          'bg-black hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-200 dark:text-black transition-all shadow-xl')

# 5. Cards and Forms Floating effect
content = re.sub(r'bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-slate-700', 
                 'bg-white border-none shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] transition-shadow dark:bg-[#111] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)]', content)

content = re.sub(r'bg-white border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800', 
                 'bg-white border-none shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] dark:bg-[#111] dark:shadow-none', content)

# 6. Make all "slate" classes neutral gray to match the minimalist style
content = content.replace('slate-', 'gray-')

# 7. Inputs
content = re.sub(r'bg-white border-2 border-slate-200', 'bg-gray-50 border border-gray-100 focus:bg-white dark:bg-[#1a1a1a] dark:border-[#333]', content)

with open('src/App.jsx', 'w') as f:
    f.write(content)

print("Antigravity Refactoring completed")
