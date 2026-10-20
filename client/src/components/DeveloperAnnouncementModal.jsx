import React, { useState } from 'react';
import { 
  X, Send, Megaphone, Crown, AlertCircle, CheckCircle2, ShieldAlert, Sparkles, Radio,
  ArrowDownToLine, Package, HardDrive, RefreshCw
} from 'lucide-react';
import { audioManager } from '../utils/audioManager';
import { downloadGameArchive } from '../utils/notificationManager';

export default function DeveloperAnnouncementModal({
  isOpen,
  onClose,
  backendUrl,
  socket,
  userProfile,
  developerEmail,
  developerName,
  onAnnouncementSent
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('village'); // 'village' | 'hokage' | 'battle'
  const [content, setContent] = useState('');
  const [includeUpdatePackage, setIncludeUpdatePackage] = useState(true);
  const [updateVersion, setUpdateVersion] = useState('1.2.0');
  const [isSending, setIsSending] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const userEmail = String(developerEmail || userProfile?.email || '').trim().toLowerCase();
  const isDev = userEmail === 'askarovkiril5@gmail.com';

  const handleTestDownload = async () => {
    try {
      setIsDownloading(true);
      audioManager.playSfx('click');
      await downloadGameArchive({
        downloadUrl: '/Naruto_RPG_Игра_для_Друзей.zip',
        archiveName: 'Naruto_RPG_Игра_для_Друзей.zip',
        backendUrl
      });
      audioManager.playSfx('notification');
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (e) {
      console.error('[DeveloperAnnouncementModal] Download failed:', e);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleBroadcast = async (e) => {
    e?.preventDefault();
    setStatusMessage('');
    setIsSuccess(false);

    if (!isDev) {
      setStatusMessage('Доступ запрещён: функция доступна исключительно Создателю игры (Кириллу)!');
      return;
    }

    if (!title.trim()) {
      setStatusMessage('Введите тему системного оповещения!');
      return;
    }
    if (!content.trim()) {
      setStatusMessage('Введите текст сообщения для игроков!');
      return;
    }

    try {
      setIsSending(true);
      audioManager.playSfx('notification');

      const updateData = includeUpdatePackage ? {
        version: updateVersion || '1.2.0',
        archiveName: 'Naruto_RPG_Игра_для_Друзей.zip',
        downloadUrl: '/Naruto_RPG_Игра_для_Друзей.zip',
        size: '201 MB',
        fileSize: '201 MB'
      } : null;

      const payload = {
        title: title.trim(),
        category,
        content: content.trim(),
        senderName: '👑 Создатель игры (Кирилл)',
        senderEmail: userEmail,
        hasUpdate: includeUpdatePackage,
        updateData
      };

      // 1. Отправляем через сокет для мгновенного броадкаста онлайн-шиноби
      if (socket && socket.connected) {
        socket.emit('broadcast_system_announcement', payload);
        if (includeUpdatePackage && updateData) {
          socket.emit('broadcast_game_update', updateData);
        }
      }

      // 2. Отправляем через REST API для атомарного сохранения и единого сокет-броадкаста всем игрокам
      const res = await fetch(`${backendUrl}/api/system/announcement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.error) {
        setStatusMessage(data.error);
        setIsSending(false);
        return;
      }

      setIsSuccess(true);
      setStatusMessage('✅ Системное оповещение успешно доставлено всем шиноби Конохи в их «Почту Конохи»!');
      setTitle('');
      setContent('');

      if (onAnnouncementSent) {
        onAnnouncementSent(data.announcement);
      }

      setTimeout(() => {
        setIsSuccess(false);
        setStatusMessage('');
        onClose();
      }, 3500);

    } catch (err) {
      setStatusMessage('Ошибка отправки: ' + err.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 select-none animate-fadeIn">
      <div className="w-full max-w-2xl rounded-3xl border border-yellow-500/50 bg-zinc-950/98 p-4 sm:p-6 shadow-[0_0_50px_rgba(250,204,21,0.2)] text-zinc-100 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* ШАПКА ПАНЕЛИ СОЗДАТЕЛЯ */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-500/30 to-amber-600/20 border-2 border-yellow-400 flex items-center justify-center text-yellow-400 text-2xl shadow-[0_0_15px_rgba(250,204,21,0.4)]">
              <Crown className="w-6 h-6 text-yellow-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-yellow-300 uppercase flex items-center gap-1.5">
                  <span>Панель Создателя: Оповещение Системой</span>
                </h2>
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-yellow-500 text-black shadow-sm">
                  РАЗРАБОТЧИК
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Массовая рассылка официального свитка всем шиноби Конохи в онлайн и офлайн почту.
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose} 
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer border border-white/5"
            title="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ТЕЛО МОДАЛКИ */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 scrollbar-thin">
          
          {!isDev ? (
            <div className="p-4 rounded-2xl bg-red-950/60 border border-red-500/40 text-xs text-red-300 flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-red-400 shrink-0" />
              <span>
                Внимание! Эта панель доступна исключительно подтверждённому аккаунту Создателя игры (askarovkiril5@gmail.com).
              </span>
            </div>
          ) : (
            <form onSubmit={handleBroadcast} className="space-y-4">
              
              {/* Тип оповещения */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-yellow-400" />
                  <span>Категория важности свитка:</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory('village')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      category === 'village'
                        ? 'bg-rose-950/60 border-rose-500 text-rose-300 shadow-md shadow-rose-900/20'
                        : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>🔴 Вести деревни</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory('hokage')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      category === 'hokage'
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-900/20'
                        : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>🟢 Приказ Хокаге</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory('battle')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      category === 'battle'
                        ? 'bg-amber-950/60 border-amber-500 text-amber-300 shadow-md shadow-amber-900/20'
                        : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>🟡 Боевое донесение</span>
                  </button>
                </div>
              </div>

              {/* Тема сообщения */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300 flex items-center justify-between">
                  <span>Тема оповещения (заголовок свитка):</span>
                  <span className="text-[10px] text-zinc-500 font-mono">Отобразится в списке писем</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Технические работы на боевом сервере через 10 минут..."
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400 transition"
                />
              </div>

              {/* Текст обращения */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300 flex items-center justify-between">
                  <span>Текст системного сообщения:</span>
                  <span className="text-[10px] text-zinc-500 font-mono">Поддерживает переносы строк</span>
                </label>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Уважаемые шиноби Конохи!&#10;&#10;Внимание: на сервере проводятся технические работы по обновлению баланса техник и внедрению новых додзюцу. Сервер будет перезапущен через 10 минут.&#10;&#10;С уважением, Создатель игры Кирилл."
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400 transition resize-none font-sans leading-relaxed"
                />
              </div>

              {/* ПРИКРЕПЛЕНИЕ ПАКЕТА ОБНОВЛЕНИЯ ИГРЫ (ZIP) */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/70 via-zinc-950 to-zinc-900 border-2 border-rose-500/50 shadow-[0_0_30px_rgba(244,63,94,0.25)] space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeUpdatePackage}
                      onChange={(e) => setIncludeUpdatePackage(e.target.checked)}
                      className="w-4 h-4 rounded text-rose-600 bg-zinc-900 border-rose-500/50 focus:ring-rose-500 cursor-pointer"
                    />
                    <span className="text-xs font-black text-rose-300 uppercase tracking-wide flex items-center gap-1.5">
                      <span>📦 Прикрепить пакет обновления игры (ZIP-архив)</span>
                    </span>
                  </label>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/50">
                    201 MB
                  </span>
                </div>

                {includeUpdatePackage && (
                  <div className="space-y-3 pt-2 border-t border-rose-500/20">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-zinc-400 font-mono block mb-1">Версия обновления:</label>
                        <input
                          type="text"
                          value={updateVersion}
                          onChange={(e) => setUpdateVersion(e.target.value)}
                          placeholder="1.2.0"
                          className="w-full px-3 py-1.5 rounded-xl bg-zinc-900 border border-rose-500/30 text-xs text-white font-mono focus:outline-none focus:border-rose-400"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 font-mono block mb-1">Имя ZIP-архива:</label>
                        <div className="px-3 py-1.5 rounded-xl bg-zinc-900/60 border border-white/5 text-[11px] text-zinc-300 font-mono truncate">
                          Naruto_RPG_Игра_для_Друзей.zip
                        </div>
                      </div>
                    </div>

                    {/* Чистая светящаяся карточка "📥 Скачать обновление (ZIP)" */}
                    <div className="p-3.5 rounded-2xl bg-black/70 border border-rose-500/40 shadow-inner flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">💾</span>
                        <div>
                          <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                            <span>Naruto_RPG_Игра_для_Друзей.zip</span>
                            <span className="text-[10px] font-mono text-amber-400 font-bold px-1.5 py-0.2 rounded bg-amber-500/20">201 MB</span>
                          </div>
                          <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                            Direct link / Native Blob • Совместимо с Браузером и Electron
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={handleTestDownload}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400 text-white font-black text-xs transition flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-600/30 active:scale-95 disabled:opacity-50"
                        title="Проверить загрузку архива обновления"
                      >
                        <ArrowDownToLine className={`w-3.5 h-3.5 ${isDownloading ? 'animate-bounce' : ''}`} />
                        <span>{isDownloading ? 'Загрузка...' : '📥 Скачать обновление (ZIP)'}</span>
                      </button>
                    </div>

                    {downloadSuccess && (
                      <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 font-bold animate-fadeIn">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Тестовая загрузка архива успешно инициирована!</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {statusMessage && (
                <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  isSuccess 
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-bold' 
                    : 'bg-red-950/60 border-red-500/40 text-red-300'
                }`}>
                  {isSuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Кнопка отправки */}
              <button
                type="submit"
                disabled={isSending}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-50 text-black font-black text-xs uppercase tracking-wider transition shadow-xl shadow-yellow-500/30 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <Megaphone className="w-4 h-4" />
                <span>{isSending ? 'Рассылка всем шиноби Конохи...' : '📢 Разослать оповещение всем шиноби Конохи'}</span>
              </button>

            </form>
          )}

        </div>

      </div>
    </div>
  );
}
