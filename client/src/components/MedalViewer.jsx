import React, {useEffect, useRef, useState} from 'react';
import {Box, Image as Picture, RotateCcw} from 'lucide-react';

// Vertices use XY as the front plane. An orthographic camera keeps the medal
// at a constant scale, even when nearly edge-on.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 albedo;
layout(location=3) in vec2 finish;
layout(location=4) in float material;
out vec2 paintUV;
flat out float finishId;
uniform vec2 angles;
uniform bool depthPass;
out vec3 lightCoord;
out vec3 N, color;
out vec2 surface;
out float relief;
void main() {
  vec2 c=cos(angles), s=sin(angles);
  mat3 yaw=mat3(c.x,0,-s.x, 0,1,0, s.x,0,c.x);
  mat3 pitch=mat3(1,0,0, 0,c.y,s.y, 0,-s.y,c.y);
  mat3 rotation=pitch*yaw;
  vec3 p=position/8192.;
  paintUV=vec2(.5)+p.xy*vec2(.25,-.25);
  finishId=material;
  N=rotation*normal;
  relief=p.z;
  color=albedo;
  surface=finish;
  vec3 world=rotation*p;
  // Orthographic projection from upper left for the key light's shadow.
  vec3 ray=normalize(vec3(-.54,.83,.78));
  vec3 across=normalize(cross(vec3(0,1,0),ray));
  vec3 light=vec3(dot(world,across),dot(world,cross(ray,across)),-dot(world,ray))*.43;
  lightCoord=light*.5+.5;
  gl_Position=vec4(depthPass ? light : world*vec3(.475,.475,-.32),1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform highp sampler2DShadow shadowMap;
uniform sampler2D enamel;
in vec2 paintUV;
flat in float finishId;
uniform bool depthPass;
in vec3 lightCoord;
in vec3 N, color;
in vec2 surface;
in float relief;
out vec4 pixel;

// Rectangular light strips reflected across polished bevels.
float strip(vec3 r, vec3 dir, float width, float rough) {
  float x=dot(r,normalize(dir))/width;
  return exp(-x*x/(1.+rough*rough*7.));
}
void main() {
  if(depthPass) return;
  vec3 n=normalize(N);
  if(n.z<0.) n=-n;
  float metal=surface.x, rough=surface.y;
  vec3 r=reflect(vec3(0,0,-1),n);
  vec3 key=normalize(vec3(-.54,.83,.78));
  vec3 fill=normalize(vec3(.94,.18,.29));
  float facing=max(dot(n,key),0.);
  float bias=.00052+.0028*(1.-facing);
  float visibility=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
    visibility+=texture(shadowMap,lightCoord+vec3(vec2(x,y)*.0016,-bias))/9.;
  float diffuse=.15+.94*facing*visibility+.28*max(dot(n,fill),0.);
  float fresnel=pow(1.-max(n.z,0.),4.);
  vec3 spec=mix(mix(vec3(.055),color,metal),vec3(1.),fresnel);
  vec3 studio=vec3(.26,.32,.46)*(.92+.75*r.y);
  studio+=vec3(1.2,1.,.75)*strip(r,vec3(.21,1.,-.35),.14,rough);
  studio+=vec3(.69,.92,1.35)*strip(r,vec3(1.,.21,-.6),.076,rough);
  studio+=vec3(1.,.51,.18)*strip(r,vec3(-.31,1.,.8),.09,rough);
  studio+=vec3(4.,3.7,3.2)*visibility*pow(max(dot(r,key),0.),55.-rough*40.);
  studio+=vec3(.8,1.4,2.4)*pow(max(dot(r,fill),0.),23.);
  vec3 rgb=color*diffuse*(1.-metal*.64)+studio*spec*(1.-rough*.56);
  rgb*=mix(.72,1.,smoothstep(-.15,.1,relief))*mix(.46,1.,visibility);
  if(finishId>.5) {
    vec4 paint=texture(enamel,paintUV);
    // The casting has a gilt edge and a darker reverse struck from the same die.
    float luma=dot(paint.rgb,vec3(.21,.72,.07));
    vec3 tint=finishId>1.5 ? vec3(.91,.63,.29)*(.19+.8*luma) : paint.rgb;
    float gloss=pow(max(dot(r,key),0.),32.)*.22+pow(max(dot(r,fill),0.),19.)*.14;
    vec3 lit=tint*(.79+.27*facing+.10*max(dot(n,fill),0.))*(.76+.24*visibility);
    lit+=studio*.035+gloss*visibility+fresnel*.16;
    pixel=vec4(mix(vec3(.27,.14,.055),lit,smoothstep(.01,.48,paint.a)),1.);
    return;
  }
  // Filmic shoulder and display transfer.
  rgb=clamp((rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14),0.,1.);
  pixel=vec4(pow(rgb,vec3(.455)),1.);
}`;

async function readMesh(url,signal) {
  // Electron's packaged client loads dist/index.html from disk. Chromium
  // does not consistently support file:// with the Fetch API.
  if(location.protocol==='file:') return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();
    xhr.open('GET',url);
    xhr.responseType='arraybuffer';
    xhr.onload=()=>xhr.response ? resolve(xhr.response) : reject(Error('Empty mesh'));
    xhr.onerror=xhr.onabort=()=>reject(Error('Could not read mesh'));
    signal.addEventListener('abort',()=>xhr.abort(),{once:true});
    xhr.send();
  });
  const response=await fetch(url,{signal});
  if(!response.ok) throw Error('Missing geometry');
  return response.arrayBuffer();
}

async function meshData(asset,signal) {
  let bytes=await readMesh('./insignia/'+asset+'.mesh.gz',signal);
  // Static hosts can also transparently decompress the asset.
  if(new Uint8Array(bytes)[0]===31 && new Uint8Array(bytes)[1]===139) {
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=await new Response(stream).arrayBuffer();
  }
  const [count,triangles]=new Uint32Array(bytes,0,2);
  if(!count || !triangles || bytes.byteLength!==8+count*16+triangles*12) throw Error('Invalid geometry');
  return {vertices:new Uint8Array(bytes,8,count*16),indices:new Uint32Array(bytes,8+count*16)};
}

// Reuse the rank body across levels. Both meshes share the same local axes.
async function medalData(asset,level,signal) {
  if(!level) return meshData(asset,signal);
  const [body,seal]=await Promise.all([meshData(asset,signal),meshData('seal-'+level,signal)]);
  const vertices=new Uint8Array(body.vertices.length+seal.vertices.length);
  vertices.set(body.vertices);
  // Register the raised glyph to the size of the recess in each casting.
  const scale=level>=95?.71:level<4?.91:.82;
  const coords=new DataView(seal.vertices.buffer,seal.vertices.byteOffset,seal.vertices.byteLength);
  for(let i=0;i<seal.vertices.length;i+=16){
    for(const axis of [0,2])coords.setInt16(i+axis,Math.round(coords.getInt16(i+axis,true)*scale),true);
  }
  vertices.set(seal.vertices,body.vertices.length);
  const indices=new Uint32Array(body.indices.length+seal.indices.length);
  indices.set(body.indices);
  const offset=body.vertices.length/16;
  for(let i=0;i<seal.indices.length;i++) indices[body.indices.length+i]=offset+seal.indices[i];
  return {vertices,indices};
}

function renderer(canvas,{vertices,indices},paint) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!gl) throw Error('WebGL 2');
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const angles=gl.getUniformLocation(program,'angles');
  const depthPass=gl.getUniformLocation(program,'depthPass');
  const vbo=gl.createBuffer(), ibo=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const attributes=[[3,gl.SHORT,false,0],[3,gl.BYTE,true,6],[3,gl.UNSIGNED_BYTE,true,9],[2,gl.UNSIGNED_BYTE,true,12],[1,gl.UNSIGNED_BYTE,false,14]];
  attributes.forEach(([size,type,norm,offset],i)=>{
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,size,type,norm,16,offset);
  });
  const enamel=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,enamel);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paint);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program,'enamel'),1);
  gl.activeTexture(gl.TEXTURE0);
  const shadow=gl.createTexture(), target=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,shadow);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.enable(gl.DEPTH_TEST);
  return {
    draw(x,y) {
      gl.uniform2f(angles,x,y);
      gl.uniform1i(depthPass,1);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.bindTexture(gl.TEXTURE_2D,null);
      gl.viewport(0,0,1024,1024);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,shadow);
      gl.uniform1i(depthPass,0);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
    },
    dispose() {
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteFramebuffer(target);
      gl.deleteTexture(enamel);
      gl.deleteTexture(shadow);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

export default function MedalViewer({asset,level,rank,children}) {
  const [status,setStatus]=useState('off');
  const active=status==='loading'||status==='ready';
  const ready=status==='ready';
  const canvas=useRef(null), view=useRef(null), drag=useRef(null);
  const frame=useRef(null);
  const angle=useRef([0,0]);
  useEffect(()=>{
    if(!active) return;
    const node=canvas.current;
    const request=new AbortController();
    const fail=()=>{ if(!request.signal.aborted) setStatus('error'); };
    node.addEventListener('webglcontextlost',fail);
    const paint=new Image();
    paint.src='./insignia/'+asset+'.png';
    Promise.all([medalData(asset,rank?level:null,request.signal),paint.decode()]).then(([mesh])=>{
      if(request.signal.aborted) return;
      angle.current=[-.21,-.09];
      view.current=renderer(node,mesh,paint);
      view.current.draw(...angle.current);
      setStatus('ready');
    }).catch(fail);
    return ()=>{
      request.abort();
      cancelAnimationFrame(frame.current);
      frame.current=null;
      node.removeEventListener('webglcontextlost',fail);
      view.current?.dispose();
      view.current=null;
      drag.current=null;
    };
  },[active,asset,level,rank]);

  function rotate(yaw,pitch) {
    angle.current=[yaw,Math.max(-1.48,Math.min(1.48,pitch))];
    if(frame.current===null) frame.current=requestAnimationFrame(()=>{
      frame.current=null;
      view.current?.draw(...angle.current);
    });
  }
  function down(e) {
    if(!e.isPrimary || e.button!==0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};
  }
  function move(e) {
    e.stopPropagation();
    const start=drag.current;
    if(!start || e.pointerId!==start.id) return;
    const scale=4/e.currentTarget.clientWidth;
    rotate(angle.current[0]+(e.clientX-start.x)*scale,angle.current[1]+(e.clientY-start.y)*scale);
    start.x=e.clientX;
    start.y=e.clientY;
  }
  function key(e) {
    const delta={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]}[e.key];
    if(!delta && e.key!=='Home') return;
    e.preventDefault();
    e.stopPropagation();
    if(!delta) rotate(0,0);
    else rotate(angle.current[0]+delta[0],angle.current[1]+delta[1]);
  }
  return <>
    {!ready && children}
    {active && <canvas ref={canvas} width={768} height={768} className="mv-canvas" data-visible={ready}
      tabIndex={ready?0:-1} aria-label="Вращайте модель мышью, касанием или стрелками. Home возвращает исходный ракурс."
      onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}
      onKeyDown={key} onDoubleClick={()=>rotate(0,0)}/>}
    <span className="mv-controls" onPointerMove={e=>e.stopPropagation()}>
      <button type="button" className="mv-toggle" aria-pressed={active}
        onClick={()=>setStatus(active?'off':'loading')}>
        {active?<Picture size={16}/>:<Box size={16}/>}
        {status==='loading'?'Отменить загрузку':ready?'2D':'3D'}
      </button>
      {ready && <button type="button" aria-label="Сбросить ракурс" title="Сбросить ракурс" onClick={()=>rotate(0,0)}><RotateCcw size={16}/></button>}
      <span role="status">{status==='error'?'3D недоступно':ready?'Вращайте знак':''}</span>
    </span>
  </>;
}


