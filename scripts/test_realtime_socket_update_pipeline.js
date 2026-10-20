const http = require('http');
const { io: ioClient } = require('../client/node_modules/socket.io-client');
const path = require('path');
const fs = require('fs');

// Use a dedicated port for testing
process.env.PORT = '4098';

console.log('================================================================');
console.log('🚀 TASK 1: REAL-TIME SOCKET EVENT & BROADCAST PIPELINE TEST SUITE');
console.log('================================================================');

// Launch server instance
require('../server/index.js');
const baseUrl = 'http://localhost:4098';

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function httpPostJson(urlPath, bodyObj) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(bodyObj || {});
    const req = http.request(`${baseUrl}${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, rawBody: data });
        }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function httpGetJson(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(`${baseUrl}${urlPath}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, rawBody: data });
        }
      });
    }).on('error', reject);
  });
}

async function runTestSuite() {
  await wait(1200);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------------
    // 1. Initial REST Update Endpoint Verification
    // -------------------------------------------------------------------
    console.log('\n--- 1. Testing GET /api/updates/latest ---');
    const latestRes = await httpGetJson('/api/updates/latest');
    assert(latestRes.status === 200, `GET /api/updates/latest returned 200 OK`);
    assert(latestRes.body.hasUpdate === true, `hasUpdate flag is true in payload`);
    const expectedVersion = latestRes.body.version;
    assert(Boolean(expectedVersion), `Payload version is valid (${expectedVersion})`);
    assert(Boolean(latestRes.body.downloadUrl), `downloadUrl is present (${latestRes.body.downloadUrl})`);

    // -------------------------------------------------------------------
    // 2. Multi-Room Real-Time Broadcast Test
    // -------------------------------------------------------------------
    console.log('\n--- 2. Testing Multi-Room Socket Connections & Broadcast ---');
    
    // Connect 4 clients across different rooms and lobby
    const socketKonoha = ioClient(baseUrl, { transports: ['websocket'] });
    const socketKiri = ioClient(baseUrl, { transports: ['websocket'] });
    const socketSuna = ioClient(baseUrl, { transports: ['websocket'] });
    const socketLobby = ioClient(baseUrl, { transports: ['websocket'] });

    const receivedOnConnect = {
      konoha: [],
      kiri: [],
      suna: [],
      lobby: []
    };

    socketKonoha.on('game_update_available', (p) => receivedOnConnect.konoha.push(p));
    socketKiri.on('game_update_available', (p) => receivedOnConnect.kiri.push(p));
    socketSuna.on('game_update_available', (p) => receivedOnConnect.suna.push(p));
    socketLobby.on('game_update_available', (p) => receivedOnConnect.lobby.push(p));

    await wait(600);

    // Join rooms
    socketKonoha.emit('join_battle', { roomId: 'KONOHA-777', playerName: 'Наруто', playerId: 'p_naruto' });
    socketKiri.emit('join_battle', { roomId: 'KIRI-MIST-01', playerName: 'Забуза', playerId: 'p_zabuza' });
    socketSuna.emit('join_battle', { roomId: 'SUNA-SAND-99', playerName: 'Гаара', playerId: 'p_gaara' });
    // socketLobby stays in general lobby without room

    await wait(400);

    // Verify all received update on initial connection (late-joiner protection)
    assert(receivedOnConnect.konoha.length >= 1, `Konoha socket received update on connect`);
    assert(receivedOnConnect.kiri.length >= 1, `Kiri socket received update on connect`);
    assert(receivedOnConnect.suna.length >= 1, `Suna socket received update on connect`);
    assert(receivedOnConnect.lobby.length >= 1, `Lobby socket received update on connect`);

    // Clear counters for broadcast test
    const broadcastReceipts = {
      konoha: null,
      kiri: null,
      suna: null,
      lobby: null,
      badges: []
    };

    socketKonoha.on('game_update_available', (p) => { broadcastReceipts.konoha = p; });
    socketKiri.on('game_update_available', (p) => { broadcastReceipts.kiri = p; });
    socketSuna.on('game_update_available', (p) => { broadcastReceipts.suna = p; });
    socketLobby.on('game_update_available', (p) => { broadcastReceipts.lobby = p; });

    const badgeHandler = (b) => broadcastReceipts.badges.push(b);
    socketKonoha.on('update_badge_notification', badgeHandler);
    socketKiri.on('update_badge_notification', badgeHandler);
    socketSuna.on('update_badge_notification', badgeHandler);
    socketLobby.on('update_badge_notification', badgeHandler);

    // Trigger broadcast from socketKonoha (Host/Player)
    console.log('  Triggering broadcast_game_update from Konoha socket...');
    await new Promise((resolve) => {
      socketKonoha.emit('broadcast_game_update', {}, (ack) => {
        assert(ack?.success === true, `broadcast_game_update acknowledged with success: true`);
        resolve();
      });
    });

    await wait(500);

    assert(broadcastReceipts.konoha !== null, `Konoha socket received broadcasted game_update_available`);
    assert(broadcastReceipts.kiri !== null, `Kiri socket in DIFFERENT ROOM received broadcasted game_update_available`);
    assert(broadcastReceipts.suna !== null, `Suna socket in THIRD ROOM received broadcasted game_update_available`);
    assert(broadcastReceipts.lobby !== null, `Lobby socket without room received broadcasted game_update_available`);
    assert(broadcastReceipts.badges.length >= 4, `All 4 sockets received update_badge_notification (${broadcastReceipts.badges.length} received)`);

    // -------------------------------------------------------------------
    // 3. REST API Broadcast Test (/api/updates/broadcast)
    // -------------------------------------------------------------------
    console.log('\n--- 3. Testing REST API Broadcast to All Connected Sockets ---');
    const apiBroadcastReceipts = {
      kiri: null,
      suna: null
    };

    socketKiri.once('game_update_available', (p) => { apiBroadcastReceipts.kiri = p; });
    socketSuna.once('game_update_available', (p) => { apiBroadcastReceipts.suna = p; });

    const postBroadcastRes = await httpPostJson('/api/updates/broadcast', {});
    assert(postBroadcastRes.status === 200, `POST /api/updates/broadcast status is 200`);
    assert(postBroadcastRes.body.clientsNotified >= 4, `Server confirmed ${postBroadcastRes.body.clientsNotified} clients notified`);

    await wait(400);
    assert(apiBroadcastReceipts.kiri !== null && apiBroadcastReceipts.kiri.version === expectedVersion, `Kiri socket received REST-triggered update v${expectedVersion}`);
    assert(apiBroadcastReceipts.suna !== null && apiBroadcastReceipts.suna.version === expectedVersion, `Suna socket received REST-triggered update v${expectedVersion}`);

    // -------------------------------------------------------------------
    // 4. WiFi Drop & Reconnection Simulation
    // -------------------------------------------------------------------
    console.log('\n--- 4. Testing WiFi Drop, Disconnect & Immediate Reconnect Update Delivery ---');
    let reconnectUpdateReceived = null;
    let reconnectBadgeReceived = null;

    // Disconnect Kiri socket to simulate WiFi drop
    console.log('  Simulating WiFi drop (disconnecting socket)...');
    socketKiri.disconnect();
    await wait(500);
    assert(socketKiri.connected === false, `Socket is disconnected (WiFi dropped)`);

    // Create a new reconnection listener
    const reconnectedClient = ioClient(baseUrl, { transports: ['websocket'] });
    reconnectedClient.on('game_update_available', (payload) => {
      reconnectUpdateReceived = payload;
    });
    reconnectedClient.on('update_badge_notification', (badge) => {
      reconnectBadgeReceived = badge;
    });

    await wait(600);
    assert(reconnectedClient.connected === true, `Client successfully reconnected to server`);
    assert(reconnectUpdateReceived !== null, `Reconnected client immediately received game_update_available`);
    assert(reconnectUpdateReceived?.version === expectedVersion, `Update version matches expected: ${reconnectUpdateReceived?.version}`);
    assert(reconnectBadgeReceived?.hasUpdate === true, `Reconnected client immediately received update_badge_notification`);

    // -------------------------------------------------------------------
    // 5. Direct Update Check Request (socket.emit('check_game_update'))
    // -------------------------------------------------------------------
    console.log('\n--- 5. Testing check_game_update Handshake ---');
    
    // Check with older client version '1.0.0'
    const checkOlder = await new Promise((resolve) => {
      reconnectedClient.emit('check_game_update', '1.0.0', (resp) => {
        resolve(resp);
      });
    });
    assert(checkOlder.hasUpdate === true, `Older version 1.0.0 detected hasUpdate: true`);
    assert(checkOlder.latestVersion === expectedVersion, `Latest version is ${expectedVersion}`);
    assert(Boolean(checkOlder.update?.downloadUrl), `Update object includes downloadUrl`);

    // Check with current client version (same version)
    const checkCurrent = await new Promise((resolve) => {
      reconnectedClient.emit('check_game_update', expectedVersion, (resp) => {
        resolve(resp);
      });
    });
    assert(checkCurrent.hasUpdate === false, `Same version ${expectedVersion} detected hasUpdate: false`);

    // Check with null/omitted version (should default to hasUpdate: true)
    const checkOmitted = await new Promise((resolve) => {
      reconnectedClient.emit('check_game_update', null, (resp) => {
        resolve(resp);
      });
    });
    assert(checkOmitted.hasUpdate === true, `Omitted version safely defaults hasUpdate: true`);

    // -------------------------------------------------------------------
    // 6. Memory Leak & Duplicate Listener Cleanup Verification
    // -------------------------------------------------------------------
    console.log('\n--- 6. Testing Listener Cleanup & Leak Prevention ---');
    const testSocket = ioClient(baseUrl, { transports: ['websocket'] });
    await wait(300);

    let eventFireCount = 0;
    const testHandler = () => { eventFireCount++; };

    testSocket.on('game_update_available', testHandler);
    testSocket.on('latest_update_info', testHandler);
    testSocket.on('update_badge_notification', testHandler);

    const getCount = (sock, ev) => (typeof sock.listenerCount === 'function' ? sock.listenerCount(ev) : (sock.listeners ? sock.listeners(ev).length : 1));

    assert(getCount(testSocket, 'game_update_available') === 1, `1 listener registered for game_update_available`);
    assert(getCount(testSocket, 'latest_update_info') === 1, `1 listener registered for latest_update_info`);
    assert(getCount(testSocket, 'update_badge_notification') === 1, `1 listener registered for update_badge_notification`);

    // Cleanup via removeAllListeners (the same pattern added to App.jsx useEffect return)
    testSocket.removeAllListeners();
    testSocket.disconnect();

    assert(getCount(testSocket, 'game_update_available') === 0, `0 listeners remaining after removeAllListeners`);
    assert(getCount(testSocket, 'latest_update_info') === 0, `0 listeners remaining after removeAllListeners`);
    assert(getCount(testSocket, 'update_badge_notification') === 0, `0 listeners remaining after removeAllListeners`);

    // Clean up remaining test sockets
    socketKonoha.disconnect();
    socketSuna.disconnect();
    socketLobby.disconnect();
    reconnectedClient.disconnect();

    console.log('\n================================================================');
    console.log(`🏁 REAL-TIME SOCKET TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test suite failed with unhandled error:', err);
    process.exit(1);
  }
}

runTestSuite();
