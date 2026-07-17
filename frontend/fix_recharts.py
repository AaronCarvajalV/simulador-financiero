import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

# Fix CartesianGrid
content = content.replace("stroke={'#d1d5db dark:#e5e7eb'}", 'stroke="var(--chart-grid)"')
# Fix XAxis and YAxis
content = content.replace("stroke={'#6b7280 dark:#9ca3af'}", 'stroke="var(--chart-text)"')
# Fix Tooltip
content = content.replace("backgroundColor: 'rgba(255,255,255,0.9) dark:#fff'", "backgroundColor: 'var(--chart-tooltip-bg)'")
content = content.replace("borderColor: '#e5e7eb'", "borderColor: 'var(--chart-grid)'")
content = content.replace("itemStyle={{ color: '#111827', fontWeight: 'bold' }}", "itemStyle={{ color: 'var(--chart-text-bold)', fontWeight: 'bold' }}")

with open('src/App.jsx', 'w') as f:
    f.write(content)
