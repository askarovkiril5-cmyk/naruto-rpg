import React, { useState } from 'react';
import { PackageCheck, Loader2 } from 'lucide-react';

export default function ApplyPatchButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const portable = typeof window.electronAPI?.applyPatch === 'function';
  const apply = async () => {
    if (busy) return;
    if (!portable) {
      if (window.confirm('Перезагрузить игру с текущего сервера? Сначала завершите поединок и сохраните изменения.')) {
        window.location.reload();
      }
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await window.electronAPI.applyPatch();
      if (result?.error) setError(result.error);
    } catch {
      setError('Не удалось открыть обновление. Перезапустите игру.');
    } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" disabled={busy} onClick={apply}
        className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-60">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <PackageCheck size={16} />}
        {busy ? 'Проверка архива…' : portable ? 'Применить патч' : 'Обновить страницу'}
      </button>
      <p className="max-w-md text-xs leading-relaxed text-slate-300">
        {portable
          ? 'Скачайте ZIP в удобную папку. Завершите бой, нажмите «Применить патч» и выберите архив без распаковки. Игра перезагрузится.'
          : 'Здесь игра загружается с сервера. Для обновления перезагрузите страницу. ZIP нужен только для приложения Windows.'}
      </p>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
