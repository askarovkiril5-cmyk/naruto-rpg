import LineageIris from './LineageIris';
import ElementIris from './ElementIris';
import React, { useRef, useMemo, useEffect, useId } from 'react';
import { OPTICAL_CONSTANTS, getDojutsuShaderConfig } from '../data/dojutsuShaderData.js';
import { mountRelic } from './common/relicRenderer';

export const MANGEKYO_PATTERNS = {
  SASUKE_MS: 'sasuke_ms',
  ITACHI: 'itachi',
  MADARA_MS: 'madara_ms',
  KAMUI: 'kamui',
  SHISUI: 'shisui'
};

export const MANGEKYO_LIST = [
  { id: 'sasuke_ms', name: 'Саске (МШ)', owner: 'Саске Учиха', desc: 'Каноническая 6-конечная звезда Чоку-Томоэ (прямое томоэ) со сквозными черными дугами. Контроль пламени Энтон.' },
  { id: 'itachi', name: 'Итачи (МШ)', owner: 'Итачи Учиха', desc: 'Каноническая Казагурума (ветряная мельница) с 3 закрученными лопастями и алым ядром. Аматэрасу и Цукуёми.' },
  { id: 'madara_ms', name: 'Мадара (МШ)', owner: 'Мадара Учиха', desc: 'Канонический монолитный трилистник с 3 кольцевыми томоэ, алыми окнами и изолированным зрачком. Абсолютное Сусаноо.' },
  { id: 'kamui', name: 'Камуи (Обито)', owner: 'Обито / Какаши', desc: '3 вихревых серпа сингулярности по часовой стрелке, промежуточное кольцо и круглое алое ядро.' },
  { id: 'shisui', name: 'Шисуи (Кото)', owner: 'Шисуи Учиха', desc: '4-лопастной сюрикен с гипнотической мишенью (алое кольцо + черный зрачок). Котоамацуками.' }
];


const radial = (count, draw, offset = 0) => Array.from({length:count}, (_,i) =>
  <g key={i} transform={'rotate('+(offset+360*i/count)+')'}>{draw(i)}</g>
);
const ink = '#090710';
// Deterministic strands batched into six vector paths. Keep the same iris when
// switching between the badge, profile and the full-screen viewer.
function strands(count) {
  const paths = Array(6).fill('');
  const point = (r,a) => (r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2);
  for (let i = 0; i < count; i++) {
    const a = i*2*Math.PI/count;
    const start = 17 + 14*(1+Math.sin(i*21.7));
    const end = 83 + 6*Math.cos(i*14.2);
    const bend = .044*Math.sin(i*1.6);
    paths[i%6] += 'M'+point(start,a)+'Q'+point(58,a+bend)+' '+point(end,a+.012);
  }
  return paths;
}

const strandsFine = strands(520);
const strandsSmall = strands(60);
const ChakraFiberWisps = ({color, size}) => (
  <g fill="none" strokeLinecap="round">
    {(size >= 100 ? strandsFine : strandsSmall).map((d,i) =>
      <path key={i} d={d} stroke={i%2 ? color : '#100818'}
        strokeWidth={size >= 100 ? .21+i*.054 : 1.3} opacity={.11+i*.027} />
    )}
  </g>
);

// Upload only the iris and its scoped SVG paint definitions. The reflection,
// viewing angle and optical distortion are calculated per pixel on the GPU.
function irisTexture(svg) {
  const plane = document.createElementNS('http://www.w3.org/2000/svg','svg');
  plane.setAttribute('width','1024');
  plane.setAttribute('height','1024');
  plane.setAttribute('viewBox','-100 -100 200 200');
  const iris = svg.querySelector('[data-iris]').cloneNode(true);
  iris.removeAttribute('transform');
  iris.querySelectorAll('animateTransform').forEach(node => node.remove());
  plane.append(svg.querySelector('defs').cloneNode(true),iris);
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(plane));
  return image;
}
/**
 * GEOMETRIC ORB PATTERN RENDERER
 * Canonical 2D/3D vectors for every Dojutsu model, centered at (0, 0)
 */
