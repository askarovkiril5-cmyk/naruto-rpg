const assert=require('node:assert/strict');
const path=require('node:path');
const bundle=require('../client/node_modules/esbuild').buildSync({
  entryPoints:[path.resolve(__dirname,'../client/src/utils/audioManager.js')],
  bundle:true,platform:'node',write:false
}).outputFiles[0].text;

class AudioMock {
 constructor(url){this.url=url;this.duration=166;this.currentTime=0}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
const mod={exports:{}};
new Function('module','exports','window','Audio',bundle)(
  mod,mod.exports,{location:{origin:'http://localhost:4000'}},AudioMock);
const {audioManager:m,AUDIO_TRACKS:list}=mod.exports;
const id='demon_lord_2099_hollow';
assert.equal(list.filter(t=>t.id===id).length,1);
const track=list.find(t=>t.id===id);
assert.equal(track.url,'audio/shiyui_hollow.mp3');
assert.ok(require('node:fs').statSync(path.join(__dirname,'../client/public',track.url)).size>0);
m.play('battle',id);
assert.equal(m.htmlAudio.url,'http://localhost:4000/'+track.url);
m.setVolume(.42);assert.equal(m.htmlAudio.volume,.42);
m.seek(110);assert.equal(m.htmlAudio.currentTime,110);
m.setPlaybackMode('repeat-one');assert.equal(m.htmlAudio.loop,true);
m.setPlaybackMode('repeat-all');m.htmlAudio.onended();assert.notEqual(m.currentTrackId,id);
m.playPrevTrack();assert.equal(m.currentTrackId,id);
console.log('Hollow: local file, volume, seeking, loop and playlist OK (mock playback)');
