// Render large or focused relics without creating a WebGL context for every
// thumbnail. A lost/unsupported context simply leaves the original PNG/SVG.
const idle = [];
let count = 0;
const MAX_CONTEXTS = 4;

const common = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec2 tilt;
uniform float angle;
uniform vec3 accent;
`;

const metalVertex = common + `
layout(location=0) in vec2 point;
out vec2 uv;
out vec3 surfaceNormal;
uniform sampler2D reliefMap;
uniform bool sculpted;

float heightAt(vec2 p) {
  if (sculpted) return textureLod(reliefMap,(p*240.+.5)/241.,0.).r*.168;
  vec4 pixel = textureLod(art,p,2.);
  float metal = dot(pixel.rgb,vec3(.21,.72,.07));
  float curvature = max(0.,1.-dot(p-.5,p-.5)*3.2);
  return (curvature*.040 + metal*.019 + .006) * pixel.a;
}

void main() {
  uv = point;
  float h = heightAt(uv);
  vec2 d = vec2(sculpted ? 1./240. : 1./160.,0.);
  vec2 slope = vec2(heightAt(uv+d.xy)-heightAt(uv-d.xy),
                    heightAt(uv+d.yx)-heightAt(uv-d.yx));
  surfaceNormal = normalize(vec3(-slope,2.*d.x));
  float edge = smoothstep(.0,.08,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  vec2 projected = uv + tilt*(sculpted ? (h-.042)*.31*edge : (h-.018)*.43);
  gl_Position = vec4((projected-.5)*vec2(2.,-2.),-h,1.);
}`;

const metalFragment = common + `
in vec2 uv;
in vec3 surfaceNormal;
out vec4 outColor;
void main() {
  vec4 base = texture(art,uv);
  if (base.a < .008) discard;
  vec3 n = normalize(surfaceNormal);
  vec3 light = normalize(vec3(-.56-tilt.x*.96,-.65-tilt.y*.85,1.));
  vec3 view = normalize(vec3(-tilt*.3,1.));
  float lambert = max(dot(n,light),0.);
  float polish = pow(max(0.,dot(n,normalize(view+light))),44.);
  float rim = pow(1.-max(0.,dot(n,view)),2.);
  float bright = smoothstep(.04,.78,max(base.r,max(base.g,base.b)));
  vec3 color = base.rgb * (.85+.22*lambert);
  color += mix(vec3(1.,.94,.81),base.rgb,.46)*polish*bright*.58;
  color += accent*rim*.43;
  outColor = vec4(color,base.a);
}`;

const glassVertex = common + `
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID == 1 ? 2. : 0.,gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4((uv-.5)*vec2(2.,-2.),0.,1.);
}`;

const glassFragment = common + `
in vec2 uv;
out vec4 outColor;
void main() {
  // Ray intersection with a unit sphere. The engraved iris sits behind the
  // front surface, so light is bent again as the eye turns towards the cursor.
  vec2 p = (uv-.5)/.44;
  float radius = length(p);
  float aa = fwidth(radius);
  float alpha = 1.-smoothstep(1.-aa,1.+aa,radius);
  if (alpha <= 0.) discard;
  vec3 n = normalize(vec3(p,sqrt(max(0.,1.-dot(p,p)))));
  vec3 view = vec3(0.,0.,1.);
  vec3 ray = refract(-view,n,1./1.54);
  vec2 pos = p + ray.xy*n.z*.34 - tilt*.166*n.z;
  float c = cos(angle), s = sin(angle);
  vec2 sampleUV = .5 + .44*mat2(c,-s,s,c)*pos;
  vec2 dispersion = .002*ray.xy*(1.-n.z);
  vec3 iris = vec3(texture(art,sampleUV+dispersion).r,
                   texture(art,sampleUV).g,
                   texture(art,sampleUV-dispersion).b);

  vec3 light = normalize(vec3(-.57-.18*tilt.x,-.68-.18*tilt.y,.68));
  vec3 reflected = reflect(-view,n);
  float schlick = .045 + .955*pow(1.-n.z,5.);
  float key = max(dot(reflected,light),0.);
  // Narrow reflected light strip on the cornea, separate from the iris.
  float window = pow(key,36.)*.14 + pow(key,520.)*.91;
  vec2 strip = reflected.xy - light.xy;
  float sheen = exp(-35.*pow(abs(strip.x),2.)-740.*pow(abs(strip.y+.38*strip.x),2.));
  window += .30*sheen*smoothstep(.24,.75,reflected.z);
  vec2 bounce = p + light.xy*.94;
  float focus = exp(-dot(bounce,bounce)*12.);
  vec3 sky = mix(accent*.72,vec3(.83,.89,1.),smoothstep(-.4,.78,-reflected.y));
  vec3 color = iris * (.32+.68*smoothstep(.04,.84,n.z));
  // Let dark ink stay dark even when the focus passes over it.
  float transmission = smoothstep(.04,.44,max(iris.r,max(iris.g,iris.b)));
  color += accent*(.26*focus+.16*pow(1.-n.z,2.))*transmission;
  color = mix(color,sky,schlick);
  color += vec3(.94,.97,1.)*window;
  color += sky*.32*exp(-abs(radius-.96)*92.)*smoothstep(0.,.8,p.x+p.y);
  outColor = vec4(color,alpha);
}`;

function program(gl, vertex, fragment) {
  const handle = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(handle);
    gl.deleteProgram(handle);
    throw new Error(log);
  }
  const location = key => gl.getUniformLocation(handle,key);
  return { handle, tilt: location('tilt'), angle: location('angle'), accent: location('accent'), relief:location('reliefMap'), sculpted:location('sculpted') };
}

// A continuous indexed height field with shared normals at cell boundaries.
function makeGrid(gl, sides = 240) {
  const stride = sides+1;
  const points = new Float32Array(stride*stride*2);
  const triangles = new Uint16Array(sides*sides*6);
  let k = 0;
  for (let y=0; y<=sides; y++) {
    for (let x=0; x<=sides; x++) {
      const i = y*stride+x;
      points[2*i] = x/sides;
      points[2*i+1] = y/sides;
      if (x === sides || y === sides) continue;
      triangles.set([i,i+1,i+stride,i+stride,i+1,i+stride+1],k);
      k += 6;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW);
  return triangles.length;
}

function acquire() {
  while (idle.length) {
    const entry = idle.pop();
    if (!entry.gl.isContextLost()) return entry;
    count--;
  }
  if (count >= MAX_CONTEXTS) return;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{ alpha:true, premultipliedAlpha:false, antialias:false });
  if (!gl) return;
  count++;
  return { gl, canvas };
}

export function mountRelic(source, fallback, theme, isGlass = false) {
  const entry = acquire();
  if (!entry) return null;
  const { gl, canvas } = entry;
  const texture = gl.createTexture();
  let reliefTexture, heightArt;
  let released = false;
  const dispose = () => {
    if (released) return;
    released = true;
    canvas.removeEventListener('webglcontextlost',dispose);
    fallback.style.visibility = '';
    canvas.remove();
    if(heightArt) heightArt.onload=null;
    if(reliefTexture) gl.deleteTexture(reliefTexture);
    gl.deleteTexture(texture);
    if (gl.isContextLost()) count--;
    else idle.push(entry);
  };

  try {
    const mode = isGlass ? 'glass' : 'metal';
    const shader = entry[mode] ??= isGlass
      ? program(gl,glassVertex,glassFragment)
      : program(gl,metalVertex,metalFragment);
    gl.useProgram(shader.handle);
    gl.activeTexture(gl.TEXTURE0);
    if(!isGlass) {
      gl.uniform1i(shader.sculpted,0);
      gl.uniform1i(shader.relief,0);
    }
    if (!isGlass) entry.indices ??= makeGrid(gl);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Texture not available');
    const rgb = /^#[0-9a-f]{6}$/i.test(theme) ? theme.slice(1) : 'ffcc99';
    gl.uniform3fv(shader.accent, rgb.match(/../g).map(component => parseInt(component,16)/255));
    const px = fallback.getBoundingClientRect().width;
    const extent = Math.min(1024,Math.ceil(px*Math.max(2,window.devicePixelRatio || 1)));
    if (!extent) throw new Error('Hidden surface');
    canvas.width = canvas.height = extent;
    canvas.dataset.relic = mode;
    canvas.setAttribute('aria-hidden','true');
    canvas.className = fallback.getAttribute('class') || '';
    canvas.style.cssText = isGlass
      ? 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
      : fallback.style.cssText;
    if (!isGlass && !fallback.style.transform) Object.assign(canvas.style,{ position:'absolute', inset:'0' });
    canvas.style.pointerEvents = 'none';
    gl.viewport(0,0,extent,extent);
    gl.enable(gl.DEPTH_TEST);
    canvas.addEventListener('webglcontextlost',dispose);
    let lastX=0,lastY=0;
    const draw = (x=0,y=0,angle=0) => {
      lastX=x;lastY=y;
      if (released) return;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(shader.tilt,x,y);
      if (isGlass) {
        gl.uniform1f(shader.angle,angle);
        gl.drawArrays(gl.TRIANGLES,0,3);
      } else {
        gl.drawElements(gl.TRIANGLES,entry.indices,gl.UNSIGNED_SHORT,0);
      }
    };
    draw();
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error('Draw failed');
    if(!isGlass && fallback.dataset.relief){
      heightArt = new Image();
      heightArt.onload = () => {
        if(released || gl.isContextLost())return;
        reliefTexture=gl.createTexture();
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,reliefTexture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,heightArt);
        gl.activeTexture(gl.TEXTURE0);
        if(gl.getError() !== gl.NO_ERROR)return;
        gl.uniform1i(shader.relief,1);
        gl.uniform1i(shader.sculpted,1);
        canvas.dataset.relic='sculpted';
        draw(lastX,lastY);
      };
      heightArt.src=fallback.dataset.relief;
    }
    fallback.after(canvas);
    fallback.style.visibility = 'hidden';
    return {draw,dispose};
  } catch (error) {
    dispose();
    if (import.meta.env?.DEV) console.warn('Резервная графика артефакта',error);
    return null;
  }
}