export const OrbPatternRenderer = ({ pattern, family = 'Sharingan', stageId = null, uid = '', size = 280 }) => {
  const u = uid ? `_${uid}` : '';
  const pat = String(pattern || '').toLowerCase();
  const stage = String(stageId || (family === "Byakugan" && pat === "sasuke_ms" ? "byakugan_1" : pat)).toLowerCase();
  const fam = String(family || '').toLowerCase();
  const small = size < 64;
  // At badge scale, preserve the stage count and silhouette without subpixel engraving.
  if (small && /kingan|aoigan|ikadzutigan/.test(stage)) {
    const awakened = stage.endsWith('awakened');
    const count = awakened ? (stage.includes('ikadzutigan') ? 6 : 8) : Number(stage.slice(-1)) || 1;
    const gold = stage.includes('kingan');
    const water = stage.includes('aoigan');
    const light = gold ? '#ffe48d' : water ? '#9efaff' : '#f3faff';
    return <g fill={light}>
      <circle r="83" fill={gold?'#904008':water?'#014681':'#391784'} opacity=".64"/>
      {gold && !awakened ? Array.from({length:count},(_,i)=>
        <circle key={i} r={30+i*21} fill="none" stroke={light} strokeWidth="9"/>
      ) : radial(count,()=> <path stroke={ink} strokeWidth="3" d={gold
        ? 'M0 -81 L14 -44 0 -24 -14 -44Z'
        : water ? 'M0 -80 Q40 -27 0 -27 Q-40 -27 0 -80Z'
        : 'M15 -82 L3 -55 19 -53 -14 -19 -6 -43 -21 -43Z'}/>)}
      <circle r="18" fill={ink} stroke={light} strokeWidth="4"/>
    </g>;
  }
  const kind = (stage+' '+fam+' '+pat).match(/kingan|aoigan|ikadzutigan/)?.[0];
  if (kind) return <ElementIris kind={kind} stage={stage} uid={u}/>;

  return <LineageIris fam={fam} stage={stage} pat={pat} uid={u} mini={small}/>;
};

/**
 * 3D PHOTOREALISTIC GLASS ORB (DŌJUTSU RELIC) MAIN COMPONENT
 */
