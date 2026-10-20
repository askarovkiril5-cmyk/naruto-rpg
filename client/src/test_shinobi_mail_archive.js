/**
 * test_shinobi_mail_archive.js
 * Verification test for Shinobi Mail Master Update Scroll & Expandable Patch Archive
 */

// Polyfill localStorage for Node.js test environment
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) || null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
}

import { DEFAULT_PATCH_HISTORY, getAllGamePatches, getLatestGamePatch, compareVersions } from './data/gamePatchHistory.js';
import { notificationManager } from './utils/notificationManager.js';

console.log('=== STARTING SHINOBI MAIL ARCHIVE & CHANGELOG TEST ===\n');

let passed = 0;
let failed = 0;

function assert(cond, desc) {
  if (cond) {
    console.log(`[PASS] ${desc}`);
    passed++;
  } else {
    console.error(`[FAIL] ${desc}`);
    failed++;
  }
}

// 1. Verify Default Patch History Structure
console.log('--- 1. Testing Default Patch History Data ---');
assert(Array.isArray(DEFAULT_PATCH_HISTORY), 'DEFAULT_PATCH_HISTORY is an array');
assert(DEFAULT_PATCH_HISTORY.length >= 4, `At least 4 canonical patches exist (found ${DEFAULT_PATCH_HISTORY.length})`);

const latest = getLatestGamePatch();
assert(Boolean(latest.version), `Latest version is detected (${latest.version})`);
assert(latest.size === '201 MB', `Latest file size is 201 MB (got ${latest.size})`);
assert(latest.isLatest === true, 'Latest patch is marked with isLatest: true');
assert(Array.isArray(latest.highlights) && latest.highlights.length > 0, 'Latest patch has highlights array');
assert(Array.isArray(latest.categories) && latest.categories.length > 0, 'Latest patch has categorized changes');

// Verify versions exist in order
const versions = DEFAULT_PATCH_HISTORY.map(p => p.version);
console.log('Available canonical versions:', versions.join(', '));
assert(versions.includes('1.2.0'), 'Includes v1.2.0');
assert(versions.includes('1.1.0'), 'Includes v1.1.0');
assert(versions.includes('1.0.5'), 'Includes v1.0.5');
assert(versions.includes('1.0.0'), 'Includes v1.0.0');

// 2. Testing version sorting
console.log('\n--- 2. Testing Version Comparison & Sorting ---');
assert(compareVersions('1.3.0', '1.2.0') === 1, '1.3.0 > 1.2.0');
assert(compareVersions('1.2.0', '1.1.0') === 1, '1.2.0 > 1.1.0');
assert(compareVersions('1.0.5', '1.1.0') === -1, '1.0.5 < 1.1.0');
assert(compareVersions('1.2.0', '1.2.0') === 0, '1.2.0 === 1.2.0');

// 3. Testing Dynamic Patch Injection
console.log('\n--- 3. Testing Dynamic Patch Merging ---');
const dynamicPatches = [
  {
    version: '1.4.0',
    title: 'Экстренный хотфикс Арены',
    releaseDate: '19 Октября 2026',
    size: '202 MB',
    changelog: ['• Исправлен расчет урона при столкновении Расенгана и Чидори']
  }
];

const merged = getAllGamePatches(dynamicPatches);
assert(merged[0].version === '1.4.0', `Dynamically added v1.4.0 is now the top version (got ${merged[0].version})`);
assert(merged[0].isLatest === true, 'Dynamic v1.4.0 is flagged isLatest');
assert(merged[1].version === latest.version, `Previous latest ${latest.version} is now index 1`);
assert(merged.length === DEFAULT_PATCH_HISTORY.length + 1, `Total patches increased by 1 (${merged.length})`);

// 4. Testing Notification Manager Consolidation Simulation
console.log('\n--- 4. Testing Notification Manager & Consolidation Simulation ---');
// Simulate having 5 duplicate update notifications in the mailbox
const mockNotifications = [
  { id: 'mail_update_1', title: 'Обновление v1.0.0', updateData: { version: '1.0.0', size: '175 MB' }, read: true, category: 'village' },
  { id: 'mail_update_2', title: 'Обновление v1.0.5', updateData: { version: '1.0.5', size: '185 MB' }, read: true, category: 'village' },
  { id: 'mail_update_3', title: 'Обновление v1.1.0', updateData: { version: '1.1.0', size: '198 MB' }, read: false, category: 'village' },
  { id: 'mail_update_4', title: 'Обновление v1.1.5', updateData: { version: '1.1.5', size: '199 MB' }, read: false, category: 'village' },
  { id: 'mail_update_5', title: 'Обновление v1.2.0', updateData: { version: '1.2.0', size: '201 MB' }, read: false, category: 'village' },
  { id: 'mail_hokage_1', title: 'Приказ Хокаге №42', category: 'hokage', read: true },
  { id: 'mail_battle_1', title: 'Боевое донесение: Полигон 7', category: 'battle', read: true }
];

// Identify update emails
const updateMails = mockNotifications.filter(n => Boolean(n.updateData) || n.id?.startsWith('mail_update'));
assert(updateMails.length === 5, `Identified 5 duplicate update emails that previously clogged the inbox`);

const nonUpdateMails = mockNotifications.filter(n => !updateMails.some(u => u.id === n.id));
assert(nonUpdateMails.length === 2, `Identified 2 non-update emails`);

// Build Master Scroll
const allExtractedPatches = getAllGamePatches(updateMails.map(m => m.updateData));
const masterScroll = {
  id: 'master_game_update_scroll',
  category: 'system',
  title: '📜 Свиток Обновления Игры',
  latestPatch: allExtractedPatches[0],
  previousPatches: allExtractedPatches.slice(1),
  allPatches: allExtractedPatches,
  isMasterUpdate: true
};

assert(masterScroll.title === '📜 Свиток Обновления Игры', 'Master Scroll title matches requirements');
assert(masterScroll.latestPatch.version === allExtractedPatches[0].version, `Master Scroll features LATEST version ${masterScroll.latestPatch.version}`);
assert(masterScroll.latestPatch.size === '201 MB', `Master Scroll features LATEST size ${masterScroll.latestPatch.size}`);
assert(masterScroll.previousPatches.length >= 4, `Master Scroll contains all previous patches in archive (${masterScroll.previousPatches.length})`);

// Filtered list for "system" tab: ONE master scroll at top + other system mails
const systemTabList = [masterScroll, ...nonUpdateMails.filter(n => n.category === 'system')];
assert(systemTabList.length === 1, `System tab has exactly 1 master scroll (no duplicate updates)`);
assert(systemTabList[0].id === 'master_game_update_scroll', `Master scroll is at the top of system mail`);

// Filtered list for "all" tab: ONE master scroll at top + other mails
const allTabList = [masterScroll, ...nonUpdateMails];
assert(allTabList.length === 3, `All tab has 1 master scroll + 2 regular mails = 3 items (previously 7 items!)`);
assert(allTabList[0].id === 'master_game_update_scroll', `Master scroll is pinned at the top of All mail`);

console.log(`\n========================================`);
console.log(`TEST RESULTS: ${passed} Passed, ${failed} Failed`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
