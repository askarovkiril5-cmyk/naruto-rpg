const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

async function main() {
  console.log('=== [1/6] Launching server/index.js on PORT=4095 for end-to-end verification ===');
  const env = { ...process.env, PORT: '4095' };
  const srv = spawn('node', ['index.js'], { cwd: path.join(__dirname, '..', 'server'), env, stdio: ['ignore', 'pipe', 'pipe'] });

  srv.stdout.on('data', (d) => {
    const s = d.toString();
    if (s.includes('Naruto RPG Server запущен')) {
      runClientChecks(srv);
    }
  });

  srv.stderr.on('data', (d) => {
    console.error('Server stderr:', d.toString());
  });

  srv.on('exit', (code) => {
    console.log('Test server exited with code:', code);
  });
}

async function runClientChecks(srv) {
  console.log('=== [2/6] Server is ONLINE! Testing GET /api/updates/latest ===');
  
  // 1. GET /api/updates/latest
  const latestJson = await new Promise((resolve, reject) => {
    http.get('http://localhost:4095/api/updates/latest', (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error('Status ' + res.statusCode));
        resolve(JSON.parse(body));
      });
    }).on('error', reject);
  });

  console.log('  ✓ Response 200 OK:', latestJson.version, '| Size:', latestJson.sizeMb);

  // 2. Test URL-encoded Cyrillic path with Range request
  console.log('=== [3/6] Testing Range Request on /Naruto_RPG_Игра_для_Друзей.zip ===');
  const encodedPath = encodeURI('/Naruto_RPG_Игра_для_Друзей.zip');
  await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 4095,
      path: encodedPath,
      method: 'GET',
      headers: { 'Range': 'bytes=0-499' }
    }, (res) => {
      console.log('  ✓ Status Code:', res.statusCode, '(Expected 206 Partial Content)');
      console.log('  ✓ Content-Range:', res.headers['content-range']);
      console.log('  ✓ Content-Type:', res.headers['content-type']);
      console.log('  ✓ Content-Disposition:', res.headers['content-disposition']);
      let len = 0;
      res.on('data', c => len += c.length);
      res.on('end', () => {
        console.log('  ✓ Bytes received:', len, '(Expected 500)');
        if (res.statusCode === 206 && len === 500) resolve();
        else reject(new Error(`Failed range request: status ${res.statusCode}, len ${len}`));
      });
    });
    req.on('error', reject);
    req.end();
  });

  // 3. Test /api/updates/download Range request
  console.log('=== [4/6] Testing Range Request on /api/updates/download ===');
  await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 4095,
      path: '/api/updates/download',
      method: 'GET',
      headers: { 'Range': 'bytes=1000-1999' }
    }, (res) => {
      console.log('  ✓ Status Code:', res.statusCode);
      console.log('  ✓ Content-Range:', res.headers['content-range']);
      let len = 0;
      res.on('data', c => len += c.length);
      res.on('end', () => {
        if (res.statusCode === 206 && len === 1000) resolve();
        else reject(new Error(`Failed API download: status ${res.statusCode}, len ${len}`));
      });
    });
    req.on('error', reject);
    req.end();
  });

  // 4. Test Socket.io on-connect update emission
  console.log('=== [5/6] Testing Socket.io update event emission on connection ===');
  const { io } = require('../client/node_modules/socket.io-client');
  const socket = io('http://localhost:4095');

  await new Promise((resolve, reject) => {
    let gotUpdate = false;
    let gotInfo = false;

    socket.on('connect', () => {
      console.log('  ✓ Socket connected:', socket.id);
    });

    socket.on('game_update_available', (payload) => {
      console.log('  ✓ Received "game_update_available" event with version:', payload.version);
      gotUpdate = true;
      if (gotUpdate && gotInfo) done();
    });

    socket.on('latest_update_info', (payload) => {
      console.log('  ✓ Received "latest_update_info" event with archive:', payload.archiveName);
      gotInfo = true;
      if (gotUpdate && gotInfo) done();
    });

    function done() {
      socket.disconnect();
      resolve();
    }

    setTimeout(() => {
      if (!gotUpdate || !gotInfo) {
        socket.disconnect();
        reject(new Error(`Socket update timeout: gotUpdate=${gotUpdate}, gotInfo=${gotInfo}`));
      }
    }, 4000);
  });

  console.log('=== [6/6] ALL BACKEND UPDATE DELIVERY CHECKS PASSED PERFECTLY! ===');
  srv.kill('SIGINT');
  process.exit(0);
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
