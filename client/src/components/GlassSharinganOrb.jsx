import React, { useState, useRef, useMemo, useCallback, useEffect, useId } from 'react';
import { 
  OPTICAL_CONSTANTS, 
  DOJUTSU_REGISTRY, 
  getDojutsuShaderConfig, 
  calculateSchlickFresnel 
} from '../data/dojutsuShaderData.js';

/**
 * 3D PHOTOREALISTIC GLASS ORB (DŌJUTSU RELIC) SHADER ENGINE
 * Standard: MLBB Masterpiece / AAA Photorealistic Optical Shader
 * 
 * Physical Specifications:
 * 1. Physical Glass Marble Shader:
 *    - Spherical dome specular highlights (primary 5500K key light, secondary rim reflex).
 *    - Fresnel refraction ring (IOR 1.54) with subtle chromatic dispersion.
 *    - Deep shadow socket & ambient occlusion.
 *    - Internal caustic flare and iris depth (Z: -15px behind front glass dome).
 * 2. Canonical Dojutsu Models:
 *    - Sharingan: 1, 2, 3 tomoe (canonical scarlet stroma with centered black pupil & tomoe commas).
 *    - Mangekyo Top-5: Sasuke (6-point straight star), Itachi (3 curved scythes), Madara (linked tomoe tri-ring), Obito/Kamui (inward singularity vortex), Shisui (4-blade pinwheel).
 *    - Byakugan: Moon-pearl translucent crystal with pulsing blue chakra veins & Bagua 64 palms trigrams.
 *    - Rinnegan: Deep purple cosmic ripple sphere with 6 paths concentric rings, Sasuke 6-tomoe, and Rinne-Sharingan 9-tomoe variant.
 *    - Tenseigan: Cyan-azure 8-petal celestial flower.
 *    - Ikadzutigan: Golden & cyan Tesla lightning arcs.
 */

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

/**
 * 8 Sacred Bagua Trigrams (八卦) for Byakugan 64 Palms
 */
