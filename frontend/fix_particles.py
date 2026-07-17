import re

with open('src/components/ParticleBurstBackground.jsx', 'r') as f:
    content = f.read()

# Make it grayscale, read dynamically based on theme
# We will replace the colors array usage
content = re.sub(
    r'const colors = \[.*?\];', 
    '', 
    content, flags=re.DOTALL
)

# And in initParticles, remove color
content = re.sub(r'color: colors.*?,\n', '', content)

# In render loop, check dark mode from class
color_logic = """
        // Determine color based on document class (for instant theme switching without re-init)
        const isDark = document.documentElement.classList.contains('dark');
        const r = isDark ? 255 : 0;
        const g = isDark ? 255 : 0;
        const b = isDark ? 255 : 0;
"""
content = re.sub(r'// Hex to rgba.*?const b = parseInt\(hex\.slice\(5, 7\), 16\);', color_logic, content, flags=re.DOTALL)

# Update the speed to be strictly positive (clockwise)
content = re.sub(r'speed: \(Math\.random\(\) \* 0\.001\) \+ 0\.0002,', r'speed: (Math.random() * 0.002) + 0.001,', content)

# Update radius to form a tighter circular swarm
content = re.sub(r'const maxRadius = Math\.max\(canvas\.width, canvas\.height\) \* 0\.7;', r'const maxRadius = 300;', content)

# Update mouse following (chase mouse)
# Currently: 
# const centerX = (canvas.width / 2) + (mouseX - canvas.width / 2) * 0.05;
# const burstCenterY = (canvas.height * 0.35) + (mouseY - canvas.height / 2) * 0.05; 
chase_logic = """
      // Swarm follows the mouse exactly but smoothly
      const centerX = mouseX;
      const burstCenterY = mouseY;
"""
content = re.sub(
    r'// Parallax effect: The center of the burst shifts slightly towards the mouse\s+const centerX = .*?;.*?const burstCenterY = .*?;',
    chase_logic, content, flags=re.DOTALL
)

with open('src/components/ParticleBurstBackground.jsx', 'w') as f:
    f.write(content)
