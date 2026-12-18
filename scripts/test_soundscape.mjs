import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderCue,rate,voices,eyeCue} from '../client/src/utils/soundscape.mjs';
const eyes=Object.keys(voices).map(k=>eyeCue(k+'_3',k));
const keys=[...eyes,'click','lock','seal','gong','notification','temple_bell','bell','update_alert','impact','drum','pluck:220'];
const chunks=[];
for(const key of keys){
  const [a,b]=renderCue(key);
  assert.equal(a.length,b.length);
  const pcm=Buffer.alloc(a.length*4);
  let power=0,edge=0;
  for(let i=0;i<a.length;i++){
    power+=a[i]**2;
    edge+=(a[i]-(a[i-1]||0))**2;
    for(const [k,v] of [a[i],b[i]].entries()){
      assert.ok(Number.isFinite(v)&&Math.abs(v)<.46);
      pcm.writeInt16LE(Math.round(v*32767),4*i+2*k);
    }
  }
  assert.equal(Math.abs(a[0])+Math.abs(a.at(-1)),0);
  assert.ok(power>1);
  if(eyes.includes(key)){
    assert.ok(edge/power<.05);
    chunks.push(pcm,Buffer.alloc(rate));
  }
}
if(process.argv[2]){
  const data=Buffer.concat(chunks),h=Buffer.alloc(44);
  h.write('RIFF');h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);
  h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);
  h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*4,28);h.writeUInt16LE(4,32);
  h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
  fs.writeFileSync(process.argv[2],Buffer.concat([h,data]));
}
console.log('OK',keys.length,'cues');
