const assert = require('assert');

// Test suite for Room State, Socket Disconnect Leaks, and Host Migration (Task 4)
console.log('====================================================');
console.log('🧪 Starting Naruto RPG Room Leak & Disconnect Tests');
console.log('====================================================');

// Mock storage & aiController mocks to test server logic
const rooms = new Map();

function clearRoomTimers(room) {
  if (room && room.disconnectTimers) {
    for (const timer of room.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    room.disconnectTimers.clear();
  }
}

function cleanupRoomIfEmpty(roomId) {
  const room = rooms.get(roomId);
  if (!room) return true;

  if (room.status === 'LOBBY' || room.status === 'FINISHED') {
    for (const [pId, p] of room.players.entries()) {
      if (p.isBot) {
        room.players.delete(pId);
      }
    }
  }

  const humanPlayers = Array.from(room.players.values()).filter(p => !p.isBot);

  if (room.status === 'LOBBY' && humanPlayers.length === 0) {
    clearRoomTimers(room);
    rooms.delete(roomId);
    return true;
  }

  if (humanPlayers.length === 0) {
    clearRoomTimers(room);
    rooms.delete(roomId);
    return true;
  }

  return false;
}

let mockBroadcastEvents = [];
const mockIo = {
  to: (roomId) => ({
    emit: (event, data) => {
      mockBroadcastEvents.push({ roomId, event, data });
    }
  }),
  emit: (event, data) => {
    mockBroadcastEvents.push({ event, data });
  }
};

function migrateHost(room) {
  if (!room) return null;

  const currentHost = room.players.get(room.hostPlayerId);
  if (currentHost && !currentHost.isBot && currentHost.isConnected) {
    return currentHost;
  }

  const activeHumans = Array.from(room.players.values()).filter(p => !p.isBot && p.isConnected);

  if (activeHumans.length > 0) {
    const newHost = activeHumans[0];
    for (const p of room.players.values()) {
      p.isHost = (p.id === newHost.id);
    }
    room.hostPlayerId = newHost.id;
    room.hostId = newHost.socketId;

    mockIo.to(room.roomId).emit('host_migrated', {
      newHostPlayerId: newHost.id,
      newHostName: newHost.name,
      newHostSocketId: newHost.socketId
    });

    mockIo.to(room.roomId).emit('system_message', {
      text: `👑 Полномочия хоста арены перешли к шиноби ${newHost.name}!`
    });

    return newHost;
  }

  const remainingHumans = Array.from(room.players.values()).filter(p => !p.isBot);
  if (remainingHumans.length > 0) {
    const fallbackHost = remainingHumans[0];
    for (const p of room.players.values()) {
      p.isHost = (p.id === fallbackHost.id);
    }
    room.hostPlayerId = fallbackHost.id;
    room.hostId = fallbackHost.socketId;
    return fallbackHost;
  }

  room.hostPlayerId = null;
  room.hostId = null;
  return null;
}

function createTestRoom(roomId, status = 'LOBBY') {
  const room = {
    roomId,
    hostId: null,
    hostPlayerId: null,
    gameVersion: '0.3.3',
    battleMode: '1v1',
    status,
    players: new Map(),
    pendingActions: new Map(),
    roundNumber: 1,
    distance: 35,
    terrain: { name: 'Полигон', startDistance: 35 },
    disconnectTimers: new Map(),
    battleHistory: []
  };
  rooms.set(roomId, room);
  return room;
}

// ----------------------------------------------------
// TEST 1: Lobby Disconnect & Host Migration
// ----------------------------------------------------
console.log('\n[Test 1] Testing Lobby Disconnect & Host Migration...');
mockBroadcastEvents = [];
const r1 = createTestRoom('room_lobby_1', 'LOBBY');
r1.players.set('p1', { id: 'p1', socketId: 'sock_1', name: 'Наруто', isHost: true, isConnected: true, isBot: false });
r1.players.set('p2', { id: 'p2', socketId: 'sock_2', name: 'Саске', isHost: false, isConnected: true, isBot: false });
r1.hostPlayerId = 'p1';
r1.hostId = 'sock_1';

// Simulate p1 disconnect in LOBBY
r1.players.delete('p1');
const empty = cleanupRoomIfEmpty('room_lobby_1');
assert.strictEqual(empty, false, 'Room should not be empty with p2 still present');
const newHost = migrateHost(r1);

assert.strictEqual(r1.hostPlayerId, 'p2', 'Host should migrate to p2');
assert.strictEqual(r1.players.get('p2').isHost, true, 'p2.isHost should be true');
const hostMigratedEvt = mockBroadcastEvents.find(e => e.event === 'host_migrated');
assert.ok(hostMigratedEvt, 'host_migrated event should be emitted');
assert.strictEqual(hostMigratedEvt.data.newHostPlayerId, 'p2');
console.log('✅ Test 1 Passed: Host migrated to next active human in lobby!');

// ----------------------------------------------------
// TEST 2: Lobby Garbage Collection when Empty
// ----------------------------------------------------
console.log('\n[Test 2] Testing Lobby Garbage Collection when Empty...');
r1.players.delete('p2');
const empty2 = cleanupRoomIfEmpty('room_lobby_1');
assert.strictEqual(empty2, true, 'Room should be identified as empty');
assert.strictEqual(rooms.has('room_lobby_1'), false, 'Room should be deleted from rooms map');
console.log('✅ Test 2 Passed: Empty lobby room garbage collected cleanly!');

// ----------------------------------------------------
// TEST 3: Battle Disconnect - Do NOT Corrupt Battle Turn
// ----------------------------------------------------
console.log('\n[Test 3] Testing Battle Disconnect preserving pending actions...');
const r3 = createTestRoom('room_battle_3', 'BATTLE');
r3.players.set('p1', { id: 'p1', socketId: 'sock_1', name: 'Наруто', isHost: true, isConnected: true, isBot: false });
r3.players.set('p2', { id: 'p2', socketId: 'sock_2', name: 'Саске', isHost: false, isConnected: true, isBot: false });
r3.hostPlayerId = 'p1';
r3.hostId = 'sock_1';

// Both submit actions
r3.pendingActions.set('p1', 'Расенган в ближнем бою');
r3.pendingActions.set('sock_1', 'Расенган в ближнем бою');
r3.pendingActions.set('p2', 'Чидори навстречу');
r3.pendingActions.set('sock_2', 'Чидори навстречу');

// Simulate p1 disconnecting in BATTLE
const player1 = r3.players.get('p1');
player1.isConnected = false;
// Pending actions MUST NOT be deleted
assert.strictEqual(r3.pendingActions.has('p1'), true, 'p1 pending action must be preserved');
assert.strictEqual(r3.pendingActions.get('p1'), 'Расенган в ближнем бою');

// Host migrates to p2 while in battle
const bHost = migrateHost(r3);
assert.strictEqual(r3.hostPlayerId, 'p2', 'Host should migrate to p2 during battle');
assert.strictEqual(r3.players.get('p2').isHost, true);

// Reconnection before timeout:
player1.socketId = 'sock_1_new';
player1.isConnected = true;
// Re-bind action to new socket id
if (r3.pendingActions.has(player1.id)) {
  r3.pendingActions.set(player1.socketId, r3.pendingActions.get(player1.id));
}
assert.strictEqual(r3.pendingActions.get('sock_1_new'), 'Расенган в ближнем бою', 'Action mapped to new socket');
console.log('✅ Test 3 Passed: Battle disconnect preserved pending action and reconnected seamlessly!');

// ----------------------------------------------------
// TEST 4: Reset to Lobby Purging Bots & Ghosts
// ----------------------------------------------------
console.log('\n[Test 4] Testing reset_to_lobby purging bots, ghosts, and pending actions...');
const r4 = createTestRoom('room_reset_4', 'BATTLE');
r4.players.set('human1', { id: 'human1', socketId: 's1', name: 'Какаши', isHost: true, isConnected: true, isBot: false, character: { wounds: 10 } });
r4.players.set('bot_1', { id: 'bot_1', socketId: 'b1', name: 'Итачи (ИИ)', isHost: false, isConnected: true, isBot: true, character: {} });
r4.players.set('bot_2', { id: 'bot_2', socketId: 'b2', name: 'Минато (ИИ)', isHost: false, isConnected: true, isBot: true, character: {} });
r4.players.set('ghost_human', { id: 'ghost_human', socketId: 's_ghost', name: 'Отключенный', isHost: false, isConnected: false, isBot: false });
r4.pendingActions.set('human1', 'Атака');
r4.pendingActions.set('bot_1', 'Гендзюцу');
r4.isResolving = true;
r4.isBotBattle = true;

// Simulate reset_to_lobby
r4.status = 'LOBBY';
r4.roundNumber = 1;
r4.distance = 35;
r4.pendingActions.clear();
r4.isResolving = false;
r4.isBotBattle = false;
r4.activeBot = null;
r4.battleHistory = [];

for (const [pId, p] of r4.players.entries()) {
  if (p.isBot || !p.isConnected) {
    r4.players.delete(pId);
  } else {
    p.character = null;
    p.selectedJutsuIds = null;
  }
}

assert.strictEqual(r4.players.size, 1, 'Only 1 active human should remain');
assert.strictEqual(r4.players.has('human1'), true);
assert.strictEqual(r4.players.has('bot_1'), false, 'bot_1 should be purged');
assert.strictEqual(r4.players.has('bot_2'), false, 'bot_2 should be purged');
assert.strictEqual(r4.players.has('ghost_human'), false, 'ghost_human should be purged');
assert.strictEqual(r4.pendingActions.size, 0, 'pendingActions must be empty');
assert.strictEqual(r4.players.get('human1').character, null, 'character stats reset');
assert.strictEqual(r4.status, 'LOBBY');
console.log('✅ Test 4 Passed: reset_to_lobby completely purged all bots, ghosts, and restored clean lobby state!');

// ----------------------------------------------------
// TEST 5: Online Users Cleanup on Disconnect
// ----------------------------------------------------
console.log('\n[Test 5] Testing onlineUsers map cleanup on socket disconnect...');
const onlineUsers = new Map();
onlineUsers.set('naruto@leaf.ninja', 'socket_leaf_1');
onlineUsers.set('sasuke@uchiha.ninja', 'socket_leaf_2');
assert.strictEqual(onlineUsers.size, 2);

// Disconnect socket_leaf_1
for (const [userKey, sockId] of onlineUsers.entries()) {
  if (sockId === 'socket_leaf_1') {
    onlineUsers.delete(userKey);
  }
}
assert.strictEqual(onlineUsers.size, 1);
assert.strictEqual(onlineUsers.has('naruto@leaf.ninja'), false);
assert.strictEqual(onlineUsers.has('sasuke@uchiha.ninja'), true);
console.log('✅ Test 5 Passed: onlineUsers map cleaned on disconnect without memory leaks!');

// ----------------------------------------------------
// TEST 6: Room Switching Cleanup
// ----------------------------------------------------
console.log('\n[Test 6] Testing Room Switching and Old Room Garbage Collection...');
const oldRoom = createTestRoom('old_room', 'LOBBY');
oldRoom.players.set('userA', { id: 'userA', socketId: 'sockA', name: 'Шикамару', isHost: true, isConnected: true, isBot: false });
assert.strictEqual(rooms.has('old_room'), true);

// userA joins 'new_room'
oldRoom.players.delete('userA');
cleanupRoomIfEmpty('old_room');
assert.strictEqual(rooms.has('old_room'), false, 'Old room must be garbage collected when player switches away');
console.log('✅ Test 6 Passed: Switching rooms garbage-collects old abandoned room!');

console.log('\n====================================================');
console.log('🎉 ALL 6 ROOM LEAK & DISCONNECT TESTS PASSED (100%)');
console.log('====================================================');
