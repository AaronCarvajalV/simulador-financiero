import re

with open('src/components/ParticleBurstBackground.jsx', 'r') as f:
    content = f.read()

# Replace the initParticles function
init_logic = """
    const initParticles = () => {
      particles = [];
      const numParticles = window.innerWidth < 768 ? 150 : 350;
      const maxRadius = 450; // 150% de la versión original (300)

      for (let i = 0; i < numParticles; i++) {
        // Position within a circle
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * maxRadius;
        
        particles.push({
          baseAngle: angle,
          radius: radius,
          size: Math.random() * 2 + 1.5,
          length: Math.random() * 10 + 5,
          opacity: Math.random() * 0.6 + 0.1,
          speed: (Math.random() * 0.002) + 0.001, // Rotate slowly around center
          wobbleSpeed: Math.random() * 0.03 + 0.01,
          wobbleOffset: Math.random() * Math.PI * 2
        });
      }
    };
"""
content = re.sub(r'const initParticles = \(\) => \{.*?\};', init_logic.strip(), content, flags=re.DOTALL)

# Replace the render loop particle logic
render_logic = """
      particles.forEach(p => {
        // Slow circular rotation
        p.baseAngle += p.speed;
        
        // Smooth side-to-side wobble (not erratic vibration)
        const wobbleX = Math.cos(time * p.wobbleSpeed + p.wobbleOffset) * 15;
        const wobbleY = Math.sin(time * p.wobbleSpeed + p.wobbleOffset) * 15;

        // Position relative to the mouse center
        const x = centerX + Math.cos(p.baseAngle) * p.radius + wobbleX;
        const y = burstCenterY + Math.sin(p.baseAngle) * p.radius + wobbleY;
        
        // Dash rotation: aligns gracefully to the circle rotation, NOT erratic
        const angle = p.baseAngle + Math.PI / 2;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(p.length, 0);
"""
content = re.sub(r'      particles\.forEach\(p => \{.*?ctx\.lineTo\(p\.length, 0\);', render_logic.strip(), content, flags=re.DOTALL)


with open('src/components/ParticleBurstBackground.jsx', 'w') as f:
    f.write(content)
