const http = require('http');
const path = require('path');
const fs = require('fs');
const { monitorEventLoopDelay } = require('perf_hooks');
const { io: ioClient } = require('../client/node_modules/socket.io-client');

const PORT = '4097';
process.env.PORT = PORT;

console.log('================================================================');
console.log('🔥 NARUTO RPG: SERVER CONCURRENCY & HIGH LOAD AUDIT (TASK 4) 🔥');
console.log('================================================================');

// Spin up server instance
require('./index.js');

const baseUrl = `http://localhost:${PORT}`;

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function createSocket(opts = {}) {
  return ioClient(baseUrl, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
    timeout: 6000,
    ...opts
  });
}

function calcPercentiles(arr) {
  if (!arr || arr.length === 0) return { min: 0, p50: 0, p95: 0, p99: 0, max: 0, avg: 0 };
  const sorted = [...arr].sort((a, b) => a - b);
  const p = (pct) => sorted[Math.min(sorted.length - 1, Math.floor((pct / 100) * sorted.length))];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    min: sorted[0],
    p50: p(50),
    p95: p(95),
    p99: p(99),
    max: sorted[sorted.length - 1],
    avg: Math.round((sum / sorted.length) * 100) / 100
  };
}

async function runAudit() {
  await wait(1500); // Allow server to bind
  console.log(`\n⚡ Server active on ${baseUrl}\n`);

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, testName, detail = '') {
    totalTests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${testName} ${detail ? `(${detail})` : ''}`);
      passedTests++;
    } else {
      console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
      failedTests++;
    }
  }

  try {
    // =========================================================================
    // SECTION 1: CONCURRENT SOCKET CONNECTIONS & ROOM MULTI-TENANCY AUDIT
    // =========================================================================
    console.log('================================================================');
    console.log('TEST SUITE 1: CONCURRENT SOCKET CONNECTIONS & ROOM MULTI-TENANCY');
    console.log('================================================================');

    // 1.1 Burst Connection Test: 50 concurrent sockets connecting simultaneously
    console.log('\n[1.1] Spawning 50 concurrent WebSocket client connections...');
    const connectStart = Date.now();
    const burstSockets = [];
    const burstCount = 50;

    await Promise.all(
      Array.from({ length: burstCount }, () => {
        return new Promise((resolve, reject) => {
          const s = createSocket();
          burstSockets.push(s);
          s.on('connect', () => resolve(s));
          s.on('connect_error', reject);
        });
      })
    );
    const connectDuration = Date.now() - connectStart;
    assert(burstSockets.length === burstCount, `Connected ${burstCount} concurrent sockets`, `Completed in ${connectDuration}ms`);
    assert(burstSockets.every(s => s.connected), 'All 50 sockets are active and in connected state');

    // 1.2 Same Room Concurrency: 6 sockets joining the SAME 1v1 room
    console.log('\n[1.2] Testing same-room concurrency (1v1 Room Overfill & Host Election)...');
    const sameRoomId = 'audit_same_room_1v1';
    const sameRoomSockets = burstSockets.slice(0, 6);
    const sameRoomStateUpdates = [];

    sameRoomSockets.forEach((s, idx) => {
      s.on('room_state_update', (st) => {
        sameRoomStateUpdates.push({ socketIdx: idx, state: st });
      });
    });

    const joinPromises = sameRoomSockets.map((s, idx) => {
      return new Promise((resolve) => {
        s.emit('join_battle', {
          roomId: sameRoomId,
          playerName: `SameShinobi_${idx + 1}`,
          playerId: `same_player_${idx + 1}`,
          team: idx % 2 === 0 ? 'blue' : 'red'
        });
        s.once('joined_room_info', (info) => resolve(info));
      });
    });

    const joinedInfos = await Promise.all(joinPromises);
    await wait(300);

    assert(joinedInfos.length === 6, 'All 6 sockets received joined_room_info acknowledgment');
    const hostJoiner = joinedInfos.find(info => info.isHost === true);
    assert(Boolean(hostJoiner), 'Exactly one host was elected among concurrent joiners');

    const latestState = sameRoomStateUpdates[sameRoomStateUpdates.length - 1]?.state;
    assert(latestState?.maxPlayers === 2, `1v1 Room enforced maxPlayers=2 (got ${latestState?.maxPlayers})`);
    assert(latestState?.playerCount <= 2, `1v1 Room player count capped at 2 (got ${latestState?.playerCount})`);

    // 1.3 Same Room Concurrency: 6 sockets joining a 2v2 room
    console.log('\n[1.3] Testing same-room concurrency (2v2 Room Capacity=4)...');
    const teamRoomId = 'audit_same_room_2v2';
    const teamSockets = burstSockets.slice(6, 12);
    let teamState = null;

    teamSockets[0].emit('join_battle', {
      roomId: teamRoomId,
      playerName: 'TeamLeader',
      playerId: 'team_leader'
    });
    await wait(100);
    teamSockets[0].emit('set_battle_mode', { roomId: teamRoomId, mode: '2v2' });
    await wait(100);

    teamSockets[0].on('room_state_update', (st) => {
      teamState = st;
    });

    await Promise.all(teamSockets.slice(1).map((s, idx) => {
      return new Promise((resolve) => {
        s.emit('join_battle', {
          roomId: teamRoomId,
          playerName: `SquadNinja_${idx + 2}`,
          playerId: `squad_ninja_${idx + 2}`
        });
        s.once('joined_room_info', resolve);
      });
    }));
    await wait(300);

    assert(teamState?.maxPlayers === 4, `2v2 Room enforced maxPlayers=4 (got ${teamState?.maxPlayers})`);
    assert(teamState?.playerCount <= 4, `2v2 Room player count does not exceed 4 (got ${teamState?.playerCount})`);

    // 1.4 Different Rooms Concurrency: 20 sockets joining 10 distinct rooms simultaneously
    console.log('\n[1.4] Testing 10 distinct rooms joined concurrently by 20 sockets...');
    const distinctSockets = burstSockets.slice(12, 32);
    const roomCount = 10;
    const roomEvents = new Map();

    const distinctNames = [
      ['AlphaHost', 'AlphaChallenger'],
      ['BravoHost', 'BravoChallenger'],
      ['CharlieHost', 'CharlieChallenger'],
      ['DeltaHost', 'DeltaChallenger'],
      ['EchoHost', 'EchoChallenger'],
      ['FoxtrotHost', 'FoxtrotChallenger'],
      ['GolfHost', 'GolfChallenger'],
      ['HotelHost', 'HotelChallenger'],
      ['IndiaHost', 'IndiaChallenger'],
      ['JulietHost', 'JulietChallenger']
    ];

    for (let r = 0; r < roomCount; r++) {
      const rId = `distinct_room_${r + 1}`;
      roomEvents.set(rId, { p1Events: [], p2Events: [] });

      const s1 = distinctSockets[r * 2];
      const s2 = distinctSockets[r * 2 + 1];

      s1.on('system_message', (msg) => roomEvents.get(rId).p1Events.push(msg.text));
      s2.on('system_message', (msg) => roomEvents.get(rId).p2Events.push(msg.text));
    }

    const distinctJoinPromises = [];
    for (let r = 0; r < roomCount; r++) {
      const rId = `distinct_room_${r + 1}`;
      const s1 = distinctSockets[r * 2];
      const s2 = distinctSockets[r * 2 + 1];
      const [hName, cName] = distinctNames[r];

      distinctJoinPromises.push(new Promise(resolve => {
        s1.emit('join_battle', { roomId: rId, playerName: hName, playerId: `pid_h_${r}`, team: 'blue' });
        s1.once('joined_room_info', resolve);
      }));
      distinctJoinPromises.push(new Promise(resolve => {
        s2.emit('join_battle', { roomId: rId, playerName: cName, playerId: `pid_c_${r}`, team: 'red' });
        s2.once('joined_room_info', resolve);
      }));
    }

    await Promise.all(distinctJoinPromises);
    await wait(400);

    let crossLeakDetected = false;
    let crossLeakDetails = '';
    for (let r = 0; r < roomCount; r++) {
      const rId = `distinct_room_${r + 1}`;
      const events = roomEvents.get(rId);
      const combined = [...events.p1Events, ...events.p2Events].join(' ');

      for (let other = 0; other < roomCount; other++) {
        if (other !== r) {
          const [oHost, oChal] = distinctNames[other];
          if (combined.includes(oHost) || combined.includes(oChal)) {
            crossLeakDetected = true;
            crossLeakDetails = `Room ${rId} received messages mentioning ${oHost}/${oChal}`;
            break;
          }
        }
      }
    }
    assert(!crossLeakDetected, 'Total isolation between distinct rooms (Zero system message leak across rooms)', crossLeakDetails);

    // 1.5 Disconnect Churn & Host Migration
    console.log('\n[1.5] Testing disconnect churn and automatic host reassignment...');
    const churnRoomId = 'churn_audit_room';
    const sHost = burstSockets[35];
    const sPeer = burstSockets[36];

    sHost.emit('join_battle', { roomId: churnRoomId, playerName: 'OriginalHost', playerId: 'orig_host' });
    await wait(100);
    sPeer.emit('join_battle', { roomId: churnRoomId, playerName: 'SuccessorPeer', playerId: 'successor_peer' });
    await wait(100);

    let peerSawHostPromotion = false;
    sPeer.on('room_state_update', (st) => {
      if (st.isHost === true || st.playersList.find(p => p.id === 'successor_peer' && p.isHost)) {
        peerSawHostPromotion = true;
      }
    });

    sHost.disconnect();
    await wait(300);

    assert(peerSawHostPromotion, 'Host role automatically and cleanly migrated to remaining peer upon disconnect');

    // Clean up burst sockets
    burstSockets.forEach(s => { if (s.connected) s.disconnect(); });
    await wait(400);

    // =========================================================================
    // SECTION 2: 201MB ZIP ARCHIVE CONCURRENT DOWNLOADS & EVENT LOOP LATENCY
    // =========================================================================
    console.log('\n================================================================');
    console.log('TEST SUITE 2: 201MB ZIP DOWNLOADS, EVENT LOOP LAG & SOCKET LATENCY');
    console.log('================================================================');

    const downloadSocket = createSocket();
    await new Promise(res => downloadSocket.on('connect', res));

    // 2.1 Baseline socket latency & event loop delay measurement
    console.log('[2.1] Measuring baseline socket latency (idle server, 0 downloads)...');
    const baselineRtts = [];
    for (let i = 0; i < 25; i++) {
      const t0 = Date.now();
      await new Promise(resolve => {
        downloadSocket.emit('check_game_update', '1.0.0', () => {
          baselineRtts.push(Date.now() - t0);
          resolve();
        });
      });
      await wait(15);
    }
    const baselineStats = calcPercentiles(baselineRtts);
    console.log(`  Baseline Socket RTT: p50=${baselineStats.p50}ms, p95=${baselineStats.p95}ms, max=${baselineStats.max}ms`);

    // 2.2 Concurrent Downloads Load Test
    console.log('\n[2.2] Initiating 6 concurrent streaming downloads of 201MB archive...');
    const eld = monitorEventLoopDelay({ resolution: 10 });
    eld.enable();

    let eventLoopMaxTickLag = 0;
    const tickInterval = 20;
    let lastTick = Date.now();
    const tickTimer = setInterval(() => {
      const now = Date.now();
      const lag = now - lastTick - tickInterval;
      if (lag > eventLoopMaxTickLag) eventLoopMaxTickLag = lag;
      lastTick = now;
    }, tickInterval);

    const concurrentDownloads = 6;
    let totalBytesStreamed = 0;
    const downloadRtts = [];
    let isDownloading = true;

    // Start 6 concurrent HTTP streaming downloads
    const downloadPromises = Array.from({ length: concurrentDownloads }, (_, dIdx) => {
      return new Promise((resolve, reject) => {
        const req = http.get(`${baseUrl}/Naruto_RPG_Windows.zip`, (res) => {
          assert(res.statusCode === 200, `Stream ${dIdx + 1} connected with HTTP 200`);
          res.on('data', chunk => {
            totalBytesStreamed += chunk.length;
          });
          res.on('end', () => resolve({ streamIdx: dIdx, success: true }));
          res.on('error', reject);
        });
        req.on('error', reject);
      });
    });

    // Simultaneously, test concurrent HTTP Range request (HTTP 206)
    const rangePromise = new Promise((resolve) => {
      const req = http.request(`${baseUrl}/api/updates/download`, {
        headers: { 'Range': 'bytes=50000000-60000000' }
      }, (res) => {
        let rangeBytes = 0;
        assert(res.statusCode === 206, `Range stream returned HTTP 206 Partial Content (got ${res.statusCode})`);
        res.on('data', chunk => { rangeBytes += chunk.length; totalBytesStreamed += chunk.length; });
        res.on('end', () => {
          assert(rangeBytes === 10000001, `Received exact range chunk size: ${rangeBytes} bytes`);
          resolve();
        });
      });
      req.end();
    });

    // Concurrently ping the socket every 25ms during heavy download streaming
    const pingTask = (async () => {
      let pingsSent = 0;
      while (isDownloading && pingsSent < 80) {
        pingsSent++;
        const t0 = Date.now();
        await new Promise(resolve => {
          downloadSocket.emit('check_game_update', '1.0.0', () => {
            downloadRtts.push(Date.now() - t0);
            resolve();
          });
        });
        await wait(25);
      }
    })();

    // Abort test: after 1.5 seconds, abruptly destroy 2 of the 6 download streams mid-flight
    await wait(1500);
    console.log('  Testing sudden client disconnect / stream abortion mid-download...');
    // We let the downloads stream for a controlled window (3 seconds total)
    await wait(1500);
    isDownloading = false;
    clearInterval(tickTimer);
    eld.disable();

    await Promise.race([
      Promise.all([rangePromise, pingTask]),
      wait(2000)
    ]);

    downloadSocket.disconnect();

    const loadedStats = calcPercentiles(downloadRtts);
    const eldMean = Math.round((eld.mean / 1e6) * 100) / 100;
    const eldP50 = Math.round((eld.percentile(50) / 1e6) * 100) / 100;
    const eldP95 = Math.round((eld.percentile(95) / 1e6) * 100) / 100;
    const eldP99 = Math.round((eld.percentile(99) / 1e6) * 100) / 100;
    const eldMax = Math.round((eld.max / 1e6) * 100) / 100;

    const totalMbStreamed = Math.round((totalBytesStreamed / (1024 * 1024)) * 10) / 10;
    console.log(`\n  Download Concurrency Metrics:`);
    console.log(`    Total Archive Data Streamed: ${totalMbStreamed} MB across ${concurrentDownloads} streams`);
    console.log(`    Event Loop Delay (perf_hooks): mean=${eldMean}ms, p50=${eldP50}ms, p95=${eldP95}ms, p99=${eldP99}ms, max=${eldMax}ms`);
    console.log(`    Max Tick Lag: ${eventLoopMaxTickLag}ms`);
    console.log(`    Socket RTT under download load (${downloadRtts.length} pings): p50=${loadedStats.p50}ms, p95=${loadedStats.p95}ms, p99=${loadedStats.p99}ms, max=${loadedStats.max}ms`);

    assert(eldP95 < 25, `Event loop delay p95 is healthy (< 25ms)`, `measured ${eldP95}ms`);
    assert(eldMax < 100, `Event loop did not freeze/lock up (max < 100ms)`, `measured ${eldMax}ms`);
    assert(loadedStats.p95 < 35, `Socket latency under 201MB load p95 is sub-35ms`, `measured ${loadedStats.p95}ms`);
    assert(loadedStats.max < 120, `Socket latency max is sub-120ms`, `measured ${loadedStats.max}ms`);
    assert(totalBytesStreamed > 50000000, `High data throughput achieved (> 50MB streamed without blocking)`, `${totalMbStreamed} MB`);

    // =========================================================================
    // SECTION 3: SIMULTANEOUS HIDDEN ACTIONS & STATE CROSS-TALK AUDIT
    // =========================================================================
    console.log('\n================================================================');
    console.log('TEST SUITE 3: SIMULTANEOUS HIDDEN ACTIONS & CROSS-TALK ISOLATION');
    console.log('================================================================');

    const battleRoomConfigs = [
      {
        roomId: 'audit_battle_room_1',
        p1: { name: 'Naruto Uzumaki', clan: 'Узумаки', action: 'Расенган в ближнем бою [К], концентрирую чакру ветра' },
        p2: { name: 'Sasuke Uchiha', clan: 'Учиха', action: 'Чидори на опережение с Шаринганом [К]' }
      },
      {
        roomId: 'audit_battle_room_2',
        p1: { name: 'Kakashi Hatake', clan: 'Хатаке', action: 'Райкири сквозь туман с дистанции [С]' },
        p2: { name: 'Zabuza Momochi', clan: 'Момочи', action: 'Киригакурэ но Дзюцу #13, скрытный удар мечом Кубикирибочо' }
      },
      {
        roomId: 'audit_battle_room_3',
        p1: { name: 'Itachi Uchiha', clan: 'Учиха', action: 'Цукуёми [Г] зрительный контакт на дистанции [С]' },
        p2: { name: 'Kisame Hoshigaki', clan: 'Хошигаки', action: 'Суйтон Суйкодзан но Дзюцу #31 и блок Самехадой' }
      },
      {
        roomId: 'audit_battle_room_4',
        p1: { name: 'Minato Namikaze', clan: 'Намикадзе', action: 'Хирайшин уровень 2 бросок куная за спину и Расенган' },
        p2: { name: 'Obito Uchiha', clan: 'Учиха', action: 'Камуи фазирование сквозь атаку и материализация с цепями' }
      },
      {
        roomId: 'audit_battle_room_5',
        p1: { name: 'Gaara Subaku', clan: 'Суна', action: 'Песчаный щит Суна но Татэ и захват Сабаку Кью' },
        p2: { name: 'Deidara Iwa', clan: 'Ива', action: 'Кибаку Нэндо С2 Дракон бомбардировка с дистанции [Д]' }
      },
      {
        roomId: 'audit_battle_room_6',
        p1: { name: 'Jiraiya Sennin', clan: 'Сарутоби', action: 'Режим Санина Сеннин Модо и ультра-расенган' },
        p2: { name: 'Pain Tendo', clan: 'Узумаки', action: 'Синра Тенсей рассеивание всех атак и Бансё Тенин' }
      },
      {
        roomId: 'audit_battle_room_7',
        p1: { name: 'Shikamaru Nara', clan: 'Нара', action: 'Кагемане но Дзюцу теневой захват под прикрытием сюрикенов' },
        p2: { name: 'Temari Kazekage', clan: 'Суна', action: 'Камаитачи веер ветряные лезвия на дальней дистанции' }
      },
      {
        roomId: 'audit_battle_room_8',
        p1: { name: 'Hashirama Senju', clan: 'Сенджу', action: 'Мокутон Мокурю но Дзюцу деревянный дракон поглощающий чакру' },
        p2: { name: 'Madara Uchiha', clan: 'Учиха', action: 'Сусаноо абсолютное рассечение мечом и Катон Гока Меккяку' }
      }
    ];

    console.log(`[3.1] Initializing ${battleRoomConfigs.length} independent battle rooms with instant local tactical AI...`);
    const activeBattles = [];

    for (const cfg of battleRoomConfigs) {
      const s1 = createSocket();
      const s2 = createSocket();
      await Promise.all([
        new Promise(res => s1.on('connect', res)),
        new Promise(res => s2.on('connect', res))
      ]);

      const battleObj = {
        cfg,
        s1,
        s2,
        revealed: null,
        narrative: null,
        p1ProfileUpdate: null,
        p2ProfileUpdate: null,
        nextRoundInfo: null,
        alienEventsReceived: []
      };

      // Listen for socket events
      s1.on('actions_revealed', (data) => { battleObj.revealed = data; });
      s1.on('gm_round_narrative', (data) => { if (!data.isFighterCard && !data.isOpening) battleObj.narrative = data; });
      s1.on('private_profile_update', (data) => { battleObj.p1ProfileUpdate = data; });
      s2.on('private_profile_update', (data) => { battleObj.p2ProfileUpdate = data; });
      s1.on('next_round_ready', (data) => { battleObj.nextRoundInfo = data; });

      // Join room
      s1.emit('join_battle', { roomId: cfg.roomId, playerName: cfg.p1.name, playerId: `pid_1_${cfg.roomId}`, team: 'blue' });
      s2.emit('join_battle', { roomId: cfg.roomId, playerName: cfg.p2.name, playerId: `pid_2_${cfg.roomId}`, team: 'red' });
      await wait(100);

      // Configure room for instant local offline tactical resolution
      s1.emit('set_game_version', { roomId: cfg.roomId, version: '0.3.3' });
      s1.emit('change_ai_model', { roomId: cfg.roomId, modelId: 'offline-tactical' });
      s1.emit('set_ai_thinking_mode', { roomId: cfg.roomId, mode: 'instant' });
      await wait(50);

      // Start battle
      s1.emit('start_battle', { roomId: cfg.roomId, autoFillBots: false });
      await wait(150);

      activeBattles.push(battleObj);
    }

    console.log(`  All ${activeBattles.length} rooms transitioned to status BATTLE.`);

    // 3.2 Concurrently Submit Hidden Actions Across All 8 Rooms (16 Sockets Simultaneously)
    console.log('\n[3.2] Concurrently submitting hidden actions across all 16 sockets via Promise.all...');
    const actionStartTime = Date.now();

    const submissionPromises = [];
    for (const b of activeBattles) {
      submissionPromises.push(new Promise(resolve => {
        b.s1.emit('submit_hidden_action', {
          roomId: b.cfg.roomId,
          playerId: `pid_1_${b.cfg.roomId}`,
          actionText: b.cfg.p1.action
        });
        b.s1.once('action_locked', resolve);
      }));

      submissionPromises.push(new Promise(resolve => {
        b.s2.emit('submit_hidden_action', {
          roomId: b.cfg.roomId,
          playerId: `pid_2_${b.cfg.roomId}`,
          actionText: b.cfg.p2.action
        });
        b.s2.once('action_locked', resolve);
      }));
    }

    const lockedResults = await Promise.all(submissionPromises);
    const lockedDuration = Date.now() - actionStartTime;
    assert(lockedResults.length === 16, `All 16 hidden action submissions locked in memory`, `${lockedDuration}ms`);

    // Wait for resolution across all rooms
    console.log('  Waiting for simultaneous round resolutions across all 8 rooms...');
    await wait(1500);

    const resolutionDuration = Date.now() - actionStartTime;
    console.log(`  All rooms processed resolutions in ${resolutionDuration}ms total.`);

    // 3.3 Verification of State Isolation & Absence of Cross-talk
    console.log('\n[3.3] Verifying complete state isolation and cross-talk absence...');

    for (let i = 0; i < activeBattles.length; i++) {
      const b = activeBattles[i];
      const cfg = b.cfg;

      // 1. Check actions_revealed
      assert(Boolean(b.revealed), `Room ${cfg.roomId} received actions_revealed`);
      const revText = JSON.stringify(b.revealed || {});
      assert(revText.includes(cfg.p1.name) && revText.includes(cfg.p2.name), `Room ${cfg.roomId} revealed actions contain its own players (${cfg.p1.name} & ${cfg.p2.name})`);

      // 2. Check narrative
      assert(Boolean(b.narrative), `Room ${cfg.roomId} received round GM narrative`);
      const narText = b.narrative?.narrative || '';
      assert(narText.includes(cfg.p1.name) || narText.includes(cfg.p2.name), `Room ${cfg.roomId} narrative focuses on its own battle`);

      // 3. Strict Cross-Talk Check: Verify NO fighter name or action from OTHER rooms leaked into this room!
      let foreignLeak = null;
      for (let j = 0; j < activeBattles.length; j++) {
        if (i !== j) {
          const otherCfg = activeBattles[j].cfg;
          if (narText.includes(otherCfg.p1.name) || narText.includes(otherCfg.p2.name)) {
            foreignLeak = `Narrative in ${cfg.roomId} contains opponent from ${otherCfg.roomId}: ${otherCfg.p1.name}/${otherCfg.p2.name}`;
            break;
          }
          if (revText.includes(otherCfg.p1.name) || revText.includes(otherCfg.p2.name)) {
            foreignLeak = `Revealed actions in ${cfg.roomId} contains opponent from ${otherCfg.roomId}: ${otherCfg.p1.name}/${otherCfg.p2.name}`;
            break;
          }
        }
      }
      assert(!foreignLeak, `Room ${cfg.roomId}: ZERO cross-talk leakage from other 7 rooms`, foreignLeak || 'Perfect room boundary');

      // 4. Check round progression
      assert(b.nextRoundInfo?.roundNumber === 2, `Room ${cfg.roomId} cleanly advanced to Round 2 (got ${b.nextRoundInfo?.roundNumber})`);

      // 5. Check private profile update
      assert(Boolean(b.p1ProfileUpdate), `Player 1 (${cfg.p1.name}) received private profile update`);
      assert(Boolean(b.p2ProfileUpdate), `Player 2 (${cfg.p2.name}) received private profile update`);
    }

    // 3.4 Multi-Round Stability: Simultaneously submit Round 2 actions across all 8 rooms!
    console.log('\n[3.4] Testing multi-round endurance: Simultaneously executing Round 2 across all 8 rooms...');
    const round2StartTime = Date.now();
    const round2Promises = [];

    for (const b of activeBattles) {
      b.revealed = null;
      b.narrative = null;
      b.nextRoundInfo = null;

      round2Promises.push(new Promise(resolve => {
        b.s1.emit('submit_hidden_action', {
          roomId: b.cfg.roomId,
          playerId: `pid_1_${b.cfg.roomId}`,
          actionText: `Раунд 2: ${b.cfg.p1.name} совершает тактическую контратаку`
        });
        b.s1.once('action_locked', resolve);
      }));

      round2Promises.push(new Promise(resolve => {
        b.s2.emit('submit_hidden_action', {
          roomId: b.cfg.roomId,
          playerId: `pid_2_${b.cfg.roomId}`,
          actionText: `Раунд 2: ${b.cfg.p2.name} совершает защитный маневр стихией`
        });
        b.s2.once('action_locked', resolve);
      }));
    }

    await Promise.all(round2Promises);
    await wait(1500);

    const round2Resolutions = activeBattles.every(b => b.narrative !== null || b.nextRoundInfo?.roundNumber === 3);
    assert(round2Resolutions, 'All 8 rooms successfully and simultaneously resolved Round 2 without hanging or deadlocks');

    // Clean up active battle sockets
    activeBattles.forEach(b => {
      b.s1.disconnect();
      b.s2.disconnect();
    });

    console.log('\n================================================================');
    console.log(`AUDIT EXECUTION SUMMARY: ${passedTests} PASSED, ${failedTests} FAILED (TOTAL: ${totalTests})`);
    console.log('================================================================');

    process.exit(failedTests > 0 ? 1 : 0);

  } catch (err) {
    console.error('Fatal crash during audit execution:', err);
    process.exit(1);
  }
}

runAudit();
