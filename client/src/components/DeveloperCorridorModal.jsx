import { OFFICIAL_ONLINE_SERVER, getBackendUrl } from '../utils/config';
import React, { useState } from 'react';
import { 
  Crown, Zap, Shield, Sparkles, Check, Copy, Share2, 
  ExternalLink, Bot, Radio, X, Cpu, Clock, Flame, ArrowRight
} from 'lucide-react';

export default function DeveloperCorridorModal({
  isOpen,
  onClose,
  roomId,
  isCorridorActive,
  onToggleCorridor,
  aiThinkingMode,
  onChangeThinkingMode,
  activeModel,
  onSelectModel,
  developerName = 'Кирилл'
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const roomLink = typeof window !== 'undefined' 
    ? `${window.location.origin}/?room=${encodeURIComponent(roomId || 'corridor-kirill')}`
    : `http://localhost:4000/?room=${roomId || 'corridor-kirill'}`;

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(roomLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.warn('Не удалось скопировать ссылку:', e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-zinc-950 border border-amber-500/50 rounded-3xl shadow-2xl p-5 sm:p-7 max-h-[92vh] overflow-y-auto scrollbar-thin text-zinc-100 space-y-5">
        
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-400/50 text-amber-300 shadow-lg shadow-amber-500/10">
              <Crown className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-amber-300 tracking-wider uppercase">
                  Коридор Разработчика
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/40">
                  Хост: {developerName}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Прямой мост Антигравити для совместной игры с друзьями через ваш ПК
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. КАРТОЧКА СТАТУСА МОСТА АНТИГРАВИТИ */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-emerald-950/40 border border-amber-500/40 shadow-xl space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block animate-pulse shadow-lg shadow-emerald-400/50" />
              <span className="text-xs font-black text-emerald-300 uppercase tracking-wide">
                Локальный Хост-Мост Антигравити активен
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/40 text-zinc-400 border border-white/10">
              Порт: 4000 • Сессия Антигравити
            </span>
          </div>

          <p className="text-xs text-zinc-300 leading-relaxed">
            В этом режиме ваш компьютер выступает в роли <strong>вычислительного ядра</strong>. Все друзья, которые заходят в созданную вами комнату, играют через сессию Антигравити на вашей машине — <strong>им не нужны никакие ключи, подписки или аккаунты Google!</strong>
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleCorridor(!isCorridorActive)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-2 shadow-lg ${
                isCorridorActive
                  ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10'
              }`}
            >
              <Zap className={`w-4 h-4 ${isCorridorActive ? 'fill-current' : ''}`} />
              <span>{isCorridorActive ? '✓ Коридор Хоста ВКЛЮЧЁН для этой комнаты' : 'Включить Коридор для текущей комнаты'}</span>
            </button>
          </div>
        </div>

        {/* 2. ПРИГЛАШЕНИЕ ДЛЯ ДРУЗЕЙ (ССЫЛКА В КОРИДОР) */}
        <div className="space-y-2 p-4 rounded-2xl bg-black/40 border border-white/10">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-amber-400" />
              Ссылка для подключения друзей к вашему коридору:
            </label>
            <span className="text-[10px] font-mono text-zinc-500">
              Комната: <b className="text-amber-300">{roomId || 'corridor-kirill'}</b>
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={roomLink}
              className="flex-1 bg-black/70 border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-200 outline-none select-all focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md shrink-0 ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 hover:bg-amber-500 text-white'
              }`}
            >
              {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Скопировано!' : 'Копировать'}</span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-400 pt-1">
            Отправьте эту ссылку друзьям. При открытии они автоматически подключатся к вашей комнате и получат доступ ко всем вычислениям ИИ через ваш ПК.
          </p>
        </div>

        {/* 3. НАСТРОЙКА МЫШЛЕНИЯ ИИ: САСПЕНС (DEEP THINKING) VS МГНОВЕННАЯ ЛОГИКА */}
        <div className="space-y-3 p-4 rounded-2xl bg-zinc-900/60 border border-white/10">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-amber-400" />
              Режим тактического анализа ИИ:
            </label>
            <span className="text-[10px] font-mono text-amber-300">
              {aiThinkingMode === 'instant' ? '⚡ Мгновенная логика' : '🧠 Глубокое мышление'}
            </span>
          </div>

          <p className="text-xs text-zinc-300">
            Выберите, как ИИ должен разрешать раунды боя: с пошаговым размышлением и саспенсом, или мгновенно.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Опция 1: Глубокое мышление */}
            <div
              onClick={() => onChangeThinkingMode('deep')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                aiThinkingMode !== 'instant'
                  ? 'border-amber-400 bg-amber-500/15 text-zinc-100 ring-1 ring-amber-400/50 shadow-md'
                  : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs flex items-center gap-1.5 text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                  <span>🧠 Глубокое мышление (Саспенс)</span>
                </span>
                {aiThinkingMode !== 'instant' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    Активно
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-300 leading-snug">
                ИИ пошагово сканирует дистанцию, вычисляет скорость реакции в миллисекундах и затраты чакры. На экране отображается живой процесс мышления (~2.5 сек).
              </p>
            </div>

            {/* Опция 2: Мгновенная логика */}
            <div
              onClick={() => onChangeThinkingMode('instant')}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                aiThinkingMode === 'instant'
                  ? 'border-cyan-400 bg-cyan-500/15 text-zinc-100 ring-1 ring-cyan-400/50 shadow-md'
                  : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs flex items-center gap-1.5 text-cyan-300">
                  <Zap className="w-3.5 h-3.5" />
                  <span>⚡ Мгновенная логика (0 мс)</span>
                </span>
                {aiThinkingMode === 'instant' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    Активно
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-300 leading-snug">
                Никаких задержек и ожидания. Вердикт, расчёт формул и кинематографичный сюжет выдаются мгновенно за доли секунды.
              </p>
            </div>
          </div>
        </div>

        {/* Футер */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
          <div className="text-zinc-400 text-[11px]">
            👑 Ведущая модель моста: <b className="text-amber-300">{activeModel || 'Gemini 3.8 Flash'}</b>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition cursor-pointer shadow-lg shadow-amber-500/20"
          >
            Применить и Закрыть
          </button>
        </div>

      </div>
    </div>
  );
}
