import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Fix the {temaOscuro && (...)} by replacing the JS conditionally with CSS hidden/block
content = content.replace('{temaOscuro && (', '<div className="hidden">')
content = content.replace('{!temaOscuro && (', '<div className="block dark:hidden">')

# But the closing `)}` need to be replaced with `</div>`.
# I will just use regex or manual replace
content = re.sub(r'\{temaOscuro\s*&&\s*\(\s*(<div.*?</div>\s*)\)\}', r'<div className="hidden">\1</div>', content, flags=re.DOTALL)
content = re.sub(r'\{\!temaOscuro\s*&&\s*\(\s*(<div.*?</div>\s*)\)\}', r'<div className="block dark:hidden">\1</div>', content, flags=re.DOTALL)

# Also remove temaOscuro props from components
content = content.replace('temaOscuro={temaOscuro}', '')

with open('src/App.jsx', 'w') as f:
    f.write(content)