const Trigram = ({ lines, angle, color = '#0284c7' }) => {
  return (
    <g transform={`rotate(${angle})`}>
      {lines.map((isYang, idx) => {
        const y = -58 - idx * 4.2;
        if (isYang) {
          return <line key={idx} x1="-7" y1={y} x2="7" y2={y} stroke={color} strokeWidth="1.8" strokeLinecap="round" />;
        }
        return (
          <g key={idx}>
            <line x1="-7" y1={y} x2="-1.5" y2={y} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="1.5" y1={y} x2="7" y2={y} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Procedural Chakra Stromal Fiber Wisps
 */
const ChakraFiberWisps = ({ color = '#ff4d58', count = 36 }) => {
  return (
    <g opacity="0.38" stroke={color} strokeLinecap="round">
      {Array.from({ length: count }).map((_, i) => {
        const ang = (i * (360 / count) * Math.PI) / 180;
        const r1 = 16 + (i % 3) * 5;
        const len = 70 + (i % 4) * 5;
        const x1 = Math.cos(ang) * r1;
        const y1 = Math.sin(ang) * r1;
        const x2 = Math.cos(ang) * len;
        const y2 = Math.sin(ang) * len;
        const width = 0.9 + (i % 3) * 0.6;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={width}
            opacity={0.35 + (i % 2) * 0.3}
          />
        );
      })}
    </g>
  );
};

/**
 * GEOMETRIC ORB PATTERN RENDERER
 * Canonical 2D/3D vectors for every Dojutsu model, centered at (0, 0)
 */
export const OrbPatternRenderer = ({ pattern, family = 'Sharingan', stageId = null, uid = '' }) => {
  const u = uid ? `_${uid}` : '';
  const stage = String(stageId || '').toLowerCase();
  const fam = String(family || '').toLowerCase();
  const pat = String(pattern || '').toLowerCase();

  // =========================================================================
  // 1. SHARINGAN (1, 2, 3 TOMOE) — CANONICAL ANIME UCHIHA DOOJUTSU
  // =========================================================================
  if (stage === 'sharingan_1' || stage === 'sharingan_2' || stage === 'sharingan_3') {
    const tomoeCount = stage === 'sharingan_1' ? 1 : (stage === 'sharingan_2' ? 2 : 3);
    const angles = tomoeCount === 1 ? [0] : (tomoeCount === 2 ? [0, 180] : [0, 120, 240]);
    return (
      <g id="sharingan_base_pattern">
        {/* Canonical thin black tomoe guide ring */}
        <circle r="52" fill="none" stroke="#050505" strokeWidth="2.2" opacity="0.9" />

        {/* Central black pupil with deep ruby core & corneal specular highlight */}
        <circle r="14" fill="#020202" stroke="#450a0a" strokeWidth="1.2" />
        <circle r="6" fill="#880008" opacity="0.65" />
        <circle r="3" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />

        {/* Canonical Tomoe Comma Marks */}
        {angles.map((deg, i) => (
          <g key={i} transform={`rotate(${deg})`}>
            <g transform="translate(0, -52)">
              {/* Tomoe round head */}
              <circle r="8.2" fill="#020202" stroke="#1c0205" strokeWidth="0.8" />
              {/* Aerodynamic curved tail */}
              <path
                d="M -7.2 0 C -7.2 -10.5, 4.2 -14.5, 8.5 -22.5 C 6.2 -14.5, 2.2 -8.2, 0 -5.2 Z"
                fill="#020202"
                stroke="#1c0205"
                strokeWidth="0.6"
              />
              {/* Subtle inner highlight */}
              <circle r="2.2" fill="#ffffff" opacity="0.85" />
            </g>
          </g>
        ))}
      </g>
    );
  }

  // =========================================================================
  // 2. RINNEGAN & RINNE-SHARINGAN
  // =========================================================================
  if (fam.includes('rinne') || stage.includes('rinne') || pat === 'rinne_sharingan' || pat === 'kaguya') {
    const isRinneSharingan = pat === 'rinne_sharingan' || pat === 'kaguya' || stage === 'rinne_sharingan';
    if (isRinneSharingan) {
      return (
        <g id="rinne_sharingan_9_tomoe">
          {/* 4 Concentric celestial rings of Infinite Tsukuyomi */}
          <circle r="80" fill="none" stroke="#050505" strokeWidth="2.8" />
          <circle r="62" fill="none" stroke="#050505" strokeWidth="2.8" />
          <circle r="44" fill="none" stroke="#050505" strokeWidth="2.8" />
          <circle r="26" fill="none" stroke="#050505" strokeWidth="2.8" />
          <circle r="12" fill="#050505" stroke="#7f1d1d" strokeWidth="1.5" />
          <circle r="4" fill="#ffffff" filter="drop-shadow(0 0 4px #ffffff)" />

          {/* EXACTLY 9 CANONICAL TOMOE: 3 rings of 3 tomoe each */}
          {/* Ring 1 (inner r=44): 3 tomoe at 0°, 120°, 240° */}
          {[0, 120, 240].map((deg) => (
            <g key={`inner-r1-${deg}`} transform={`rotate(${deg})`}>
              <g transform="translate(0, -44) scale(0.68)">
                <circle r="7.5" fill="#050505" stroke="#991b1b" strokeWidth="1" />
                <path d="M -6.5 0 C -6.5 -9.5, 3.5 -13, 7.5 -20 C 5.5 -13, 2 -7.5, 0 -4.5 Z" fill="#050505" stroke="#ef4444" strokeWidth="0.8" />
                <circle r="2.2" fill="#ffffff" />
              </g>
            </g>
          ))}

          {/* Ring 2 (mid r=62): 3 tomoe offset by 60°: 60°, 180°, 300° */}
          {[60, 180, 300].map((deg) => (
            <g key={`mid-r2-${deg}`} transform={`rotate(${deg})`}>
              <g transform="translate(0, -62) scale(0.68)">
                <circle r="7.5" fill="#050505" stroke="#991b1b" strokeWidth="1" />
                <path d="M -6.5 0 C -6.5 -9.5, 3.5 -13, 7.5 -20 C 5.5 -13, 2 -7.5, 0 -4.5 Z" fill="#050505" stroke="#ef4444" strokeWidth="0.8" />
                <circle r="2.2" fill="#ffffff" />
              </g>
            </g>
          ))}

          {/* Ring 3 (outer r=80): 3 tomoe at 0°, 120°, 240° */}
          {[0, 120, 240].map((deg) => (
            <g key={`outer-r3-${deg}`} transform={`rotate(${deg})`}>
              <g transform="translate(0, -80) scale(0.68)">
                <circle r="7.5" fill="#050505" stroke="#991b1b" strokeWidth="1" />
                <path d="M -6.5 0 C -6.5 -9.5, 3.5 -13, 7.5 -20 C 5.5 -13, 2 -7.5, 0 -4.5 Z" fill="#050505" stroke="#ef4444" strokeWidth="0.8" />
                <circle r="2.2" fill="#ffffff" />
              </g>
            </g>
          ))}
        </g>
      );
    }

    const isSasukeAwakened = stage === 'rinnegan_awakened' || pat === 'sasuke';
    return (
      <g id="rinnegan_six_paths">
        <circle r="78" fill="none" stroke="#2e1065" strokeWidth="2.8" />
        <circle r="62" fill="none" stroke="#3b0764" strokeWidth="2.8" />
        <circle r="46" fill="none" stroke="#2e1065" strokeWidth="2.8" />
        <circle r="30" fill="none" stroke="#3b0764" strokeWidth="2.8" />
        <circle r="14" fill="#1e0538" stroke="#a855f7" strokeWidth="1.5" />
        <circle r="5" fill="#ffffff" filter="drop-shadow(0 0 4px #c084fc)" />

        {/* SASUKE 6-TOMOE RINNEGAN (Amenotejikara) */}
        {isSasukeAwakened && (
          <g>
            {[0, 120, 240].map(deg => (
              <g key={`inner-${deg}`} transform={`rotate(${deg})`}>
                <g transform="translate(0, -46) scale(0.7)">
                  <circle r="7" fill="#0b0314" stroke="#c084fc" strokeWidth="1.2" />
                  <path d="M -6 0 C -6 -9, 3 -12, 7 -19 C 5 -12, 2 -7, 0 -4 Z" fill="#0b0314" />
                  <circle r="2.2" fill="#ffffff" />
                </g>
              </g>
            ))}
            {[60, 180, 300].map(deg => (
              <g key={`outer-${deg}`} transform={`rotate(${deg})`}>
                <g transform="translate(0, -62) scale(0.7)">
                  <circle r="7" fill="#0b0314" stroke="#c084fc" strokeWidth="1.2" />
                  <path d="M -6 0 C -6 -9, 3 -12, 7 -19 C 5 -12, 2 -7, 0 -4 Z" fill="#0b0314" />
                  <circle r="2.2" fill="#ffffff" />
                </g>
              </g>
            ))}
          </g>
        )}
      </g>
    );
  }

  // =========================================================================
  // 3. BYAKUGAN — 4 CANONICAL STAGES
  // =========================================================================
  if (fam.includes('byakugan') || stage.includes('byakugan')) {
    // Stage 1: Clarity (360° overview)
    if (stage === 'byakugan_1') {
      return (
        <g id="byakugan_1">
          <circle r="14" fill="#f8faff" stroke="#9bb1e8" strokeWidth="2.2" />
          <circle r="4.5" fill="#8197d6" opacity="0.8" />
          <circle r="52" fill="none" stroke="#9bb1e8" strokeWidth="2" strokeDasharray="6 3" />
          {[0, 90, 180, 270].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-42"
              x2="0"
              y2="-64"
              stroke="#8197d6"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
          {[45, 135, 225, 315].map((deg) => (
            <circle key={deg} cx="0" cy="-52" r="1.8" fill="#8197d6" transform={`rotate(${deg})`} />
          ))}
        </g>
      );
    }

    // Stage 2: Tenketsu & Keirakukei Network
    if (stage === 'byakugan_2') {
      return (
        <g id="byakugan_2">
          <circle r="15" fill="#f4f7ff" stroke="#7e98df" strokeWidth="2.4" />
          <circle r="5" fill="#6783d2" />
          <circle r="40" fill="none" stroke="#8fa8eb" strokeWidth="2" />
          <circle r="70" fill="none" stroke="#718cd4" strokeWidth="2.4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0,-15 C 4,-26 -3,-32 0,-40 C 3,-48 6,-58 0,-70 C -4,-76 -2,-80 0,-84"
                fill="none"
                stroke="#6c87d6"
                strokeWidth="1.4"
                opacity="0.8"
              />
              <path
                d="M 0,-40 C -6,-48 -8,-56 -4,-64"
                fill="none"
                stroke="#8fa8eb"
                strokeWidth="1"
                opacity="0.65"
              />
            </g>
          ))}
          {Array.from({ length: 16 }).map((_, i) => (
            <g key={i} transform={`rotate(${i * 22.5})`}>
              <circle cy="-70" r="3.4" fill="#ffffff" stroke="#4a6cb5" strokeWidth="1.2" />
              <circle cy="-70" r="1.4" fill="#0284c7" />
            </g>
          ))}
        </g>
      );
    }

    // Stage 3: Bagua 64 Palms (3 Rings, 8 Trigrams, Taijitu Yin-Yang)
    if (stage === 'byakugan_3') {
      return (
        <g id="byakugan_3">
          <circle r="28" fill="none" stroke="#7994df" strokeWidth="2" />
          <circle r="52" fill="none" stroke="#5d7cd4" strokeWidth="2.2" />
          <circle r="78" fill="none" stroke="#0284c7" strokeWidth="2.6" strokeDasharray="1.6 2.22" />

          {/* Central Taijitu Yin-Yang Core */}
          <g id="yin_yang">
            <circle r="16" fill="#f8faff" stroke="#0284c7" strokeWidth="1.6" />
            <path d="M 0,-16 A 16 16 0 0 0 0,16 A 8 8 0 0 1 0,0 A 8 8 0 0 0 0,-16 Z" fill="#0284c7" />
            <circle cy="-8" r="2.8" fill="#f8faff" />
            <circle cy="8" r="2.8" fill="#0284c7" />
          </g>

          {/* 8 Sacred Bagua Trigrams (八卦) */}
          <Trigram angle={0} lines={[true, true, true]} />       {/* Qian ☰ */}
          <Trigram angle={45} lines={[false, true, true]} />     {/* Dui ☱ */}
          <Trigram angle={90} lines={[true, false, true]} />     {/* Li ☲ */}
          <Trigram angle={135} lines={[false, false, true]} />   {/* Zhen ☳ */}
          <Trigram angle={180} lines={[false, false, false]} />  {/* Kun ☷ */}
          <Trigram angle={225} lines={[true, false, false]} />   {/* Gen ☶ */}
          <Trigram angle={270} lines={[false, true, false]} />   {/* Kan ☵ */}
          <Trigram angle={315} lines={[true, true, false]} />    {/* Xun ☴ */}
        </g>
      );
    }

    // Stage 4 / Awakened: Tenseigan (Otsutsuki Celestial Flower)
    return (
      <g id="tensei_awakened">
        {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((deg) => (
          <path
            key={deg}
            d="M 0,-16 C -11,-32 -13,-54 0,-74 C 13,-54 11,-32 0,-16 Z"
            fill="#0369a1"
            stroke="#38bdf8"
            strokeWidth="1.4"
            transform={`rotate(${deg})`}
          />
        ))}

        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <path
              d="M 0,-18 C -15,-36 -17,-64 0,-86 C 17,-64 15,-36 0,-18 Z"
              fill="rgba(255, 255, 255, 0.85)"
              stroke="#0284c7"
              strokeWidth="1.8"
            />
            <line x1="0" y1="-20" x2="0" y2="-82" stroke="#00e5ff" strokeWidth="2" />
          </g>
        ))}

        <circle r="18" fill="#ffffff" />
        <circle r="13" fill="#00d4ff" opacity="0.8" />
        <circle r="6" fill="#ffffff" filter="drop-shadow(0 0 6px #ffffff)" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <circle key={deg} cx="0" cy="-86" r="2.8" fill="#ffffff" filter="drop-shadow(0 0 4px #38bdf8)" transform={`rotate(${deg})`} />
        ))}
      </g>
    );
  }

  // =========================================================================
  // 4. IKADZUTIGAN (GOLDEN & CYAN TESLA LIGHTNING ARCS)
  // =========================================================================
  if (fam.includes('ikadzutigan') || stage.includes('ikadzutigan')) {
    if (stage === 'ikadzutigan_1') {
      return (
        <g id="ikadzutigan_1">
          <circle r="54" fill="none" stroke="#00ffff" strokeWidth="1.2" strokeDasharray="3 6" opacity="0.6" />
          <circle r="74" fill="none" stroke="#a855f7" strokeWidth="0.8" strokeDasharray="2 8" opacity="0.45" />

          {/* Secondary branching lightning sparks */}
          <g stroke="#00ffff" strokeWidth="1.2" fill="none" opacity="0.85" filter={`url(#lightningGlowCyan${u})`}>
            <path d="M 6,-42 L 20,-48 L 26,-44 L 34,-52" />
            <circle cx="34" cy="-52" r="1.5" fill="#ffffff" />
            <path d="M -6,-62 L -20,-66 L -24,-76" />
            <circle cx="-24" cy="-76" r="1.5" fill="#ffffff" />
            <path d="M -5,-26 L -16,-22 L -22,-28" />
          </g>

          {/* Main lightning trunk */}
          <g filter={`url(#lightningGlowCyan${u})`}>
            <path
              d="M -3,-14 L -8,-28 L 0,-32 L -7,-48 L 6,-42 L -6,-62 L 4,-66 L -2,-84 L 2,-84 L 8,-64 L -2,-60 L 9,-40 L -3,-46 L 4,-30 L 1,-14 Z"
              fill="#050014"
              stroke="#00ffff"
              strokeWidth="1.8"
            />
            <path
              d="M 0,-14 L -4,-28 L 3,-31 L -3,-48 L 8,-41 L -3,-62 L 5,-65 L 0,-84"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>

          {/* Spark capacitor node */}
          <g transform="translate(0, -84)" filter={`url(#lightningGlowCyan${u})`}>
            <polygon points="0,-7 -5,0 0,7 5,0" fill="#ffffff" stroke="#00ffff" strokeWidth="1.5" />
            <circle r="2" fill="#00ffff" />
            <line x1="-9" y1="0" x2="9" y2="0" stroke="#ffffff" strokeWidth="1.2" />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="#ffffff" strokeWidth="1.2" />
          </g>

          <circle r="14" fill="#050014" stroke="#a855f7" strokeWidth="2.5" />
          <circle r="14" fill="none" stroke="#00ffff" strokeWidth="1.2" strokeDasharray="4 2" />
          <circle r="4.5" fill="#ffffff" filter="drop-shadow(0 0 5px #00ffff)" />
        </g>
      );
    }

    if (stage === 'ikadzutigan_2') {
      return (
        <g id="ikadzutigan_2">
          {/* Dual Tesla plasma bridge arcs */}
          <g filter={`url(#lightningGlowCyan${u})`}>
            <path d="M 0,-76 C -52,-64 -72,-36 -72,0 C -72,36 -52,64 0,76" fill="none" stroke="#00ffff" strokeWidth="2.4" />
            <path d="M 0,-76 C -48,-60 -66,-32 -66,0 C -66,32 -48,60 0,76" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="12 4" />
            <path d="M 0,-76 C 52,-64 72,-36 72,0 C 72,36 52,64 0,76" fill="none" stroke="#00ffff" strokeWidth="2.4" />
            <path d="M 0,-76 C 48,-60 66,-32 66,0 C 66,32 48,60 0,76" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="12 4" />
            <polyline points="-72,0 -80,-5 -74,-12 -82,-18" fill="none" stroke="#ffffff" strokeWidth="1.4" />
            <polyline points="72,0 80,5 74,12 82,18" fill="none" stroke="#ffffff" strokeWidth="1.4" />
          </g>

          <circle r="36" fill="none" stroke="#a855f7" strokeWidth="1.8" strokeDasharray="6 3" />

          {[0, 180].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`} filter={`url(#lightningGlowCyan${u})`}>
              <path d="M 6,-42 L 22,-46 L 28,-40" fill="none" stroke="#00ffff" strokeWidth="1.4" />
              <path d="M -6,-58 L -20,-62 L -24,-72" fill="none" stroke="#00ffff" strokeWidth="1.4" />
              <path
                d="M -3,-14 L -8,-28 L 0,-32 L -7,-48 L 6,-42 L -6,-62 L 4,-66 L 0,-82 L 4,-66 L -2,-60 L 9,-40 L -3,-46 L 4,-30 L 1,-14 Z"
                fill="#050014"
                stroke="#00ffff"
                strokeWidth="1.8"
              />
              <path d="M 0,-14 L -4,-28 L 3,-31 L -3,-48 L 8,-41 L -3,-62 L 5,-65 L 0,-80" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
              <g transform="translate(0, -78)">
                <circle r="6" fill="#050014" stroke="#00ffff" strokeWidth="2" />
                <circle r="3" fill="#ffffff" />
                <line x1="-10" y1="0" x2="10" y2="0" stroke="#ffffff" strokeWidth="1.4" />
              </g>
            </g>
          ))}

          <circle r="15" fill="#050014" stroke="#00ffff" strokeWidth="2.5" />
          <circle r="5" fill="#ffffff" filter="drop-shadow(0 0 6px #00ffff)" />
        </g>
      );
    }

    if (stage === 'ikadzutigan_3') {
      return (
        <g id="ikadzutigan_3">
          {/* Delta 3-phase resonant triad */}
          <g filter={`url(#plasmaVioletGlow${u})`}>
            <polygon points="0,-48 41.6,24 -41.6,24" fill="rgba(168, 85, 247, 0.12)" stroke="#a855f7" strokeWidth="2.4" />
            <polygon points="0,48 -41.6,-24 41.6,-24" fill="none" stroke="#00ffff" strokeWidth="1.4" strokeDasharray="8 4" />
          </g>

          {/* 3 Sacred Thunder Trigrams Zhen (☳) */}
          {[60, 180, 300].map((deg) => (
            <g key={`trigram-${deg}`} transform={`rotate(${deg})`}>
              <g transform="translate(0, -74)" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" filter="drop-shadow(0 0 4px #0284c7)">
                <line x1="-8" y1="-4" x2="-2" y2="-4" /><line x1="2" y1="-4" x2="8" y2="-4" />
                <line x1="-8" y1="0" x2="-2" y2="0" /><line x1="2" y1="0" x2="8" y2="0" />
                <line x1="-8" y1="4" x2="8" y2="4" />
              </g>
            </g>
          ))}

          {/* 3 Thunder Scythe Claws */}
          {[0, 120, 240].map((deg) => (
            <g key={`blade-${deg}`} transform={`rotate(${deg})`} filter={`url(#lightningGlowCyan${u})`}>
              <path
                d="M -4,-16 L -10,-34 L -3,-38 L -14,-56 L -4,-60 L -12,-76 L 0,-85 L 3,-74 L -2,-70 L 6,-52 L 0,-48 L 7,-30 L 3,-16 Z"
                fill="#050014"
                stroke="#00ffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M 0,-18 L -6,-36 L 1,-39 L -8,-58 L 1,-61 L -5,-76 L 0,-83" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ))}

          <circle r="76" fill="none" stroke="#a855f7" strokeWidth="1.8" strokeDasharray="20 10" opacity="0.6" />
          <circle r="16" fill="#04000a" stroke="#00ffff" strokeWidth="2.8" />
          <circle r="6" fill="#ffffff" filter="drop-shadow(0 0 6px #00ffff)" />
        </g>
      );
    }

    // Stage 4 / Awakened: Sacred Raijin Octagram & Kuroraiton
    return (
      <g id="ikadzutigan_awakened">
        <g filter={`url(#plasmaVioletGlow${u})`}>
          <polygon
            points="0,-82 58,-58 82,0 58,58 0,82 -58,58 -82,0 -58,-58"
            fill="rgba(5, 0, 20, 0.55)"
            stroke="#a855f7"
            strokeWidth="2.5"
          />
          <polygon points="0,-82 82,0 0,82 -82,0" fill="none" stroke="#00ffff" strokeWidth="1.8" strokeDasharray="6 3" />
        </g>

        {/* 4 Intermediate plasma tongues with Taiko drums and gold tomoe */}
        {[45, 135, 225, 315].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`} filter={`url(#plasmaVioletGlow${u})`}>
            <path d="M 0,-18 C -14,-32 -16,-52 0,-72 C 16,-52 14,-32 0,-18 Z" fill="rgba(168, 85, 247, 0.4)" stroke="#c084fc" strokeWidth="2" />
            <line x1="0" y1="-20" x2="0" y2="-70" stroke="#ffffff" strokeWidth="1.8" />
            <g transform="translate(0, -72)">
              <circle r="7" fill="#04000a" stroke="#00ffff" strokeWidth="1.8" />
              <path d="M 0,-3 C 3,-3 4,0 2,2 C 0,4 -3,2 -2,0 Z" fill="#fbbf24" />
            </g>
          </g>
        ))}

        {/* 4 Cardinal Black Lightning Blades (Kuroraiton) */}
        {[0, 90, 180, 270].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`} filter={`url(#lightningGlowCyan${u})`}>
            <path
              d="M -5,-18 L -12,-38 L -4,-40 L -16,-62 L -6,-64 L -18,-78 L 0,-86 L 4,-74 L -3,-72 L 7,-54 L 0,-52 L 9,-32 L 4,-18 Z"
              fill="#030008"
              stroke="#00ffff"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M 0,-18 L -8,-39 L 2,-41 L -10,-63 L 2,-65 L -4,-78 L 0,-85" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="0" cy="-86" r="3" fill="#ffffff" />
          </g>
        ))}

        <circle r="72" fill="none" stroke="#00ffff" strokeWidth="1.8" strokeDasharray="16 4" opacity="0.85" />

        <g filter={`url(#lightningGlowCyan${u})`}>
          <circle r="24" fill={`url(#plasmaBallSingularity${u})`} />
          <circle r="16" fill="#030008" stroke="#00ffff" strokeWidth="3" />
          <circle r="6.5" fill="#ffffff" />
        </g>
      </g>
    );
  }

  // =========================================================================
  // 5.6. KINGAN (GOLDEN CLEAVING PRISM — 4 CANONICAL STAGES)
  // =========================================================================
  if (fam.includes('kingan') || stage.includes('kingan') || pat.includes('kingan')) {
    const isAwakened = stage === 'kingan_awakened' || pat === 'kingan_awakened';
    const isStage3 = stage === 'kingan_3' || pat === 'kingan_3';
    const isStage2 = stage === 'kingan_2' || pat === 'kingan_2';

    if (isAwakened) {
      return (
        <g id="kingan_awakened_prism">
          {/* Octagonal Golden Laser Prism */}
          <polygon
            points="0,-82 58,-58 82,0 58,58 0,82 -58,58 -82,0 -58,-58"
            fill="none"
            stroke="#facc15"
            strokeWidth="2.8"
            filter="drop-shadow(0 0 8px #facc15)"
          />
          <polygon
            points="0,-60 42,-42 60,0 42,42 0,60 -42,42 -60,0 -42,-42"
            fill="none"
            stroke="#ca8a04"
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
          {/* 4 Crossing Cleaving Lasers */}
          {[0, 45, 90, 135].map(deg => (
            <line
              key={deg}
              x1="0"
              y1="-84"
              x2="0"
              y2="84"
              stroke="#fef08a"
              strokeWidth="2"
              transform={`rotate(${deg})`}
              filter="drop-shadow(0 0 6px #facc15)"
            />
          ))}
          <circle r="18" fill="#181403" stroke="#facc15" strokeWidth="2.5" />
          <circle r="8" fill="#ffffff" filter="drop-shadow(0 0 8px #ffffff)" />
        </g>
      );
    }

    // Stages 1, 2, 3
    const ringCount = isStage3 ? 3 : (isStage2 ? 2 : 1);
    return (
      <g id="kingan_stages">
        {ringCount >= 1 && <circle r="72" fill="none" stroke="#facc15" strokeWidth="2.6" />}
        {ringCount >= 2 && <circle r="50" fill="none" stroke="#eab308" strokeWidth="2" strokeDasharray="6 3" />}
        {ringCount >= 3 && <circle r="30" fill="none" stroke="#ca8a04" strokeWidth="2.2" />}
        
        {/* Runic Cuneiform Wedges */}
        {Array.from({ length: ringCount * 4 }).map((_, i) => (
          <g key={i} transform={`rotate(${i * (360 / (ringCount * 4))})`}>
            <polygon points="0,-72 -3,-64 3,-64" fill="#facc15" />
            {ringCount >= 3 && <polygon points="0,-50 -2,-44 2,-44" fill="#ffffff" />}
          </g>
        ))}

        <circle r="15" fill="#181403" stroke="#facc15" strokeWidth="2" />
        <circle r="5.5" fill="#ffffff" filter="drop-shadow(0 0 5px #facc15)" />
      </g>
    );
  }

  // =========================================================================
  // 5.7. AOIGAN (OCEANIC SHINKAI VORTEX — 4 CANONICAL STAGES)
  // =========================================================================
  if (fam.includes('aoigan') || stage.includes('aoigan') || pat.includes('aoigan')) {
    const isAwakened = stage === 'aoigan_awakened' || pat === 'aoigan_awakened';
    const isStage3 = stage === 'aoigan_3' || pat === 'aoigan_3';
    const isStage2 = stage === 'aoigan_2' || pat === 'aoigan_2';

    if (isAwakened) {
      return (
        <g id="aoigan_awakened_abyss">
          {/* 6 Fish-scale petals */}
          {[0, 60, 120, 180, 240, 300].map(deg => (
            <path
              key={deg}
              d="M 0,-18 C -22,-38 -25,-68 0,-85 C 25,-68 22,-38 0,-18 Z"
              fill="#0891b2"
              stroke="#06b6d4"
              strokeWidth="2"
              transform={`rotate(${deg})`}
              opacity="0.85"
            />
          ))}
          <circle r="48" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeDasharray="8 4" />
          <circle r="22" fill="#021c24" stroke="#06b6d4" strokeWidth="2.8" />
          <circle r="8" fill="#ffffff" filter="drop-shadow(0 0 8px #22d3ee)" />
        </g>
      );
    }

    const dropAngles = isStage3 ? [0, 120, 240] : (isStage2 ? [0, 180] : [0]);
    return (
      <g id="aoigan_stages">
        <circle r="68" fill="none" stroke="#0891b2" strokeWidth="2.2" opacity="0.75" />
        <circle r="44" fill="none" stroke="#06b6d4" strokeWidth="1.6" strokeDasharray="4 4" />
        {dropAngles.map((deg, i) => (
          <g key={i} transform={`rotate(${deg})`}>
            {/* Hydro Droplet */}
            <path
              d="M 0,-34 C -12,-48 -14,-62 0,-76 C 14,-62 12,-48 0,-34 Z"
              fill="#06b6d4"
              stroke="#22d3ee"
              strokeWidth="1.8"
            />
            <circle cx="0" cy="-56" r="3" fill="#ffffff" />
          </g>
        ))}
        <circle r="14" fill="#021820" stroke="#06b6d4" strokeWidth="2" />
        <circle r="5" fill="#ffffff" filter="drop-shadow(0 0 5px #06b6d4)" />
      </g>
    );
  }

  // =========================================================================
  // 5. TOP-5 CANONICAL MANGEKYO SHARINGAN (OFFICIAL ANIME CANON)
  // =========================================================================
  switch (pattern) {
    // 1. ITACHI (Kazaguruma — 3 curved scythe blades)
    case MANGEKYO_PATTERNS.ITACHI:
      return (
        <g id="itachi_ms_canon">
          <g fill="#020202">
            <circle r="25" />
            {[0, 120, 240].map((deg) => (
              <path
                key={deg}
                d="M -18,-18 C -32,-35 -26,-65 16,-82 C 6,-62 12,-30 25,-7 Z"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          {/* Open crimson pupil aperture */}
          <circle r="14" fill="#99000a" stroke="#020202" strokeWidth="1.8" />
          <circle r="3.2" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />
          <circle r="85" fill="none" stroke="#020202" strokeWidth="4.5" />
        </g>
      );

    // 2. SASUKE MS (Choku-Tomoe 6-Point Straight Star)
    case MANGEKYO_PATTERNS.SASUKE_MS:
      return (
        <g id="sasuke_ms_canon">
          {[0, 60, 120].map((deg) => (
            <path
              key={`fill-${deg}`}
              d="M 0,-83 A 211 211 0 0 1 0,83 A 211 211 0 0 1 0,-83 Z"
              fill={`url(#sasukePetalGrad${u})`}
              transform={`rotate(${deg})`}
            />
          ))}
          {[0, 60, 120].map((deg) => (
            <path
              key={`stroke-${deg}`}
              d="M 0,-83 A 211 211 0 0 1 0,83 A 211 211 0 0 1 0,-83 Z"
              fill="none"
              stroke="#050508"
              strokeWidth="2.5"
              strokeLinejoin="round"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle r="85" fill="none" stroke="#050508" strokeWidth="3" />
          <circle r="14" fill="#050508" />
          <circle r="3" fill="#ffffff" filter="drop-shadow(0 0 3px #ff2233)" />
        </g>
      );

    // 3. MADARA MS (Linked Tomoe Tri-Ring)
    case MANGEKYO_PATTERNS.MADARA_MS:
      return (
        <g id="madara_canon">
          {/* 3 linked circular tomoe heads and connecting trails */}
          <g fill="#020202">
            {[0, 120, 240].map((deg) => (
              <circle key={`head-${deg}`} cx="0" cy="-50" r="22" transform={`rotate(${deg})`} />
            ))}
            {[0, 120, 240].map((deg) => (
              <path
                key={`tail-${deg}`}
                d="M 0,-32 
                   C -18,-33 -24,-42 -22,-52 
                   C -20,-62 -14,-71 0,-74 
                   C 18,-74 44,-66 58,-46 
                   C 70,-26 74,-4 68,18 
                   C 62,28 48,34 36,28 
                   C 28,20 24,4 22,-16 
                   C 20,-24 10,-30 0,-32 Z"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>

          {/* 3 Circular crimson windows */}
          {[0, 120, 240].map((deg) => (
            <circle
              key={`win-${deg}`}
              cx="0"
              cy="-50"
              r="12.5"
              fill="#99000a"
              stroke="#020202"
              strokeWidth="1.2"
              transform={`rotate(${deg})`}
            />
          ))}

          <circle r="16.5" fill="#020202" />
          <circle r="3.2" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />
          <circle r="85" fill="none" stroke="#020202" strokeWidth="4.5" />
        </g>
      );

    // 4. OBITO / KAMUI (Inward Singularity Vortex)
    case MANGEKYO_PATTERNS.KAMUI:
      return (
        <g id="kamui_canon">
          <circle r="60" fill="none" stroke="#020202" strokeWidth="2.8" />
          <g fill="#020202">
            {[0, 120, 240].map((deg) => (
              <path
                key={deg}
                d="M 0,-84 A 84 84 0 0 1 74,-38 C 50,-32 26,-20 13,-7.5 A 15 15 0 0 1 -13,-7.5 C -14,-24 -12,-56 0,-84 Z"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          <circle r="14" fill="#99000a" stroke="#020202" strokeWidth="1.8" />
          <circle r="3.2" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />
          <circle r="85" fill="none" stroke="#020202" strokeWidth="5.5" />
        </g>
      );

    // 5. SHISUI (Kotoamatsukami - 4-Blade Pinwheel)
    case MANGEKYO_PATTERNS.SHISUI:
      return (
        <g id="shisui_ms_canon">
          <g fill="#020202">
            {[0, 90, 180, 270].map((deg) => (
              <path
                key={deg}
                transform={`rotate(${deg})`}
                d="M 12,-84 C 20,-60 25,-42 28,-28 L 0,0 L -28,-28 C -14,-56 0,-74 12,-84 Z"
              />
            ))}
          </g>
          <circle r="22" fill="#99000a" stroke="#020202" strokeWidth="1.8" />
          <circle r="9.5" fill="#020202" />
          <circle r="2.8" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />
          <circle r="85" fill="none" stroke="#020202" strokeWidth="3.5" />
        </g>
      );

    default:
      // Fallback: Canonical 3-Tomoe Sharingan
      return (
        <g id="fallback_relic_pattern">
          <circle r="52" fill="none" stroke="#050505" strokeWidth="2.2" opacity="0.9" />
          <circle r="14" fill="#020202" stroke="#450a0a" strokeWidth="1.2" />
          <circle r="6" fill="#880008" opacity="0.65" />
          <circle r="3" fill="#ffffff" filter="drop-shadow(0 0 3px #ffffff)" />
          {[0, 120, 240].map((deg, i) => (
            <g key={i} transform={`rotate(${deg})`}>
              <g transform="translate(0, -52)">
                <circle r="8.2" fill="#020202" stroke="#1c0205" strokeWidth="0.8" />
                <path
                  d="M -7.2 0 C -7.2 -10.5, 4.2 -14.5, 8.5 -22.5 C 6.2 -14.5, 2.2 -8.2, 0 -5.2 Z"
                  fill="#020202"
                  stroke="#1c0205"
                  strokeWidth="0.6"
                />
                <circle r="2.2" fill="#ffffff" opacity="0.85" />
              </g>
            </g>
          ))}
        </g>
      );
  }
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

  // Real-time Smooth Cursor Tracking & 3D Gaze Physics
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const orbRef = useRef(null);
  const targetGazeRef = useRef({ x: 0, y: 0 });
  const currentGazeRef = useRef({ x: 0, y: 0 });
  const rafIdRef = useRef(null);

  useEffect(() => {
    if (!trackCursor) {
      setGaze({ x: 0, y: 0 });
      return;
    }

    const handleWindowMouseMove = (e) => {
      if (!orbRef.current) return;
      const rect = orbRef.current.getBoundingClientRect();
      const orbCenterX = rect.left + rect.width / 2;
      const orbCenterY = rect.top + rect.height / 2;

      const dx = e.clientX - orbCenterX;
      const dy = e.clientY - orbCenterY;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) {
        targetGazeRef.current = { x: 0, y: 0 };
      } else {
        const angle = Math.atan2(dy, dx);
        // Max motility of iris/pupil: 16 SVG units (cornea radius is 88)
        const maxOffset = 16.0;
        // Hyperbolic tangent compression produces natural organic eye tracking
        const travel = Math.tanh(dist / 280) * maxOffset;
        targetGazeRef.current = {
          x: Math.cos(angle) * travel,
          y: Math.sin(angle) * travel
        };
      }
    };

    const handleWindowMouseLeave = () => {
      targetGazeRef.current = { x: 0, y: 0 };
    };

    // Organic damping loop (lerp interpolation at ~60-120fps)
    const updateGaze = () => {
      const cur = currentGazeRef.current;
      const tgt = targetGazeRef.current;
      const diffX = tgt.x - cur.x;
      const diffY = tgt.y - cur.y;

      if (Math.abs(diffX) > 0.02 || Math.abs(diffY) > 0.02) {
        cur.x += diffX * 0.14;
        cur.y += diffY * 0.14;
        setGaze({ x: cur.x, y: cur.y });
      } else if (cur.x !== tgt.x || cur.y !== tgt.y) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        setGaze({ x: cur.x, y: cur.y });
      }

      rafIdRef.current = requestAnimationFrame(updateGaze);
    };

    window.addEventListener('mousemove', handleWindowMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleWindowMouseLeave);
    rafIdRef.current = requestAnimationFrame(updateGaze);

    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      document.removeEventListener('mouseleave', handleWindowMouseLeave);
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [trackCursor]);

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
        style={{
          transform: `rotateX(${-gaze.y * 0.65}deg) rotateY(${gaze.x * 0.65}deg)`,
          transition: 'transform 0.04s ease-out'
        }}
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

          {/* 3. Lightning Glow for Ikadzutigan */}
          <filter id={`lightningGlowCyan_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 4. Plasma Glow for Tesla Discharge */}
          <filter id={`plasmaVioletGlow_${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 5. Drop Shadow for Iris Geometry (Z = -15px depth) */}
          <filter id={`glassOrbBladeShadow_${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx={gaze.x * 0.35} dy={gaze.y * 0.35 + 4.2} stdDeviation="4.2" floodColor="#000000" floodOpacity="0.92" />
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

          {/* 13. Single-turn Petal Gradient for Sasuke MS */}
          <radialGradient id={`sasukePetalGrad_${uid}`} cx="0" cy="0" r="83" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#990000" />
            <stop offset="35%" stopColor="#cc0010" />
            <stop offset="70%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#ff2233" />
          </radialGradient>

          {/* 14. Singularity Core for Ikadzutigan */}
          <radialGradient id={`plasmaBallSingularity_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="28%" stopColor="#00ffff" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#a855f7" stopOpacity="0.6" />
            <stop offset="85%" stopColor="#3b0764" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#050014" stopOpacity="0" />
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
          <g transform={`translate(${100 + gaze.x}, ${100 + gaze.y})`}>
            {/* Clean, vibrant Iris Base Circle (Scoped ID) */}
            <circle cx="0" cy="0" r="88" fill={`url(#orbIrisBase_${uid})`} />

            {/* Subtle Iris Stroma Concentric Rings */}
            <circle cx="0" cy="0" r="85" fill="none" stroke="#000000" strokeWidth="1.2" opacity="0.4" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#000000" strokeWidth="0.8" opacity="0.2" />

            {/* Radial Stromal Chakra Fibers */}
            <ChakraFiberWisps color={config.fiberColor} />

            {/* Layer 2: Geometric Pattern with stationary Z-depth drop shadow */}
            <g filter={`url(#glassOrbBladeShadow_${uid})`}>
              <g>
                {isSpinning && (
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 0 0"
                    to="360 0 0"
                    dur="2.2s"
                    repeatCount="indefinite"
                  />
                )}
                {rotation !== 0 && !isSpinning && (
                  <g transform={`rotate(${rotation})`}>
                    <OrbPatternRenderer pattern={pattern} family={family} stageId={stageId} uid={uid} />
                  </g>
                )}
                {(rotation === 0 || isSpinning) && (
                  <OrbPatternRenderer pattern={pattern} family={family} stageId={stageId} uid={uid} />
                )}
              </g>
            </g>
          </g>

          {/* Layer 3: Internal Caustic Flare (Converged on lower-right rear bowl) */}
          <circle cx="100" cy="100" r="88" fill={`url(#causticFlareGrad_${uid})`} style={{ mixBlendMode: 'screen' }} pointerEvents="none" />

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
            d="M 44,58 C 48,38 72,28 98,26 C 88,34 74,44 62,68 C 52,66 46,62 44,58 Z"
            transform={`translate(${-gaze.x * 0.15}, ${-gaze.y * 0.15})`}
            fill={`url(#studioReflectGrad_${uid})`}
            filter={`url(#softGlossBlur_${uid})`}
            pointerEvents="none"
          />

          {/* Layer 8: 5500K Key Light Specular Hotspot (Hot core at ~10:30 with corneal counter-displacement) */}
          <g transform={`translate(${74 - gaze.x * 0.25}, ${72 - gaze.y * 0.25})`} filter={`url(#hotspotGlowFilter_${uid})`} pointerEvents="none">
            <circle cx="0" cy="0" r="14" fill={`url(#hotspotGlow_${uid})`} />
            <ellipse cx="0" cy="0" rx="4.8" ry="3.4" transform="rotate(-30)" fill="#ffffff" opacity="0.98" />
          </g>

          {/* Layer 9: Secondary Ground Rim Reflex Kicker (135° lower right) */}
          <g transform={`translate(${132 - gaze.x * 0.15}, ${134 - gaze.y * 0.15})`} opacity="0.48" pointerEvents="none">
            <ellipse cx="0" cy="0" rx="12" ry="6" transform="rotate(45)" fill={`url(#hotspotGlow_${uid})`} />
          </g>
        </g>

        {/* Master Razor-Sharp Corneal Lip Ring */}
        <circle cx="100" cy="100" r="88" fill="none" stroke="#050505" strokeWidth="2.5" opacity="0.95" />
      </svg>
    </div>
  );
}
