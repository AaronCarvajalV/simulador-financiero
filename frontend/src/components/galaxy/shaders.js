// ============================================================
// GLSL Shaders for Galaxy Particle System
// Supports both dark and light themes via uniforms
// ============================================================

export const vertexShader = `
uniform float uTime;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform vec2 uMouse;
uniform float uPushProgress;
uniform float uPixelRatio;

attribute float aSize;
attribute float aRandom;

varying vec3 vColor;
varying float vAlpha;

//
// Simplex 3D Noise (Stefan Gustavson)
//
vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;

  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
  + i.y + vec4(0.0, i1.y, i2.y, 1.0))
  + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x2_ = x_ * ns.x + ns.yyyy;
  vec4 y2_ = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x2_) - abs(y2_);

  vec4 b0 = vec4(x2_.xy, y2_.xy);
  vec4 b1 = vec4(x2_.zw, y2_.zw);

  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

void main() {
  vec3 pos = position;

  // Organic noise-based movement
  float slowTime = uTime * 0.25;
  float n1 = snoise(vec3(pos.xy * 0.004, slowTime));
  float n2 = snoise(vec3(pos.yz * 0.004, slowTime + 100.0));

  pos.x += sin(n1 * 3.14159) * 6.0;
  pos.y += cos(n2 * 3.14159) * 6.0;
  pos.z += n1 * 12.0;

  // Mouse repulsion
  vec2 mouseWorld = uMouse * 250.0;
  float dist = distance(pos.xy, mouseWorld);
  float repulsion = smoothstep(150.0, 0.0, dist) * uPushProgress;
  vec2 dir = normalize(pos.xy - mouseWorld + vec2(0.001));
  pos.xy += dir * repulsion * 60.0;
  pos.z += repulsion * 50.0;

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);

  // Color mixing — blend 3 colors using noise + random attribute
  float t = n1 * 0.5 + 0.5;
  vec3 col = mix(uColor1, uColor2, t);
  col = mix(col, uColor3, smoothstep(0.3, 0.8, aRandom));
  vColor = col;

  // Alpha — slightly fade particles far from center
  float centerDist = length(position.xy) / 250.0;
  vAlpha = mix(1.0, 0.4, clamp(centerDist, 0.0, 1.0));

  // Size attenuation
  gl_PointSize = aSize * uPixelRatio * (250.0 / -mvPos.z);
  gl_PointSize = max(gl_PointSize, 1.0);
  gl_Position = projectionMatrix * mvPos;
}
`;

export const fragmentShader = `
varying vec3 vColor;
varying float vAlpha;

void main() {
  // Distance from center of point sprite
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);

  // Discard pixels outside circle
  if (d > 0.5) discard;

  // Soft circular falloff + inner glow
  float alpha = smoothstep(0.5, 0.15, d) * vAlpha;
  float glow = exp(-d * 6.0) * 0.3;

  gl_FragColor = vec4(vColor, alpha + glow);
}
`;
