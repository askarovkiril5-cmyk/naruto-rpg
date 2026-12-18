// Offline game asset renderer. Run with node scripts/render_insignia.cjs.
// Height fields in a 128-unit orthographic view, normals and studio reflections in linear light.
const fs=require('node:fs'),path=require('node:path');
const {PNG}=require('../client/node_modules/pngjs');
const glyphs=require('./insignia-glyphs.json');
const {sin,cos,atan2,sqrt,PI,abs,min,max,pow,hypot}=Math;
const TAU=PI*2;
const out=path.resolve(__dirname,'../client/public/insignia');
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(path.resolve(__dirname,'../scratch'),{recursive:true});
const tones=['80bebe','83bbff','12efa9','239fff','9a63ff','fa326f','ff9821','ff3524','ffcd35'];
const ranks=['academy','genin','chunin','tokubetsu','jonin','anbu','sannin','kage','legend'];
const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
const clamp=n=>min(1,max(0,n));
const gold=hex('ffbd58'),silver=hex('c0ddfa'),bronze=hex('d58c59'),ink=hex('152035');
function outline(d){
 const list=d.match(/[A-Z]|\d+/g);
 let i=0,x=0,y=0,p,edges=[];
 function line(u,v){edges.push([x,y,u,v]);x=u;y=v}
 while(i<list.length){
   const op=list[i++],read=()=>Number(list[i++]);
   if(op==='M'){x=read();y=read();p=[x,y]}
   else if(op==='L')line(read(),read());
   else if(op==='H')line(read(),y);
   else if(op==='V')line(x,read());
   else if(op==='Z')line(...p);
   else if(op==='Q'||op==='C'){
     const a=x,b=y,c=read(),e=read(),f=read(),g=read();
     const u=op==='C'?read():0,v=op==='C'?read():0;
     for(let k=1;k<=24;k++){
       const t=k/24,s=1-t;
       if(op==='Q')line(a*s*s+2*s*t*c+t*t*f,b*s*s+2*s*t*e+t*t*g);
       else line(a*s**3+3*c*s*s*t+3*f*s*t*t+u*t**3,b*s**3+3*e*s*s*t+3*g*s*t*t+v*t**3);
     }
   } else throw Error(op);
 }
 return edges;
}
// Rasterize the relief and compute its inward bevel distance in two sweeps.
function relief(d,N){
 const mask=new Float32Array(N*N),edges=outline(d),unit=128/N;
 for(let j=0;j<N;j++){
   const y=50+((j+.5)*unit-64)/1.14;
   const xs=edges.filter(([a,b,c,e])=>(b>y)!==(e>y)).map(([a,b,c,e])=>a+(c-a)*(y-b)/(e-b)).sort((a,b)=>a-b);
   for(let k=0;k<xs.length;k+=2){
     const col=v=>Math.round((64+(v-50)*1.14)/unit);
     mask.fill(1000,j*N+col(xs[k]),j*N+col(xs[k+1]));
   }
 }
 for(const dir of [1,-1]){
   for(let t=0;t<mask.length;t++){
     const i=dir===1?t:mask.length-t-1;
     if(mask[i])mask[i]=min(mask[i],unit+min(mask[i-dir],mask[i-dir*N]),1.414*unit+min(mask[i-dir*N-dir],mask[i-dir*N+dir]));
   }
 }
 return mask;
}
const fold=(a,n)=>a-Math.round(a*n/TAU)*TAU/n;
function render(name,tier,color,title){
 const W=448,N=W*2,U=128/N,H=new Float32Array(N*N),M=new Uint8Array(N*N);
 const glyph=title?relief(glyphs[name],N):null;
 const tint=hex(color),alloy=tier<2?(tier===0?bronze:silver):tier<5?silver:gold;
 const metals=[ink,alloy,tint,ink,tint,hex('fff1c2'),tier<4?silver:gold,hex('344157')];
 const sides=(title?[0,8,6,8,0,10,8,12,0]:[8,6,6,8,8,6,8,8,12])[tier];
 const core=title?46:41;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const id=j*N+i,x=(i+.5)*U-64,y=(j+.5)*U-64,r=sqrt(x*x+y*y);
   const a=atan2(x,-y),ax=abs(x),ay=abs(y);
   let z=0,m=0;
   function put(h,material){if(h>z){z=h;m=material}}
   function plate(d,h,w,metal){
     if(d>0)put(h+min(d,w)*.87+.07*min(d,8),metal);
   }
   function jewel(cx,cy,w,h,base){
     const u=abs(cx)/w,v=abs(cy)/h,d=1-u-v;
     if(d<-.17)return;
     plate((d+.17)*w,base,.8,1);
     if(d>0)put(base+.85+w*(.66*min(.72,d)+.28*min(u,v)+.22*d),4);
   }
   // Radiating blades of the insignia, with separate ridges and enamel inlays.
   if(!title){
     if(tier===0)plate(51-r,1,1.7,1);
     if(tier===1){const d=54-ax*.92-ay*.91;plate(d,1,3,1);plate(d-3,3,2,2)}
     if(tier===2||tier===4||tier===6||tier===8){
       const n=tier===2?4:tier===4?6:tier===6?3:8;
       const s=fold(a,n),l=r*cos(s),b=abs(r*sin(s));
       const d=(61-l)*.52-b;
       if(l>20){plate(d,1.3,4,1);plate(d-3,4,3,2)}
     }
     if(tier>=2){
       const n=tier===2?2:tier===3?3:tier===4?3:tier===5?2:4;
       for(let k=0;k<n;k++){
         const endX=59-3*k,tip=(tier===5?-52:tier>=6?-46:-30)+k*15;
         const h=(ax-24)/(endX-24);
         const t=y-(tip*h+(k*9-10)*(1-h)+7*sin(h*PI));
         const d=min(13-k*.6-abs(t)-h*5,(endX-ax)*.84-t*.22,endX-ax,ax-19);
         if(h>0 && h<1.0){plate(d,1.8+k*.65,3.8,1);plate(d-3.6,5+k*.65,2,k%2?7:2)}
       }
     }
     if(tier>=5){
       const d=min(56+y-abs(ax-23)*1.25, 22-ax*.55-y,48-ax);
       plate(d,1,2,1);plate(d-2.2,2.2,2,7);
     }
     if(tier>=6) {
       const d=min(60+y-ax*1.3,27-ax,-20-y);
       plate(d,2,2.5,1);plate(d-3,4,3,2);
       if(tier===8)plate(55-r,1,1,6);
     }
   } else {
     const n=[8,8,6,8,8,8,12,12,16][tier],s=fold(a,n),u=r*cos(s),v=abs(r*sin(s));
     const d=min(59-u-v*(tier<4?1.3:1),15-v);
     if(tier>=2) {plate(d,1.2,3,1);plate(d-3,3.4,2,2)}
     if(tier>=5) {
       plate(58-r+2*cos(8*a),1,1,6);
       const leaf=min(61-ax-.42*ay,50-ay-.47*ax,13-abs(ay-13+sin(ax*.14)*7));
       plate(leaf,1.5,2.4,1);
     }
     if(tier===8)plate(61-r-abs(sin(10*a))*6,1.4,3,1);
   }
   const theta=sides?fold(a+(tier%2===0?PI/sides:0),sides):0;
   let radius=r*cos(theta);
   if(sides)radius=radius*.78+r*.22;
   if(!title && [1,2,5,7].includes(tier))radius-=max(0,y)*.15;
   const q=radius/core;
   // Chased concentric bands, polished piping and recessed lacquer.
   if(q<1.079){
     put(6.4+min(1.6,(1.079-q)*core),7);
     if(q<1.045)put(8.05+min(1.45,(1.045-q)*core),1);
     if(q<.985)put(9.6,3);
     if(q<.968)put(9.75+min((.968-q)*core,1.35)+.28*cos(a*(title?48:24)),1);
     if(q<.871){z=8.25;m=3}
     if(q<.856){z=9.3+min(.95,(.856-q)*core);m=6}
     if(q<.81){
       z=8.6+(1-q*q)*1.05+.042*sin(a*24+r*.43)*q;
       m=2;
       if(q>.735 && q<.766 && cos(a*48)>.28){z+=.22;m=1}
     }
   }
   const mount=title?8:tier>=5?6:4;
   const beta=fold(a,mount);
   const u=r*sin(beta),v=r*cos(beta)-core*.98;
   const w=abs(a)<.15 || abs(a)>3 ? (tier>=5?8:6):4;
   if(abs(u)<w*1.4 && abs(v)<16)jewel(u,v,w,w*1.31,10.7);
   if(!title && tier>=6)jewel(x,y+51,6,9,11);
   if(glyph && glyph[id]>0){
     const d=glyph[id];
     z=12+min(d,1.9)*1.12+sqrt(d)*.39+.018*x;
     m=d<.46?7:d<1.45?1:tier<4?6:5;
   }
   H[id]=z; M[id]=m;
 }
 const image=new PNG({width:W,height:W});
 let seed=91;
 for(let j=0;j<N;j+=2)for(let i=0;i<N;i+=2){
   let R=0,G=0,B=0,count=0;
   for(const off of [0,1,N,N+1]){
     const k=j*N+i+off,m=M[k],z=H[k];if(!z)continue;
     count++;
     const x=i*U-64,y=j*U-64,r=sqrt(x*x+y*y);
     const dx=(H[k-2]-H[k+2])/(U*4),dy=(H[k-2*N]-H[k+2*N])/(U*4);
     const len=1/sqrt(1+dx*dx+dy*dy),nx=dx*len,ny=dy*len;
     const facing=-.42*nx-.66*ny+.62*len;
     let ambient=1;
     for(const step of [2,5,11,22,42]){
       const d=H[k-step*N-Math.round(step*.63)]-z;
       ambient*=1-.24*clamp(d/(.4+step*U*.68));
     }
     const stripe=y*.053+x*.024+ny*3.4+nx*1.45;
     const env=.50+.24*sin(stripe)+.16*cos(2.7*stripe)+.09*sin(4.6*stripe);
     let val=.26+.43*max(0,facing)+.65*env, shine=0;
     if(m===2){
       val=.14+.37*pow(r/core,2)+.09*sin(atan2(y,x)*14+r*.4)+.1*max(0,-ny);
       if(r>core*.82)val+=.35;
       shine=.075*pow(max(0,1-hypot(x+18,y+24)/32),2);
     }else if(m===4){
       val=.52+.54*facing+.38*sin(5*stripe);
       shine=pow(max(0,facing),9)*.9;
     }else{
       shine=.65*pow(max(0,facing),7)+.43*pow(max(0,cos(stripe*2.1)),12)+.3*max(0,nx-ny);
       if(m===5 || (m===6 && z>11)) {val=.97+.25*sin(stripe*1.6);shine*=.45}
     }
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const grain=(seed/4294967296-.5)*.05;
     const base=metals[m],k1=(val+grain)*ambient,k2=shine*ambient;
     R+=clamp(base[0]*k1+k2);G+=clamp(base[1]*k1+k2);B+=clamp(base[2]*k1+k2);
   }
   const offset=j*N+i*2;
   if(count)image.data.set([255*R/count,255*G/count,255*B/count,255*count/4].map(Math.round),offset);
 }
 fs.writeFileSync(path.join(out,name+'.png'),PNG.sync.write(image));
 return image;
}

