// Cache the highest forest surface along each sunlight ray. Terrain is a receiver.
let sunMap=null
function initSunMap(){
 const size=Math.min(1024,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const pass=gl.createProgram()
 function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,source);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(pass,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p;
 uniform vec2 origin,slope;
 void main(){
  gl_Position=vec4((p.xy-origin-p.z*slope)*.4,.5-p.z,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 void main(){
  float height=(1.-gl_FragCoord.z)*255.;
  gl_FragColor=vec4(floor(height)/255.,fract(height),0.,1.);
 }`)
 gl.linkProgram(pass)
 if(!gl.getProgramParameter(pass,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pass))
 const texture=gl.createTexture(),depth=gl.createRenderbuffer(),fb=gl.createFramebuffer()
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture)
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.uniform1i(loc('forestDepth'),2)
 gl.uniform1f(loc('shadowPixel'),1/size)
 sunMap=ok?{pass,size,fb,origin:gl.getUniformLocation(pass,'origin'),slope:gl.getUniformLocation(pass,'slope'),vertex:gl.getAttribLocation(pass,'p'),center:null}:null
}
function updateSunMap(){
 const map=sunMap,[x,y,z]=skyNow.disk
 const strength=map?smooth(.01,.24,z):0
 gl.uniform1f(loc('shadowPower'),strength)
 if(!strength)return
 const dx=x/max(.36,z),dy=y/max(.36,z)
 if(map.center&&dist(pos,map.center)<.24&&Math.hypot(dx-map.dx,dy-map.dy)<.009)return
 map.center=pos.slice();map.dx=dx;map.dy=dy
 const ox=pos[0]-pos[2]*dx,oy=pos[1]-pos[2]*dy
 gl.uniform4f(loc('shadowView'),ox,oy,dx,dy)
 gl.useProgram(map.pass)
 gl.bindFramebuffer(gl.FRAMEBUFFER,map.fb)
 gl.viewport(0,0,map.size,map.size)
 gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform2f(map.origin,ox,oy);gl.uniform2f(map.slope,dx,dy)
 gl.enableVertexAttribArray(map.vertex)
 for(const tile of tiles){
  const [cx,cy]=tile.center
  if(Math.abs(cx-ox-.48*dx)>3.2+.9*Math.abs(dx)||Math.abs(cy-oy-.48*dy)>3.2+.9*Math.abs(dy))continue
  if(tile.count<=tile.firstObject)continue
  gl.bindBuffer(gl.ARRAY_BUFFER,tile.buffer)
  gl.vertexAttribPointer(map.vertex,3,gl.FLOAT,false,36,0)
  gl.drawArrays(gl.TRIANGLES,tile.firstObject,tile.count-tile.firstObject)
 }
 gl.disableVertexAttribArray(map.vertex)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.useProgram(program)
}
