export const OFFICIAL_ONLINE_SERVER = 'https://naruto-rpg-zn0h.onrender.com';
export const LOCAL_DEV_SERVER = 'http://localhost:4000';

export const getBackendUrl = () => {
  if (import.meta.env?.VITE_BACKEND_URL) {
    return import.meta.env.VITE_BACKEND_URL;
  }
  const custom = typeof window !== 'undefined' ? localStorage.getItem('naruto_server_ip') : null;
  if (custom && custom.trim()) {
    const val = custom.trim();
    return val.startsWith('http') ? val.replace(/\/+$/, '') : `http://${val}:4000`;
  }
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    const host = window.location.hostname;
    // If running in browser directly on a remote server/domain (e.g. onrender.com)
    if (host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('.local') && window.location.protocol.startsWith('http')) {
      return window.location.origin.replace(/\/+$/, '');
    }
  }
  // Default to official online cloud server so players and friends connect to each other seamlessly across the internet without local server requirements
  return OFFICIAL_ONLINE_SERVER;
};

export const BACKEND_URL = getBackendUrl();
