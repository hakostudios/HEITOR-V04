// Orthographic screen coordinates, perspective depth through the cut metal.
// The centre of the O in the 872 × 224 cutout is (334, 74).
function createMetal(canvas, textureImage) {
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
    const vec2 size = vec2(872.,224.);
    const vec2 eye = vec2(334.,74.);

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
      float macro = smoothstep(2.,14.,scale);
      float width = clamp(.64/scale,.025,.49);
      // At macro distances the original 15-pixel counter needs subpixel edges.
      // Fit the inner flanks only, leaving the original contour intact elsewhere.
      float flank = ray.x + .176*ray.y - .75;
      float aperture = abs(flank) - (7.42 + .019*ray.y);
      float inside = smoothstep(5.,16.,scale)*(1.-smoothstep(37.,46.,abs(ray.y)))
                     * (1.-smoothstep(10.,16.,abs(flank)));
      float cover = mix(face.a, smoothstep(.5-width,.5+width,face.a),macro);
      cover = mix(cover,smoothstep(-width,width,aperture),inside);
      vec3 alloy = face.rgb/max(.001,face.a);
      if(inside>0. && face.a<.25) alloy = vec3(.64,.58,.52);
      float rim = 1.-smoothstep(0.,.22,abs(face.a-.50));
      rim = mix(rim,1.-smoothstep(.08,.45,abs(aperture)),inside);
      float side = 0.;
      vec3 wall = vec3(0.);
      // Trace the same silhouette down the extrusion, widening the ray with depth.
      if(cover < .998 && progress > .08) {
        float depth = .035*smoothstep(.08,.68,progress) + .23*smoothstep(.62,.93,progress);
        vec2 delta = ray * depth / size;
        for (int i=1; i<=12; i++) {
          float z = float(i)/12.;
          float sampleAlpha = textureLod(artwork,uv+delta*z,0.).a;
          float section = abs((flank+.75)*(1.+depth*z)-.75) - (7.42+.019*ray.y*(1.+depth*z));
          sampleAlpha = mix(sampleAlpha,smoothstep(-width,width,section),inside);
          if(sampleAlpha>.48) {
            float stripe = .12+.65*pow(max(0.,cos(z*8.-progress*6.)),6.);
            wall = vec3(.085,.046,.04)+vec3(.65,.11,.062)*stripe;
            wall += smoothstep(.8,1.,z)*vec3(.44,.15,.1);
            side = smoothstep(.48,.68,sampleAlpha);
            break;
          }
        }
      }
      if (cover+side < .001) discard;
      float band = abs(uv.x + (uv.y-.5)*.09 - gleam);
      float sheen = .25*exp(-band*38.)+.14*exp(-band*180.);
      // Grain stays registered to the metal even as the camera crosses the aperture.
      float grit = grain(floor(ray*21.))*.18+grain(floor(ray*6.))*.12;
      float brushed = grain(floor(ray*vec2(1.6,44.)));
      float roll = sin(flank*.43 + progress*27.);
      float reflection = .66+.33*roll+.42*pow(max(roll,0.),12.);
      vec3 steel = mix(vec3(dot(alloy,vec3(.30,.59,.11))),alloy,.38);
      vec3 surface = mix(alloy,steel*reflection,macro);
      surface *= 1.+macro*(grit+brushed*.16);
      surface += vec3(1.,.91,.8)*(sheen+rim*.36*macro);
      surface += vec3(.16,.014,.008)*macro*(.5+.5*sin(ray.x*.29+progress*18.));
      color = vec4(surface*cover+wall*side*(1.-cover),cover+side*(1.-cover));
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
      ratio = Math.min(devicePixelRatio,2,Math.sqrt(2400000/(width*height)))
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
      gl.scissor(Math.floor((x-334*s)*ratio), Math.floor(canvas.height-(y+150*s)*ratio),
        Math.ceil(872*s*ratio)+2,Math.ceil(224*s*ratio)+2)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.disable(gl.SCISSOR_TEST)
    }
  }
}
