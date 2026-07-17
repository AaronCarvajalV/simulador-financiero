import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Replace rounded-[2rem] with rounded-2xl for cards (if they were changed)
content = content.replace('rounded-[2rem]', 'rounded-2xl')

# The buttons:
content = content.replace('rounded-full transition-colors cursor-pointer', 'rounded-xl transition-colors cursor-pointer')
content = content.replace('rounded-full transition-all shadow-lg bg-black', 'rounded-xl transition-all shadow-lg bg-black')
content = content.replace('rounded-full transition-all shadow-lg dark:bg-black', 'rounded-xl transition-all shadow-lg dark:bg-black')
content = content.replace('rounded-full transition-all transform hover:-translate-y-0.5', 'rounded-xl transition-all transform hover:-translate-y-0.5')
content = content.replace('px-6 rounded-full transition-all shadow-lg', 'px-6 rounded-xl transition-all shadow-lg')
content = content.replace('px-6 rounded-full transition-colors', 'px-6 rounded-xl transition-colors')

with open('src/App.jsx', 'w') as f:
    f.write(content)
