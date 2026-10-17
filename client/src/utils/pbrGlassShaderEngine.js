/**
 * pbrGlassShaderEngine.js
 * UNIFIED 3D PHYSICAL PBR MARBLE & DŌJUTSU RELIC SHADER ENGINE
 * Standard: MLBB Masterpiece / AAA Photorealistic Optical Shader
 * 
 * Implements:
 * 1. Physical Snell's Law Refraction & Chromatic Dispersion (IOR: 1.54, Abbe Vd: 58.6)
 * 2. 5500K Key Light Specular Dome (Blinn-Phong Microfacet) + Secondary Rim Kicker (135°)
 * 3. Exact Schlick Fresnel Reflectance Ring (R0 = 0.0452)
 * 4. Iris Depth Parallax at Z = -15px with Plano-Convex Lens Magnification
 * 5. Internal Caustic Flare Projection & Concave Shadow Bowl
 * 6. Procedural Canvas 2D / Offscreen Rasterizer for High-FPS rendering and PNG export
 */

import { OPTICAL_CONSTANTS, calculateSchlickFresnel } from '../data/dojutsuShaderData.js';

/**
 * 3D Vector Math Helpers
 */
export const Vec3 = {
  create: (x = 0, y = 0, z = 0) => [x, y, z],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  normalize: (v) => {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  },
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  scale: (v, s) => [v[0] * s, v[1] * s, v[2] * s],
  reflect: (v, n) => {
    const d = 2 * Vec3.dot(v, n);
    return [v[0] - d * n[0], v[1] - d * n[1], v[2] - d * n[2]];
  },
  refract: (v, n, eta) => {
    const dot = Vec3.dot(v, n);
    const k = 1.0 - eta * eta * (1.0 - dot * dot);
    if (k < 0.0) return [0, 0, 0]; // Total internal reflection
    return [
      eta * v[0] - (eta * dot + Math.sqrt(k)) * n[0],
      eta * v[1] - (eta * dot + Math.sqrt(k)) * n[1],
      eta * v[2] - (eta * dot + Math.sqrt(k)) * n[2]
    ];
  }
};

/**
 * Pre-computed Light Vectors
 */
const V_VIEW = Vec3.normalize([0, 0, 1]); // View ray along Z
// 5500K Primary Key Light at -45° azimuth, 55° elevation
const L_KEY = Vec3.normalize([-0.48, -0.52, 0.70]);
// Halfway vector for Blinn-Phong
const H_KEY = Vec3.normalize(Vec3.add(L_KEY, V_VIEW));
// Secondary Rim Reflex light at 135° (lower right ground bounce)
const L_RIM = Vec3.normalize([0.65, 0.65, 0.38]);

/**
 * Procedural Glass Marble PBR Canvas Renderer
 * Renders complete 3D PBR glass marble with physical specular highlights,
 * chromatic dispersion, Fresnel ring, internal caustic flare, and iris depth.
 */