export default function GlassSharinganOrb({
  pattern = MANGEKYO_PATTERNS.SASUKE_MS,
  family = 'Sharingan',
  stageId = null,
  size = 280,
  rotation = 0,
  isSpinning = false,
  interactive = true,
  trackCursor = true,
  className = '',
  ...props
}) {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, '_'), [rawId]);

  // Resolve unified shader configuration
  const config = useMemo(() => {
    return getDojutsuShaderConfig(pattern, family, stageId);
  }, [pattern, family, stageId]);

  const isPale = config.family === 'Byakugan' && config.id !== 'tenseigan';
  const isCustomEye = /kingan|aoigan|ikadzutigan/i.test(config.id);
  const orbRef = useRef(null);
  const spin = useRef(false);
  const redraw = useRef(null);
  useEffect(() => {
    spin.current = isSpinning;
    redraw.current?.();
  }, [isSpinning]);

  useEffect(() => {
    const node = orbRef.current;
    const svg = node.querySelector('svg');
    const iris = svg.querySelector('[data-iris]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0, y = 0, tx = 0, ty = 0;
    let raf = 0, previous = 0, visible = false, lens = null, image = null;
    let angle = 0;
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(paint);
    };
    function paint(time) {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(64,time-previous);
      if (dt < 15) return wake();
      previous = time;
      const damping = 1-Math.exp(-dt/108);
      x += (tx-x)*damping;
      y += (ty-y)*damping;
      const spinning = spin.current && !motion.matches;
      if (spinning) angle = (angle + dt*2*Math.PI/2200) % (2*Math.PI);
      else angle = angle > Math.PI ? angle-2*Math.PI : angle*(1-damping);
      if (motion.matches) { angle = 0; x = 0; y = 0; }
      if (lens) {
        lens.draw(x,y,angle);
      } else {
        iris.setAttribute('transform',`translate(${100+x*14} ${100+y*14}) rotate(${angle*180/Math.PI})`);
      }
      if (!motion.matches && (spinning || Math.abs(angle)+Math.abs(tx-x)+Math.abs(ty-y) > .002)) wake();
    }
    function follow(event) {
      if (!visible || motion.matches || !interactive || !trackCursor) return;
      const box = node.getBoundingClientRect();
      const dx = event.clientX-box.left-box.width/2;
      const dy = event.clientY-box.top-box.height/2;
      const dist = Math.hypot(dx,dy);
      const strength = Math.tanh(dist/210)/Math.max(1,dist);
      tx = dx*strength;
      ty = dy*strength;
      wake();
    }
    function center() { tx = ty = 0; wake(); }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        lens?.dispose();
        lens = null;
        if (image) image.onload = null;
        image = null;
      } else if (size >= 100 && !image) {
        image = irisTexture(svg);
        image.onload = () => {
          lens = mountRelic(image,svg,config.causticGlow,true);
          wake();
        };
      }
      wake();
    });
    observer.observe(node);
    redraw.current = wake;
    if (interactive && trackCursor) {
      window.addEventListener('pointermove',follow,{passive:true});
      document.addEventListener('pointerleave',center);
    }
    document.addEventListener('visibilitychange',wake);
    motion.addEventListener('change',center);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      if (image) image.onload = null;
      lens?.dispose();
      redraw.current = null;
      window.removeEventListener('pointermove',follow);
      document.removeEventListener('pointerleave',center);
      document.removeEventListener('visibilitychange',wake);
      motion.removeEventListener('change',center);
    };
  }, [config,interactive,trackCursor,size,pattern,stageId,family,rotation]);
  // Iris radial color stops
  const irisColorStops = config.stromePalette.map((stop, idx) => (
    <stop key={idx} offset={stop.offset} stopColor={stop.color} />
  ));

  return (
    <div
      ref={orbRef}
      className={`relative flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size, perspective: 800 }}
      {...props}
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="overflow-visible select-none drop-shadow-[0_20px_50px_rgba(0,0,0,0.98)]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* 1. Softbox Specular Feather Blur */}
          <filter id={`softGlossBlur_${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>

          {/* 2. 5500K Hotspot Bloom Filter */}
          <filter id={`hotspotGlowFilter_${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 6. Centered Radial Gradient for Iris Base (Instance Scoped) */}
          <radialGradient id={`orbIrisBase_${uid}`} cx="50%" cy="50%" r="68%">
            {irisColorStops}
          </radialGradient>

          {/* 7. 3D Plano-Convex Lens Volume Shading (Crystal Clear Optical Glass) */}
          <radialGradient id={`sphereLensVolume_${uid}`} cx="35%" cy="30%" r="68%" fx="35%" fy="30%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={config.pearlGlass ? 0.35 : 0.40} />
            <stop offset="35%" stopColor={config.dispersionColor || '#ff404a'} stopOpacity="0.06" />
            <stop offset="68%" stopColor="#000000" stopOpacity="0.12" />
            <stop offset="86%" stopColor="#000000" stopOpacity="0.38" />
            <stop offset="96%" stopColor="#000000" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.82" />
          </radialGradient>

          {/* 8. Peripheral Limb Darkening (Ambient Occlusion Vignette) */}
          <radialGradient id={`rimOcclusion_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="78%" stopColor="#000000" stopOpacity="0" />
            <stop offset="88%" stopColor="#000000" stopOpacity="0.35" />
            <stop offset="96%" stopColor="#000000" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.85" />
          </radialGradient>

          {/* 9. Fresnel Rim Bounce (Secondary Counter-Reflex at 135°) */}
          <linearGradient id={`fresnelBounce_${uid}`} x1="100%" y1="100%" x2="55%" y2="55%">
            <stop offset="0%" stopColor={config.fresnelColor} stopOpacity="0.65" />
            <stop offset="16%" stopColor={config.fresnelColor} stopOpacity="0.35" />
            <stop offset="38%" stopColor={config.fresnelColor} stopOpacity="0.0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
          </linearGradient>

          {/* 10. Internal Caustic Flare Gradient (Converging at Lower-Right) */}
          <radialGradient id={`causticFlareGrad_${uid}`} cx="72%" cy="72%" r="48%">
            <stop offset="0%" stopColor={config.causticGlow} stopOpacity={config.causticIntensity} />
            <stop offset="35%" stopColor={config.causticGlow} stopOpacity={config.causticIntensity * 0.55} />
            <stop offset="70%" stopColor={config.causticGlow} stopOpacity="0.08" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
          </radialGradient>

          {/* 11. Primary 5500K Studio Softbox Curved Specular Reflection */}
          <linearGradient id={`studioReflectGrad_${uid}`} x1="0%" y1="0%" x2="80%" y2="80%">
            <stop offset="0%" stopColor={OPTICAL_CONSTANTS.KEYLIGHT_5500K} stopOpacity="0.90" />
            <stop offset="35%" stopColor={OPTICAL_CONSTANTS.KEYLIGHT_5500K_HALO} stopOpacity="0.48" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </linearGradient>

          {/* 12. 5500K Hotspot Core Radial Glow */}
          <radialGradient id={`hotspotGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="35%" stopColor={OPTICAL_CONSTANTS.KEYLIGHT_5500K} stopOpacity="0.85" />
            <stop offset="75%" stopColor={OPTICAL_CONSTANTS.KEYLIGHT_5500K_HALO} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </radialGradient>

          {/* Master Meniscus Circular Clip (r=88) */}
          <clipPath id={`sphereClip_${uid}`}>
            <circle cx="100" cy="100" r="88" />
          </clipPath>
        </defs>

        {/* ========================================================================= */}
        {/* CLIPPED INTERNAL ORB MASS                                                 */}
        {/* ========================================================================= */}
        <g clipPath={`url(#sphereClip_${uid})`}>
          {/* Layer 1: Recessed Iris Stroma Plate (Z = -15px with organic cursor gaze) */}
          <circle cx="100" cy="100" r="88" fill="#09070f" />
          <g data-iris="" transform="translate(100 100)">
            {/* Clean, vibrant Iris Base Circle (Scoped ID) */}
            <circle cx="0" cy="0" r="106" fill={`url(#orbIrisBase_${uid})`} />

            {/* Subtle Iris Stroma Concentric Rings */}
            <circle cx="0" cy="0" r="85" fill="none" stroke="#000000" strokeWidth="1.2" opacity="0.4" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#000000" strokeWidth="0.8" opacity="0.2" />


            <g transform={`rotate(${rotation})`}>
              <OrbPatternRenderer pattern={pattern} family={family} stageId={stageId} uid={uid} size={size} />
            </g>
            <g opacity={isCustomEye ? .12 : .055}>
              <ChakraFiberWisps color={config.fiberColor} size={size} />
            </g>
            <circle r="86" fill="none" stroke={isPale ? "#74688e" : "#090611"} strokeWidth={isPale ? 3 : 5}/>
          </g>

          {/* Layer 3: Internal Caustic Flare (Converged on lower-right rear bowl) */}
          <circle cx="100" cy="100" r="88" opacity={isCustomEye ? .65 : .18} fill={`url(#causticFlareGrad_${uid})`} style={{ mixBlendMode: 'screen' }} pointerEvents="none" />

          {/* Layer 4: 3D Plano-Convex Lens Shading (Refraction & Volume) */}
          <circle cx="100" cy="100" r="88" fill={`url(#sphereLensVolume_${uid})`} pointerEvents="none" />

          {/* Layer 5: Fresnel Refraction Rim Ring (IOR 1.54) & Chromatic Dispersion */}
          {/* Subtle Chromatic Dispersion: Violet outer fringe */}
          <circle cx="100" cy="100" r="87" fill="none" stroke={OPTICAL_CONSTANTS.DISPERSION_COLORS.VIOLET} strokeWidth="1.6" opacity="0.45" pointerEvents="none" />
          {/* Subtle Chromatic Dispersion: Cyan/Green mid fringe */}
          <circle cx="100" cy="100" r="85.5" fill="none" stroke={OPTICAL_CONSTANTS.DISPERSION_COLORS.GREEN} strokeWidth="1.4" opacity="0.38" pointerEvents="none" />
          {/* Fresnel Counter-Reflex Kicker (at 135°) */}
          <circle cx="100" cy="100" r="88" fill={`url(#fresnelBounce_${uid})`} pointerEvents="none" />

          {/* Layer 6: Deep Peripheral Limb Darkening (Ambient Occlusion Socket) */}
          <circle cx="100" cy="100" r="88" fill={`url(#rimOcclusion_${uid})`} pointerEvents="none" />

          {/* Layer 7: 5500K Primary Studio Softbox Curved Reflection (10:30 dome) */}
          <path
            d="M40 58 Q61 24 101 26 Q65 34 49 64 Z"
            fill={`url(#studioReflectGrad_${uid})`}
            filter={`url(#softGlossBlur_${uid})`}
            pointerEvents="none"
          />

          {/* Layer 8: 5500K Key Light Specular Hotspot (Hot core at ~10:30 with corneal counter-displacement) */}
          <g transform={isCustomEye ? "translate(74 72)" : "translate(68 62)"} filter={`url(#hotspotGlowFilter_${uid})`} pointerEvents="none">
            <circle cx="0" cy="0" r="10" fill={`url(#hotspotGlow_${uid})`} />
            <ellipse cx="0" cy="0" rx="4.8" ry="3.4" transform="rotate(-30)" fill="#ffffff" opacity="0.98" />
          </g>

          {/* Layer 9: Secondary Ground Rim Reflex Kicker (135° lower right) */}
          <g transform="translate(132 134)" opacity="0.48" pointerEvents="none">
            <ellipse cx="0" cy="0" rx="12" ry="6" transform="rotate(45)" fill={`url(#hotspotGlow_${uid})`} />
          </g>
        </g>

        {/* Master Razor-Sharp Corneal Lip Ring */}
        <circle cx="100" cy="100" r="88" fill="none" stroke="#050505" strokeWidth="2.5" opacity="0.95" />
      </svg>
    </div>
  );
}
