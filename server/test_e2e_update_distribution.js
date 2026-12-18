const http = require('http');
const { io: ioClient } = require('../client/node_modules/socket.io-client');
const path = require('path');
const fs = require('fs');

const testPort = process.env.TEST_PORT || process.env.PORT || '4095';
process.env.PORT = testPort;

console.log(`=== STARTING END-TO-END UPDATE DISTRIBUTION TEST ON PORT ${testPort} ===`);

// Isolated fixture for delivery/byte-range tests. No player profiles or published files.
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'shinobi-updates-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
process.env.DATA_DIR = tmp;
const zip = process.env.UPDATE_ARCHIVE_PATH = path.join(tmp, 'delivery.zip');
const sizeBytes = 8192;
const fixture = Buffer.alloc(sizeBytes);
fixture.set([80, 75, 3, 4]);
fs.writeFileSync(zip, fixture);
fs.writeFileSync(zip + '.json', JSON.stringify({ version: '1.3.0', sizeBytes }));
const storage = require('./storageManager');
const publisher = { senderEmail: storage.DEVELOPER_EMAIL, sessionToken: require('crypto').randomUUID() };
fs.writeFileSync(path.join(tmp, 'users.json'), JSON.stringify({
  [publisher.senderEmail]: {email: publisher.senderEmail, name: 'Test', sessionToken: publisher.sessionToken}
}));
require('./index.js');

const baseUrl = `http://localhost:${testPort}`;

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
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

