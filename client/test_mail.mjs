import assert from 'node:assert/strict';
import { test } from 'node:test';

const cache = new Map();
globalThis.localStorage = {
  getItem: key => cache.get(key) ?? null,
  setItem: (key, value) => cache.set(key, value)
};
const { NotificationManager, CLIENT_VERSION, downloadGameArchive } = await import('./src/utils/notificationManager.js');
const patch = {version: '2.5.0', available: true, changelog: ['Новые настройки']};
const announcement = { id: 'notice_01', title: 'Вести', content: 'Текст оповещения', timestamp: 500 };
const open = account => {
  const mail = new NotificationManager();
  mail.setAccount(account);
  return mail;
};

test('Read status, deletion, empty inbox and account isolation survive restart', () => {
  let mail = open('one@example.org');
  mail.receiveAnnouncement(announcement);
  mail.receiveAnnouncement(announcement);
  assert.equal(mail.getUnreadCount(), 1);
  mail.markAsRead(announcement.id);
  mail = open('ONE@example.org');
  assert.equal(mail.getUnreadCount(), 0);
  assert.equal(mail.getAll().length, 1);
  mail.deleteNotification(announcement.id);
  mail = open('one@example.org');
  assert.equal(mail.receiveAnnouncement(announcement), null);
  assert.equal(mail.getAll().length, 0);
  mail.setAccount('two@example.org');
  assert.ok(mail.receiveAnnouncement(announcement));
  assert.equal(mail.getUnreadCount(), 1);
  mail.setAccount('one@example.org');
  assert.equal(mail.getAll().length, 0);
});

test('REST, reconnect and announcement coalesce into a single message for each newer build', () => {
  let mail = open('patch@example.org');
  mail.addGameUpdateNotification({version: CLIENT_VERSION});
  mail.addGameUpdateNotification({version: '0.9.0'});
  mail.addGameUpdateNotification({...patch, available: false});
  assert.equal(mail.getAll().length, 0);
  mail.addGameUpdateNotification(patch);
  mail.receiveAnnouncement({...announcement, updateData: patch});
  mail.addGameUpdateNotification(patch);
  assert.equal(mail.getUnreadCount(), 1);
  assert.equal(mail.getAll()[0].content, announcement.content);
  const id = mail.computeCumulativeUpdateNotice().mailId;
  mail.markAsRead(id);
  assert.equal(mail.hasUnreadUpdate(), false);
  mail = open('patch@example.org');
  mail.addGameUpdateNotification(patch);
  assert.equal(mail.computeCumulativeUpdateNotice(), null);
  assert.equal(mail.getUnreadCount(), 0);
  mail.deleteNotification(id);
  mail = open('patch@example.org');
  mail.receiveAnnouncement({...announcement, updateData: patch});
  mail.addGameUpdateNotification(patch);
  mail.addGameUpdateNotification({version:'2.4.9'});
  assert.equal(mail.getAll().length, 0);
  mail.addGameUpdateNotification({version:'2.5.1'});
  assert.equal(mail.computeCumulativeUpdateNotice().version, '2.5.1');
  mail.markAllAsRead();
  assert.equal(mail.computeCumulativeUpdateNotice(), null);
});

test('History arriving before live package cannot trigger a fictitious download', () => {
  const mail = open('history@example.org');
  mail.receiveAnnouncement({...announcement, updateData: patch});
  assert.equal(mail.computeCumulativeUpdateNotice(), null);
  mail.addGameUpdateNotification(patch);
  assert.ok(mail.hasUnreadUpdate());
  mail.setLastSeenVersion(patch.version);
  mail.addGameUpdateNotification(patch);
  assert.equal(mail.computeCumulativeUpdateNotice(), null);
  assert.equal(mail.getUnreadCount(), 1);
});

test('Existing player data remains untouched by mailbox migration', () => {
  const profile = JSON.stringify({email:'legacy@example.org', name:'Игрок', totalXp:9876, selectedJutsuIds:[2,3,4]});
  cache.set('naruto_user_profile', profile);
  cache.set('naruto_shinobi_notifications', JSON.stringify([{...announcement, read:true}]));
  const mail = open('legacy@example.org');
  assert.equal(mail.getAll().length, 1);
  assert.equal(mail.getUnreadCount(), 0);
  mail.addClanInvitationNotification({id:'invite', clanId:'123', clanName:'Клан'});
  mail.addSystemNotice({title:'Профиль', body:'Почта привязана'});
  assert.equal(mail.getUnreadCount(), 2);
  mail.clearAll();
  assert.equal(open('legacy@example.org').getAll().length, 0);
  assert.equal(cache.get('naruto_user_profile'), profile);
});

test('Only the configured server can supply the ZIP, and missing archives are reported', async () => {
  let destination;
  globalThis.window = {electronAPI: {downloadPatch(url) {destination = url;}}};
  globalThis.fetch = async () => new Response(null, {status: 404});
  const options = {backendUrl:'http://localhost:4000', downloadUrl:'https://invalid.example/game.zip', version:patch.version};
  await assert.rejects(downloadGameArchive(options), /недоступен/);
  assert.equal(destination, undefined);
  globalThis.fetch = async () => new Response(null, {headers:{'Content-Type':'application/zip'}});
  await downloadGameArchive(options);
  assert.equal(destination, 'http://localhost:4000/api/updates/download?version=2.5.0');
});
