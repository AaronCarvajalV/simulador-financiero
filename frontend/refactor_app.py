import re

def map_to_dark(classes_str):
    classes = classes_str.split()
    dark_classes = []
    for c in classes:
        if c == 'bg-white':
            dark_classes.append('dark:bg-slate-900')
        elif c == 'bg-gray-50':
            dark_classes.append('dark:bg-slate-950')
        elif c == 'bg-gray-100':
            dark_classes.append('dark:bg-slate-800')
        elif c == 'bg-gray-200':
            dark_classes.append('dark:bg-slate-700')
        elif c == 'text-gray-900':
            dark_classes.append('dark:text-slate-100')
        elif c == 'text-gray-800':
            dark_classes.append('dark:text-slate-200')
        elif c == 'text-gray-700':
            dark_classes.append('dark:text-slate-300')
        elif c == 'text-gray-600':
            dark_classes.append('dark:text-slate-400')
        elif c == 'text-gray-500':
            dark_classes.append('dark:text-slate-500')
        elif c == 'border-gray-100' or c == 'border-gray-200':
            dark_classes.append('dark:border-slate-800')
        elif c == 'shadow-xl':
            dark_classes.append('dark:shadow-xl dark:shadow-slate-900/50')
        elif c == 'bg-emerald-50':
            dark_classes.append('dark:bg-emerald-900/30')
        elif c == 'divide-gray-100':
            dark_classes.append('dark:divide-slate-800')
        elif c == 'text-blue-600':
            dark_classes.append('dark:text-blue-400')
        elif c == 'text-emerald-600':
            dark_classes.append('dark:text-emerald-400')
        else:
            dark_classes.append(f'dark:{c}')
    return ' '.join(dark_classes)

def replacer(match):
    light_classes = match.group(2).strip()
    dark_original = match.group(1).strip()
    
    # Clean up any newlines and extra spaces from multiline matches
    light_classes = ' '.join(light_classes.split())
    dark_original = ' '.join(dark_original.split())
    
    dark_mapped = map_to_dark(dark_original)
    
    # Return the combined string without the ${} wrapper, as we are replacing the whole ${temaOscuro ? '...' : '...'}
    return f"{light_classes} {dark_mapped}"

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Remove the temaOscuro state declaration
content = re.sub(r'const \[temaOscuro, setTemaOscuro\] = useState\(true\);\s*', '', content)

# Remove the theme toggle button (button at the end of the file)
# The button is: <button onClick={() => setTemaOscuro(!temaOscuro)} ... </button>
content = re.sub(r'\{/\* Botón de cambio de tema \*/\}.*?</button>', '', content, flags=re.DOTALL)

# Replace the ternaries inside ${}
# The regex matches ${temaOscuro ? 'A' : 'B'} including multiline
pattern = r'\$\{\s*temaOscuro\s*\?\s*\'(.*?)\'\s*:\s*\'(.*?)\'\s*\}'
content = re.sub(pattern, replacer, content, flags=re.DOTALL)

# There might be some ternaries that are NOT wrapped in ${} but just bare in JSX?
# E.g. className={temaOscuro ? 'A' : 'B'}
pattern_bare = r'temaOscuro\s*\?\s*\'(.*?)\'\s*:\s*\'(.*?)\''
def replacer_bare(match):
    light_classes = match.group(2).strip()
    dark_original = match.group(1).strip()
    light_classes = ' '.join(light_classes.split())
    dark_original = ' '.join(dark_original.split())
    dark_mapped = map_to_dark(dark_original)
    return f"'{light_classes} {dark_mapped}'"
content = re.sub(pattern_bare, replacer_bare, content, flags=re.DOTALL)

# Remove any remaining 'temaOscuro' literal if it's used as a boolean prop (e.g. {temaOscuro && ...} or {!temaOscuro && ...})
# Wait, if there is {temaOscuro && ( ... )}, it means "if dark mode, show this".
# What if it's {!temaOscuro && ( ... )}?
# Let's just remove the condition to always render it? No, if it was specific to light/dark, we should keep it but use CSS classes instead!
# E.g., `className="hidden dark:block"`
# Let's find them manually later if needed. For now, let's just write to a temporary file.

with open('src/App_refactored.jsx', 'w') as f:
    f.write(content)

print("Refactored App.jsx written to src/App_refactored.jsx")
