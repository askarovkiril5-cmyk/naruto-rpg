// Slice the six painted atlases into game textures. Centers of the rank recesses
// are registered to the model origin so all level seals share one transform.
const {PNG}=require('../client/node_modules/pngjs');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'../client/public/insignia');
const sheets={
 Feather:[['first_step',307,295],['shadow_strategist',956,298],['mist_ghost',310,925],['seal_master',940,924]],
 Bolt:[['yellow_flash',308,308],['brothers_in_arms',939,292],['will_of_fire',311,910],['cold_blooded',934,910]],
 Eye:[['friends_bane',315,286],['illusion_lord',940,290],['leaf_hero',314,904],['clan_keeper',938,905]],
 Crown:[['shinobi_god',311,309],['academy',936,327],['genin',314,928],['chunin',935,930]],
 General:[['tokubetsu',316,320],['jonin',939,327],['anbu',318,930],['sannin',938,920]],
 Sun:[['kage',315,300],['legend',937,306]]
}
for(const [id,list] of Object.entries(sheets)){
 const src=PNG.sync.read(fs.readFileSync(path.resolve(__dirname,'../scratch/crest'+id+'.png')));
 if(src.width!==1254||src.height!==1254)throw Error('Unexpected atlas size');
 list.forEach(([name,cx,cy],i)=>{
  const top=[0,0,620,620],bottom=[620,620,1254,1254];
  if(id==='Eye')top[2]=bottom[0]=560,top[3]=bottom[1]=569;
  if(id==='Bolt')top[2]=583,bottom[0]=616,top[3]=bottom[1]=570;
  const left=i%2?627:0,right=left+627;
  const dst=new PNG({width:672,height:672});
  const shrink=['leaf_hero','cold_blooded'].includes(name)?1.10:1;
  for(let v=7;v<665;v++)for(let u=7;u<665;u++){
    const sx=cx+(u-336)*shrink,sy=cy+(v-336)*shrink;
    const cutoff=id==='Feather'?103:49;
    const k=4*(v*672+u);
    let alpha=0,r=0,g=0,b=0;
    for(let y=Math.floor(sy);y<=Math.ceil(sy);y++)for(let x=Math.floor(sx);x<=Math.ceil(sx);x++){
      if(y<top[i]||y>=bottom[i]||x<left||x>=right)continue;
      if(id==='Bolt'&&y>=583&&y<616&&((i===0&&x>=212)||(i===2&&x<212)))continue;
      const j=4*(y*src.width+x);
      const w=(1-Math.abs(x-sx))*(1-Math.abs(y-sy))*Math.min(1,Math.max(0,(src.data[j+3]-cutoff)/(246-cutoff)));
      alpha+=w;r+=src.data[j]*w;g+=src.data[j+1]*w;b+=src.data[j+2]*w;
    }
    if(alpha){
      dst.data[k]=Math.round(r/alpha);dst.data[k+1]=Math.round(g/alpha);dst.data[k+2]=Math.round(b/alpha);
      dst.data[k+3]=Math.round(255*alpha);
    }
  }
  fs.writeFileSync(path.join(dir,name+'.png'),PNG.sync.write(dst));
 })
}