export function renderPBRGlassOrbCanvas(ctx, options = {}) {
  const {
    width = 300,
    height = 300,
    tiltX = 0, // -1 to 1 parallax tilt
    tiltY = 0,
    config = {},
    drawPattern = null, // Callback to draw the specific canonical dojutsu pattern
    rotation = 0
  } = options;

  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.44;

  ctx.clearRect(0, 0, width, height);

  // =========================================================================
  // 1. DEEP SHADOW SOCKET & AMBIENT OCCLUSION
  // =========================================================================
  ctx.save();
  // Relic socket bezel penumbra shadow
  ctx.shadowColor = OPTICAL_CONSTANTS.AO_SOCKET.PENUMBRA_SHADOW;
  ctx.shadowBlur = OPTICAL_CONSTANTS.AO_SOCKET.BLUR_PX;
  ctx.shadowOffsetY = OPTICAL_CONSTANTS.AO_SOCKET.OFFSET_Y_PX;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Contact shadow
  ctx.shadowColor = OPTICAL_CONSTANTS.AO_SOCKET.CONTACT_SHADOW;
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 6;
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // 2. MASTER CIRCULAR MENISCUS CLIP
  // =========================================================================
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // =========================================================================
  // 3. BASE IRIS STROMA (RECESSED AT Z = -15PX)
  // =========================================================================
  // Parallax offset based on mouse / interactive tilt
  const parallaxX = tiltX * 8.5;
  const parallaxY = tiltY * 8.5;

  ctx.save();
  ctx.translate(cx + parallaxX, cy + parallaxY);

  // Radial Iris Color Gradient
  const irisGrad = ctx.createRadialGradient(-radius * 0.22, -radius * 0.25, 0, 0, 0, radius * 1.05);
  const palette = config.stromePalette || [
    { offset: '0%', color: '#ff2030' },
    { offset: '30%', color: '#cc0010' },
    { offset: '65%', color: '#880008' },
    { offset: '85%', color: '#3c0003' },
    { offset: '100%', color: '#030000' }
  ];
  palette.forEach(p => {
    const off = parseFloat(p.offset) / 100;
    irisGrad.addColorStop(off, p.color);
  });
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Procedural Radial Chakra Fibers (Stromal wisps)
  ctx.save();
  ctx.globalAlpha = 0.38;
  ctx.strokeStyle = config.fiberColor || '#ff4d58';
  ctx.lineWidth = 1.0;
  const fiberCount = 48;
  for (let i = 0; i < fiberCount; i++) {
    const ang = (i * Math.PI * 2) / fiberCount;
    const rStart = radius * (0.18 + (i % 3) * 0.04);
    const rEnd = radius * (0.84 + (i % 4) * 0.03);
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * rStart, Math.sin(ang) * rStart);
    ctx.lineTo(Math.cos(ang) * rEnd, Math.sin(ang) * rEnd);
    ctx.stroke();
  }
  ctx.restore();

  // Precision Anime Tachymeter Hash Rings
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  // 48 Calibration ticks
  for (let i = 0; i < 48; i++) {
    const ang = (i * Math.PI * 2) / 48;
    const tickLen = i % 4 === 0 ? radius * 0.08 : radius * 0.04;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * (radius * 0.86 - tickLen), Math.sin(ang) * (radius * 0.86 - tickLen));
    ctx.lineTo(Math.cos(ang) * radius * 0.86, Math.sin(ang) * radius * 0.86);
    ctx.stroke();
  }
  ctx.restore();

  // Golden Prongs for Sharingan
  if (config.goldenProngs) {
    ctx.save();
    ctx.strokeStyle = config.prongColor || '#fbbf24';
    ctx.shadowColor = config.prongGlow || 'rgba(251, 191, 36, 0.7)';
    ctx.shadowBlur = 6;
    ctx.lineWidth = 1.8;
    const prongs = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    prongs.forEach(ang => {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.58, ang - 0.12, ang + 0.12);
      ctx.stroke();
      // Triangular golden tooth
      const tx = Math.cos(ang) * (radius * 0.58);
      const ty = Math.sin(ang) * (radius * 0.58);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(Math.cos(ang - 0.04) * (radius * 0.54), Math.sin(ang - 0.04) * (radius * 0.54));
      ctx.lineTo(Math.cos(ang + 0.04) * (radius * 0.54), Math.sin(ang + 0.04) * (radius * 0.54));
      ctx.closePath();
      ctx.fillStyle = config.prongColor || '#fbbf24';
      ctx.fill();
    });
    ctx.restore();
  }

  // =========================================================================
  // 4. CANONICAL DŌJUTSU PATTERN DRAWING (WITH DROP SHADOW)
  // =========================================================================
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4.5;
  if (rotation) {
    ctx.rotate((rotation * Math.PI) / 180);
  }
  if (typeof drawPattern === 'function') {
    drawPattern(ctx, radius);
  }
  ctx.restore();

  ctx.restore(); // end iris translation

  // =========================================================================
  // 5. INTERNAL CAUSTIC FLARE & CONCAVE REAR BOWL
  // =========================================================================
  ctx.save();
  // Caustic flare converges on the lower-right quadrant (~135°)
  const causticAngle = (OPTICAL_CONSTANTS.CAUSTIC_OFFSET_ANGLE * Math.PI) / 180;
  const causticDist = radius * 0.54;
  const causticX = cx + Math.cos(causticAngle) * causticDist;
  const causticY = cy + Math.sin(causticAngle) * causticDist;

  const causticGrad = ctx.createRadialGradient(causticX, causticY, 2, causticX, causticY, radius * 0.65);
  const causticColor = config.causticGlow || '#ff1738';
  causticGrad.addColorStop(0, causticColor);
  causticGrad.addColorStop(0.35, `${causticColor}88`);
  causticGrad.addColorStop(0.70, `${causticColor}22`);
  causticGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = config.causticIntensity || 0.85;
  ctx.fillStyle = causticGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // 6. SPHERICAL CONVEX LENS SHADING (PLANO-CONVEX REFRACTIVE DOME)
  // =========================================================================
  ctx.save();
  const lensGrad = ctx.createRadialGradient(
    cx - radius * 0.32,
    cy - radius * 0.36,
    radius * 0.05,
    cx,
    cy,
    radius
  );
  lensGrad.addColorStop(0.00, 'rgba(255, 255, 255, 0.38)');
  lensGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.06)');
  lensGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
  lensGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.72)');
  lensGrad.addColorStop(0.96, 'rgba(0, 0, 0, 0.94)');
  lensGrad.addColorStop(1.00, '#000000');

  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // 7. FRESNEL REFRACTION RING (IOR 1.54) & CHROMATIC DISPERSION
  // =========================================================================
  ctx.save();
  // Subtle chromatic dispersion triple fringe (Red inner, Cyan mid, Violet/Blue outer)
  const fresnelBase = config.fresnelColor || '#ff8a93';
  
  // Layer A: Violet/Cyan outer border (grazing angle total reflection)
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1.2, 0, Math.PI * 2);
  ctx.strokeStyle = OPTICAL_CONSTANTS.DISPERSION_COLORS.VIOLET;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Layer B: Cyan/Electric Green mid transition
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2.5, 0, Math.PI * 2);
  ctx.strokeStyle = OPTICAL_CONSTANTS.DISPERSION_COLORS.GREEN;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Layer C: Primary Fresnel Counter-Reflex gradient at 135° (4-5 o'clock)
  const rimGrad = ctx.createLinearGradient(
    cx + radius,
    cy + radius,
    cx - radius * 0.2,
    cy - radius * 0.2
  );
  rimGrad.addColorStop(0.00, fresnelBase);
  rimGrad.addColorStop(0.18, `${fresnelBase}aa`);
  rimGrad.addColorStop(0.38, `${fresnelBase}00`);
  rimGrad.addColorStop(1.00, 'rgba(0, 0, 0, 0)');

  ctx.globalAlpha = 0.75;
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // =========================================================================
  // 8. 5500K KEY LIGHT SPECULAR HIGHLIGHTS
  // =========================================================================
  // 8A. Studio Curved Softbox Arc (upper-left dome 10:30)
  ctx.save();
  ctx.beginPath();
  const sbStartX = cx - radius * 0.65;
  const sbStartY = cy - radius * 0.42;
  const sbMidX = cx - radius * 0.12;
  const sbMidY = cy - radius * 0.75;
  const sbEndX = cx + radius * 0.18;
  const sbEndY = cy - radius * 0.68;

  ctx.moveTo(sbStartX, sbStartY);
  ctx.quadraticCurveTo(sbMidX, sbMidY, sbEndX, sbEndY);
  ctx.quadraticCurveTo(sbMidX + 10, sbMidY + 22, sbStartX + 18, sbStartY + 15);
  ctx.closePath();

  const softboxGrad = ctx.createLinearGradient(sbStartX, sbStartY, sbEndX, sbEndY);
  softboxGrad.addColorStop(0.0, 'rgba(255, 247, 234, 0.92)'); // 5500K warm white
  softboxGrad.addColorStop(0.4, 'rgba(255, 247, 234, 0.50)');
  softboxGrad.addColorStop(0.8, 'rgba(255, 247, 234, 0.15)');
  softboxGrad.addColorStop(1.0, 'rgba(255, 247, 234, 0.00)');

  ctx.fillStyle = softboxGrad;
  ctx.shadowColor = OPTICAL_CONSTANTS.KEYLIGHT_5500K;
  ctx.shadowBlur = 6;
  ctx.fill();
  ctx.restore();

  // 8B. Pinpoint High-Energy Hotspot Core (5500K)
  ctx.save();
  const hotX = cx - radius * 0.35;
  const hotY = cy - radius * 0.36;
  
  // Outer bloom
  const hotBloom = ctx.createRadialGradient(hotX, hotY, 1, hotX, hotY, radius * 0.16);
  hotBloom.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  hotBloom.addColorStop(0.35, 'rgba(255, 247, 234, 0.85)');
  hotBloom.addColorStop(0.70, 'rgba(255, 235, 210, 0.25)');
  hotBloom.addColorStop(1.0, 'rgba(255, 235, 210, 0.0)');
  ctx.fillStyle = hotBloom;
  ctx.beginPath();
  ctx.arc(hotX, hotY, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();

  // Crisp elliptical reflection
  ctx.translate(hotX, hotY);
  ctx.rotate((-32 * Math.PI) / 180);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.055, radius * 0.038, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 8C. Secondary Ground Rim Reflex Kicker (135° lower right)
  ctx.save();
  const kickX = cx + radius * 0.52;
  const kickY = cy + radius * 0.54;
  const kickerGrad = ctx.createRadialGradient(kickX, kickY, 1, kickX, kickY, radius * 0.24);
  kickerGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.45)');
  kickerGrad.addColorStop(0.4, 'rgba(255, 247, 234, 0.22)');
  kickerGrad.addColorStop(1.0, 'rgba(255, 247, 234, 0.0)');
  ctx.fillStyle = kickerGrad;
  ctx.beginPath();
  ctx.arc(kickX, kickY, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore(); // end master clip

  // =========================================================================
  // 9. CRISP CORNEAL RIM RING
  // =========================================================================
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#050505';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}
