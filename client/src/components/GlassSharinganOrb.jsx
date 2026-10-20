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
export const OrbPatternRenderer = ({ pattern, family = 'Sharingan', stageId = null, uid = '', size = 280 }) => {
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
  // 5.6. KINGAN (GOLDEN CLEAVING PRISM — 4 SACRED GEOMETRIC STAGES)
  // =========================================================================
  if (fam.includes('kingan') || stage.includes('kingan') || pat.includes('kingan')) {
    const isAwakened = stage === 'kingan_awakened' || pat === 'kingan_awakened';
    const isStage3 = stage === 'kingan_3' || pat === 'kingan_3';
    const isStage2 = stage === 'kingan_2' || pat === 'kingan_2';

    // -----------------------------------------------------------------------
    // AWAKENED: KINGAN AWAKENED (Золотой Суверен — Golden Sovereign)
    // Masterwork octagonal dual prism (two nested 8-point gold stars),
    // 4 intersecting laser cleaving beams with diamond refraction flares,
    // and celestial runic compass core.
    // -----------------------------------------------------------------------
    if (isAwakened) {
      return (
        <g id={`kingan_awakened_master${u}`}>
          {/* Astral Orbit Calibration Tracks */}
          <circle r="78" fill="none" stroke="#facc15" strokeWidth="1.2" strokeDasharray="3 4" opacity="0.55" />
          <circle r="56" fill="none" stroke="#eab308" strokeWidth="1.6" opacity="0.7" />
          <circle r="38" fill="none" stroke="#ca8a04" strokeWidth="1.4" strokeDasharray="2 2" opacity="0.65" />

          {/* MASTERWORK OCTAGONAL DUAL PRISM (Two Nested 8-Point Gold Stars) */}
          {/* 1. Outer 8-Point Octagram Prism (r = 86) */}
          <g id="outer_octagram_prism">
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={`out-oct-${i}`} transform={`rotate(${i * 45})`}>
                {/* Left Facet (Radiant High-Light Gold) */}
                <polygon
                  points="0,-86 -14,-56 0,-44"
                  fill="#fffbeb"
                  stroke="#eab308"
                  strokeWidth="0.6"
                />
                <polygon
                  points="0,-86 -7,-68 -14,-56 0,-44"
                  fill="#fde047"
                  opacity="0.9"
                />
                {/* Right Facet (Deep Burnished Shadow Gold) */}
                <polygon
                  points="0,-86 14,-56 0,-44"
                  fill="#854d0e"
                  stroke="#78350f"
                  strokeWidth="0.6"
                />
                <polygon
                  points="0,-86 7,-68 14,-56 0,-44"
                  fill="#b45309"
                  opacity="0.9"
                />
                {/* Master Razor Specular Spine */}
                <line x1="0" y1="-86" x2="0" y2="-44" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            ))}
          </g>

          {/* 2. Inner Nested 8-Point Octagram Prism (22.5° offset, r = 66) */}
          <g id="inner_octagram_prism">
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={`in-oct-${i}`} transform={`rotate(${i * 45 + 22.5})`}>
                {/* Left Facet */}
                <polygon
                  points="0,-66 -10,-42 0,-32"
                  fill="#fef08a"
                  stroke="#ca8a04"
                  strokeWidth="0.5"
                />
                {/* Right Facet */}
                <polygon
                  points="0,-66 10,-42 0,-32"
                  fill="#a16207"
                  stroke="#78350f"
                  strokeWidth="0.5"
                />
                {/* Specular Spine */}
                <line x1="0" y1="-66" x2="0" y2="-32" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
                {/* Star Peak Inset Diamond */}
                <polygon points="0,-68 -2.5,-65 0,-62 2.5,-65" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.6" />
              </g>
            ))}
          </g>

          {/* 4 INTERSECTING LASER CLEAVING BEAMS with Diamond Flares */}
          <g id="cleaving_lasers">
            {[0, 45, 90, 135].map(deg => (
              <g key={`laser-${deg}`} transform={`rotate(${deg})`}>
                {/* Outer Laser Dispersion Glow with Transverse Gradient & Multi-Tier Bloom */}
                <line x1="0" y1="-88" x2="0" y2="88" stroke={`url(#kinganLaserTransverse${u})`} strokeWidth="5.5" filter={`url(#kinganLaserGlowFilter${u})`} strokeLinecap="round" />
                {/* Sharp Coherent Golden Laser Beam */}
                <line x1="0" y1="-88" x2="0" y2="88" stroke={`url(#kinganLaserBeam${u})`} strokeWidth="2.4" opacity="0.95" />
                {/* Pure White Superconducting Core */}
                <line x1="0" y1="-88" x2="0" y2="88" stroke="#ffffff" strokeWidth="0.9" opacity="0.98" />

                {/* Terminus Diamond Refraction Flares (Top & Bottom) */}
                <g transform="translate(0, -86)">
                  <polygon points="0,-6 -3,0 0,6 3,0" fill="#ffffff" stroke="#facc15" strokeWidth="0.8" />
                  <line x1="-7" y1="0" x2="7" y2="0" stroke="#ffffff" strokeWidth="1.2" />
                  <line x1="0" y1="-7" x2="0" y2="7" stroke="#ffffff" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="1.4" fill="#fde047" />
                </g>
                <g transform="translate(0, 86)">
                  <polygon points="0,-6 -3,0 0,6 3,0" fill="#ffffff" stroke="#facc15" strokeWidth="0.8" />
                  <line x1="-7" y1="0" x2="7" y2="0" stroke="#ffffff" strokeWidth="1.2" />
                  <line x1="0" y1="-7" x2="0" y2="7" stroke="#ffffff" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="1.4" fill="#fde047" />
                </g>
              </g>
            ))}
          </g>

          {/* Diamond Refraction Nodes at Intersections */}
          <g id="refraction_nodes">
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={`node-${i}`} transform={`rotate(${i * 45}) translate(0, -56)`}>
                <polygon points="0,-5 -2.5,0 0,5 2.5,0" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.7" />
                <circle cx="0" cy="0" r="1.2" fill="#ca8a04" />
              </g>
            ))}
          </g>

          {/* CELESTIAL RUNIC COMPASS CORE */}
          <g id="compass_core">
            {/* 32 Astrolabe Degree Dial Ticks */}
            {Array.from({ length: 32 }).map((_, i) => {
              const isMajor = i % 8 === 0;
              const isSemi = i % 4 === 0;
              return (
                <line
                  key={`ctick-${i}`}
                  x1="0"
                  y1={isMajor ? -28 : isSemi ? -27 : -26}
                  x2="0"
                  y2="-24"
                  stroke={isMajor ? '#ffffff' : isSemi ? '#fde047' : '#ca8a04'}
                  strokeWidth={isMajor ? '1.4' : isSemi ? '1.0' : '0.6'}
                  transform={`rotate(${i * (360 / 32)})`}
                />
              );
            })}

            {/* Compass Outer Rings */}
            <circle r="24" fill="none" stroke="#facc15" strokeWidth="1.8" />
            <circle r="21" fill="none" stroke="#ca8a04" strokeWidth="0.8" opacity="0.8" />

            {/* 4 Cardinal Compass Arrow Pointers */}
            {[0, 90, 180, 270].map(deg => (
              <g key={`carrow-${deg}`} transform={`rotate(${deg})`}>
                <polygon points="0,-24 -3,-20 0,-18 3,-20" fill="#fde047" stroke="#78350f" strokeWidth="0.5" />
                <line x1="0" y1="-24" x2="0" y2="-15" stroke="#ffffff" strokeWidth="1.0" />
              </g>
            ))}

            {/* Sovereign Obsidian Pupil Base */}
            <circle r="15" fill="#0d0800" stroke="#facc15" strokeWidth="2.2" />

            {/* Golden Sovereign Corona Ring */}
            <circle r="10" fill="none" stroke="#fde047" strokeWidth="1.4" strokeDasharray="2 1.5" />

            {/* Deep Cosmic Black Void */}
            <circle r="6" fill="#000000" />

            {/* MASTER CELESTIAL DIAMOND SINGULARITY CORE */}
            <polygon
              points="0,-7 2,-2 7,0 2,2 0,7 -2,2 -7,0 -2,-2"
              fill="#ffffff"
            />
            <polygon
              points="0,-4.5 1.4,-1.4 4.5,0 1.4,1.4 0,4.5 -1.4,1.4 -4.5,0 -1.4,-1.4"
              fill="#fef08a"
              transform="rotate(22.5)"
            />
            <circle cx="0" cy="0" r="1.8" fill="#ffffff" />
          </g>
        </g>
      );
    }

    // -----------------------------------------------------------------------
    // STAGE 3: KINGAN 3 (3 кольца рассечения)
    // Exactly 3 concentric gold rings adorned with 12 ancient cuneiform seal
    // runes, inner sacred geometric polygon, and central amber core.
    // -----------------------------------------------------------------------
    if (isStage3) {
      // 12-point sacred facet star vertices between r3=30 and r2=54
      const polygonPoints = [];
      for (let i = 0; i < 12; i++) {
        const aOut = (i * 30 * Math.PI) / 180;
        const aIn = ((i * 30 + 15) * Math.PI) / 180;
        polygonPoints.push(`${(Math.cos(aOut) * 54).toFixed(2)},${(Math.sin(aOut) * 54).toFixed(2)}`);
        polygonPoints.push(`${(Math.cos(aIn) * 35).toFixed(2)},${(Math.sin(aIn) * 35).toFixed(2)}`);
      }

      return (
        <g id={`kingan_3_master${u}`}>
          {/* EXACTLY 3 CONCENTRIC GOLD RINGS (r=78, 54, 30) */}
          {/* RING 1 (OUTER): r = 78 with rail system */}
          <circle r="81" fill="none" stroke="#ca8a04" strokeWidth="0.8" opacity="0.6" strokeDasharray="3 3" />
          <circle r="78" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="3.0" filter={`url(#kinganGoldReliefFilter${u})`} />
          <circle r="75" fill="none" stroke="#eab308" strokeWidth="0.9" opacity="0.75" />

          {/* RING 2 (MID): r = 54 with double rail track */}
          <circle r="56.5" fill="none" stroke="#fde047" strokeWidth="0.8" opacity="0.7" />
          <circle r="54" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="2.5" />
          <circle r="51.5" fill="none" stroke="#854d0e" strokeWidth="0.8" opacity="0.75" />

          {/* RING 3 (INNER): r = 30 with core bezel rail */}
          <circle r="32" fill="none" stroke="#fde047" strokeWidth="0.8" opacity="0.75" />
          <circle r="30" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="2.4" />
          <circle r="28" fill="none" stroke="#854d0e" strokeWidth="0.8" opacity="0.7" />

          {/* Inter-ring Connecting Radial Chords (30° intervals) */}
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={`chord-${i}`}
              x1="0"
              y1="-54"
              x2="0"
              y2="-75"
              stroke="#fde047"
              strokeWidth="0.9"
              strokeDasharray="2 3"
              opacity="0.55"
              transform={`rotate(${i * 30})`}
            />
          ))}

          {/* 12 ANCIENT CUNEIFORM SEAL RUNES on Outer Ring Band */}
          <g id="cuneiform_seal_runes">
            {Array.from({ length: 12 }).map((_, i) => {
              const deg = i * 30;
              const type = i % 3;
              if (type === 0) {
                // DINGIR Celestial Star Cuneiform Seal
                return (
                  <g key={`rune-${i}`} transform={`rotate(${deg}) translate(0, -78)`}>
                    <polygon points="0,-6 -3.2,0 0,6 3.2,0" fill="#fde047" stroke="#92400e" strokeWidth="0.5" />
                    <polygon points="0,0 -2.5,5 0,7 2.5,5" fill="#ffffff" />
                    <polygon points="-5,-3 -2,-1 -6,2" fill="#facc15" stroke="#78350f" strokeWidth="0.4" />
                    <polygon points="5,-3 2,-1 6,2" fill="#b45309" stroke="#78350f" strokeWidth="0.4" />
                    <line x1="0" y1="-8" x2="0" y2="9" stroke="#ffffff" strokeWidth="0.7" />
                  </g>
                );
              } else if (type === 1) {
                // BAD Cleave Blade Cuneiform Seal
                return (
                  <g key={`rune-${i}`} transform={`rotate(${deg}) translate(0, -78)`}>
                    <polygon points="-2.5,-6 2.5,-6 3.5,-2 0,7 -3.5,-2" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
                    <polygon points="-2.5,-6 0,-6 0,7 -3.5,-2" fill="#fef08a" />
                    <polygon points="0,-6 2.5,-6 3.5,-2 0,7" fill="#92400e" />
                    <rect x="-4.5" y="-3" width="9" height="1.6" rx="0.5" fill="#fde047" stroke="#78350f" strokeWidth="0.4" />
                    <circle cx="0" cy="-2.2" r="1.0" fill="#ffffff" />
                  </g>
                );
              } else {
                // KUR Mountain-Trident Cuneiform Seal
                return (
                  <g key={`rune-${i}`} transform={`rotate(${deg}) translate(0, -78)`}>
                    <polygon points="0,-7 -2.2,-2 0,4 2.2,-2" fill="#ffffff" stroke="#92400e" strokeWidth="0.4" />
                    <polygon points="-4,-4 -5,1 -2,2" fill="#fde047" stroke="#78350f" strokeWidth="0.4" />
                    <polygon points="4,-4 5,1 2,2" fill="#b45309" stroke="#78350f" strokeWidth="0.4" />
                    <line x1="0" y1="4" x2="0" y2="8" stroke="#facc15" strokeWidth="1.2" strokeLinecap="round" />
                    <circle cx="0" cy="0" r="1.1" fill="#78350f" />
                  </g>
                );
              }
            })}
          </g>

          {/* INNER SACRED GEOMETRIC POLYGON (12-Point Brilliant Prism Pavilion) */}
          <g id="sacred_polygon_pavilion">
            <polygon points={polygonPoints.join(' ')} fill="rgba(250, 204, 21, 0.08)" stroke="#facc15" strokeWidth="1.2" />
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={`petal-${i}`} transform={`rotate(${i * 30})`}>
                {/* Left 3D Gem Facet */}
                <polygon
                  points="0,-54 -7,-40 0,-30"
                  fill="#fde047"
                  stroke="#ca8a04"
                  strokeWidth="0.5"
                />
                {/* Right 3D Gem Facet */}
                <polygon
                  points="0,-54 7,-40 0,-30"
                  fill="#92400e"
                  stroke="#78350f"
                  strokeWidth="0.5"
                />
                {/* Radial Razor Ridge */}
                <line x1="0" y1="-54" x2="0" y2="-30" stroke="#ffffff" strokeWidth="1.0" />
                {/* Mid-Ring Node Diamond */}
                <polygon points="0,-57 -2.5,-54 0,-51 2.5,-54" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.6" />
              </g>
            ))}
          </g>

          {/* CENTRAL AMBER CORE (Exquisite Faceted Sovereign Core) */}
          <g id="central_amber_core">
            {/* 12-Prong Outer Gold Crown Bezel (r = 24) */}
            <circle r="24" fill="none" stroke="#facc15" strokeWidth="1.2" strokeDasharray="1.5 2" opacity="0.85" />
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={`prong-${i}`}
                points="0,-25 -1.5,-23 0,-21 1.5,-23"
                fill="#ffffff"
                stroke="#ca8a04"
                strokeWidth="0.5"
                transform={`rotate(${i * 30})`}
              />
            ))}

            {/* Obsidian Gem Well Base */}
            <circle r="18" fill="#140d02" stroke="#eab308" strokeWidth="2.0" />

            {/* Amber Gemstone Dome (Warm Radiant Core) */}
            <circle r="14" fill="#b45309" stroke="#f59e0b" strokeWidth="1.2" />
            <circle r="10" fill="#f59e0b" opacity="0.95" />
            <circle r="6" fill="#fde047" opacity="0.9" />

            {/* Inner Deep Pupil Aperture */}
            <circle r="4" fill="#000000" />

            {/* 8-Point Brilliant Specular Star Glint */}
            <polygon points="0,-6 1.4,-1.4 6,0 1.4,1.4 0,6 -1.4,1.4 -6,0 -1.4,-1.4" fill="#ffffff" />
            <circle cx="-1.5" cy="-1.5" r="1.5" fill="#ffffff" />
          </g>
        </g>
      );
    }

    // -----------------------------------------------------------------------
    // STAGE 2: KINGAN 2 (2 кольца анализа)
    // 2 concentric gold rings with 8 alternating runic wedges and energetic
    // bridge chords (tangent sacred diamond truss & {8/2} resonant star).
    // -----------------------------------------------------------------------
    if (isStage2) {
      const rOuter = 74;
      const rInner = 46;

      // 16 Energetic Bridge Chords connecting outer and inner rings in a diamond truss
      const chords = [];
      for (let k = 0; k < 8; k++) {
        const angOuter = (k * 45 * Math.PI) / 180;
        const xO = (Math.cos(angOuter) * rOuter).toFixed(2);
        const yO = (Math.sin(angOuter) * rOuter).toFixed(2);

        const angIn1 = ((k * 45 + 22.5) * Math.PI) / 180;
        const xI1 = (Math.cos(angIn1) * rInner).toFixed(2);
        const yI1 = (Math.sin(angIn1) * rInner).toFixed(2);

        const angIn2 = ((k * 45 - 22.5) * Math.PI) / 180;
        const xI2 = (Math.cos(angIn2) * rInner).toFixed(2);
        const yI2 = (Math.sin(angIn2) * rInner).toFixed(2);

        chords.push({ x1: xO, y1: yO, x2: xI1, y2: yI1 });
        chords.push({ x1: xO, y1: yO, x2: xI2, y2: yI2 });
      }

      // Inner Ring Octagram Resonant Chords ({8/2} Star Web)
      const innerStarChords = [];
      for (let k = 0; k < 8; k++) {
        const a1 = (k * 45 * Math.PI) / 180;
        const a2 = (((k + 2) % 8) * 45 * Math.PI) / 180;
        innerStarChords.push({
          x1: (Math.cos(a1) * rInner).toFixed(2),
          y1: (Math.sin(a1) * rInner).toFixed(2),
          x2: (Math.cos(a2) * rInner).toFixed(2),
          y2: (Math.sin(a2) * rInner).toFixed(2)
        });
      }

      return (
        <g id={`kingan_2_master${u}`}>
          {/* Energetic Bridge Chords (Inter-ring Sacred Truss & Diamond Web) */}
          <g stroke="#ca8a04" strokeWidth="2.2" opacity="0.35">
            {chords.map((c, idx) => (
              <line key={`c-bg-${idx}`} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} />
            ))}
          </g>
          <g stroke="#fef08a" strokeWidth="1.1" opacity="0.75">
            {chords.map((c, idx) => (
              <line key={`c-fg-${idx}`} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} />
            ))}
          </g>

          {/* Inner Ring Octagram Resonant Chords ({8/2} Star Web) */}
          <g stroke="#facc15" strokeWidth="1.2" opacity="0.55" strokeDasharray="4 2">
            {innerStarChords.map((c, idx) => (
              <line key={`star-${idx}`} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} />
            ))}
          </g>

          {/* Outer Master Ring Rail System (r = 74) */}
          <circle r="77" fill="none" stroke="#ca8a04" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.6" />
          <circle r="74" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="2.8" filter={`url(#kinganGoldReliefFilter${u})`} />
          <circle r="71" fill="none" stroke="#ca8a04" strokeWidth="0.9" opacity="0.8" />

          {/* Inner Concentric Master Ring (r = 46) */}
          <circle r="49" fill="none" stroke="#fde047" strokeWidth="0.8" opacity="0.7" />
          <circle r="46" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="2.5" />
          <circle r="43" fill="none" stroke="#854d0e" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.65" />

          {/* 8 Energetic Bridge Node Diamonds on Inner Ring */}
          {Array.from({ length: 8 }).map((_, i) => (
            <g key={`inode-${i}`} transform={`rotate(${i * 45 + 22.5})`}>
              <polygon points="0,-48 -2,-46 0,-44 2,-46" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.6" />
            </g>
          ))}

          {/* 8 Alternating Runic Wedges */}
          {/* 4 Major Cardinal Prisms (0°, 90°, 180°, 270°) */}
          {[0, 90, 180, 270].map(deg => (
            <g key={`cwedge-${deg}`} transform={`rotate(${deg})`}>
              {/* Outer Cleave Blade Head */}
              <polygon points="0,-85 -7,-78 -5,-66 0,-62 5,-66 7,-78" fill="#ca8a04" opacity="0.4" />
              {/* Left Facet (Light Gold) */}
              <polygon
                points="0,-85 -6.5,-77 -4,-64 -6,-50 0,-38"
                fill="#fde047"
                stroke="#ca8a04"
                strokeWidth="0.6"
              />
              {/* Right Facet (Deep Burnished Bronze Gold) */}
              <polygon
                points="0,-85 6.5,-77 4,-64 6,-50 0,-38"
                fill="#92400e"
                stroke="#78350f"
                strokeWidth="0.6"
              />
              {/* Center Razor Spine */}
              <line x1="0" y1="-85" x2="0" y2="-38" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />

              {/* Runic Fracture Cleave Slits */}
              <line x1="-3" y1="-72" x2="0" y2="-75" stroke="#ffffff" strokeWidth="1" />
              <line x1="3" y1="-72" x2="0" y2="-75" stroke="#451a03" strokeWidth="1" />
              <line x1="-2.5" y1="-56" x2="0" y2="-58" stroke="#ffffff" strokeWidth="0.9" />

              {/* Outer Ring Inset Diamond */}
              <polygon points="0,-77 -3,-74 0,-71 3,-74" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.7" />
              {/* Inner Ring Inset Diamond */}
              <polygon points="0,-49 -2.5,-46 0,-43 2.5,-46" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.7" />
            </g>
          ))}

          {/* 4 Minor Intercardinal Runic Wedges (45°, 135°, 225°, 315°) */}
          {[45, 135, 225, 315].map(deg => (
            <g key={`icwedge-${deg}`} transform={`rotate(${deg})`}>
              <polygon
                points="0,-80 -4,-74 -2,-60 -3.5,-48 0,-42"
                fill="#facc15"
                stroke="#ca8a04"
                strokeWidth="0.5"
              />
              <polygon
                points="0,-80 4,-74 2,-60 3.5,-48 0,-42"
                fill="#b45309"
                stroke="#78350f"
                strokeWidth="0.5"
              />
              <line x1="0" y1="-80" x2="0" y2="-42" stroke="#ffffff" strokeWidth="1.0" />
              <circle cx="0" cy="-74" r="1.8" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.6" />
            </g>
          ))}

          {/* Focal Pupil & Inner Resonance Core */}
          <g id="pupil_resonance_core">
            <circle r="22" fill="none" stroke="#facc15" strokeWidth="1.2" strokeDasharray="1.5 2.5" opacity="0.8" />
            <circle r="17" fill="none" stroke="#ca8a04" strokeWidth="1.8" />

            {/* 8 Radial Reticle Notches on Pupil Bezel */}
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={`pnotch-${i}`} x1="0" y1="-17" x2="0" y2="-21" stroke="#fef08a" strokeWidth="1.2" transform={`rotate(${i * 45})`} />
            ))}

            {/* Deep Obsidian Pupil Body */}
            <circle r="13" fill="#140d02" stroke="#facc15" strokeWidth="1.8" />

            {/* Amber Calibration Core */}
            <circle r="7.5" fill="#f59e0b" opacity="0.9" />
            <circle r="4.5" fill="#000000" />

            {/* Central White-Hot Diamond Glint */}
            <polygon points="0,-5 1.2,-1.2 5,0 1.2,1.2 0,5 -1.2,1.2 -5,0 -1.2,-1.2" fill="#ffffff" />
            <circle cx="-1.5" cy="-1.5" r="1.4" fill="#ffffff" />
          </g>
        </g>
      );
    }

    // -----------------------------------------------------------------------
    // STAGE 1: KINGAN 1 (1 кольцо фокуса)
    // 1 master golden orbital ring with 4 cardinal cleaving prism wedges,
    // astrolabe vernier calibration ticks, and calibrated focal pupil.
    // -----------------------------------------------------------------------
    return (
      <g id={`kingan_1_master${u}`}>
        {/* Master Orbital Gold Rings */}
        <circle r="72" fill="none" stroke="#ca8a04" strokeWidth="0.8" opacity="0.6" strokeDasharray="3 3" />
        <circle r="68" fill="none" stroke={`url(#kinganGoldBevel${u})`} strokeWidth="2.8" filter={`url(#kinganGoldReliefFilter${u})`} />
        <circle r="64" fill="none" stroke="#eab308" strokeWidth="0.9" opacity="0.75" />

        {/* Astrolabe Vernier Calibration Ticks */}
        <g stroke="#fef08a" strokeLinecap="round">
          {Array.from({ length: 36 }).map((_, i) => {
            const angle = (i * 10 * Math.PI) / 180;
            const isMajor = i % 9 === 0;
            const isSemi = i % 3 === 0;
            const rIn = isMajor ? 62 : isSemi ? 64 : 66;
            const rOut = isMajor ? 74 : isSemi ? 72 : 70;
            const x1 = (Math.cos(angle) * rIn).toFixed(2);
            const y1 = (Math.sin(angle) * rIn).toFixed(2);
            const x2 = (Math.cos(angle) * rOut).toFixed(2);
            const y2 = (Math.sin(angle) * rOut).toFixed(2);
            return (
              <line
                key={`vtick-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth={isMajor ? '1.6' : isSemi ? '1.0' : '0.6'}
                opacity={isMajor ? '0.9' : '0.6'}
              />
            );
          })}
        </g>

        {/* 4 Cardinal Cleaving Crosshairs (Hairline Reticle) */}
        <line x1="0" y1="-84" x2="0" y2="84" stroke="#fef08a" strokeWidth="0.9" opacity="0.7" strokeDasharray="6 3" />
        <line x1="-84" y1="0" x2="84" y2="0" stroke="#fef08a" strokeWidth="0.9" opacity="0.7" strokeDasharray="6 3" />

        {/* 4 Intercardinal Micro-Prism Pips (45°, 135°, 225°, 315°) */}
        {[45, 135, 225, 315].map(deg => (
          <g key={`pip-${deg}`} transform={`rotate(${deg})`}>
            <line x1="0" y1="-62" x2="0" y2="-74" stroke="#facc15" strokeWidth="1.2" />
            <polygon points="0,-72 -2.8,-68 0,-64 2.8,-68" fill="#fde047" stroke="#854d0e" strokeWidth="0.5" />
            <circle cx="0" cy="-68" r="1.2" fill="#ffffff" />
          </g>
        ))}

        {/* 4 Cardinal Cleaving Prism Wedges (3D Chiseled Gold Blades) */}
        {[0, 90, 180, 270].map(deg => (
          <g key={`wedge-${deg}`} transform={`rotate(${deg})`}>
            {/* Outer Cleaving Chevron Flare */}
            <polygon points="0,-86 -6,-78 -2.5,-79 0,-82 2.5,-79 6,-78" fill="#fef08a" opacity="0.85" />

            {/* Left Facet (Illuminated 3D Gold Plane) */}
            <polygon
              points="0,-84 -6,-78 -4.5,-68 -6.5,-52 0,-34"
              fill="#fde047"
              stroke="#ca8a04"
              strokeWidth="0.6"
            />
            {/* Right Facet (Burnished Shadow Gold Plane) */}
            <polygon
              points="0,-84 6,-78 4.5,-68 6.5,-52 0,-34"
              fill="#b45309"
              stroke="#78350f"
              strokeWidth="0.6"
            />
            {/* Razor Spine Ridge (Specular Highlight Line) */}
            <line x1="0" y1="-84" x2="0" y2="-34" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />

            {/* Master Ring Diamond Setting Inset */}
            <polygon points="0,-73 -3.5,-68 0,-63 3.5,-68" fill="#ffffff" stroke="#ca8a04" strokeWidth="0.8" />
            <circle cx="0" cy="-68" r="1.3" fill="#ca8a04" />
          </g>
        ))}

        {/* Calibrated Focal Pupil Structure */}
        <g id="calibrated_focal_pupil">
          {/* Outer Optical Reticle Gauge */}
          <circle r="24" fill="none" stroke="#facc15" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.8" />
          <circle r="19" fill="none" stroke="#ca8a04" strokeWidth="1.8" />

          {/* Pupil Bezel Cardinal Inset Notches */}
          {[0, 90, 180, 270].map(deg => (
            <line key={`pnot-${deg}`} x1="0" y1="-19" x2="0" y2="-24" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${deg})`} />
          ))}

          {/* Deep Obsidian Pupil Well */}
          <circle r="14" fill="#150e02" stroke="#eab308" strokeWidth="1.8" />

          {/* Amber Aperture Iris Disc */}
          <circle r="8" fill="#f59e0b" opacity="0.9" />
          <circle r="5" fill="#000000" />

          {/* 4-Point Focal Specular Spark */}
          <polygon points="0,-4 1,-1 4,0 1,1 0,4 -1,1 -4,0 -1,-1" fill="#ffffff" />
          <circle cx="-1.5" cy="-1.5" r="1.5" fill="#ffffff" />
        </g>
      </g>
    );
  }

  // =========================================================================
  // 5.7. AOIGAN (OCEANIC SHINKAI VORTEX — 4 CANONICAL STAGES)
  // Standard: AAA Mobile Photorealistic Oceanic PBR Optics & Fluid Dynamics
  // =========================================================================
  if (fam.includes('aoigan') || stage.includes('aoigan') || pat.includes('aoigan')) {
    const isAwakened = stage === 'aoigan_awakened' || pat === 'aoigan_awakened';
    const isStage3 = stage === 'aoigan_3' || pat === 'aoigan_3';
    const isStage2 = stage === 'aoigan_2' || pat === 'aoigan_2';

    // Responsive LOD thresholds
    const isMicro = size <= 32;   // 28px CharacterCreatorModal Grid
    const isMini = size <= 48;    // 38px TopMenu / DojutsuBadgeMini
    const isMacro = size >= 200;  // 300px+ Fullscreen Flash

    // Calibrated stroke parameters
    const swOuter = isMicro ? 9.5 : (isMini ? 6.5 : 2.4);
    const swMid   = isMicro ? 8.0 : (isMini ? 5.2 : 1.8);
    const swDrop  = isMicro ? 7.5 : (isMini ? 4.8 : 1.8);
    const swPetal = isMicro ? 8.5 : (isMini ? 5.8 : 2.2);

    // =======================================================================
    // A. AWAKENED STAGE: 6 CHITINOUS FISH-SCALE BLADES / ABYSSAL SOVEREIGN
    // «Глубинная Бездна / Доспех Глубин Гёрин но Ёрой»
    // =======================================================================
    if (isAwakened) {
      return (
        <g id={`aoigan_awakened_master${u}`}>
          {/* 1. Outer Deep Trench Pressure Boundary (r=84) */}
          <circle r="84" fill="none" stroke="#010a12" strokeWidth={swOuter + 3.5} />
          <circle r="84" fill="none" stroke="#082f49" strokeWidth={swOuter} strokeDasharray={isMini ? '8 4' : '16 6 4 6'} />

          {!isMini && (
            <>
              {/* 2. Bioluminescent Trench Caustic Lattice (Inter-Petal Caustic Webbing) */}
              {[30, 90, 150, 210, 270, 330].map(deg => (
                <g key={`caustic_${deg}`} transform={`rotate(${deg})`}>
                  {/* Trench Caustic Radial Spine */}
                  <line x1="0" y1="-24" x2="0" y2="-80" stroke="#010a12" strokeWidth="3.2" />
                  <line x1="0" y1="-24" x2="0" y2="-80" stroke={`url(#aoiganCausticBeamGrad${u})`} strokeWidth="1.8" />
                  {/* Inter-Petal Pressure Diamond / Caustic Node */}
                  <polygon points="0,-68 -5,-62 0,-56 5,-62" fill="#021c27" stroke="#22d3ee" strokeWidth="1.2" />
                  <circle cx="0" cy="-62" r="2.2" fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
                  {/* Micro Caustic Webbing */}
                  <path d="M -12,-52 Q 0,-44 12,-52" fill="none" stroke="#38bdf8" strokeWidth="0.8" opacity="0.65" />
                </g>
              ))}

              {/* 3. Mid Articulation Ring (r=48) */}
              <circle r="48" fill="none" stroke="#010a12" strokeWidth={swMid + 3.0} />
              <circle r="48" fill="none" stroke="#0284c7" strokeWidth={swMid} strokeDasharray="10 5" opacity="0.85" />
            </>
          )}

          {/* 4. 6 Overlapping Chitinous Fish-Scale Petals/Blades (Gyorin no Yoroi) */}
          {[0, 60, 120, 180, 240, 300].map(deg => (
            <g key={`scale_${deg}`} transform={`rotate(${deg})`}>
              {/* A. Obsidian Armor Shadow Underlay */}
              <path
                d="M 0,-85 C 15,-76 22,-58 19,-42 C 16,-30 10,-20 0,-16 C -10,-20 -16,-30 -19,-42 C -22,-58 -15,-76 0,-85 Z"
                fill="#010911"
                stroke="#010911"
                strokeWidth={swPetal + 4.5}
                strokeLinejoin="round"
              />

              {/* B. Left Chitinous Facet (Abyssal Shadow Chamfer) */}
              <path
                d="M 0,-85 C -15,-76 -22,-58 -19,-42 C -16,-30 -10,-20 0,-16 Z"
                fill={`url(#aoiganScaleLeftFacetGrad${u})`}
                stroke="#034e7b"
                strokeWidth={isMicro ? swPetal : 1.2}
                strokeLinejoin="round"
              />

              {/* C. Right Chitinous Facet (Luminous Sapphire Highlight Chamfer) */}
              <path
                d="M 0,-85 C 15,-76 22,-58 19,-42 C 16,-30 10,-20 0,-16 Z"
                fill={`url(#aoiganScaleRightFacetGrad${u})`}
                stroke="#06b6d4"
                strokeWidth={isMicro ? swPetal : 1.2}
                strokeLinejoin="round"
              />

              {!isMicro && (
                <>
                  {/* D. Sapphire Crystalline Facets (Apex Rhombus & Chitinous Prow) */}
                  {/* Left Crystalline Bevel Facet */}
                  <polygon
                    points="0,-85 -10,-68 0,-62"
                    fill={`url(#aoiganFacetShadeGrad${u})`}
                    stroke="#0284c7"
                    strokeWidth="0.8"
                  />
                  {/* Right Crystalline Bevel Facet */}
                  <polygon
                    points="0,-85 10,-68 0,-62"
                    fill={`url(#aoiganFacetGlintGrad${u})`}
                    stroke="#38bdf8"
                    strokeWidth="0.8"
                  />

                  {/* E. Transverse Chitinous Scale Articulation Ridge (Gyorin Plate Step) */}
                  <path
                    d="M -16,-44 Q 0,-38 16,-44"
                    fill="none"
                    stroke="#010911"
                    strokeWidth="3.0"
                  />
                  <path
                    d="M -16,-44 Q 0,-38 16,-44"
                    fill="none"
                    stroke={`url(#aoiganScaleRidgeGrad${u})`}
                    strokeWidth="1.8"
                  />

                  {/* F. 3D Sapphire Center Crystalline Spine (Specular Ridge) */}
                  <line x1="0" y1="-83" x2="0" y2="-18" stroke="#010911" strokeWidth="2.8" />
                  <line x1="0" y1="-83" x2="0" y2="-18" stroke="#ffffff" strokeWidth={isMini ? 1.4 : 1.8} strokeLinecap="round" />
                  <line x1="0" y1="-83" x2="0" y2="-45" stroke="#bae6fd" strokeWidth={isMini ? 0.9 : 1.2} strokeLinecap="round" />
                </>
              )}

              {/* G. Bioluminescent Scale Node (Glistening Hydro Core at y=-58) */}
              <circle cx="0" cy="-58" r={isMicro ? 5.5 : 4.0} fill="#011422" stroke="#22d3ee" strokeWidth={isMicro ? 2.2 : 1.4} />
              <circle cx="0" cy="-58" r={isMicro ? 2.8 : 2.0} fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
            </g>
          ))}

          {/* 5. Abyssal Pressure Core & Sovereign Singularity Chamber */}
          <circle r={isMicro ? 24 : 18} fill="#01080e" stroke="#0891b2" strokeWidth={swMid + 1.2} />
          <circle r={isMicro ? 15 : 12} fill={`url(#aoiganCoreSingularityGrad${u})`} stroke="#22d3ee" strokeWidth={swMid * 0.75} />
          {!isMicro && (
            <polygon
              points="0,-12 10.4,-6 10.4,6 0,12 -10.4,6 -10.4,-6"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              opacity="0.85"
            />
          )}
          <circle r={isMicro ? 6.5 : 4.8} fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
        </g>
      );
    }

    // =======================================================================
    // B. STAGE 3: 3 VORTEX HYDRO-DROPLETS (0°, 120°, 240° — SHINKAI NO UZUMAKI)
    // =======================================================================
    if (isStage3) {
      return (
        <g id={`aoigan_3_master${u}`}>
          {/* 1. Outer Oceanic Pressure Ring (r=74 Isobar) */}
          <circle r="74" fill="none" stroke="#010e17" strokeWidth={swOuter + 3.0} />
          <circle r="74" fill="none" stroke="#0369a1" strokeWidth={swOuter * 0.8} strokeDasharray={isMini ? '8 4' : '12 4 4 4'} opacity="0.8" />

          {/* 2. Mid Maelstrom Shear Ring (r=52) */}
          <circle r="52" fill="none" stroke="#010e17" strokeWidth={swMid + 2.5} />
          <circle r="52" fill="none" stroke={`url(#aoiganCyanTideGrad${u})`} strokeWidth={swMid} />

          {/* 3. Interlocking Spiral Flow Paths (Triskelion of the Deep / Shinkai no Udzu) */}
          {[0, 120, 240].map(deg => (
            <g key={`spiral_${deg}`} transform={`rotate(${deg})`}>
              {/* Obsidian Underlay for Spiral */}
              <path
                d="M 6,-74 C 30,-68 54,-42 48,-12 C 42,18 16,30 2,24 C -10,20 -16,8 -10,0"
                fill="none"
                stroke="#010e17"
                strokeWidth={swMid + 3.2}
                strokeLinecap="round"
              />
              {/* Primary Spiral Flow Path */}
              <path
                d="M 6,-74 C 30,-68 54,-42 48,-12 C 42,18 16,30 2,24 C -10,20 -16,8 -10,0"
                fill="none"
                stroke={`url(#aoiganSpiralGrad${u})`}
                strokeWidth={swMid}
                strokeLinecap="round"
                strokeDasharray={isMini ? undefined : '18 4 6 4'}
              />
              {!isMini && (
                <path
                  d="M 10,-70 C 28,-62 46,-38 40,-14 C 34,10 14,20 4,16"
                  fill="none"
                  stroke="#e0f7fa"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  opacity="0.6"
                />
              )}
            </g>
          ))}

          {/* 4. 3 Vortex Hydro-Droplets (Dynamic Swept Vortex Silhouette at 0°, 120°, 240°) */}
          {[0, 120, 240].map(deg => (
            <g key={`drop_${deg}`} transform={`rotate(${deg})`}>
              {/* Swept Vortex Droplet Obsidian Depth Cushion */}
              <path
                d="M 6,-75 C 15,-66 18,-54 15,-44 C 12,-32 4,-26 -3,-27 C -10,-28 -15,-35 -14,-47 C -13,-59 -4,-70 6,-75 Z"
                fill="#010b14"
                stroke="#010b14"
                strokeWidth={swDrop + 4.2}
              />
              {/* 3D Vortex Droplet Body */}
              <path
                d="M 6,-75 C 15,-66 18,-54 15,-44 C 12,-32 4,-26 -3,-27 C -10,-28 -15,-35 -14,-47 C -13,-59 -4,-70 6,-75 Z"
                fill={`url(#aoiganDropletBodyGrad${u})`}
                stroke="#06b6d4"
                strokeWidth={swDrop}
              />

              {!isMicro && (
                <>
                  {/* Vortex Specular Crest */}
                  <path
                    d="M 4,-71 C -1,-64 -9,-55 -8,-45 C -7,-37 -3,-31 2,-29"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={isMini ? 1.4 : 1.8}
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  {/* Vortex Trailing Rim Reflex */}
                  <path
                    d="M 8,-68 C 14,-60 15,-51 12,-43"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.0"
                    strokeLinecap="round"
                    opacity="0.6"
                  />
                </>
              )}

              {/* Inner Bioluminescent Node (Glowing Oceanic Pearl at y=-45) */}
              <circle cx="0" cy="-45" r={isMicro ? 6.5 : (isMini ? 5.5 : 7.2)} fill={`url(#aoiganNodeGlowGrad${u})`} />
              <circle cx="0" cy="-45" r={isMicro ? 3.8 : 3.0} fill="#ffffff" stroke="#22d3ee" strokeWidth={isMicro ? 1.8 : 1.2} />
              <circle cx="-1" cy="-46.2" r={isMicro ? 1.5 : 1.1} fill="#ffffff" />
            </g>
          ))}

          {/* 5. Abyssal Maelstrom Eye (Core Singularity) */}
          <circle r={isMicro ? 22 : 16} fill="#010a12" stroke="#0891b2" strokeWidth={swMid + 1.0} />
          <circle r={isMicro ? 12 : 9.5} fill={`url(#aoiganEyeSingularityGrad${u})`} stroke="#06b6d4" strokeWidth={swMid * 0.7} />
          <circle r={isMicro ? 5.8 : 4.2} fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
        </g>
      );
    }

    // =======================================================================
    // C. STAGE 2: 2 BALANCED HYDRO-DROPLETS (0° and 180° OPPOSING POLES)
    // =======================================================================
    if (isStage2) {
      return (
        <g id={`aoigan_2_master${u}`}>
          {/* 1. Counter-Current Outer Ripple Ring (r=68, Clockwise Flow) */}
          <circle r="68" fill="none" stroke="#010e17" strokeWidth={swOuter + 3.8} />
          <circle r="68" fill="none" stroke={`url(#aoiganCyanTideGrad${u})`} strokeWidth={swOuter} />

          {/* 2. Counter-Current Middle Ripple Ring (r=50, Counter-Clockwise Flow) */}
          <circle r="50" fill="none" stroke="#010e17" strokeWidth={swMid + 2.5} />
          <circle r="50" fill="none" stroke="#0284c7" strokeWidth={swMid} strokeDasharray={isMini ? '8 4' : '10 5 4 5'} />

          {!isMini && (
            <>
              {/* 3. Inner Capillary Ripple Ring (r=32) */}
              <circle r="32" fill="none" stroke="#010e17" strokeWidth={swMid + 1.8} />
              <circle r="32" fill="none" stroke="#06b6d4" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.8" />

              {/* 4. Fluid Circulation Arcs (Laminar Flow Connecting 0° and 180°) */}
              {/* Right Flank Sweeping Current Arc (0° -> 180°) */}
              <path
                d="M 10,-42 C 40,-32 55,-14 55,0 C 55,14 40,32 10,42"
                fill="none"
                stroke="#010e17"
                strokeWidth={swMid + 3.0}
              />
              <path
                d="M 10,-42 C 40,-32 55,-14 55,0 C 55,14 40,32 10,42"
                fill="none"
                stroke={`url(#aoiganCurrentRightGrad${u})`}
                strokeWidth={swMid}
                strokeDasharray="14 4 4 4"
              />
              {/* Outer Current Guide Ripple Right */}
              <path
                d="M 8,-48 C 45,-38 62,-16 62,0 C 62,16 45,38 8,48"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.9"
                strokeDasharray="4 6"
                opacity="0.65"
              />

              {/* Left Flank Sweeping Current Arc (180° -> 0°) */}
              <path
                d="M -10,42 C -40,32 -55,14 -55,0 C -55,-14 -40,-32 -10,-42"
                fill="none"
                stroke="#010e17"
                strokeWidth={swMid + 3.0}
              />
              <path
                d="M -10,42 C -40,32 -55,14 -55,0 C -55,-14 -40,-32 -10,-42"
                fill="none"
                stroke={`url(#aoiganCurrentLeftGrad${u})`}
                strokeWidth={swMid}
                strokeDasharray="14 4 4 4"
              />
              {/* Outer Current Guide Ripple Left */}
              <path
                d="M -8,48 C -45,38 -62,16 -62,0 C -62,-16 -45,-38 -8,-48"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.9"
                strokeDasharray="4 6"
                opacity="0.65"
              />

              {/* Equator Laminar Flow Nodes at (+/-55, 0) */}
              <g transform="translate(55, 0)">
                <circle r="4.2" fill="#011420" stroke="#06b6d4" strokeWidth="1.2" />
                <circle r="2.0" fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
              </g>
              <g transform="translate(-55, 0)">
                <circle r="4.2" fill="#011420" stroke="#06b6d4" strokeWidth="1.2" />
                <circle r="2.0" fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
              </g>
            </>
          )}

          {/* 5. Two Balanced Hydro-Droplets at Opposing Oceanic Poles (0° and 180°) */}
          {[0, 180].map(deg => (
            <g key={`drop_${deg}`} transform={`rotate(${deg})`}>
              {/* Obsidian Depth Cushion */}
              <path
                d="M 0,-76 C 7,-71 15,-61 15,-47 C 15,-36 8,-29 0,-29 C -8,-29 -15,-36 -15,-47 C -15,-61 -7,-71 0,-76 Z"
                fill="#010b14"
                stroke="#010b14"
                strokeWidth={swDrop + 4.2}
              />
              {/* 3D Hydrodynamic Teardrop Body */}
              <path
                d="M 0,-76 C 7,-71 15,-61 15,-47 C 15,-36 8,-29 0,-29 C -8,-29 -15,-36 -15,-47 C -15,-61 -7,-71 0,-76 Z"
                fill={`url(#aoiganDropletBodyGrad${u})`}
                stroke="#06b6d4"
                strokeWidth={swDrop}
              />

              {!isMicro && (
                <>
                  {/* Fluid Surface Left Chamfer (Specular Crest) */}
                  <path
                    d="M -1.5,-72 C -6,-64 -11,-56 -11,-47 C -11,-40 -7,-33 -1,-31"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={isMini ? 1.4 : 1.8}
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  {/* Ambient Rim Reflex */}
                  <path
                    d="M 2,-69 C 6,-62 10,-55 10,-47 C 10,-41 7,-34 2,-32"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.0"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                </>
              )}

              {/* Inner Bioluminescent Node (Glowing Oceanic Pearl at y=-47) */}
              <circle cx="0" cy="-47" r={isMicro ? 6.5 : (isMini ? 5.5 : 7.5)} fill={`url(#aoiganNodeGlowGrad${u})`} />
              <circle cx="0" cy="-47" r={isMicro ? 3.8 : 3.0} fill="#ffffff" stroke="#22d3ee" strokeWidth={isMicro ? 1.8 : 1.2} />
              <circle cx="-1" cy="-48.2" r={isMicro ? 1.5 : 1.1} fill="#ffffff" />
            </g>
          ))}

          {/* Central Oceanic Pressure Core */}
          <circle r={isMicro ? 20 : 15} fill="#010c14" stroke="#0891b2" strokeWidth={swMid + 0.8} />
          <circle r={isMicro ? 11 : 8.5} fill="#021c27" stroke="#06b6d4" strokeWidth={swMid * 0.7} />
          <circle r={isMicro ? 5.5 : 4.0} fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
        </g>
      );
    }

    // =======================================================================
    // D. STAGE 1: 1 MASTER DROP OF THE DEEP TIDE (0°)
    // =======================================================================
    const tickCount = isMini ? 12 : 36;
    return (
      <g id={`aoigan_1_master${u}`}>
        {/* Outer Tidal Contour Ring (r=68) Obsidian Shadow */}
        <circle r="68" fill="none" stroke="#010e17" strokeWidth={swOuter + 3.8} />
        {/* Outer Tidal Contour Ring Primary */}
        <circle r="68" fill="none" stroke={`url(#aoiganCyanTideGrad${u})`} strokeWidth={swOuter} />

        {!isMini && (
          <>
            {/* Secondary Inner Resonant Ripple (r=44) */}
            <circle r="44" fill="none" stroke="#010e17" strokeWidth={swMid + 2.5} />
            <circle r="44" fill="none" stroke="#0891b2" strokeWidth={swMid} strokeDasharray="6 4" opacity="0.8" />

            {/* Astrolabe Tidal Calibration Ticks */}
            <g stroke="#38bdf8" strokeLinecap="round">
              {Array.from({ length: tickCount }).map((_, i) => {
                const deg = i * (360 / tickCount);
                const isMajor = i % (tickCount / 4) === 0;
                const isSemi = i % (tickCount / 12) === 0;
                const rIn = isMajor ? 62 : (isSemi ? 64 : 66);
                const rOut = isMajor ? 74 : (isSemi ? 72 : 70);
                const rad = ((deg - 90) * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={(Math.cos(rad) * rIn).toFixed(1)}
                    y1={(Math.sin(rad) * rIn).toFixed(1)}
                    x2={(Math.cos(rad) * rOut).toFixed(1)}
                    y2={(Math.sin(rad) * rOut).toFixed(1)}
                    strokeWidth={isMajor ? 1.6 : (isSemi ? 1.0 : 0.6)}
                    opacity={isMajor ? 0.95 : (isSemi ? 0.7 : 0.4)}
                  />
                );
              })}
            </g>
          </>
        )}

        {/* 4 Cardinal Oceanic Anchor Studs (90°, 180°, 270°) */}
        {[90, 180, 270].map(deg => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const cx = +(Math.cos(rad) * 68).toFixed(1);
          const cy = +(Math.sin(rad) * 68).toFixed(1);
          return (
            <g key={`stud_${deg}`} transform={`translate(${cx}, ${cy})`}>
              <circle r={isMicro ? 4.5 : 3.2} fill="#011420" stroke="#06b6d4" strokeWidth={isMicro ? 2.0 : 1.2} />
              <circle r={isMicro ? 2.2 : 1.4} fill="#ffffff" />
            </g>
          );
        })}

        {/* Master Hydrodynamic Teardrop at 0° (North Pole) */}
        <g transform="rotate(0)">
          {/* 1. Obsidian Depth Cushion (Prevents color bleed against stroma) */}
          <path
            d="M 0,-76 C 7,-71 15,-61 15,-47 C 15,-36 8,-29 0,-29 C -8,-29 -15,-36 -15,-47 C -15,-61 -7,-71 0,-76 Z"
            fill="#010b14"
            stroke="#010b14"
            strokeWidth={swDrop + 4.2}
          />
          {/* 2. Primary 3D Hydrodynamic Teardrop Body */}
          <path
            d="M 0,-76 C 7,-71 15,-61 15,-47 C 15,-36 8,-29 0,-29 C -8,-29 -15,-36 -15,-47 C -15,-61 -7,-71 0,-76 Z"
            fill={`url(#aoiganDropletBodyGrad${u})`}
            stroke="#06b6d4"
            strokeWidth={swDrop}
          />

          {!isMicro && (
            <>
              {/* 3. Fluid Surface Left Chamfer (Specular Crest) */}
              <path
                d="M -1.5,-72 C -6,-64 -11,-56 -11,-47 C -11,-40 -7,-33 -1,-31"
                fill="none"
                stroke="#ffffff"
                strokeWidth={isMini ? 1.4 : 1.8}
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* 4. Subtle Ambient Rim Reflex (Right Flank) */}
              <path
                d="M 2,-69 C 6,-62 10,-55 10,-47 C 10,-41 7,-34 2,-32"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.0"
                strokeLinecap="round"
                opacity="0.5"
              />
            </>
          )}

          {/* 5. Inner Bioluminescent Node (Glowing Oceanic Pearl at y=-47) */}
          <circle cx="0" cy="-47" r={isMicro ? 6.5 : (isMini ? 5.5 : 7.5)} fill={`url(#aoiganNodeGlowGrad${u})`} />
          <circle cx="0" cy="-47" r={isMicro ? 3.8 : 3.0} fill="#ffffff" stroke="#22d3ee" strokeWidth={isMicro ? 1.8 : 1.2} />
          <circle cx="-1" cy="-48.2" r={isMicro ? 1.5 : 1.1} fill="#ffffff" />
        </g>

        {/* Central Oceanic Pupil / Pressure Core */}
        <circle r={isMicro ? 20 : 15} fill="#010c14" stroke="#0891b2" strokeWidth={swMid + 0.8} />
        <circle r={isMicro ? 11 : 8.5} fill="#021c27" stroke="#06b6d4" strokeWidth={swMid * 0.7} />
        <circle r={isMicro ? 5.5 : 4.0} fill="#ffffff" filter={`url(#hotspotGlowFilter${u})`} />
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

    // 3. MADARA MS (100% Databook/Anime Canonical Tri-Ring Cloverleaf Master)
    case MANGEKYO_PATTERNS.MADARA_MS:
      return (
        <g id="madara_ms_canonical_pbr">
          {/* A. Outer Sealing Border & Top Chamfer Hairline */}
          <circle r="85" fill="none" stroke="#040406" strokeWidth="4.5" />
          <circle r="83.2" fill="none" stroke="#551219" strokeWidth="0.8" opacity="0.6" />

          {/* B. Monolithic Obsidian Cloverleaf Blade Body with 3D Bevel Stroke */}
          <g fill="#040406" stroke={`url(#madaraBladeBevel${u})`} strokeWidth="1.6" strokeLinejoin="round">
            {/* 3 Circular Tomoe Heads at 0°, 120°, 240° */}
            {[0, 120, 240].map((deg) => (
              <circle
                key={`madara-head-${deg}`}
                cx="0"
                cy="-49"
                r="22"
                transform={`rotate(${deg})`}
              />
            ))}

            {/* 3 Continuous Sweeping Arc Bridges looping smoothly around the central pupil */}
            {[0, 120, 240].map((deg) => (
              <path
                key={`madara-bridge-${deg}`}
                d="M 0,-27 C 11.55,-27 29.16,3.5 23.38,13.5 L 38.6,2.8 C 33,-6.5 25,-22.5 16.8,-34.9 Z"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>

          {/* C. Metallic Anisotropic Specular Highlights on the Arcs */}
          <g stroke={`url(#madaraMetallicSheen${u})`} strokeWidth="1.3" fill="none" opacity="0.85" pointerEvents="none">
            {[0, 120, 240].map((deg) => (
              <path
                key={`madara-glint-${deg}`}
                d="M 0,-69.5 C 13,-69.5 24,-58 27.5,-40 C 29.5,-23 25,-8 19.5,5"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>

          {/* D. 3 Circular Deep Crimson Windows (Apertures showing glowing stroma beneath) */}
          {[0, 120, 240].map((deg) => (
            <g key={`madara-window-group-${deg}`} transform={`rotate(${deg})`}>
              {/* Recessed Glowing Crimson Window Cavity */}
              <circle
                cx="0"
                cy="-49"
                r="12.8"
                fill={`url(#madaraWindowDepth${u})`}
              />
              {/* Inner Chamfer Occlusion Stroke */}
              <circle
                cx="0"
                cy="-49"
                r="12.8"
                fill="none"
                stroke="#140204"
                strokeWidth="1.4"
              />
              {/* Glowing Inner Aperture Accent */}
              <circle
                cx="0"
                cy="-49"
                r="6.2"
                fill="#ff1f38"
                opacity="0.45"
              />
              {/* Window Ambient Stroma Specular Glint */}
              <circle
                cx="-3.6"
                cy="-52.6"
                r="2.0"
                fill="#ffffff"
                opacity={deg === 120 ? "0.75" : "0.4"}
                filter={`url(#hotspotGlowFilter${u})`}
              />
            </g>
          ))}

          {/* E. Central Multi-Tiered Pupil Core (r ~ 15px) */}
          <circle r="15.5" fill="#020203" stroke="#2b0005" strokeWidth="1.4" />
          <circle r="13.8" fill="#010101" />

          {/* Incandescent Crimson Inner Pupil Aperture */}
          <circle r="6.5" fill="#880008" stroke="#020202" strokeWidth="0.8" />
          <circle r="3.2" fill="#c00012" opacity="0.65" />

          {/* Primary High-Energy 5500K Corneal Apex Glint */}
          <circle
            cx="-2.6"
            cy="-2.6"
            r="2.8"
            fill="#ffffff"
            filter={`url(#hotspotGlowFilter${u})`}
          />
          {/* Secondary Counter-Reflex Glint */}
          <circle
            cx="3.2"
            cy="3.4"
            r="1.3"
            fill="#ffffff"
            opacity="0.65"
          />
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

          {/* 15. Madara MS: Directional 3D Blade Edge Chamfer Gradient (-45° Keylight) */}
          <linearGradient id={`madaraBladeBevel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8e202b" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#3d0a10" stopOpacity="0.80" />
            <stop offset="70%" stopColor="#140204" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#050102" stopOpacity="1.0" />
          </linearGradient>

          {/* 16. Madara MS: Anisotropic Metallic Sheen for Curved Loops */}
          <linearGradient id={`madaraMetallicSheen_${uid}`} x1="0%" y1="0%" x2="80%" y2="80%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="30%" stopColor="#ff4055" stopOpacity="0.35" />
            <stop offset="70%" stopColor="#2b050a" stopOpacity="0.0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.0" />
          </linearGradient>

          {/* 17. Madara MS: Window Depth Inset Gradient */}
          <radialGradient id={`madaraWindowDepth_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff2238" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#b30015" stopOpacity="0.90" />
            <stop offset="85%" stopColor="#5e0009" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1a0002" stopOpacity="1.0" />
          </radialGradient>

          {/* 18. Kingan: Directional 24k Polished Gold Bevel Gradient (-45° Key Light) */}
          <linearGradient id={`kinganGoldBevel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="12%" stopColor="#fff8d6" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#eab308" stopOpacity="0.90" />
            <stop offset="68%" stopColor="#a16207" stopOpacity="0.88" />
            <stop offset="82%" stopColor="#592b08" stopOpacity="0.92" />
            <stop offset="92%" stopColor="#ca8a04" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#78350f" stopOpacity="1" />
          </linearGradient>

          {/* 19. Kingan: High-Contrast Chiseled Gradient for Cuneiform Wedges */}
          <linearGradient id={`kinganRuneChisel_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="22%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ca8a04" stopOpacity="0.90" />
            <stop offset="80%" stopColor="#854d0e" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#240b02" stopOpacity="1" />
          </linearGradient>

          {/* 20. Kingan: Longitudinal Laser Beam Intensity Gradient */}
          <linearGradient id={`kinganLaserBeam_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="18%" stopColor="#fffdf0" stopOpacity="1" />
            <stop offset="42%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#eab308" stopOpacity="0.85" />
            <stop offset="92%" stopColor="#b45309" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0" />
          </linearGradient>

          {/* 21. Kingan: Transverse Laser Profile Across Beam Thickness */}
          <linearGradient id={`kinganLaserTransverse_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0" />
            <stop offset="20%" stopColor="#fef08a" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="80%" stopColor="#fef08a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>

          {/* 22. Kingan: High Dynamic Range Multi-Tier Laser Bloom Filter */}
          <filter id={`kinganLaserGlowFilter_${uid}`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="tightBloom" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.2" result="midBloom" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="8.5" result="wideBloom" />
            <feMerge>
              <feMergeNode in="wideBloom" />
              <feMergeNode in="midBloom" />
              <feMergeNode in="tightBloom" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 23. Kingan: Outer Solar Corona Radial Gradient */}
          <radialGradient id={`kinganSolarCoronaGrad_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffff5" stopOpacity="0.95" />
            <stop offset="22%" stopColor="#fef08a" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#facc15" stopOpacity="0.60" />
            <stop offset="70%" stopColor="#d97706" stopOpacity="0.32" />
            <stop offset="88%" stopColor="#78350f" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          {/* Compatibility Alias */}
          <radialGradient id={`kinganSunCore_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="25%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#eab308" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#1c0a00" stopOpacity="0.0" />
          </radialGradient>

          {/* 24. Kingan: Optical Prism Flare & Abbe Chromatic Dispersion Filter */}
          <filter id={`kinganPrismFlareFilter_${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="
              1.15 0    0    0 0.12
              0    1.08 0    0 0.08
              0    0    0.35 0 0
              0    0    0    1 0" result="warmPrismGlow" />
            <feMerge>
              <feMergeNode in="warmPrismGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 25. Kingan: Tactile 3D Metallic Drop-Shadow & Chisel Filter */}
          <filter id={`kinganGoldReliefFilter_${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3.2" stdDeviation="2.4" floodColor="#1a0800" floodOpacity="0.88" />
          </filter>

          {/* 26. Kingan: Solar Corona Volumetric Blur Filter */}
          <filter id={`kinganCoronaFilter_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="coronaBlur" />
            <feMerge>
              <feMergeNode in="coronaBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 27. Aoigan: Directional 3D Water-Blade Bevel Gradient (-45° Key Light) */}
          <linearGradient id={`aoiganWaterBladeBevel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.98" />
            <stop offset="22%" stopColor="#67e8f9" stopOpacity="0.88" />
            <stop offset="48%" stopColor="#0891b2" stopOpacity="0.82" />
            <stop offset="76%" stopColor="#0369a1" stopOpacity="0.90" />
            <stop offset="92%" stopColor="#082f49" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#020617" stopOpacity="1.0" />
          </linearGradient>

          {/* 28. Aoigan: Anisotropic Aquatic Sheen for Razor Hydrofoil Edge */}
          <linearGradient id={`aoiganWaterBladeSheen_${uid}`} x1="0%" y1="0%" x2="80%" y2="80%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.90" />
            <stop offset="24%" stopColor="#a5f3fc" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#0284c7" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.0" />
          </linearGradient>

          {/* 29. Aoigan: Bioluminescent Pulse Core Gradient (Deep-sea Luciferin Glow) */}
          <radialGradient id={`aoiganBiolumCore_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="22%" stopColor="#ecfeff" stopOpacity="0.95" />
            <stop offset="42%" stopColor="#00f5ff" stopOpacity="0.85" />
            <stop offset="68%" stopColor="#0891b2" stopOpacity="0.45" />
            <stop offset="88%" stopColor="#0f2b5c" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.0" />
          </radialGradient>

          {/* 30. Aoigan: Abyssal Depth Refraction Radial Gradient (Beer-Lambert Ocean Volume Absorption) */}
          <radialGradient id={`aoiganAbyssalRefraction_${uid}`} cx="42%" cy="38%" r="65%" fx="38%" fy="34%">
            <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.42" />
            <stop offset="25%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="52%" stopColor="#0891b2" stopOpacity="0.35" />
            <stop offset="74%" stopColor="#0369a1" stopOpacity="0.65" />
            <stop offset="90%" stopColor="#0f172a" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
          </radialGradient>

          {/* 31. Aoigan: Bioluminescent Caustic Bloom Filter */}
          <filter id={`aoiganBiolumBloom_${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.0" result="blur1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.8" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* 32. Aoigan: Fluid Hydrodynamic Wave Refraction Filter */}
          <filter id={`aoiganWaterRefraction_${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.038 0.045" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="displaced" />
            <feBlend in="SourceGraphic" in2="displaced" mode="overlay" />
          </filter>

          {/* 33. Aoigan: Cyan Tide Ring Gradient */}
          <linearGradient id={`aoiganCyanTideGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0f7fa" stopOpacity="1.0" />
            <stop offset="25%" stopColor="#22d3ee" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#0284c7" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#034e7b" stopOpacity="1.0" />
          </linearGradient>

          {/* 34. Aoigan: Primary Droplet Body Gradient */}
          <linearGradient id={`aoiganDropletBodyGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="1.0" />
            <stop offset="35%" stopColor="#06b6d4" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#0284c7" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#034e7b" stopOpacity="1.0" />
          </linearGradient>

          {/* 35. Aoigan: Bioluminescent Node Glow Radial Gradient */}
          <radialGradient id={`aoiganNodeGlowGrad_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#021820" stopOpacity="0.0" />
          </radialGradient>

          {/* 36. Aoigan: Right Flank Sweeping Current Gradient */}
          <linearGradient id={`aoiganCurrentRightGrad_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#083344" />
          </linearGradient>

          {/* 37. Aoigan: Left Flank Sweeping Current Gradient */}
          <linearGradient id={`aoiganCurrentLeftGrad_${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#083344" />
          </linearGradient>

          {/* 38. Aoigan: Spiral Maelstrom Flow Path Gradient */}
          <linearGradient id={`aoiganSpiralGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a5f3fc" />
            <stop offset="35%" stopColor="#06b6d4" />
            <stop offset="75%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>

          {/* 39. Aoigan: Eye Singularity Core Gradient */}
          <radialGradient id={`aoiganEyeSingularityGrad_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#0284c7" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#010a12" stopOpacity="0.0" />
          </radialGradient>

          {/* 40. Aoigan: Awakened Scale Left Facet (Abyssal Shadow) */}
          <linearGradient id={`aoiganScaleLeftFacetGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#0369a1" stopOpacity="0.95" />
            <stop offset="80%" stopColor="#075985" stopOpacity="1.0" />
            <stop offset="100%" stopColor="#011422" stopOpacity="1.0" />
          </linearGradient>

          {/* 41. Aoigan: Awakened Scale Right Facet (Sapphire Luminous Highlight) */}
          <linearGradient id={`aoiganScaleRightFacetGrad_${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e0f7fa" stopOpacity="1.0" />
            <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#0284c7" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="1.0" />
          </linearGradient>

          {/* 42. Aoigan: Awakened Scale Transverse Ridge Gradient */}
          <linearGradient id={`aoiganScaleRidgeGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#e0f7fa" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>

          {/* 43. Aoigan: Awakened Trench Caustic Beam */}
          <linearGradient id={`aoiganCausticBeamGrad_${uid}`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.0" />
            <stop offset="40%" stopColor="#22d3ee" stopOpacity="0.75" />
            <stop offset="85%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
          </linearGradient>

          {/* 44. Aoigan: Awakened Core Singularity */}
          <radialGradient id={`aoiganCoreSingularityGrad_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1.0" />
            <stop offset="25%" stopColor="#67e8f9" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#0284c7" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#01080e" stopOpacity="0.0" />
          </radialGradient>

          {/* 45. Aoigan: Sapphire Crystalline Facet Left (Shadow) */}
          <linearGradient id={`aoiganFacetShadeGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#082f49" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.6" />
          </linearGradient>

          {/* 46. Aoigan: Sapphire Crystalline Facet Right (Highlight) */}
          <linearGradient id={`aoiganFacetGlintGrad_${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.5" />
          </linearGradient>

          {/* Master Meniscus Circular Clip (r=88) */}
          <clipPath id={`sphereClip_${uid}`}>
            <circle cx="100" cy="100" r="88" />
          </clipPath>
        </defs>

        {/* Outer Solar Corona Aura for Kingan (Photorealistic Solar Wind Prominences) */}
        {(family === 'Kingan' || String(stageId || '').includes('kingan') || String(pattern || '').includes('kingan')) && (
          <g id={`kinganOuterCorona_${uid}`} pointerEvents="none">
            <circle
              cx="100"
              cy="100"
              r="104"
              fill={`url(#kinganSolarCoronaGrad_${uid})`}
              filter={`url(#kinganCoronaFilter_${uid})`}
              opacity="0.88"
            />
          </g>
        )}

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
                    <OrbPatternRenderer pattern={pattern} family={family} stageId={stageId} uid={uid} size={size} />
                  </g>
                )}
                {(rotation === 0 || isSpinning) && (
                  <OrbPatternRenderer pattern={pattern} family={family} stageId={stageId} uid={uid} size={size} />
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
