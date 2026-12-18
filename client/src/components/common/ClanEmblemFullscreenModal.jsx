import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Shield, 
  Layers, 
  Info,
  Maximize2
} from 'lucide-react';
import { Artifact3DStage } from './Artifact3D';
import { CLAN_EMBLEMS } from '../../data/clanEmblemsData';
import { audioManager } from '../../utils/audioManager';

/**
 * ClanEmblemFullscreenModal.jsx
 * Интерактивный полноэкранный музей-просмотрщик 3D-медальонов кланов.
 * 
 * Возможности:
 * - Полноэкранный кинематографичный режим на весь экран
 * - Сверхвысокое разрешение 3D CGI рендера с живой физикой параллакса (3D Tilt)
 * - Зуммирование (+ / - / сброс) для разглядывания микрорельефа, чеканки, кандзи и драгоценных камней
 * - Листание всех 19 кланов стрелками (клавиатура ← / → или кнопки)
 * - Подробная геральдическая карточка, стихийный бейдж, священный девиз и сакральное описание реликвии
 */
export default function ClanEmblemFullscreenModal({
  initialEmblemId,
  isOpen,
  onClose
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const lastSwitchTimeRef = useRef(0);

  // Установка начального индекса при открытии
  useEffect(() => {
    if (initialEmblemId) {
      const idx = CLAN_EMBLEMS.findIndex(e => e.id === initialEmblemId);
      if (idx !== -1) setCurrentIndex(idx);
    }
    setZoomLevel(1);
  }, [initialEmblemId, isOpen]);

  const currentEmblem = CLAN_EMBLEMS[currentIndex] || CLAN_EMBLEMS[0];

  const handlePrev = useCallback((e) => {
    if (e) {
      e.preventDefault?.();
      e.stopPropagation?.();
      e.currentTarget?.blur?.();
    }
    const now = Date.now();
    if (now - lastSwitchTimeRef.current < 260) return;
    lastSwitchTimeRef.current = now;

    audioManager?.playSfx?.('click');
    setCurrentIndex(prev => (prev === 0 ? CLAN_EMBLEMS.length - 1 : prev - 1));
    setZoomLevel(1);
  }, []);

  const handleNext = useCallback((e) => {
    if (e) {
      e.preventDefault?.();
      e.stopPropagation?.();
      e.currentTarget?.blur?.();
    }
    const now = Date.now();
    if (now - lastSwitchTimeRef.current < 260) return;
    lastSwitchTimeRef.current = now;

    audioManager?.playSfx?.('click');
    setCurrentIndex(prev => (prev === CLAN_EMBLEMS.length - 1 ? 0 : prev + 1));
    setZoomLevel(1);
  }, []);

  const handleZoomIn = () => {
    audioManager?.playSfx?.('click');
    setZoomLevel(prev => Math.min(2.2, prev + 0.25));
  };

  const handleZoomOut = () => {
    audioManager?.playSfx?.('click');
    setZoomLevel(prev => Math.max(0.75, prev - 0.25));
  };

  const handleResetZoom = () => {
    audioManager?.playSfx?.('click');
    setZoomLevel(1);
  };

  // Управление с клавиатуры (Escape, Стрелки влево/вправо)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetZoom();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext]);

  if (!isOpen || !currentEmblem) return null;

  return (
    <div 
      role="dialog" aria-modal="true" aria-label="Гербы кланов"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/95 backdrop-blur-2xl select-none animate-fadeIn overflow-y-auto overflow-x-hidden overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* ДИНАМИЧЕСКИЙ АТМОСФЕРНЫЙ ФОН СВЕЧЕНИЯ СТИХИИ */}
      <div 
        className="absolute inset-0 pointer-events-none transition-colors duration-700 opacity-25"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${currentEmblem.themeColor} 0%, transparent 65%)`
        }}
      />

      {/* ВЕРХНЯЯ ПАНЕЛЬ УПРАВЛЕНИЯ */}
      <div className="fixed top-0 inset-x-0 p-3 sm:p-5 flex items-center justify-between z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-2xl flex items-center justify-center border shadow-lg"
            style={{
              backgroundColor: `${currentEmblem.themeColor}20`,
              borderColor: `${currentEmblem.themeColor}60`
            }}
          >
            <Shield className="w-5 h-5" style={{ color: currentEmblem.themeColor }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 border border-white/10">
                ГЕРАЛЬДИКА КОНОХИ • {currentIndex + 1} / {CLAN_EMBLEMS.length}
              </span>
              {currentEmblem.isCreatorExclusive && (
                <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/50 shadow-md">
                  👑 Создатель
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-xl font-black text-white tracking-wide mt-0.5 drop-shadow-md">
              {currentEmblem.name}
            </h2>
          </div>
        </div>

        {/* ПАНЕЛЬ ЗУМА И ЗАКРЫТИЯ */}
        <div className="flex items-center gap-2">
          {/* Кнопки зума */}
          <div className="hidden sm:flex items-center gap-1 bg-zinc-900/90 border border-white/10 p-1 rounded-2xl shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              title="Отдалить (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono font-bold px-2 text-zinc-300 min-w-[45px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              title="Приблизить (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoomLevel !== 1 && (
              <button
                type="button"
                onClick={handleResetZoom}
                className="p-2 rounded-xl text-zinc-400 hover:text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
                title="Сбросить масштаб (0)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-white/15 transition cursor-pointer shadow-xl backdrop-blur-md"
            title="Закрыть просмотр (Esc)"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* СТРЕЛКИ НАВИГАЦИИ (ВЛЕВО / ВПРАВО) */}
      <button
        type="button"
        tabIndex={-1}
        onClick={handlePrev}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed left-1 sm:left-8 top-1/2 -translate-y-1/2 z-20 p-3 sm:p-4 rounded-3xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/10 hover:border-amber-400/50 transition-all duration-200 cursor-pointer shadow-2xl backdrop-blur-md hover:scale-110 group outline-none"
        title="Предыдущий герб (←)"
      >
        <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8 group-hover:-translate-x-1 transition-transform pointer-events-none" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        onClick={handleNext}
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed right-1 sm:right-8 top-1/2 -translate-y-1/2 z-20 p-3 sm:p-4 rounded-3xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-white/10 hover:border-amber-400/50 transition-all duration-200 cursor-pointer shadow-2xl backdrop-blur-md hover:scale-110 group outline-none"
        title="Следующий герб (→)"
      >
        <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8 group-hover:translate-x-1 transition-transform pointer-events-none" />
      </button>

      {/* ЦЕНТРАЛЬНАЯ ОБЛАСТЬ: 3D CGI РЕНДЕР МЕДАЛЬОНА НА ВЕСЬ ЭКРАН */}
      <div className="relative flex flex-col items-center justify-center max-w-4xl w-full px-6 pt-32 sm:pt-28 pb-10 my-auto z-10">
        
        {/* Интерактивная 3D Сцена с динамическим наклоном за мышью */}
        <div 
          className="relative z-10 flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <Artifact3DStage
            interactive={true}
            idleFloat={true}
            maxTilt={20}
            scaleOnHover={1.04}
            artworkId={currentEmblem.id}
            themeColor={currentEmblem.themeColor}
            className="flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            {/* Фоновое гало чакры */}
            <div 
              className="absolute -inset-10 rounded-full blur-3xl opacity-40 animate-pulse pointer-events-none"
              style={{ 
                backgroundColor: currentEmblem.themeColor,
                transform: 'translateZ(-40px)'
              }}
            />

            {/* Корпус 3D-медальона сверхвысокого разрешения */}
            <div 
              className="relative w-[min(68vw,46vh,26rem)] aspect-square flex items-center justify-center select-none"
              style={{ transform: 'translateZ(25px)' }}
            >
              {currentEmblem.imageSrc ? (
                <img
                  src={currentEmblem.imageSrc}
                  alt={currentEmblem.name}
                  className="w-full h-full max-w-full max-h-full object-contain pointer-events-none select-none drop-shadow-[0_20px_50px_rgba(0,0,0,0.98)] filter transition-all"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  {currentEmblem.renderSvg ? currentEmblem.renderSvg("w-full h-full object-contain") : null}
                </div>
              )}
            </div>

            {/* Сакральный кандзи картуш внизу медальона */}
            {currentEmblem.kanji && (
              <div 
                className="absolute -bottom-4 px-4 py-1 rounded-full text-xs sm:text-sm font-mono font-black tracking-widest uppercase bg-black/95 border shadow-2xl pointer-events-none"
                style={{
                  borderColor: currentEmblem.themeColor,
                  color: currentEmblem.themeColor,
                  transform: 'translateZ(60px)',
                  boxShadow: `0 6px 20px rgba(0,0,0,0.9), 0 0 20px ${currentEmblem.themeColor}80`
                }}
              >
                {currentEmblem.kanji}
              </div>
            )}
          </Artifact3DStage>
        </div>

        {/* НИЖНЯЯ ИНФОРМАЦИОННАЯ КАРТОЧКА ГЕРАЛЬДИКИ */}
        <div 
          className="mt-8 sm:mt-12 w-full max-w-2xl p-4 sm:p-5 rounded-3xl border bg-zinc-950/90 shadow-2xl backdrop-blur-xl transition-all duration-300 text-center"
          style={{
            borderColor: `${currentEmblem.themeColor}50`,
            boxShadow: `0 10px 40px rgba(0,0,0,0.9), 0 0 30px ${currentEmblem.themeColor}20`
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
            <h3 className="text-base sm:text-lg font-black text-white">
              {currentEmblem.name}
            </h3>
            {currentEmblem.elementBadge && (
              <span 
                className="text-[11px] font-mono font-bold px-3 py-0.5 rounded-full bg-black/80 border shadow-sm"
                style={{
                  borderColor: `${currentEmblem.themeColor}80`,
                  color: '#fef08a'
                }}
              >
                {currentEmblem.elementBadge}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-sans max-w-xl mx-auto">
            {currentEmblem.desc}
          </p>

          {currentEmblem.defaultMotto && (
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-center gap-1.5 text-xs text-amber-300/95 font-serif italic">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>«{currentEmblem.defaultMotto}»</span>
            </div>
          )}

          <div className="mt-3 text-[10px] text-zinc-400 font-mono hidden sm:flex items-center justify-center gap-4">
            <span>🖱️ Водите мышью для 3D наклона</span>
            <span>•</span>
            <span>⌨️ Стрелки ← / → для переключения</span>
            <span>•</span>
            <span>🔍 +/- для масштабирования</span>
          </div>
        </div>

      </div>
    </div>
  );
}
