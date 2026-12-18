import React, { useRef, useEffect } from 'react';
import { mountRelic } from './relicRenderer';

export function Artifact3DStage({
  children,
  className = "",
  maxTilt = 16,
  perspective = 1000,
  scaleOnHover = 1.05,
  idleFloat = true,
  interactive = true,
  glare = true,
  glareColor = 'rgba(255, 255, 255, 0.45)',
  themeColor = null,
  artworkId = null,
  onClick = null,
  style = {}
}) {
  const rootRef = useRef(null);
  useEffect(() => {
    const node = rootRef.current;
    const zone = node.closest('[data-relic-zone]') || node;
    const art = node.querySelector('img[src*="/frames/"],img[src*="/clans/"]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, hover = false, x = 0, y = 0, tx = 0, ty = 0, scale = 1;
    let raf = 0, previous = 0, relief = null;
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      const active = hover && !motion.matches;
      const floating = idleFloat && !motion.matches && !active;
      const dt = Math.min(80,now-previous);
      if (dt < (active ? 15 : 32)) return wake();
      previous = now;
      const mix = 1 - Math.exp(-dt/105);
      const targetX = active ? tx : floating ? .16*Math.sin(now*.00084) : 0;
      const targetY = active ? ty : floating ? .19*Math.cos(now*.00136) : 0;
      const targetScale = active ? scaleOnHover : 1;
      x += (targetX-x)*mix;
      y += (targetY-y)*mix;
      scale += (targetScale-scale)*mix;
      const moving = Math.abs(targetX-x)+Math.abs(targetY-y)+Math.abs(targetScale-scale) > .001;
      node.style.transform = motion.matches ? 'none' :
        `perspective(${perspective}px) rotateX(${-y*maxTilt}deg) rotateY(${x*maxTilt}deg) scale(${scale})`;
      if (art && art.naturalWidth && art.complete && (hover || zone !== node || art.offsetWidth >= 180)) {
        if (!relief) relief = mountRelic(art,art,themeColor) || {dispose() {}};
        relief.draw?.(x,y);
      } else if (relief) {
        relief.dispose();
        relief = null;
      }
      if (glare) {
        node.style.setProperty('--glare-x', (50+x*44)+'%');
        node.style.setProperty('--glare-y', (50+y*44)+'%');
        node.style.setProperty('--glare-op', relief?.draw ? '0' : active ? '.4' : '0');
      }
      if (floating || moving) wake();
    }
    function follow(event) {
      if (!interactive) return;
      const bounds = zone.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      hover = true;
      tx = Math.min(1,Math.max(-1,(event.clientX-bounds.left)*2/bounds.width-1));
      ty = Math.min(1,Math.max(-1,(event.clientY-bounds.top)*2/bounds.height-1));
      wake();
    }
    function leave() { hover = false; wake(); }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        relief?.dispose();
        relief = null;
        hover = false;
      }
      wake();
    });
    observer.observe(node);
    zone.addEventListener('pointerenter',follow);
    zone.addEventListener('pointermove',follow);
    zone.addEventListener('pointerleave',leave);
    zone.addEventListener('pointercancel',leave);
    motion.addEventListener('change',wake);
    document.addEventListener('visibilitychange',wake);
    art?.addEventListener('load',wake);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      zone.removeEventListener('pointerenter',follow);
      zone.removeEventListener('pointermove',follow);
      zone.removeEventListener('pointerleave',leave);
      zone.removeEventListener('pointercancel',leave);
      motion.removeEventListener('change',wake);
      document.removeEventListener('visibilitychange',wake);
      art?.removeEventListener('load',wake);
      relief?.dispose();
    };
  }, [idleFloat, interactive, maxTilt, scaleOnHover, perspective, glare, themeColor, artworkId]);

  return (
    <div
      ref={rootRef}
      onClick={onClick}
      className={`relative select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{
        transformStyle: 'preserve-3d',
        ...style
      }}
    >
      {children}

      {/* Динамический хромированный световой блик (Specular Flare) */}
      {glare && (
        <div 
          className="absolute inset-0 rounded-2xl pointer-events-none transition-opacity duration-300 overflow-hidden"
          style={{
            transform: 'translateZ(45px)',
            opacity: 'var(--glare-op, 0)',
            background: `radial-gradient(circle 90px at var(--glare-x, 50%) var(--glare-y, 50%), ${glareColor} 0%, ${themeColor ? `${themeColor}25` : 'rgba(255,215,0,0.15)'} 40%, transparent 70%)`,
            mixBlendMode: 'color-dodge'
          }}
        />
      )}
    </div>
  );
}

/**
 * Frame3D
 * Специализированная 3D-рамка для аватара шиноби.
 */
export function Frame3D({
  frame,
  avatarContent,
  sizeClass = "w-16 h-16",
  extraBadge = null,
  interactive = true,
  idleFloat = true,
  maxTilt = 15,
  onClick = null,
  className = ""
}) {
  if (!frame) return null;

  return (
    <Artifact3DStage
      interactive={interactive}
      idleFloat={idleFloat}
      maxTilt={maxTilt}
      scaleOnHover={1.08}
      artworkId={frame.id}
      glare={false}
      themeColor={frame.rarityColor}
      onClick={onClick}
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {frame.renderFrame(avatarContent, sizeClass, extraBadge)}
    </Artifact3DStage>
  );
}

/**
 * ClanEmblem3D
 * Специализированный 3D-медальон герба клана (Kamon 3D Masterpiece).
 */
export function ClanEmblem3D({
  emblem,
  sizeClass = "w-16 h-16 sm:w-20 sm:h-20",
  interactive = true,
  idleFloat = true,
  maxTilt = 16,
  showKanjiBadge = true,
  onClick = null,
  className = ""
}) {
  if (!emblem) return null;

  return (
    <Artifact3DStage
      interactive={interactive}
      idleFloat={idleFloat}
      maxTilt={maxTilt}
      scaleOnHover={1.08}
      artworkId={emblem.id}
      themeColor={emblem.themeColor}
      onClick={onClick}
      className={`inline-flex flex-col items-center justify-center shrink-0 ${className}`}
    >
      <div className="relative flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
        {/* Фоновое стихийное свечение */}
        <div 
          className="absolute -inset-2 rounded-full blur-lg opacity-45 animate-pulse pointer-events-none"
          style={{ 
            backgroundColor: emblem.themeColor,
            transform: 'translateZ(-20px)'
          }}
        />

        {/* Корпус медальона с жесткой фиксацией размера и центрированием */}
        <div 
          className={`relative transition-transform duration-300 flex items-center justify-center ${sizeClass} shrink-0`}
          style={{ transform: 'translateZ(15px)' }}
        >
          {emblem.imageSrc ? (
            <img 
              src={emblem.imageSrc} 
              alt={emblem.name} 
              className="w-full h-full max-w-full max-h-full object-contain pointer-events-none select-none drop-shadow-[0_8px_20px_rgba(0,0,0,0.95)]" 
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {emblem.renderSvg ? emblem.renderSvg("w-full h-full object-contain") : null}
            </div>
          )}
        </div>

        {/* Навесной золотой картуш с кандзи */}
        {showKanjiBadge && emblem.kanji && (
          <span 
            className="absolute -bottom-2 px-2 py-0.5 rounded-full text-[9px] font-mono font-black tracking-widest uppercase bg-black/95 border shadow-xl pointer-events-none whitespace-nowrap"
            style={{
              borderColor: emblem.themeColor,
              color: emblem.themeColor,
              transform: 'translateZ(38px)',
              boxShadow: `0 4px 12px rgba(0,0,0,0.8), 0 0 10px ${emblem.themeColor}60`
            }}
          >
            {emblem.kanji}
          </span>
        )}
      </div>
    </Artifact3DStage>
  );
}
