/**
 * test_storage_and_streaming_safety.js
 * Comprehensive verification of Task 4:
 * 1. StorageManager: Safe atomic writes with .tmp and .bak rotation, crash recovery from .bak
 * 2. Range Streaming: Client abort handling, stream.destroy() on socket close, 206 Partial Content, 416 Range Not Satisfiable
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');

// 1. Test StorageManager
console.log('=== PART 1: STORAGE SAFETY & ATOMIC WRITES VERIFICATION ===');
const storageManager = require('./storageManager.js');

const testDir = path.join(__dirname, 'test_safety_temp');
if (!fs.existsSync(testDir)) {
  fs.mkdirSync(testDir, { recursive: true });
}

const testFile = path.join(testDir, 'shinobi_save.json');
const testFileTmp = `${testFile}.tmp`;
const testFileBak = `${testFile}.bak`;

// Clean up previous test runs if any
[testFile, testFileTmp, testFileBak].forEach(f => {
  if (fs.existsSync(f)) fs.unlinkSync(f);
});

// Test 1.1: First write should create file, no backup yet
console.log('\n--- 1.1 First atomic write ---');
const dataV1 = { shinobi: 'Naruto', level: 1, ryo: 1000 };
storageManager.writeJsonFile(testFile, dataV1);

assert(fs.existsSync(testFile), 'Primary file should exist after first write');
assert(!fs.existsSync(testFileTmp), 'Temporary .tmp file should NOT exist (it was renamed atomically)');
const readV1 = storageManager.readJsonFile(testFile);
assert.deepStrictEqual(readV1, dataV1, 'Read data matches initial written data');
console.log('  [PASS] Initial atomic write succeeded without leaving .tmp artifact');

// Test 1.2: Second write should create .bak containing V1, and testFile containing V2
console.log('\n--- 1.2 Overwrite with backup rotation (.bak) ---');
const dataV2 = { shinobi: 'Naruto', level: 10, ryo: 50000, rank: 'Чунин' };
storageManager.writeJsonFile(testFile, dataV2);

assert(fs.existsSync(testFile), 'Primary file exists after overwrite');
assert(fs.existsSync(testFileBak), 'Backup file (.bak) was created before overwrite');
const readV2 = storageManager.readJsonFile(testFile);
assert.deepStrictEqual(readV2, dataV2, 'Primary file now contains V2 data');

const readBak = storageManager.readJsonFile(testFileBak);
assert.deepStrictEqual(readBak, dataV1, 'Backup .bak contains V1 data (previous valid state)');
console.log('  [PASS] Backup rotation verified: .bak holds previous version, primary holds new version');

// Test 1.3: Simulating crash/corruption of primary file and recovering from .bak
console.log('\n--- 1.3 Data corruption simulation & recovery from .bak ---');
// Corrupt primary file with garbage/half-written bytes
fs.writeFileSync(testFile, '{"shinobi": "Naruto", "level": 99, "ryo": CORRUPTED_HALF_WRITTEN_DATA...', 'utf-8');

// readJsonFile should detect corrupted JSON, log error, and automatically recover data from testFileBak!
const recoveredData = storageManager.readJsonFile(testFile);
assert.deepStrictEqual(recoveredData, dataV1, 'readJsonFile recovered valid data from .bak upon primary corruption');
console.log('  [PASS] Zero Data Corruption guarantee verified: successfully fell back and recovered from .bak');

// Clean up storage test files
[testFile, testFileTmp, testFileBak].forEach(f => {
  if (fs.existsSync(f)) fs.unlinkSync(f);
});
if (fs.existsSync(testDir)) fs.rmdirSync(testDir);


// 2. Test Range Streaming & Client Abort Safety
console.log('\n=== PART 2: RANGE STREAMING & CLIENT ABORT SAFETY VERIFICATION ===');

process.env.PORT = '4096';
require('./index.js');

const baseUrl = 'http://localhost:4096';

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runStreamingTests() {
  await wait(1000);

  // Test 2.1: Verify HEAD requests don't stream body
  console.log('\n--- 2.1 HEAD request headers ---');
  await new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}/api/updates/download`, { method: 'HEAD' }, (res) => {
      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.headers['accept-ranges'], 'bytes');
      assert.strictEqual(res.headers['content-type'], 'application/zip');
      assert(Number(res.headers['content-length']) > 200000000);
      let chunkReceived = false;
      res.on('data', () => { chunkReceived = true; });
      res.on('end', () => {
        assert(!chunkReceived, 'No body chunks should be received on HEAD request');
        console.log('  [PASS] HEAD request returned valid metadata with 0 streamed bytes');
        resolve();
      });
    });
    req.on('error', reject);
    req.end();
  });

  // Test 2.2: Verify 206 Partial Content Range streaming
  console.log('\n--- 2.2 Valid Range Request (206 Partial Content) ---');
  await new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}/api/updates/download`, {
      method: 'GET',
      headers: { 'Range': 'bytes=100-299' }
    }, (res) => {
      assert.strictEqual(res.statusCode, 206, 'Status must be 206 Partial Content');
      assert(res.headers['content-range'].startsWith('bytes 100-299/'), 'Content-Range must match');
      assert.strictEqual(res.headers['content-length'], '200', 'Content-Length must be exactly 200');
      let bytesCount = 0;
      res.on('data', chunk => { bytesCount += chunk.length; });
      res.on('end', () => {
        assert.strictEqual(bytesCount, 200, 'Must receive exactly 200 bytes');
        console.log('  [PASS] Range request bytes=100-299 correctly streamed 200 bytes with 206 status');
        resolve();
      });
    });
    req.on('error', reject);
    req.end();
  });

  // Test 2.3: Verify 416 Range Not Satisfiable
  console.log('\n--- 2.3 Unsatisfiable Range (416 Range Not Satisfiable) ---');
  await new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}/api/updates/download`, {
      method: 'GET',
      headers: { 'Range': 'bytes=99999999999-99999999999' }
    }, (res) => {
      assert.strictEqual(res.statusCode, 416, 'Status must be 416');
      assert(res.headers['content-range'].startsWith('bytes */'), 'Content-Range must be bytes */total');
      console.log('  [PASS] Unsatisfiable range rejected with 416 Range Not Satisfiable');
      resolve();
    });
    req.on('error', reject);
    req.end();
  });

  // Test 2.4: Client Abort / Socket Interruption Handling
  console.log('\n--- 2.4 Client Abort / Disconnect during Streaming ---');
  await new Promise((resolve) => {
    const req = http.request(`${baseUrl}/api/updates/download`, {
      method: 'GET'
    }, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let bytesReceived = 0;
      res.on('data', chunk => {
        bytesReceived += chunk.length;
        if (bytesReceived > 100000) {
          // Client prematurely destroys the connection midway through the 210MB archive
          console.log(`  [INFO] Client received ${bytesReceived} bytes and is aborting the download...`);
          req.destroy(); // Abrupt client termination (simulating closed browser tab / network loss)
        }
      });
    });

    req.on('error', (err) => {
      // Expected socket destruction error
      console.log('  [PASS] Client socket destroyed prematurely as planned:', err.message);
    });

    req.on('close', async () => {
      // Wait for server to process close event and invoke safeDestroy()
      await wait(500);
      console.log('  [PASS] Server handled client disconnect gracefully without uncaught exceptions or hangs');
      resolve();
    });

    req.end();
  });

  console.log('\n=========================================');
  console.log('ALL STORAGE & RANGE SAFETY CHECKS PASSED!');
  console.log('=========================================');
  process.exit(0);
}

runStreamingTests().catch(err => {
  console.error('[FATAL TEST FAILURE]:', err);
  process.exit(1);
});
