import React, { useState, useMemo } from 'react';
import { Artifact3DStage } from './common/Artifact3D';
import GlassSharinganOrb from './GlassSharinganOrb';
import { resolveDojutsuFamily, DOJUTSU_FAMILIES_META } from './EyeActivationOverlay';
import { getDojutsuById } from '../data/dojutsuData';
import { getDojutsuShaderConfig } from '../data/dojutsuShaderData.js';

/**
 * DojutsuOrb3D.jsx
 * 3D-Реликварная Сфера Додзюцу (Священные Глаза / Dojutsu Relic Orbs)
 * Стандарт: MLBB Masterpiece / Genshin Impact Relic UI.
 * 
 * Особенности архитектуры:
 * - Многослойный Z-стек (Multi-Plane Z-Stacking):
 *   [ Z: -40px ] Обратная динамическая тень
 *   [ Z: -25px ] Стихийная аура чакры (Chakra Corona Glow)
 *   [ Z: -10px ] Сакральное кольцо постамента с руническими насечками
 *   [ Z: +15px ] Физическая 3D-сфера GlassSharinganOrb (преломление, каустика, зрачок)
 *   [ Z: +35px ] Каллиграфический кандзи-картуш ступени
 *   [ Z: +45px ] Хромированный световой блик (Dynamic Specular Flare)
 *   [ Z: +65px ] Боевой HUD-тултип с квадро-сеткой характеристик
 * - Smooth Lerp Physics & Lissajous idle floating через Artifact3DStage.
 */
