import * as THREE from 'three';
import gsap from 'gsap';
import { vertexShader, fragmentShader } from './shaders';

// Theme color palettes
const THEMES = {
  dark: {
    background: '#0a0a1a',
    color1: new THREE.Color('#4f9cf7'),  // Bright blue
    color2: new THREE.Color('#a78bfa'),  // Purple
    color3: new THREE.Color('#f472b6'),  // Pink
    blending: THREE.AdditiveBlending,
    particleAlpha: 0.85,
  },
  light: {
    background: '#f8fafc',
    color1: new THREE.Color('#3b82f6'),  // Blue
    color2: new THREE.Color('#8b5cf6'),  // Violet
    color3: new THREE.Color('#ec4899'),  // Pink
    blending: THREE.NormalBlending,
    particleAlpha: 0.6,
  },
};

export class GalaxyScene {
  constructor(container, options = {}) {
    this.container = container;
    this.isDark = options.isDark !== undefined ? options.isDark : true;
    this.particleCount = window.innerWidth < 768 ? 2000 : 4000;

    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.pushProgress = { value: 0 };

    this._disposed = false;
    this._boundOnResize = this._onResize.bind(this);
    this._boundOnMouseMove = this._onMouseMove.bind(this);
    this._boundOnTouchMove = this._onTouchMove.bind(this);
    this._boundAnimate = this._animate.bind(this);

    this._init();
  }

  // ── Initialization ────────────────────────────────────────

  _init() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, w / h, 1, 2000);
    this.camera.position.z = 600;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0); // fully transparent
    this.container.appendChild(this.renderer.domElement);

    // Style the canvas to fill container
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    // Build particles
    this._createParticles();

    // Events
    window.addEventListener('resize', this._boundOnResize);
    window.addEventListener('mousemove', this._boundOnMouseMove);
    window.addEventListener('touchmove', this._boundOnTouchMove, { passive: true });

    // Clock
    this.clock = new THREE.Clock();

    // Start loop
    this._animate();
  }

  // ── Particle Generation ───────────────────────────────────

  _createParticles() {
    const count = this.particleCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const randoms = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Spiral galaxy distribution with 3 arms
      const armCount = 3;
      const arm = i % armCount;
      const armAngle = (arm / armCount) * Math.PI * 2;

      // Radius with exponential falloff (more particles near center)
      const r = Math.pow(Math.random(), 0.6) * 390; // Spread by 30% (was 300)

      // Spiral twist increases with radius
      const spin = r * 0.03;
      const angle = armAngle + spin;

      // Scatter — increases with distance from center
      const scatter = r * 0.455; // Spread apart by 30% (was 0.35)
      const rx = (Math.random() - 0.5) * scatter;
      const ry = (Math.random() - 0.5) * scatter;
      const rz = (Math.random() - 0.5) * 32.5; // Z scatter increased by 30% (was 25)

      positions[i * 3 + 0] = Math.cos(angle) * r + rx;
      positions[i * 3 + 1] = Math.sin(angle) * r + ry;
      positions[i * 3 + 2] = rz;

      // Particle size — Reduced by 30% from previous size
      sizes[i] = (1.0 - r / 390) * 9.45 + Math.random() * 7.35;
      randoms[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    const theme = this.isDark ? THEMES.dark : THEMES.light;

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor1: { value: theme.color1.clone() },
        uColor2: { value: theme.color2.clone() },
        uColor3: { value: theme.color3.clone() },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uPushProgress: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: theme.blending,
    });

    this.particles = new THREE.Points(geometry, this.material);
    this.scene.add(this.particles);
  }

  // ── Theme Switching ───────────────────────────────────────

  setTheme(isDark) {
    if (this.isDark === isDark) return;
    this.isDark = isDark;

    const theme = isDark ? THEMES.dark : THEMES.light;

    if (!this.material) return;

    // Animate color transitions
    gsap.to(this.material.uniforms.uColor1.value, {
      r: theme.color1.r, g: theme.color1.g, b: theme.color1.b,
      duration: 0.8, ease: 'power2.inOut',
    });
    gsap.to(this.material.uniforms.uColor2.value, {
      r: theme.color2.r, g: theme.color2.g, b: theme.color2.b,
      duration: 0.8, ease: 'power2.inOut',
    });
    gsap.to(this.material.uniforms.uColor3.value, {
      r: theme.color3.r, g: theme.color3.g, b: theme.color3.b,
      duration: 0.8, ease: 'power2.inOut',
    });

    // Switch blending mode
    this.material.blending = theme.blending;
    this.material.needsUpdate = true;
  }

  getBackgroundColor() {
    return this.isDark ? THEMES.dark.background : THEMES.light.background;
  }

  // ── Event Handlers ────────────────────────────────────────

  _onResize() {
    if (!this.container || this._disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _onMouseMove(e) {
    if (!this.container || this._disposed) return;
    const rect = this.container.getBoundingClientRect();
    this.targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.targetMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    // Check if mouse is over the container
    const isOver = (
      e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom
    );

    if (isOver && this.pushProgress.value < 0.5) {
      gsap.to(this.pushProgress, { value: 1, duration: 1.2, ease: 'power3.out' });
    } else if (!isOver && this.pushProgress.value > 0.5) {
      gsap.to(this.pushProgress, { value: 0, duration: 1.0, ease: 'power3.out' });
    }
  }

  _onTouchMove(e) {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const rect = this.container.getBoundingClientRect();
      this.targetMouse.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
      this.targetMouse.y = -((touch.clientY - rect.top) / rect.height) * 2 + 1;
      gsap.to(this.pushProgress, { value: 1, duration: 0.6, ease: 'power3.out' });
    }
  }

  // ── Animation Loop ────────────────────────────────────────

  _animate() {
    if (this._disposed) return;
    this.rafId = requestAnimationFrame(this._boundAnimate);

    // Smooth mouse interpolation
    this.mouse.lerp(this.targetMouse, 0.08);

    if (this.material) {
      this.material.uniforms.uTime.value = this.clock.getElapsedTime();
      this.material.uniforms.uMouse.value.copy(this.mouse);
      this.material.uniforms.uPushProgress.value = this.pushProgress.value;

      // Subtle rotation of entire particle cloud
      const t = this.clock.getElapsedTime();
      this.particles.rotation.z = t * 0.02;       // slow spin
      this.particles.rotation.x = Math.sin(t * 0.08) * 0.05;
      this.particles.rotation.y = Math.cos(t * 0.06) * 0.05;
    }

    this.renderer.render(this.scene, this.camera);
  }

  // ── Cleanup ───────────────────────────────────────────────

  dispose() {
    this._disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this._boundOnResize);
    window.removeEventListener('mousemove', this._boundOnMouseMove);
    window.removeEventListener('touchmove', this._boundOnTouchMove);

    if (this.particles) {
      this.particles.geometry.dispose();
      this.particles.material.dispose();
      this.scene.remove(this.particles);
    }

    if (this.renderer) {
      this.renderer.dispose();
      const canvas = this.renderer.domElement;
      if (canvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }
  }
}
