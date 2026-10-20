const http = require('http');
const { io: ioClient } = require('../client/node_modules/socket.io-client');

const TEST_PORT = '4096';
process.env.PORT = TEST_PORT;

console.log('================================================================');
console.log('🛡️ NARUTO RPG: SERVER LIFECYCLE & HARDENING VERIFICATION SUITE 🛡️');
console.log('================================================================');

// Capture console logs to verify formatting and timestamps
const capturedErrors = [];
const capturedLogs = [];
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

console.error = (...args) => {
  capturedErrors.push(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
  originalConsoleError(...args);
};
console.log = (...args) => {
  capturedLogs.push(args.map(a => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
  originalConsoleLog(...args);
};

// Require server
require('./index.js');

const baseUrl = `http://localhost:${TEST_PORT}`;

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let rawData = '';
      res.on('data', chunk => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve({ status: res.statusCode, data: parsed });
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

async function runTests() {
  await wait(1200);

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, detail = '') {
    if (condition) {
      originalConsoleLog(`  ✅ [PASS] ${testName} ${detail ? `(${detail})` : ''}`);
      passed++;
    } else {
      originalConsoleError(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  try {
    // 1. Healthcheck initial state
    console.log('\n--- 1. Healthcheck API Test (/api/health) ---');
    const res1 = await fetchJson(`${baseUrl}/api/health`);
    assert(res1.status === 200, 'GET /api/health HTTP 200 OK', `status=${res1.status}`);
    assert(res1.data.status === 'HEALTHY', 'Status is HEALTHY', `received=${res1.data.status}`);
    assert(typeof res1.data.uptime === 'number' && res1.data.uptime >= 0, 'Uptime is non-negative number', `uptime=${res1.data.uptime}`);
    assert(res1.data.activeSockets === 0, 'Initial activeSockets is 0', `activeSockets=${res1.data.activeSockets}`);
    assert(res1.data.activeRooms === 0, 'Initial activeRooms is 0', `activeRooms=${res1.data.activeRooms}`);
    assert(res1.data.memoryUsage && typeof res1.data.memoryUsage.heapUsed === 'number', 'memoryUsage is valid object', `heapUsed=${res1.data.memoryUsage?.heapUsed}`);

    // 2. Active Sockets tracking in /api/health
    console.log('\n--- 2. Active Sockets Tracking Test ---');
    const clientSocket = ioClient(baseUrl, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false
    });

    await new Promise((resolve) => {
      clientSocket.on('connect', resolve);
    });
    assert(clientSocket.connected, 'Client connected to Socket.IO', `id=${clientSocket.id}`);

    await wait(200);
    const res2 = await fetchJson(`${baseUrl}/api/health`);
    assert(res2.data.activeSockets === 1, 'Healthcheck reflects connected socket count (1)', `activeSockets=${res2.data.activeSockets}`);

    // 3. Robust Error Logging (uncaughtException)
    console.log('\n--- 3. Uncaught Exception Logging & Recovery ---');
    capturedErrors.length = 0;
    const testErr = new Error('Test uncaught error simulation');
    process.emit('uncaughtException', testErr, 'testContext');
    
    const hasUncaughtLogged = capturedErrors.some(line => 
      line.includes('[CRITICAL Uncaught Exception]') &&
      line.includes('Test uncaught error simulation') &&
      /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(line)
    );
    assert(hasUncaughtLogged, 'uncaughtException logs timestamp, origin and stack trace without crash');

    // 4. Unhandled Rejection Logging
    console.log('\n--- 4. Unhandled Rejection Logging ---');
    capturedErrors.length = 0;
    const testRejection = new Error('Test unhandled promise rejection simulation');
    process.emit('unhandledRejection', testRejection, Promise.resolve());

    const hasRejectionLogged = capturedErrors.some(line => 
      line.includes('[CRITICAL Unhandled Rejection]') &&
      line.includes('Test unhandled promise rejection simulation') &&
      /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(line)
    );
    assert(hasRejectionLogged, 'unhandledRejection logs timestamp and stack trace');

    // 5. Graceful Shutdown & Socket Notification on SIGINT / SIGTERM
    console.log('\n--- 5. Graceful Shutdown & Socket Notification ---');
    let receivedRestartNotification = false;
    let restartPayload = null;

    clientSocket.on('server_restarting', (payload) => {
      receivedRestartNotification = true;
      restartPayload = payload;
    });

    // Intercept process.exit to verify graceful shutdown flow
    let exitCode = null;
    const originalProcessExit = process.exit;
    process.exit = (code) => {
      exitCode = code;
    };

    // Emit SIGINT
    process.emit('SIGINT');

    // Wait for event delivery and server close
    await wait(500);

    assert(receivedRestartNotification, 'Connected client received server_restarting event');
    assert(restartPayload && restartPayload.message === 'Сервер перезагружается...', 'server_restarting payload contains correct message', JSON.stringify(restartPayload));
    assert(exitCode === 0, 'Graceful shutdown triggered process.exit(0)', `exitCode=${exitCode}`);

    clientSocket.close();
    process.exit = originalProcessExit;

    console.log('\n================================================================');
    console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    originalConsoleError('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