function httpHead(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}${urlPath}`, { method: 'HEAD' }, (res) => {
      resolve({ status: res.statusCode, headers: res.headers });
    });
    req.on('error', reject);
    req.end();
  });
}

function httpGetRange(urlPath, rangeHeader) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}${urlPath}`, {
      method: 'GET',
      headers: { 'Range': rangeHeader }
    }, (res) => {
      let receivedBytes = 0;
      res.on('data', chunk => receivedBytes += chunk.length);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          receivedBytes
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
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

async function runTests() {
  // Allow server to spin up
  await wait(1000);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // Test 1: GET /api/updates/latest
    // -------------------------------------------------------------
    console.log('\n--- 1. Testing GET /api/updates/latest ---');
    const latestRes = await httpGetJson('/api/updates/latest');
    assert(latestRes.status === 200, `Status code is 200 (got ${latestRes.status})`);
    const update = latestRes.body;
    assert(update.version === '1.3.0', `Version is 1.3.0 (got ${update.version})`);
    assert(Boolean(update.releaseDate), `Release date is present (${update.releaseDate})`);
    assert(update.archiveName === 'Naruto_RPG_Игра_для_Друзей.zip', `Archive name matches (${update.archiveName})`);
    assert(update.downloadUrl === '/Naruto_RPG_Игра_для_Друзей.zip', `Download URL is /Naruto_RPG_Игра_для_Друзей.zip (${update.downloadUrl})`);
    assert(typeof update.sizeBytes === 'number' && update.sizeBytes === sizeBytes, `SizeBytes is valid (${update.sizeBytes} bytes)`);
    assert(Array.isArray(update.changelog) && update.changelog.length >= 3, `Changelog is array with items (${update.changelog?.length})`);

    // -------------------------------------------------------------
    // Test 2: File Delivery & Headers: HEAD /api/updates/download & GET
    // -------------------------------------------------------------
    console.log('\n--- 2. Testing File Delivery Headers ---');
    const headRes = await httpHead('/api/updates/download');
    assert(headRes.status === 200, `/api/updates/download HEAD status is 200 (got ${headRes.status})`);
    assert(headRes.headers['content-type'] === 'application/zip', `Content-Type is application/zip (${headRes.headers['content-type']})`);
    assert(headRes.headers['content-disposition']?.includes('attachment'), `Content-Disposition includes attachment (${headRes.headers['content-disposition']})`);
    assert(headRes.headers['accept-ranges'] === 'bytes', `Accept-Ranges is bytes (${headRes.headers['accept-ranges']})`);
    assert(Number(headRes.headers['content-length']) === update.sizeBytes, `Content-Length matches sizeBytes (${headRes.headers['content-length']})`);

    // -------------------------------------------------------------
    // Test 3: Encoded & Unicode Archive Name Routes
    // -------------------------------------------------------------
    console.log('\n--- 3. Testing Direct Archive Routes ---');
    const directRes = await httpHead(encodeURI('/Naruto_RPG_Игра_для_Друзей.zip'));
    assert(directRes.status === 200, `Direct encoded URL HEAD status is 200 (got ${directRes.status})`);
    assert(directRes.headers['content-type'] === 'application/zip', `Direct URL Content-Type is application/zip`);
    assert(Number(directRes.headers['content-length']) === update.sizeBytes, `Direct URL Content-Length matches`);

    // -------------------------------------------------------------
    // Test 4: HTTP Range Requests (206 Partial Content)
    // -------------------------------------------------------------
    console.log('\n--- 4. Testing HTTP Range Requests ---');
    const rangeChunk = await httpGetRange('/api/updates/download', 'bytes=0-1023');
    assert(rangeChunk.status === 206, `Range 0-1023 returns status 206 Partial Content (got ${rangeChunk.status})`);
    assert(rangeChunk.headers['content-range'] === `bytes 0-1023/${update.sizeBytes}`, `Content-Range is correct (${rangeChunk.headers['content-range']})`);
    assert(rangeChunk.headers['content-length'] === '1024', `Content-Length is 1024 (${rangeChunk.headers['content-length']})`);
    assert(rangeChunk.receivedBytes === 1024, `Received exactly 1024 bytes (${rangeChunk.receivedBytes})`);

    const tailChunk = await httpGetRange(encodeURI('/Naruto_RPG_Игра_для_Друзей.zip'), `bytes=${update.sizeBytes - 500}-`);
    assert(tailChunk.status === 206, `Tail range returns status 206 Partial Content (got ${tailChunk.status})`);
    assert(tailChunk.receivedBytes === 500, `Received exactly 500 tail bytes (${tailChunk.receivedBytes})`);

    // -------------------------------------------------------------
    // Test 5: Socket.io Late-Joiner Notification & Broadcasting
    // -------------------------------------------------------------
    console.log('\n--- 5. Testing Socket.io Connection & Late-Joiner Notification ---');
    const client1 = ioClient(baseUrl, { transports: ['websocket'] });
    const client2 = ioClient(baseUrl, { transports: ['websocket'] });

    let client1GotUpdateOnConnect = null;
    let client1GotBadgeOnConnect = null;

    client1.on('game_update_available', (payload) => {
      client1GotUpdateOnConnect = payload;
    });

    client1.on('update_badge_notification', (payload) => {
      client1GotBadgeOnConnect = payload;
    });

    await wait(800);

    assert(client1GotUpdateOnConnect !== null, 'Client 1 received game_update_available immediately on connection');
    assert(client1GotUpdateOnConnect?.version === '1.3.0', `Client 1 update version is ${client1GotUpdateOnConnect?.version}`);
    assert(client1GotBadgeOnConnect !== null && client1GotBadgeOnConnect?.hasUpdate === true, 'Client 1 received update_badge_notification immediately');

    // Test Socket Broadcast
    console.log('\n--- 6. Testing Socket Broadcast from Host/Creator ---');
    let client2ReceivedBroadcast = null;
    client2.on('game_update_available', (payload) => {
      client2ReceivedBroadcast = payload;
    });

    await new Promise((resolve) => {
      client1.emit('broadcast_game_update', publisher, (ack) => {
        assert(ack?.success === true, 'broadcast_game_update ACK received');
        resolve();
      });
    });

    await wait(500);
    assert(client2ReceivedBroadcast !== null, 'Client 2 received game_update_available broadcast');
    assert(client2ReceivedBroadcast?.version === '1.3.0', `Client 2 broadcast version matches: ${client2ReceivedBroadcast?.version}`);

    // Test API Broadcast
    console.log('\n--- 7. Testing POST /api/updates/broadcast ---');
    let broadcastApiNotified = null;
    client2.on('game_update_available', (p) => { broadcastApiNotified = p; });
    const rejected = await httpPostJson('/api/updates/broadcast', {});
    assert(rejected.status === 403, 'Broadcast requires publisher session');
    const postRes = await httpPostJson('/api/updates/broadcast', publisher);
    assert(postRes.status === 200, `POST /api/updates/broadcast returned 200`);
    assert(postRes.body?.success === true, `POST response success is true`);
    assert(broadcastApiNotified !== null, 'Connected socket received game_update_available from REST broadcast');

    // -------------------------------------------------------------
    // Test 8: Cumulative Update Tracking: GET /api/updates/latest?fromVersion=1.0.0
    // -------------------------------------------------------------
    console.log('\n--- 8. Testing Cumulative Update Tracking (GET ?fromVersion=1.0.0) ---');
    const cumRes1 = await httpGetJson('/api/updates/latest?fromVersion=1.0.0');
    assert(cumRes1.status === 200, `GET ?fromVersion=1.0.0 returned 200`);
    assert(cumRes1.body?.version === '1.3.0', `Version is 1.3.0 (got ${cumRes1.body?.version})`);
    assert(cumRes1.body?.missedCount === 3, `missedCount is 3 for fromVersion=1.0.0 (got ${cumRes1.body?.missedCount})`);
    assert(Array.isArray(cumRes1.body?.cumulativeChangelog), 'cumulativeChangelog is array');
    assert(cumRes1.body?.cumulativeChangelog?.length > 10, `cumulativeChangelog contains combined updates (got ${cumRes1.body?.cumulativeChangelog?.length})`);
    assert(cumRes1.body?.downloadUrl === '/Naruto_RPG_Игра_для_Друзей.zip', `downloadUrl matches latest ZIP package`);
    assert(cumRes1.body?.cumulativeChangelog?.some(c => c.includes('1.3.0')), 'cumulativeChangelog contains v1.3.0');
    assert(cumRes1.body?.cumulativeChangelog?.some(c => c.includes('1.2.0')), 'cumulativeChangelog contains v1.2.0');
    assert(cumRes1.body?.cumulativeChangelog?.some(c => c.includes('1.1.0')), 'cumulativeChangelog contains v1.1.0');

    // -------------------------------------------------------------
    // Test 9: Cumulative Update Tracking with 'v' prefix: ?fromVersion=v1.1.0
    // -------------------------------------------------------------
    console.log('\n--- 9. Testing Cumulative Update Tracking (?fromVersion=v1.1.0) ---');
    const cumRes2 = await httpGetJson('/api/updates/latest?fromVersion=v1.1.0');
    assert(cumRes2.status === 200, `GET ?fromVersion=v1.1.0 returned 200`);
    assert(cumRes2.body?.version === '1.3.0', `Version is 1.3.0`);
    assert(cumRes2.body?.missedCount === 2, `missedCount is 2 for fromVersion=v1.1.0 (got ${cumRes2.body?.missedCount})`);
    assert(cumRes2.body?.cumulativeChangelog?.some(c => c.includes('1.3.0')), 'Contains 1.3.0');
    assert(cumRes2.body?.cumulativeChangelog?.some(c => c.includes('1.2.0')), 'Contains 1.2.0');
    assert(!cumRes2.body?.cumulativeChangelog?.some(c => c.includes('1.1.0')), 'Does not contain 1.1.0 (since fromVersion=1.1.0)');

    // -------------------------------------------------------------
    // Test 10: Already on latest version: ?fromVersion=1.3.0
    // -------------------------------------------------------------
    console.log('\n--- 10. Testing fromVersion on Latest (1.3.0) ---');
    const cumRes3 = await httpGetJson('/api/updates/latest?fromVersion=1.3.0');
    assert(cumRes3.status === 200, `GET ?fromVersion=1.3.0 returned 200`);
    assert(cumRes3.body?.missedCount === 0, `missedCount is 0 for fromVersion=1.3.0 (got ${cumRes3.body?.missedCount})`);
    assert(cumRes3.body?.hasUpdate === false, `hasUpdate is false`);

    // -------------------------------------------------------------
    // Test 11: GET /api/updates/releases list
    // -------------------------------------------------------------
    console.log('\n--- 11. Testing GET /api/updates/releases ---');
    const releasesRes = await httpGetJson('/api/updates/releases');
    assert(releasesRes.status === 200, `GET /api/updates/releases returned 200`);
    assert(Array.isArray(releasesRes.body) && releasesRes.body.length >= 4, `Releases list contains 4+ releases (got ${releasesRes.body?.length})`);
    const versions = releasesRes.body.map(r => r.version);
    assert(versions.includes('1.0.0') && versions.includes('1.1.0') && versions.includes('1.2.0') && versions.includes('1.3.0'), `Versions include 1.0.0, 1.1.0, 1.2.0, 1.3.0 (${versions.join(', ')})`);

    // -------------------------------------------------------------
    // Test 12: Socket.io Handshake query ?fromVersion=1.0.0
    // -------------------------------------------------------------
    console.log('\n--- 12. Testing Socket.io Handshake Query ?fromVersion=1.0.0 ---');
    const clientFrom100 = ioClient(baseUrl, { 
      transports: ['websocket'],
      query: { fromVersion: '1.0.0' }
    });

    let clientFrom100Received = null;
    clientFrom100.on('latest_update_info', (p) => {
      clientFrom100Received = p;
    });

    await wait(800);
    assert(clientFrom100Received !== null, 'Client with query fromVersion=1.0.0 received latest_update_info on connect');
    assert(clientFrom100Received?.version === '1.3.0', `Update version is 1.3.0`);
    assert(clientFrom100Received?.missedCount === 3, `Handshake missedCount is 3 (got ${clientFrom100Received?.missedCount})`);
    assert(Array.isArray(clientFrom100Received?.cumulativeChangelog) && clientFrom100Received.cumulativeChangelog.length > 5, 'Handshake returned cumulativeChangelog');
    assert(clientFrom100Received?.downloadUrl === '/Naruto_RPG_Игра_для_Друзей.zip', 'downloadUrl is correct');

    // -------------------------------------------------------------
    // Test 13: Socket.io event 'latest_update_info' with { fromVersion: '1.0.0' }
    // -------------------------------------------------------------
    console.log('\n--- 13. Testing Socket.io event latest_update_info with fromVersion ---');
    let socketEventReceived = null;
    await new Promise((resolve) => {
      client1.emit('latest_update_info', { fromVersion: '1.0.0' }, (resp) => {
        socketEventReceived = resp;
        resolve();
      });
    });
    assert(socketEventReceived !== null, 'Received callback from emit latest_update_info');
    assert(socketEventReceived?.version === '1.3.0', `Response version is 1.3.0`);
    assert(socketEventReceived?.missedCount === 3, `Socket event missedCount is 3`);
    assert(Array.isArray(socketEventReceived?.cumulativeChangelog), 'cumulativeChangelog is present in socket response');

    // -------------------------------------------------------------
    // Test 14: Socket.io event 'check_game_update' with fromVersion
    // -------------------------------------------------------------
    console.log('\n--- 14. Testing Socket.io check_game_update with fromVersion ---');
    let checkUpdateReceived = null;
    await new Promise((resolve) => {
      client1.emit('check_game_update', '1.0.0', (resp) => {
        checkUpdateReceived = resp;
        resolve();
      });
    });
    assert(checkUpdateReceived?.hasUpdate === true, 'check_game_update hasUpdate is true');
    assert(checkUpdateReceived?.missedCount === 3, 'check_game_update missedCount is 3');
    assert(checkUpdateReceived?.latestVersion === '1.3.0', 'latestVersion is 1.3.0');

    // New package appears while clients are online.
    fs.writeFileSync(zip + '.json', JSON.stringify({version: '1.4.0', sizeBytes, changelog: ['Delivery test']}));
    const fresh = await httpGetJson('/api/updates/latest?fromVersion=1.3.0');
    assert(fresh.body.version === '1.4.0' && fresh.body.hasUpdate && fresh.body.missedCount === 1, 'Recognizes new build');
    const current = await httpGetJson('/api/updates/latest?fromVersion=1.4.0');
    assert(!current.body.hasUpdate, 'Up-to-date player has no pending update');
    assert((await httpHead('/api/updates/download?version=1.3.0')).status === 409, 'Stale package request rejected');
    assert((await httpHead('/api/updates/download?version=1.4.0')).status === 200, 'Current package found');
    const announcement = {title: 'Patch', content: 'Mail test', hasUpdate: true, senderEmail: publisher.senderEmail};
    const denied = await httpPostJson('/api/system/announcement', announcement);
    assert(denied.status === 403, 'Announcement requires publisher session');
    let received = 0;
    client2.on('system_announcement', data => { if (data.updateData?.version === '1.4.0') received++; });
    const sent = await httpPostJson('/api/system/announcement', {...publisher, ...announcement});
    const duplicate = await httpPostJson('/api/system/announcement', {...publisher, ...announcement});
    await wait(100);
    assert(sent.body.success && duplicate.body.deduplicated && received === 1, 'Exactly one live delivery');
    const history = (await httpGetJson('/api/system/announcements')).body;
    assert(history.length === 1 && history[0].id === sent.body.announcement.id, 'History uses same ID after reconnect');
    assert(!JSON.stringify(history).includes(publisher.sessionToken), 'Publisher token stays private');
    fs.writeFileSync(zip + '.json', JSON.stringify({version: '1.5.0', sizeBytes: sizeBytes + 1}));
    const unavailable = await httpGetJson('/api/updates/latest');
    assert(!unavailable.body.available && !unavailable.body.hasUpdate, 'Incomplete build never offered');
    assert((await httpHead('/api/updates/download')).status === 404, 'Incomplete archive blocked');
    fs.unlinkSync(zip);
    assert(!(await httpGetJson('/api/updates/latest')).body.hasUpdate, 'Missing archive has no phantom update');

    client1.disconnect();
    client2.disconnect();
    clientFrom100.disconnect();

    console.log(`\n=========================================`);
    console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`=========================================`);

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test Suite encountered error:', err);
    process.exit(1);
  }
}

runTests();
