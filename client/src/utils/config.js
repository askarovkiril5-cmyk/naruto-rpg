export const OFFICIAL_ONLINE_SERVER = 'https://naruto-rpg-zn0h.onrender.com';
export const LOCAL_DEV_SERVER = 'http://localhost:4000';

const normalizeHostInput = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed === 'cloud') return OFFICIAL_ONLINE_SERVER;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return trimmed.includes(':') ? `http://${trimmed}` : `http://${trimmed}:4000`;
};

export const getBackendUrl = () => {
  // 1. Пользовательский выбор сервера из Настроек (localhost, LAN/Radmin IP или Облачный сервер)
  if (typeof window !== 'undefined') {
    try {
      const savedIp = localStorage.getItem('naruto_server_ip');
      const normalized = normalizeHostInput(savedIp);
      if (normalized) return normalized;
    } catch (e) {}
  }

  // 2. Переменная окружения Vite (если задана явно при сборке)
  try {
    if (import.meta?.env?.VITE_BACKEND_URL) {
      return String(import.meta.env.VITE_BACKEND_URL).trim().replace(/\/+$/, '');
    }
  } catch (e) {}

  // 3. Автоопределение для Веб-приложения: работаем с тем же сервером, откуда открыта страница
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, port, origin } = window.location;
    if (protocol === 'http:' || protocol === 'https:') {
      // В режиме Vite dev-сервера (порт 5173) или нестандартного dev-порта подключаемся к локальному backend на 4000
      if (port === '5173' || port === '4173') {
        return `${protocol}//${hostname}:4000`;
      }
      if (origin && origin !== 'null') {
        return origin.replace(/\/+$/, '');
      }
    }
  }

  // 4. Desktop Electron (file://) по умолчанию работает с локальным сервером игры на :4000
  return LOCAL_DEV_SERVER;
};

export const BACKEND_URL = getBackendUrl();
