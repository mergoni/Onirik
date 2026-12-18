function upload(buffer,mode){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),mode)
 let count=vertices.length/9;vertices=[];return count
}
function setup(){
 program=gl.createProgram()
 function shader(type,source){
 let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p,n,color;
 uniform mat3 view;
 uniform vec3 lens,upward;
 uniform float clock,shoulder;
 uniform vec2 eye;
 varying vec3 world,normal,base;
 varying float treeMask;
 void main(){
 vec3 origin=p;
 if(color.r<0.){
  float sway=sin(clock*1.76+p.x*13.+p.y*6.)+.36*sin(clock*3.2+p.y*26.);
  origin.xy+=vec2(.004,.0015)*sway;
 }
 vec3 q=view*(origin-upward);

 float depth=eye.y-q.z;
 gl_Position=vec4((q.x+shoulder)*lens.x,-(q.y-eye.x)*lens.y+lens.z*depth,1.008863*depth-.060266,depth);
 world=origin;normal=view*n;base=abs(color);
 treeMask=step(1.,-color.b);
 base.b-=treeMask;
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec3 world,normal,base;
 varying float treeMask;

 uniform vec3 east,south,upward;
 uniform sampler2D sight,explored,forestDepth;
 uniform vec4 shadowView;
 uniform float shadowPixel,shadowPower;
 float shadeAt(vec2 uv,float h){
  vec2 packedHeight=texture2D(forestDepth,uv).rg;
  return smoothstep(.002,.006,packedHeight.x+packedHeight.y/255.-h);
 }
 float forestShadow(){
  if(shadowPower<=0.)return 0.;
  vec2 uv=(world.xy-shadowView.xy-world.z*shadowView.zw)*.2+.5;
  float border=max(abs(uv.x-.5),abs(uv.y-.5));
  if(border>=.49)return 0.;
  vec2 pixel=uv/shadowPixel-.5;
  vec2 a=(floor(pixel)+.5)*shadowPixel,b=a+shadowPixel,t=fract(pixel);
  float h=.25+world.z*.5;
  float value=mix(mix(shadeAt(a,h),shadeAt(vec2(b.x,a.y),h),t.x),
                  mix(shadeAt(vec2(a.x,b.y),h),shadeAt(b,h),t.x),t.y);
  return value*shadowPower*(1.-smoothstep(.37,.49,border));
 }
 uniform float daylight,clock,scenery,cameraDistance,twilight;
 uniform vec3 sunDir,headDir;
 uniform float lampPower,auraPass,shoulder,robotHeight;
 uniform vec4 ioSource;
 uniform vec2 eye;
 uniform mat3 view;
 void main(){
 if(auraPass>1.5){
  vec2 uv=base.xy;
  vec2 p=(uv-.5)*vec2(5.4,3.6);
  vec2 period=vec2(1.73205,1.);
  vec2 a=mod(p,period)-period*.5;
  vec2 b=mod(p+period*.5,period)-period*.5;
  vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
  float edge=.5-max(cell.y,dot(cell,vec2(.866025,.5)));
  vec2 sides=min(uv,1.-uv)*vec2(5.4,3.6);
  float rim=min(sides.x,sides.y);
  float line=1.-smoothstep(.005,.025,min(edge,rim*.58));
  float glow=exp(-max(0.,min(edge,rim)) * 19.);
  vec3 grid=abs(fract(vec3(p.x,p.y+.57735*p.x,p.y-.57735*p.x)*4.)-.5);
  float mesh=1.-smoothstep(.012,.055,min(grid.x,min(grid.y,grid.z)));
  float pulse=.5+.5*sin(uv.y*6.-clock*2.);
  vec3 blue=vec3(.018,.19,.48)*(.23+.07*pulse+.38*mesh+.59*glow);
  vec3 light=blue+vec3(.24,.67,.88)*line+vec3(.4,.65,.7)*(1.-smoothstep(.012,.056,length(cell-vec2(.289,.5))));
  gl_FragColor=vec4(light+base.z*vec3(.17,.37,.48),0.);
  return;
 }
 if(auraPass>.5){
  float radius=length(base.xy*2.-1.);
  float halo=exp(-radius*radius*7.)*(1.-smoothstep(.68,1.,radius));
  gl_FragColor=vec4(base.z*halo*vec3(.26,.82,.96),0.);
  return;
 }
 vec3 col=base,N=normalize(normal);
 vec3 q=view*(world-upward);
 bool ground=scenery>.5&&abs(base.r-.54902)<.001&&abs(base.g-.8)<.001;
 if(treeMask>.5 && q.z>.105){
  vec3 center=view*vec3(0.,0.,robotHeight);
  float ratio=(cameraDistance-q.z)/max(.01,cameraDistance-center.z);
  vec2 offset=(q.xy+vec2(shoulder,0.))/max(.01,ratio)-center.xy-vec2(shoulder,0.);
  float radius=length(offset/vec2(.17,.194));
  float opening=smoothstep(.105,.17,q.z)*(1.-smoothstep(.77,1.15,radius));
  if(opening>fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984))))discard;
 }
 if(ground){
  vec2 p=world.xy;
  float meadow=.5+.24*sin(p.x*15.+sin(p.y*9.))+.24*cos(p.y*18.+p.x*7.);
  float slope=1.-abs(dot(N,view*vec3(0.,0.,1.)));
  col=mix(vec3(.29,.56,.30),vec3(.61,.77,.38),meadow);
  col=mix(col,vec3(.48,.51,.40),smoothstep(.1,.34,slope));
  col=mix(vec3(.69,.65,.44),col,smoothstep(-.132,-.087,world.z));
  if(world.z<-.1348){
   float ripple=sin(p.y*118.+sin(p.x*37.+clock)+clock*1.6)+sin(p.x*58.+p.y*93.-clock*1.1);
   col=vec3(.13,.48,.52)+.028*ripple+vec3(.22,.34,.29)*smoothstep(1.76,2.,ripple);
  }
 }
 if(dot(N,vec3(0.,0.,cameraDistance)-q)<0.)N=-N;
 vec3 L=normalize(view*sunDir);
 float sun=max(dot(N,L),0.);
 float moon=max(dot(N,-L),0.);
 float shade=forestShadow();
 sun*=1.-.88*shade;
 vec3 ambient=mix(vec3(.165,.235,.36),vec3(.47,.57,.61),daylight);
 vec3 sunlight=mix(vec3(.78,.69,.43),vec3(1.,.46,.21),twilight);
 ambient*=1.-shade*vec3(.26,.16,.06);
 vec3 lit=col*(ambient+sun*sunlight*daylight+moon*(1.-daylight)*vec3(.18,.24,.35));
 if(scenery>.5){
  if(!ground&&col.g>col.r*1.08&&col.g>col.b){
   lit+=vec3(.08,.105,.024)*daylight*sun;
  }
 }
 lit+=twilight*col*vec3(.18,.038,.012);
 if(scenery>.5 && lampPower>.001){
  vec3 delta=world-upward;
  float ahead=dot(headDir,delta);
  float side=abs(dot(vec2(-headDir.y,headDir.x),delta.xy));
  float width=.055+max(0.,ahead)*.59;
  float beam=(1.-smoothstep(0.,width,side))*smoothstep(.01,.105,ahead)*(1.-smoothstep(.09,1.05,ahead));
  float nearGlow=1.-smoothstep(.01,.24,length(delta.xy));
  lit+=lampPower*mix(1.,.34,daylight)*(beam*.63+nearGlow*.13)*vec3(1.,.88,.63)*(.23+col);
 }
 if(ioSource.w>.01){
  vec3 toIo=ioSource.xyz-world;
  float falloff=max(0.,1.-length(toIo)/.235);
  lit+=ioSource.w*falloff*falloff*vec3(.09,.51,.59)*(.52+col);
 }
 if(abs(col.r-.764706)<.001 && abs(col.g-.592157)<.001)lit=col;
 if((col.b>.98&&col.r<.4)||(col.r>.99&&col.g>.93&&col.b<.75))lit=col;
 if(scenery>.5){
  vec3 pt=world-upward;
  vec2 local=vec2(dot(pt,east),dot(pt,south));
  float range=length(local);
  float bearing=atan(local.x,local.y+.0000001)/6.2831853+.5;
  float spread=.0035;
  vec3 limits=1.75*vec3(texture2D(sight,vec2(bearing-spread,.5)).r,
   texture2D(sight,vec2(bearing,.5)).r,texture2D(sight,vec2(bearing+spread,.5)).r);
  float visible=1.-dot(smoothstep(limits-.085,limits+.065,vec3(range)),vec3(.23,.54,.23));
  vec2 uv=world.xy/12.+.5;
  vec2 blur=vec2(.003,0.);
  float seen=texture2D(explored,uv).r*.4+
   .15*(texture2D(explored,uv+blur).r+texture2D(explored,uv-blur).r+
   texture2D(explored,uv+blur.yx).r+texture2D(explored,uv-blur.yx).r);
  float grey=dot(lit,vec3(.299,.587,.114));
  vec3 memory=mix(vec3(grey),lit,.56)*vec3(.77,.83,.86);
  vec3 uncharted=mix(vec3(grey)*vec3(.51,.61,.69),lit,.42);
  lit=mix(mix(uncharted,memory,seen),lit,visible);
  vec3 haze=mix(vec3(.105,.16,.245),vec3(.66,.82,.81),daylight);
  haze=mix(haze,vec3(.94,.54,.34),twilight*.7);
  float depthFog=smoothstep(.74,4.9-twilight*1.25,cameraDistance-q.z);
  lit=mix(lit,haze,depthFog*.94);
 }
 gl_FragColor=vec4(lit,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 sightTex=fogTexture(0,rays,1,polar,'sight')
 memoryTex=fogTexture(1,512,512,atlas,'explored')
 dynamicMesh=gl.createBuffer();landscape();initSunMap()

 scene.onwheel=e=>{if(precision)return;desiredZoom=min(zoomMax,max(zoomMin,desiredZoom*Math.exp(-e.deltaY*.00085)));e.preventDefault()}
}
const locations=new Map()
function loc(name){if(!locations.has(name))locations.set(name,gl.getUniformLocation(program,name));return locations.get(name)}
function draw(buffer,size){
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 ;['p','n','color'].forEach((name,i)=>{
 if(!locations.has(name))locations.set(name,gl.getAttribLocation(program,name));let a=locations.get(name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)
 })
 gl.drawArrays(gl.TRIANGLES,0,size)
}
if(gl){try{setup()}catch(error){console.error(error);gl=null}}
if(!gl)scene.hidden=true
