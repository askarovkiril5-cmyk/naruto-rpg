import { getBackendUrl } from '../utils/config';
import React, { useState, useEffect } from 'react';
import { 
  Bot, Key, Sparkles, Check, AlertCircle, RefreshCw, 
  ExternalLink, LogIn, UserCheck, Shield, Plus, Trash2, X, Lock, Unlock, Flame, Award,
  ChevronDown, ChevronUp, Zap, Cpu, CheckCircle2, Sliders, Play, Clock, Crown, ArrowRight
} from 'lucide-react';

const DEFAULT_MODELS = [
  {
    id: 'gemini-3.8-flash',
    displayName: 'Gemini 3.8 Flash (Сверхскорость)',
    badge: '⚡ VIP: Сверхскорость (Включено)',
    description: 'Ультра-быстрая флагманская модель нового поколения. Мгновенная генерация кинематографичных раундов и точнейший расчёт всех 248 техник.',
    features: ['Отклик ~1-2 сек', 'Кинематографичный стиль 0.3.3', 'Расчёт дистанций и чакры'],
    tier: 'NEXT_GEN',
    icon: '⚡'
  },
  {
    id: 'gemini-2.5-pro',
    displayName: 'Gemini 2.5 Pro (Глубокий расчёт)',
    badge: '🧠 Флагман: Глубокий расчёт (Включено)',
    description: 'Глубокий тактический интеллект, точная физика дистанций 0.3.3, разбор «⚖ Почему так» и детальное обоснование контр-атак.',
    features: ['Глубокий тактический расчёт', 'Блок «⚖ Почему так»', 'Каскадный fallback'],
    tier: 'PRO',
    icon: '🧠'
  },
  {
    id: 'gemini-2.0-flash',
    displayName: 'Gemini 2.0 Flash (Баланс)',
    badge: '⚡ Сверхбыстрая Google',
    description: 'Новейшее официальное поколение Google. Быстрый и сбалансированный темп раундов для динамичных поединков шиноби.',
    features: ['Официальный API Google', 'Сбалансированный темп', 'Быстрый отклик'],
    tier: 'FLASH_2',
    icon: '🚀'
  },
  {
    id: 'offline-tactical',
    displayName: 'Автономный Движок 0.3.3 (Офлайн)',
    badge: '🛡️ 100% Автономность (Офлайн)',
    description: 'Локальный физико-математический движок по канону правил 0.3.3. Кинематографичный нарратив, формулы расчёта чакры, тайминги в мс и физика дистанций без интернета.',
    features: ['0 мс задержки (мгновенно)', 'Работает без интернета', 'Строгая математика 0.3.3'],
    tier: 'LOCAL',
    icon: '🛡️'
  }
];

