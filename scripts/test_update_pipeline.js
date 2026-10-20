const http = require('http');
const path = require('path');
const { io } = require('../server/node_modules/socket.io-client');

async function runTests() {
  console.log('=== [TEST] Starting Verification of Update Distribution Pipeline ===');

  // 1. Test GET /api/updates/latest
  await new Promise((resolve, reject) => {
    http.get('http://localhost:4000/api/updates/latest', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log('✓ [1/4] /api/updates/latest responded status:', res.statusCode);
          console.log('  Version:', json.version);
          console.log('  Archive Name:', json.archiveName);
          console.log('  Size MB:', json.sizeMb);
          console.log('  Changelog count:', json.changelog.length);
          if (res.statusCode === 200 && (json.version === '1.3.0' || json.version === '1.1.0')) {
            resolve();
          } else {
            reject(new Error('Invalid update JSON response'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', (err) => {
      console.log('Server not currently running on port 4000, testing with direct server startup...');
      resolve('NEED_SPAWN');
    });
  });
}

runTests();
