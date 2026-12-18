import React, { useMemo } from 'react';
import GlassSharinganOrb from './GlassSharinganOrb';
import { resolveDojutsuFamily, DOJUTSU_FAMILIES_META } from './EyeActivationOverlay';
import { getDojutsuById } from '../data/dojutsuData';
import { getDojutsuShaderConfig } from '../data/dojutsuShaderData.js';

/**
 * DojutsuBadgeMini.jsx
 * Миниатюрная 3D-реликварная сфера Додзюцу для бокового меню (TopMenu) и боевых карточек
 * Гармонично размещается рядом с 3D-гербом клана (ClanEmblem3D).
 */
export default function DojutsuBadgeMini({
  dojutsuId = null,
  pattern = null,
  onClick = null,
  size = 38,
  isActive = false,
  className = ""
}) {
  const isDefaultEye = !dojutsuId || dojutsuId === 'none' || dojutsuId === 'auto';
  const familyKey = resolveDojutsuFamily(isDefaultEye ? 'sharingan_1' : dojutsuId);
  const meta = DOJUTSU_FAMILIES_META[familyKey] || DOJUTSU_FAMILIES_META.Sharingan;
  const dojutsu = isDefaultEye ? null : getDojutsuById(dojutsuId);

  const activePattern = pattern || (
    dojutsuId === 'mangekyo' ? 'sasuke_ms' :
    dojutsuId === 'rinnegan_awakened' ? 'sasuke' :
    dojutsuId
  );

  const shaderConfig = useMemo(() => {
    if (isDefaultEye) return null;
    return getDojutsuShaderConfig(activePattern, familyKey, dojutsuId);
  }, [isDefaultEye, activePattern, familyKey, dojutsuId]);

  if (isDefaultEye) {
    return (
      <div 
        onClick={onClick}
        title="Обычные глаза (нажмите для настройки или выбора додзюцу)"
        className={`w-9 h-9 rounded-full bg-zinc-900/90 border border-white/10 flex items-center justify-center text-xs opacity-60 hover:opacity-100 hover:border-amber-500/50 hover:bg-zinc-800 transition cursor-pointer select-none shrink-0 ${className}`}
      >
        🥋
      </div>
    );
  }

  const themeColor = shaderConfig?.causticGlow || shaderConfig?.fresnelColor || meta.color;

  return (
    <div 
      onClick={onClick}
      title={`Додзюцу: ${dojutsu?.name || meta.name} (${meta.kanji}). Нажмите для 3D-инспекции и боевой вспышки!`}
      className={`relative group flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Пульсирующий аура-контур активности */}
      <div 
        className={`absolute inset-0 rounded-full blur-md transition-opacity duration-300 pointer-events-none ${
          isActive ? 'opacity-90 animate-pulse' : 'opacity-40 group-hover:opacity-80'
        }`}
        style={{ backgroundColor: themeColor }}
      />

      {/* Внешний металлический безель ока */}
      <div 
        className="w-full h-full rounded-full p-[2px] shadow-xl flex items-center justify-center overflow-hidden border transition-colors duration-300"
        style={{ 
          borderColor: `${themeColor}b0`, 
          backgroundColor: '#020305',
          boxShadow: `0 4px 12px rgba(0,0,0,0.9), 0 0 8px ${themeColor}60`
        }}
      >
        <GlassSharinganOrb
          family={familyKey}
          stageId={dojutsuId}
          pattern={activePattern}
          size={size - 4}
          isSpinning={false}
          interactive={false}
          trackCursor={true}
        />
      </div>

      {/* Статусная точка боевой активности */}
      {isActive && (
        <span 
          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-black shadow-md animate-ping"
          style={{ backgroundColor: themeColor }}
        />
      )}
    </div>
  );
}