export default function AiModelModal({
  isOpen,
  onClose,
  activeModel,
  onSelectModel,
  backendUrl = getBackendUrl(),
  currentAccount,
  onSelectAccount,
  onOpenAccountModal,
  userProfile,
  playerName,
  isCorridorActive,
  onOpenDeveloperCorridor,
  aiThinkingMode = 'deep',
  onChangeThinkingMode
}) {
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('naruto_custom_gemini_key') || '';
  });

  const [models, setModels] = useState(DEFAULT_MODELS);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saveKeySuccess, setSaveKeySuccess] = useState(false);
  const [showDevKey, setShowDevKey] = useState(false);

  // Загрузка живого списка моделей с сервера
  useEffect(() => {
    if (isOpen) {
      loadModels(apiKey);
    }
  }, [isOpen]);

  const loadModels = async (keyToUse) => {
    setIsLoadingModels(true);
    setLoadError(null);
    try {
      const res = await fetch(`${backendUrl}/api/gemini/models`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: keyToUse || undefined })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.models) && data.models.length > 0) {
        // Обогащаем иконками и характеристиками
        const enriched = data.models.map(m => {
          const match = DEFAULT_MODELS.find(def => def.id === m.id);
          return {
            ...m,
            features: match?.features || ['Кинематографичный бой', 'Учёт 248 техник', 'Канон 0.3.3'],
            icon: match?.icon || '⚡'
          };
        });
        setModels(enriched);
      } else {
        setModels(DEFAULT_MODELS);
      }
    } catch (err) {
      // При любой ошибке сети стабильно используем проверенный каталог моделей
      setModels(DEFAULT_MODELS);
    } finally {
      setIsLoadingModels(false);
    }
  };

  const handleSaveKey = () => {
    const clean = apiKey.trim();
    if (clean) {
      localStorage.setItem('naruto_custom_gemini_key', clean);
    } else {
      localStorage.removeItem('naruto_custom_gemini_key');
    }
    setSaveKeySuccess(true);
    setTimeout(() => setSaveKeySuccess(false), 2000);
    loadModels(clean);
  };

  const handleSelectModel = (modelId) => {
    if (onSelectModel) {
      onSelectModel(modelId);
    }
  };

  if (!isOpen) return null;

  const currentModelId = activeModel || 'gemini-3.8-flash';
  const currentModelObj = models.find(m => m.id === currentModelId) || DEFAULT_MODELS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl bg-zinc-950 border border-amber-500/40 rounded-3xl shadow-2xl p-5 sm:p-7 max-h-[92vh] overflow-y-auto scrollbar-thin text-zinc-100 space-y-5">
        
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-md">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-amber-300 tracking-wider uppercase">
                  ИИ-Ведущий Боя
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                  Бесшовный доступ
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Выберите нейросеть для расчёта тактики раундов и кинематографичного повествования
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

        {/* 1. БАННЕР СЕРВЕРНОГО БЕСШОВНОГО ДОСТУПА */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-zinc-900 to-amber-950/40 border border-emerald-500/40 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-emerald-300 tracking-wider">
                  Серверный VIP-доступ включён
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-500/40">
                  Ключи не требуются
                </span>
              </div>
              <p className="text-[11px] text-zinc-300">
                Все флагманские модели Gemini и офлайн-движок 0.3.3 подключены и активируются в 1 клик.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-zinc-300 bg-black/40 px-3 py-1.5 rounded-xl border border-white/10">
            <span>Боец:</span>
            <span className="text-amber-300 font-mono">{playerName || userProfile?.name || 'Кирилл'}</span>
            <span className="text-zinc-500 font-mono">({userProfile?.rank?.title || 'Генин'})</span>
          </div>
        </div>

        {/* 2. КАТАЛОГ МОДЕЛЕЙ (ВЫБОР В 1 КЛИК) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Выберите модель для поединков:
            </label>
            <button
              type="button"
              onClick={() => loadModels(apiKey)}
              disabled={isLoadingModels}
              className="text-[11px] text-zinc-400 hover:text-amber-400 flex items-center gap-1 cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin text-amber-400' : ''}`} />
              <span>Обновить</span>
            </button>
          </div>

          {loadError && (
            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Карточки моделей */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {models.map((m) => {
              const isSelected = currentModelId === m.id;

              return (
                <div
                  key={m.id}
                  onClick={() => handleSelectModel(m.id)}
                  className={`p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between cursor-pointer relative overflow-hidden group ${
                    isSelected
                      ? 'border-amber-400 bg-gradient-to-br from-amber-950/60 via-zinc-900 to-amber-950/40 ring-2 ring-amber-400/50 shadow-xl shadow-amber-950/30'
                      : 'border-white/10 bg-zinc-900/60 hover:border-amber-500/40 hover:bg-zinc-900/90'
                  }`}
                >
                  {/* Верхняя строка: Иконка + Название + Бейдж */}
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl p-1 rounded-xl bg-black/40 border border-white/10">
                          {m.icon || '⚡'}
                        </span>
                        <div>
                          <h4 className={`text-sm font-black tracking-wide ${isSelected ? 'text-amber-300' : 'text-zinc-100 group-hover:text-amber-200'}`}>
                            {m.displayName}
                          </h4>
                          <span className="text-[10px] font-mono text-zinc-400">
                            ID: {m.id}
                          </span>
                        </div>
                      </div>

                      {isSelected ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/50 text-[10px] font-bold flex items-center gap-1 shadow-sm shrink-0">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Выбрано</span>
                        </span>
                      ) : m.badge ? (
                        <span className="text-[9px] font-mono text-amber-300 px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/30 shrink-0">
                          {m.badge}
                        </span>
                      ) : null}
                    </div>

                    {/* Описание */}
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {m.description}
                    </p>

                    {/* Особенности / Теги */}
                    {Array.isArray(m.features) && m.features.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.features.map((feat, idx) => (
                          <span 
                            key={idx}
                            className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-black/40 text-zinc-400 border border-white/5"
                          >
                            ✓ {feat}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Кнопка выбора внизу карточки */}
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                      <span>{m.id === 'offline-tactical' ? 'Автономно' : 'Сервер подключён'}</span>
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectModel(m.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md ${
                        isSelected
                          ? 'bg-amber-500 text-black shadow-amber-500/20'
                          : 'bg-zinc-800 hover:bg-amber-600 hover:text-white text-zinc-300'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Активно</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          <span>Выбрать</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2.5. РЕЖИМ МЫШЛЕНИЯ ИИ: САСПЕНС VS МГНОВЕННАЯ ЛОГИКА */}
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-amber-400" />
              <span>Режим тактического анализа ИИ:</span>
            </span>
            <span className="text-[10px] font-mono text-amber-300">
              {aiThinkingMode === 'instant' ? '⚡ 0 мс (Мгновенно)' : '🧠 ~2.5 сек (Саспенс)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeThinkingMode && onChangeThinkingMode('deep')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                aiThinkingMode !== 'instant'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40 shadow-sm'
                  : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/20'
              }`}
            >
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-200">🧠 Глубокое мышление</div>
                <div className="text-[10px] text-zinc-400 leading-tight">Пошаговая телеметрия с саспенсом</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeThinkingMode && onChangeThinkingMode('instant')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                aiThinkingMode === 'instant'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40 shadow-sm'
                  : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/20'
              }`}
            >
              <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-cyan-200">⚡ Мгновенная логика</div>
                <div className="text-[10px] text-zinc-400 leading-tight">Вердикт за 0 мс без ожидания</div>
              </div>
            </button>
          </div>
        </div>

        {/* 2.6. КОРИДОР РАЗРАБОТЧИКА (ДЛЯ КИРИЛЛА) */}
        {onOpenDeveloperCorridor && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDeveloperCorridor();
            }}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border border-amber-400/50 hover:border-amber-300 text-amber-300 font-bold text-xs flex items-center justify-between shadow-md transition cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <Crown className="w-4 h-4 text-amber-400 group-hover:scale-125 transition-transform" />
              <span className="text-left">
                <span className="block text-amber-200">👑 Коридор Разработчика (Кирилл)</span>
                <span className="block text-[10px] font-normal text-zinc-400">Настроить прямой мост Антигравити и ссылку для друзей</span>
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 shrink-0 ml-2">
              <span>{isCorridorActive ? '● Мост активен' : '○ Открыть'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        )}

        {/* 3. ДЛЯ РАЗРАБОТЧИКОВ: ПЕРСОНАЛЬНЫЙ API КЛЮЧ (АККОРДЕОН СВЁРНУТ ПО УМОЛЧАНИЮ) */}
        <div className="rounded-2xl border border-white/10 bg-black/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowDevKey(!showDevKey)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-zinc-400" />
              <span>⚙️ Для разработчиков: указать персональный Google API Key (опционально)</span>
            </div>
            {showDevKey ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showDevKey && (
            <div className="p-4 border-t border-white/10 bg-zinc-950/80 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-zinc-400">
                  По умолчанию игра использует встроенный серверный доступ. Если у вас есть личный ключ из Google AI Studio, вы можете ввести его здесь:
                </p>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-amber-400 hover:underline flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>Получить ключ в AI Studio</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="AIzaSy... (оставьте пустым для серверного доступа)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-xs font-mono text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-500 transition"
                />
                <button
                  type="button"
                  onClick={handleSaveKey}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md shrink-0"
                >
                  {saveKeySuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{saveKeySuccess ? 'Сохранено!' : 'Применить'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Футер */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
            <span>⚡ Выбранный ведущий:</span>
            <span className="font-bold text-amber-300">{currentModelObj.displayName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition cursor-pointer shadow-lg shadow-amber-500/20"
          >
            Готово к бою
          </button>
        </div>

      </div>
    </div>
  );
}
