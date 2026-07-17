import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Remove backdrop blur completely
content = re.sub(r'backdrop-blur-\w+', '', content)
content = re.sub(r'backdrop-blur', '', content)

# Remove all glassmorphism white backgrounds
content = re.sub(r'bg-white/70|bg-white/50|bg-white/20', 'bg-white dark:bg-slate-900', content)
content = re.sub(r'border-white/50', 'border-slate-200 dark:border-slate-800', content)

# Replace remaining gradients with solid colors
content = re.sub(r'bg-gradient-to-br from-blue-100 to-blue-50', 'bg-blue-50 dark:bg-slate-800', content)
content = re.sub(r'bg-gradient-to-br from-emerald-100 to-emerald-50', 'bg-emerald-50 dark:bg-slate-800', content)
content = re.sub(r'bg-gradient-to-br from-gray-100 to-gray-50', 'bg-slate-100 dark:bg-slate-800', content)
content = re.sub(r'bg-gradient-to-r from-emerald-500 to-blue-500', 'bg-slate-900', content)
content = re.sub(r'bg-gradient-to-r from-emerald-100 to-blue-100', 'bg-slate-100', content)
content = re.sub(r'bg-gradient-to-r from-blue-500 to-blue-600', 'bg-blue-600', content)
content = re.sub(r'bg-gradient-to-r from-emerald-500 to-emerald-600', 'bg-emerald-600', content)
content = re.sub(r'bg-gradient-to-r from-emerald-600 to-emerald-500', 'bg-emerald-600', content)
content = re.sub(r'bg-gradient-to-br from-emerald-500 to-blue-500', 'bg-slate-900', content)
content = re.sub(r'bg-gradient-to-br from-emerald-500 to-emerald-600', 'bg-emerald-600', content)

# Remove shadow colors (e.g. shadow-emerald-500/30, shadow-blue-200/20)
content = re.sub(r'shadow-\w+-\d+/\d+', '', content)

with open('src/App.jsx', 'w') as f:
    f.write(content)

print("Second pass complete.")
