// Downsample Cycles renders in premultiplied alpha to avoid dark edge halos.
const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require('../client/node_modules/pngjs');
const dir = path.resolve(__dirname,'../client/public/insignia');
const models = fs.readdirSync(dir).filter(n=>n.endsWith('.mesh.gz')&&!n.startsWith('seal-'));
if(models.length!==29) throw Error('Expected 29 base models');
for(const model of models) {
  const name = model.split('.')[0];
  const {data,width,height}=PNG.sync.read(fs.readFileSync(path.join(dir,name+'.png')));
  const size=112, scale=width/size;
  if(!Number.isInteger(scale)||width!==height||width!==672)throw Error(name);
  const dst=new PNG({width:size,height:size});
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    let a=0,r=0,g=0,b=0;
    for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){
      const k=4*((y*scale+j)*width+x*scale+i),w=data[k+3];
      a+=w;r+=w*data[k];g+=w*data[k+1];b+=w*data[k+2];
    }
    if(a)dst.data.set([r/a,g/a,b/a,a/(scale*scale)].map(Math.round),4*(y*size+x));
  }
  fs.writeFileSync(path.join(dir,name+'-sm.png'),PNG.sync.write(dst));
}
