// WebGL for the Home hero: one full-screen triangle per canvas, one fragment shader each.

const NOISE = `
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}`;

// The sky. s = the sun (0..1), day = daylight, dusk = sunrise and sunset light, haze = the forecast.
export const SKY = `precision highp float;
uniform vec2 r,s;uniform float t,day,dusk,haze;${NOISE}
float b(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 u=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 p=u*vec2(asp,1.6)*1.5;p.x-=t*.05;
  float c=b(p+b(p*.6+t*.03));
  vec3 up=mix(vec3(.035,.06,.14),vec3(.08,.25,.52),day),lo=mix(vec3(.07,.11,.23),vec3(.18,.38,.62),day);
  vec3 col=mix(lo,up,smoothstep(0.,.9,u.y));
  float d=distance(u*vec2(asp,1.),s*vec2(asp,1.));
  col=mix(col,vec3(.62,.2,.09),dusk*.75*exp(-d*1.5)*(1.-u.y*.55));
  col+=vec3(.3,.13,.05)*dusk*exp(-d*5.)*.8;
  col+=smoothstep(.45,.75,c)*(1.-haze*.7)*.1*(.35+day);
  vec3 smog=mix(vec3(.1,.085,.075),vec3(.36,.31,.25),max(day,dusk*.6));
  col=mix(col,smog,smoothstep(.25,.7,c)*haze*.62);
  col=mix(col,smog,(1.-u.y)*haze*.3);
  col+=(h(gl_FragCoord.xy+fract(t))-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`;

// The number. A and B are pictures of the old and new number, k fades between them.
// box = where that picture sits on the page (x, y, width, height), m = the pointer.
export const SMOKE = `precision highp float;
uniform sampler2D A,B;uniform vec2 r,m;uniform vec4 box;
uniform float t,k,haze,px,push;${NOISE}
float b(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
float b2(vec2 p){return .53*n(p)+.27*n(p*2.03)+.14*n(p*4.1);}
float T(vec2 p,float l){vec2 u=(p-box.xy)/box.zw;
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;
  return mix(texture2D(A,u,l).a,texture2D(B,u,l).a,k);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/px;float u=box.w;vec2 q=p/u,w=p-m;
  float near=push*exp(-dot(w,w)/(u*u*.05));
  float c=b(q*vec2(5.,7.)-vec2(t*.35,t*.06));
  float core=T(p+(c-.5)*u*.3*near,0.);
  float trail=0.,sum=0.;
  for(int i=1;i<22;i++){
    float f=float(i)/21.;
    float j=b2(q*vec2(3.,5.)-vec2(t*.3,f*1.4))-.47,a=pow(max(0.,1.-f),1.5); // never below 0: graphics cards then draw nothing
    trail+=a*T(p-vec2(f*u*(.16+.5*haze),-f*u*.1)+vec2(j*.25,j*.75)*u*f*(.5+haze),2.+f*4.);sum+=a;
  }
  trail/=sum;
  float puff=trail*(.35+1.1*smoothstep(.3,.7,c))*(.35+1.05*haze);
  float eat=1.-smoothstep(.62-.22*haze,.95,c+.35*smoothstep(0.,1.,(q.y-box.y/u)*.6)*haze+near*.5)*.75;
  float al=clamp(core*eat+puff*(1.-core*eat),0.,1.);
  vec3 cream=vec3(.945,.922,.867);
  vec3 col=mix(cream,cream*vec3(.95,.78,.66),clamp(puff*(1.-core),0.,1.));
  gl_FragColor=vec4(col*al,al);
}`;

export type Uniforms = Record<string, WebGLUniformLocation | null>;

// Returns null when WebGL is missing or a shader fails; the page then shows its plain version.
export function program(canvas: HTMLCanvasElement, fragment: string, names: string[]) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u: Uniforms = {};
  for (const name of names) u[name] = gl.getUniformLocation(p, name);
  return { gl, u };
}
