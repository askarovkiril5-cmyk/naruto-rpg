import assert from 'assert';

// Mock browser environment
global.window = {
  location: {
    protocol: 'file:',
    origin: 'null',
    hostname: ''
  },
  URL: {
    createObjectURL: (blob) => 'blob:mock-url-' + Math.random(),
    revokeObjectURL: (url) => {}
  },
  open: (url, target) => {
    global.__lastWindowOpen = { url, target };
    return {};
  }
};

const storageMap = new Map();
global.localStorage = {
  getItem: (key) => storageMap.get(key) || null,
  setItem: (key, val) => storageMap.set(key, String(val)),
  removeItem: (key) => storageMap.delete(key),
  clear: () => storageMap.clear()
};

const createdElements = [];
global.document = {
  createElement: (tag) => {
    const el = {
      tag,
      href: '',
      download: '',
      target: '',
      rel: '',
      clicked: false,
      click() {
        this.clicked = true;
        global.__lastClickedElement = this;
      }
    };
    createdElements.push(el);
    return el;
  },
  body: {
    appendChild: (el) => {},
    removeChild: (el) => {}
  }
};

// Import notificationManager
import { downloadGameArchive, notificationManager } from '../src/utils/notificationManager.js';

async function testDownloadGameArchive() {
  console.log('--- TEST 1: Electron file:/// default resolution ---');
  window.location.protocol = 'file:';
  window.location.origin = 'null';
  localStorage.clear();

  let res = await downloadGameArchive({
    downloadUrl: '/api/updates/download',
    archiveName: 'Naruto_RPG_Игра_для_Друзей.zip'
  });

  assert.strictEqual(res.success, true);
  assert.strictEqual(res.method, 'direct_anchor');
  assert.strictEqual(res.url, 'http://localhost:4000/api/updates/download', 'Should prepend localhost:4000 in Electron by default');
  assert.strictEqual(global.__lastClickedElement.download, 'Naruto_RPG_Игра_для_Друзей.zip');
  assert.strictEqual(global.__lastClickedElement.clicked, true);
  console.log('  -> PASS: Electron default resolves to http://localhost:4000/api/updates/download');

  console.log('--- TEST 2: Electron file:/// with custom server IP ---');
  localStorage.setItem('naruto_server_ip', '192.168.1.100');
  res = await downloadGameArchive({
    downloadUrl: '/api/updates/download'
  });
  assert.strictEqual(res.url, 'http://192.168.1.100:4000/api/updates/download');
  console.log('  -> PASS: Electron resolves custom IP correctly');

  console.log('--- TEST 3: Web browser standard domain resolution ---');
  localStorage.clear();
  window.location.protocol = 'https:';
  window.location.origin = 'https://naruto-rpg.onrender.com';

  res = await downloadGameArchive({
    downloadUrl: '/api/updates/download'
  });
  assert.strictEqual(res.url, 'https://naruto-rpg.onrender.com/api/updates/download');
  console.log('  -> PASS: Web browser resolves to window.location.origin');

  console.log('--- TEST 4: Explicit backendUrl passed ---');
  res = await downloadGameArchive({
    downloadUrl: '/api/updates/download',
    backendUrl: 'https://dedicated-host.net:8443'
  });
  assert.strictEqual(res.url, 'https://dedicated-host.net:8443/api/updates/download');
  console.log('  -> PASS: Explicit backendUrl takes precedence');

  console.log('--- TEST 5: Blob fallback when preferBlob is true ---');
  global.fetch = async (url) => {
    return {
      ok: true,
      status: 200,
      blob: async () => ({ size: 210834797, type: 'application/zip' })
    };
  };

  res = await downloadGameArchive({
    downloadUrl: '/api/updates/download',
    backendUrl: 'http://localhost:4000',
    preferBlob: true
  });
  assert.strictEqual(res.success, true);
  assert.strictEqual(res.method, 'blob');
  assert(res.url.includes('/api/updates/download'));
  console.log('  -> PASS: Blob fallback functions cleanly');

  console.log('--- TEST 6: Electron Shell openExternal fallback ---');
  let openedExternalUrl = null;
  window.electronAPI = {
    isElectron: true,
    openExternal: async (url) => {
      openedExternalUrl = url;
      return true;
    }
  };
  // Force anchor failure & fetch failure
  const originalCreate = document.createElement;
  document.createElement = () => { throw new Error('Anchor blocked by CSP'); };
  global.fetch = async () => ({ ok: false, status: 500 });

  res = await downloadGameArchive({
    downloadUrl: '/api/updates/download',
    backendUrl: 'http://localhost:4000'
  });
  assert.strictEqual(res.success, true);
  assert.strictEqual(res.method, 'electron_open_external');
  assert.strictEqual(openedExternalUrl, 'http://localhost:4000/api/updates/download');
  console.log('  -> PASS: Electron Shell fallback succeeds when DOM is restricted');

  document.createElement = originalCreate;
  delete window.electronAPI;

  console.log('\n======================================================');
  console.log('>>> ALL 6 CLIENT DOWNLOAD & ELECTRON TESTS PASSED! <<<');
  console.log('======================================================');
}

testDownloadGameArchive().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