// Render the overview directly from the same samples as the game textures.
async function main(){
 const {TITLES_DATA}=await import('../client/src/data/titlesData.js');
 const tier={D:0,C:2,B:3,A:5,S:6,Mythic:8};
 const entries=[...ranks.map((name,i)=>[name,i,tones[i],false]),...TITLES_DATA.map(t=>[t.id,tier[t.rank],t.color.slice(1),true])];
 const sheet=new PNG({width:7*150,height:4*150});
 for(let k=0;k<sheet.data.length;k+=4)sheet.data.set([10,21,38,255],k);
 for(const [index,args] of entries.entries()){
   const img=render(...args);
   const small=new PNG({width:112,height:112});
   for(let y=0;y<112;y++)for(let x=0;x<112;x++){
     const sums=[0,0,0];let coverage=0;
     for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){
       const offset=4*((y*4+dy)*448+4*x+dx),w=img.data[offset+3];
       coverage+=w;
       for(let c=0;c<3;c++)sums[c]+=w*img.data[offset+c];
     }
     if(coverage)small.data.set([...sums.map(v=>Math.round(v/coverage)),Math.round(coverage/16)],4*(y*112+x));
   }
   fs.writeFileSync(path.join(out,args[0]+'-sm.png'),PNG.sync.write(small));
   const pos=index<9?index:index+5;
   for(let j=0;j<448;j+=3)for(let i=0;i<448;i+=3){
     if(i>444||j>444)continue;
     const dst=4*((Math.floor(pos/7)*150+j/3)*sheet.width+(pos%7)*150+i/3);
     for(let c=0;c<3;c++){
       let n=0;
       for(let y=j;y<min(j+3,448);y++)for(let x=i;x<min(i+3,448);x++){
         const src=4*(448*y+x),alpha=img.data[src+3]/255;
         n+=img.data[src+c]*alpha+sheet.data[dst+c]*(1-alpha);
       }
       sheet.data[dst+c]=Math.round(n/9);
     }
   }
 }
 fs.writeFileSync(path.resolve(__dirname,'../scratch/insignia-preview.png'),PNG.sync.write(sheet));
}
main();