export default function DojutsuOrb3D({
  dojutsuId = 'mangekyo',
  pattern = null,
  size = 140,
  interactive = true,
  idleFloat = true,
  showTooltip = true,
  showKanji = true,
  onClick = null,
  className = ""
}) {
  const [isHovered, setIsHovered] = useState(false);
  const familyKey = resolveDojutsuFamily(dojutsuId);
  const meta = DOJUTSU_FAMILIES_META[familyKey] || DOJUTSU_FAMILIES_META.Sharingan;
  const dojutsu = getDojutsuById(dojutsuId);

  // Определение активного узора
  const activePattern = pattern || (
    dojutsuId === 'mangekyo' ? 'sasuke_ms' :
    dojutsuId === 'rinnegan_awakened' ? 'sasuke' :
    dojutsuId
  );

  // Канонический цвет ауры и шейдера
  const shaderConfig = useMemo(() => {
    return getDojutsuShaderConfig(activePattern, familyKey, dojutsuId);
  }, [activePattern, familyKey, dojutsuId]);

  const themeColor = shaderConfig?.causticGlow || shaderConfig?.fresnelColor || meta.color;

  return (
    <div 
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Artifact3DStage
        interactive={interactive}
        idleFloat={idleFloat}
        maxTilt={18}
        scaleOnHover={1.12}
        themeColor={themeColor}
        onClick={onClick}
        className="shrink-0"
      >
        <div 
          className="relative flex items-center justify-center" 
          style={{ transformStyle: 'preserve-3d', width: size, height: size }}
        >
          {/* Слой Z: -40px — Глубокая обратная тень */}
          <div 
            className="absolute rounded-full pointer-events-none transition-all duration-500"
            style={{
              width: size * 0.9,
              height: size * 0.9,
              background: 'radial-gradient(circle, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 72%)',
              transform: 'translateZ(-40px) translateY(12px)',
              filter: 'blur(8px)'
            }}
          />

          {/* Слой Z: -25px — Пульсирующая корона чакры (Chakra Corona Glow) */}
          <div 
            className="absolute rounded-full blur-xl pointer-events-none transition-opacity duration-500"
            style={{
              width: size * 1.35,
              height: size * 1.35,
              backgroundColor: themeColor,
              opacity: isHovered ? 0.72 : 0.38,
              transform: 'translateZ(-25px)'
            }}
          />

          {/* Слой Z: -10px — Сакральное руническое кольцо постамента */}
          <div 
            className="absolute rounded-full border border-dashed pointer-events-none transition-all duration-700"
            style={{
              width: size * 1.18,
              height: size * 1.18,
              borderColor: `${themeColor}85`,
              transform: isHovered ? 'translateZ(-10px) rotate(60deg) scale(1.05)' : 'translateZ(-10px) rotate(0deg) scale(1)'
            }}
          />

          {/* Слой Z: +15px — 3D Оптическая Сфера GlassSharinganOrb с живым слежением за курсором */}
          <div style={{ transform: 'translateZ(15px)' }}>
            <GlassSharinganOrb
              pattern={activePattern}
              family={familyKey}
              stageId={dojutsuId}
              size={size}
              isSpinning={isHovered}
              interactive={interactive}
              trackCursor={true}
            />
          </div>

          {/* Слой Z: +35px — Кандзи-картуш ступени */}
          {showKanji && (
            <span 
              className="absolute -bottom-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-black uppercase bg-black/95 border shadow-2xl pointer-events-none whitespace-nowrap tracking-wide"
              style={{
                borderColor: themeColor,
                color: themeColor,
                transform: 'translateZ(35px)',
                boxShadow: `0 4px 14px rgba(0,0,0,0.95), 0 0 12px ${themeColor}75`
              }}
            >
              {dojutsu?.badge || meta.kanji}
            </span>
          )}
        </div>
      </Artifact3DStage>

      {/* Слой Z: +65px — Боевой HUD-тултип с квадро-сеткой характеристик */}
      {showTooltip && isHovered && dojutsu && (
        <div 
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-60 p-3.5 rounded-2xl bg-zinc-950/98 border border-white/20 shadow-2xl backdrop-blur-xl z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-200 text-left"
          style={{ 
            boxShadow: `0 16px 36px rgba(0,0,0,0.95), 0 0 20px ${themeColor}35`,
            borderColor: `${themeColor}55`
          }}
        >
          {/* Шапка тултипа */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-md animate-pulse" style={{ backgroundColor: themeColor }} />
              <span className="text-xs font-black text-white truncate">
                {dojutsu.name || meta.name}
              </span>
            </div>
            <span 
              className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase shrink-0"
              style={{ borderColor: `${themeColor}60`, color: themeColor, backgroundColor: `${themeColor}15` }}
            >
              {meta.kanji}
            </span>
          </div>

          {/* Квадро-сетка параметров */}
          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono mb-2.5">
            <div className="bg-white/5 p-1.5 rounded-lg border border-white/5">
              <span className="text-zinc-400 block text-[8px] uppercase tracking-wider">Предвидение</span>
              <span className="text-cyan-300 font-bold">
                +{dojutsu.predvidenie || (dojutsu.stats?.predvidenie ? dojutsu.stats.predvidenie.replace(/[^\d]/g, '') : 0)}%
              </span>
            </div>
            <div className="bg-white/5 p-1.5 rounded-lg border border-white/5">
              <span className="text-zinc-400 block text-[8px] uppercase tracking-wider">Точность</span>
              <span className="text-emerald-300 font-bold">
                +{dojutsu.accuracy || 10}%
              </span>
            </div>
            <div className="bg-white/5 p-1.5 rounded-lg border border-white/5">
              <span className="text-zinc-400 block text-[8px] uppercase tracking-wider">
                {dojutsu.speedBonusPercent ? 'Скорость' : 'Усиление'}
              </span>
              <span className="text-amber-300 font-bold">
                +{dojutsu.speedBonusPercent || dojutsu.techniqueAmp || 15}%
              </span>
            </div>
            <div className="bg-white/5 p-1.5 rounded-lg border border-white/5">
              <span className="text-zinc-400 block text-[8px] uppercase tracking-wider">Расход / ход</span>
              <span className="text-rose-400 font-bold">
                {(dojutsu.upkeepNumber || (dojutsu.stats?.upkeep ? parseInt(dojutsu.stats.upkeep.replace(/\D/g, '')) : 0) || 1500).toLocaleString('ru-RU')}
              </span>
            </div>
          </div>

          {/* Описание и пассивки */}
          <p className="text-[10px] text-zinc-300 leading-relaxed font-sans line-clamp-3">
            {dojutsu.desc}
          </p>

          {/* Подсказка */}
          <div className="mt-2 pt-1.5 border-t border-white/10 text-[9px] text-zinc-400 font-sans flex items-center justify-between">
            <span>✨ Кликните для 3D-инспекции</span>
            <span className="text-amber-300 font-mono">MLBB 3D</span>
          </div>
        </div>
      )}
    </div>
  );
}
