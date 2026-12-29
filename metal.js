function createMetal(canvas, textureImage,cx,cy) {
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, powerPreference: 'low-power'
  })
  if (!gl) return null

  const vertex = `#version 300 es
    void main() {
      vec2 pos = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
      gl_Position = vec4(pos, 0.0, 1.0);
    }`
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D artwork;
    uniform vec2 origin;
    uniform float scale;
    uniform float progress;
    uniform float gleam;
    out vec4 color;
    const vec2 size = vec2(1640.,896.);
    const vec2 eye = vec2(${cx.toFixed(2)},${cy.toFixed(2)});

    float grain(vec2 p) {
      vec3 seed = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
      seed += dot(seed, seed.yzx + 33.33);
      return fract((seed.x+seed.y)*seed.z) - .5;
    }

    void main() {
      vec2 ray = (gl_FragCoord.xy-origin)*vec2(1.,-1.)/scale;
      vec2 uv = (eye+ray)/size;
      if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) discard;
      vec4 face = texture(artwork,uv);
      float macro = smoothstep(.9,8.,scale);
      float cover = mix(face.a,smoothstep(.30,.7,face.a),macro);
      vec3 wall = vec3(0.);
      float side = 0.;
      // The inside faces pick up the red edge lights as the camera moves through the O.
      if(cover < .998 && progress > .06) {
        float depth=.032*smoothstep(.06,.5,progress)+.30*smoothstep(.52,.93,progress);
        vec2 delta=ray*depth/size;
        float lastAlpha=face.a;
        for(int i=1;i<=12;i++){
          float z=float(i)/12.;
          float a=textureLod(artwork,uv+delta*z,0.).a;
          if(a>.46){
            z-=clamp((a-.46)/max(.001,a-lastAlpha),0.,1.)/12.;
            float strip=pow(max(0.,cos(z*8.-progress*8.)),6.);
            wall=vec3(.21,.01,.024)+vec3(.72,.075,.084)*strip;
            wall+=smoothstep(.87,1.,z)*vec3(.55,.17,.12);
            side=1.;
            break;
          }
          lastAlpha=a;
        }
      }
      if(cover+side < .001) discard;
      float brushed=grain(floor(ray*vec2(.07,2.)*max(1.,scale)));
      float grit=grain(floor(ray*.91*max(1.,scale)));
      float band=abs(uv.x + (uv.y-.5)*.21 - gleam);
      float sheen=.4*exp(-band*30.)+.29*exp(-band*140.);
      float f=fract((uv.y + uv.x*.27 + .29*progress)*1.68);
      float silver=.74+.20*cos(f*6.283)+.13*smoothstep(.59,.61,f);
      float rim=1.-smoothstep(.12,.47,abs(face.a-.5));
      vec3 surface=vec3(.97,.985,1.)*(silver+sheen+grit*.085+brushed*.062+rim*.33);
      surface+=vec3(.23,.007,.01)*macro*(.5+.5*sin(ray.x*.18+progress*14.));
      color=vec4(surface*cover+wall*side*(1.-cover),cover+side*(1.-cover));
    }`

  const program = gl.createProgram()
  function compile(kind, source) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader))
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER,vertex)
  compile(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const origin = gl.getUniformLocation(program,'origin')
  const scale = gl.getUniformLocation(program,'scale')
  const progress = gl.getUniformLocation(program,'progress')
  const gleam = gl.getUniformLocation(program,'gleam')
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureImage)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)

  let ratio
  return {
    resize(width,height) {
      ratio = Math.min(devicePixelRatio,2,Math.sqrt(1800000/(width*height)))
      canvas.width = Math.round(width*ratio)
      canvas.height = Math.round(height*ratio)
      gl.viewport(0,0,canvas.width,canvas.height)
    },
    draw(x,y,s,t,reflection) {
      gl.uniform2f(origin,x*ratio,canvas.height-y*ratio)
      gl.uniform1f(scale,s*ratio)
      gl.uniform1f(progress,t)
      gl.uniform1f(gleam,reflection)
      gl.clear(gl.COLOR_BUFFER_BIT)
      // Only shade the rectangle the lettering occupies.
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(Math.floor((x-cx*s)*ratio), Math.floor(canvas.height-(y+(896-cy)*s)*ratio),
        Math.ceil(1640*s*ratio)+2,Math.ceil(896*s*ratio)+2)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.disable(gl.SCISSOR_TEST)
    }
  }
}

// O centro do movimento acompanha a abertura real da letra O na fonte local.
function setupCamera(stage, portrait, request){
 const reel=stage.parentElement, canvas=stage.querySelector('canvas'), title=stage.querySelector('h1')
 const frame=stage.querySelector('.campaign-photo'), nav=document.querySelector('header')
 const limit=t=>Math.min(1,Math.max(0,t))
 const smooth=t=>{const n=limit(t);return n*n*(3-2*n)}
 const motion=matchMedia('(prefers-reduced-motion: no-preference) and (min-height:631px) and (forced-colors:none)')
 let engine, origin, start, current=0, measured=false, previous, glint=1.34
 // Texture and optical centre are measured once, independently of viewport size.
 function lettering(){
  const ink=document.createElement('canvas')
  ink.width=1640; ink.height=896
  const ctx=ink.getContext('2d',{willReadFrequently:true})
  ctx.font='700 512px Barlow'
  ctx.letterSpacing='-17.92px'
  ctx.transform(1,0,-.12278,1,126,0)
  ctx.fillStyle='white'
  ctx.fillText('HEITOR',0,389)
  ctx.fillText('FELIPE',0,799)
  const y=210
  const row=ctx.getImageData(0,y,ink.width,1).data
  const x0=Math.round(ctx.measureText('HEIT').width+126-.12278*y)
  let x=x0
  while(x<ink.width&&row[x*4+3]<128)x++
  while(x<ink.width&&row[x*4+3]>=128)x++
  const left=x
  while(x<ink.width&&row[x*4+3]<128)x++
  if(x-left<24||x-left>174)throw Error('Barlow indisponível')
  return {ink,x:(x+left)/2,y,clearance:x-left}
 }
 function resize(){
  if(!engine||!motion.matches)return
  const unit=parseFloat(getComputedStyle(title).fontSize)/512
  const box=title.getBoundingClientRect(), base=stage.getBoundingClientRect()
  const width=stage.clientWidth,height=stage.clientHeight
  const {x,y,clearance}=origin
  measured={width,height,unit,x:box.left-base.left+(x-13)*unit,y:box.top-base.top+y*unit,
            distance:portrait.parentElement.offsetTop-reel.offsetTop,
            end:1.38*(width+height*.123)/clearance}
  engine.resize(width,height)
  request()
 }
 function init(){
  if(!motion.matches||!document.fonts.check('700 24px Barlow'))return
  try{
   if(!engine){
    origin=lettering()
    engine=createMetal(canvas,origin.ink,origin.x,origin.y)
   }
   if(!engine)return
   current=0
   reel.classList.add('project')
   resize()
   start=performance.now()
  }catch{reset()}
 }
 function reset(){
  reel.classList.remove('project')
  stage.style.visibility=''
  stage.inert=nav.inert=false
  portrait.style.transform=nav.style.opacity=frame.style.transform=''
  measured=false
  current=0
  request()
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();engine=null;reset()})
 canvas.addEventListener('webglcontextrestored',init)
 document.fonts.ready.then(init)
 motion.addEventListener('change',()=>motion.matches?init():reset())
 addEventListener('resize',resize)
 function render(still,now=performance.now()){
  if(still||!motion.matches)return
  if(!measured){
   frame.style.transform='scale('+(1+.08*limit(scrollY/innerHeight))+')'
   return
  }
  const {width,height,x,y,unit,distance,end}=measured
  const target=limit(scrollY/Math.max(1,distance))
  const dt=Math.max(1,Math.min(70,now-(previous||now-20)))
  previous=now
  if(target===1&&current===1)return
  if(target===1||target===0||Math.abs(target-current)>.34)current=target
  else current+=(target-current)*(1-Math.exp(-dt/46))
  if(Math.abs(target-current)<.0006)current=target
  const t=current,ui=1-smooth(t/.2),fade=smooth((t-.74)/.13)
  const elapsed=limit((now-start)/1720)
  stage.style.visibility=t>=1?'hidden':'visible'
  stage.style.setProperty('--plate',1-fade)
  stage.style.setProperty('--ui',ui)
  stage.style.setProperty('--beam',(-70+t*240)+'%')
  nav.style.opacity=ui
  stage.inert=nav.inert=t>.17
  frame.style.transform='scale('+(1+.058*(1-smooth(elapsed))+.075*smooth(t/.6))+')'
  portrait.style.transform=t>.58&&scrollY<distance?'translate3d(0,'+(scrollY-distance)+'px,0)':''
  if(t>=1)return
  const steer=smooth((t-.16)/.60)
  const zoom=unit*Math.pow(end/unit,Math.pow(t,2.45))
  const reflection=t<.02?(elapsed<1?elapsed*1.55-.24:glint):t*1.5
  engine.draw(x+(width*.5-x)*steer,y+(height*.5-y)*steer,zoom,t,reflection)
  if(t!==target||elapsed<1)request()
 }
 // The highlight follows a mouse only while the title is in view.
 addEventListener('pointermove',event=>{
  if(!measured||current>.01||event.pointerType!=='mouse')return
  const box=title.getBoundingClientRect()
  glint=limit((event.clientX-box.left+90)/(box.width+180))*1.40-.23
  request()
 },{passive:true})
 return {render}
}
