import React, { useEffect, useRef } from 'react';

const ParticleBurstBackground = ({ isDarkMode = false }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let particles = [];
    
    // Antigravity Brand Colors
    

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

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles();
    };

    window.addEventListener('resize', resize);
    resize();

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let targetX = mouseX;
    let targetY = mouseY;

    const handleMouseMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    let time = 0;

    const render = () => {
      time += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Smooth interpolation for mouse position
      mouseX += (targetX - mouseX) * 0.1;
      mouseY += (targetY - mouseY) * 0.1;

      // Swarm center is the mouse
      const centerX = mouseX;
      const burstCenterY = mouseY;
      const maxRadius = 750; // Swarm radius expanded by 200% (was 250)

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
        
        // Determine color based on document class (for instant theme switching without re-init)
        const isDark = document.documentElement.classList.contains('dark');
        const r = isDark ? 255 : 0;
        const g = isDark ? 255 : 0;
        const b = isDark ? 255 : 0;
        
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity})`;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.stroke();
        
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 w-full h-full pointer-events-none -z-10 transition-colors duration-700 ${
        isDarkMode ? 'bg-[#000000]' : 'bg-[#ffffff]'
      }`}
    />
  );
};

export default ParticleBurstBackground;
