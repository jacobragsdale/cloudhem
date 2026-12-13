import { Color, DoubleSide, FrontSide, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three'
import { LOOM, PALETTE, SURFACES, type Surface } from '../shared'

export const ink = {
  ...PALETTE,
  black: PALETTE.obsidian,
  peach: '#ffa670',
  white: '#fffef1',
  steam: '#c8fff0',
  dusk: '#6540c3',
  iris: '#dbbcff',
  night: '#10112d',
  jade: '#098f85',
}

// Linear reflectance, surface variation and unlit fraction.
const plates: Record<Surface, [number, number, number]> = {
  tile: [1, 1, 0],
  clay: [0.75, 0.8, 0],
  rim: [0.76, 0.45, 0],
  grout: [0.65, 0, 0],
  wood: [0.85, 0.65, 0],
  soil: [0.64, 1, 0],
  leaf: [1, 0.6, 0.15],
  root: [0.63, 0.45, 0],
  brass: [0.88, 0.6, 0.18],
  copper: [0.68, 0.6, 0.04],
  iron: [0.84, 0.8, 0],
  ink: [0.77, 0, 0],
  gutter: [0.52, 0.35, 0],
  water: [1, 0, 1],
  cloud: [0.72, 0.17, 0.2],
  storm: [0.85, 0.26, 0],
  porcelain: [0.62, 0, 0.86],
  flower: [1, 0, 1],
  coat: [1.14, 0.25, 0.19],
  thread: [1, 0, 1],
  danger: [1, 0, 1],
  shadow: [1, 0, 1],
}

const vertexShader = /* glsl */ `
  uniform vec3 pigment;
  uniform vec3 seal;
  uniform float rain;
  varying vec3 face, local, world, paint;
  varying float seed;
  varying vec2 blockSize;

  void main() {
    mat4 basis = modelMatrix;
    paint = pigment;
    #ifdef USE_INSTANCING
      basis = modelMatrix * instanceMatrix;
      #ifdef LOOM_ARCS
        // The three concentric lips share a pivot at the suspended seal.
        // Their local X axes point outwards. Part them without touching
        // the room's instance buffers or moving the distant arches.
        if (distance(basis[3].xyz, seal) < .25 && length(basis[0].xyz)>1.) {
          basis[3].x += sign(basis[0].x)*smoothstep(0.,.74,rain)*1.12;
        }
      #endif
    #endif
    #ifdef USE_INSTANCING_COLOR
      paint *= instanceColor;
    #endif
    #ifdef USE_COLOR
      paint *= color;
    #endif
    mat3 m = mat3(basis);
    vec3 size = vec3(length(m[0]), length(m[1]), length(m[2]));
    face = normalize(m * (normal / max(size*size, vec3(.000001))));
    local = position * size;
    seed = fract(dot(size, vec3(.423, .267, .713)));
    blockSize = size.xz;
    #ifdef USE_INSTANCING
      seed = fract(float(gl_InstanceID)*.618034);
    #endif
    world = (basis * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`

// The same bank of colour extends beyond the model on portrait and ultrawide
// screens. Coordinates are camera-plane metres, so clouds never stretch.
const horizon = /* glsl */ `
  vec3 skyInk(vec2 p, float wet) {
    float bank = smoothstep(-11.,10.,p.y);
    float drift = p.x*.5 + time*.062;
    float wisp = sin(p.y*1.4 + .8*sin(drift) + time*.12);
    vec3 tint = mix(vec3(.026,.014,.077), vec3(.136,.063,.32),bank);
    // Backlight the ruin silhouettes, fading to midnight at the corners.
    float veil = smoothstep(11.,21.,length(p*vec2(1.,.93)));
    float shaft = sin(p.x*.89-p.y*.36+.24*sin(time*.11));
    tint *= (.82+.18*wisp+.13*shaft)*(1.-.68*veil);
    // Light from below picks out the banks behind the aqueducts.
    float rim = p.y - 5. - 1.8*sin(drift*.7) + .4*wisp;
    tint += vec3(.15,.04,.29) * (1.-smoothstep(0.,6.,abs(rim))) * (.7+.3*shaft);
    return tint * mix(vec3(1.),vec3(.46,1.63,1.15),min(1.,wet*.5));
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 plate;
  uniform vec2 spring;
  uniform float roof, rain, opacity, time, powered;
  varying vec3 face, local, world, paint;
  varying float seed;
  varying vec2 blockSize;

  ${horizon}
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y)*q.z);
  }

  void main() {
    vec3 n = normalize(face);
    float key = dot(n, vec3(-.78,.49,-.39));
    vec3 base = paint * plate.x;
    vec3 cut = base * vec3(.115,.095,.24);
    vec3 mid = base * vec3(.49,.52,.77);
    vec3 lit = base * vec3(.95,1.09,1.28);
    vec3 col = mix(mix(cut, mid, step(-.14,key)), lit, step(.43,key));
    // Glancing blue-violet light from the cloud banks.
    float grazing = 1.-abs(dot(n,vec3(0.,.788,.616)));
    col += vec3(.042,.026,.126)*smoothstep(.61,.96,grazing)*step(.02,key);
    col = mix(col, base, plate.z);
    if (powered > .5) col *= .84+.16*sin(time*2.75+seed*6.28);

    vec2 uv = vec2(local.x + .36*local.z, local.z - local.y - .14*local.x);
    float grain = hash(floor(uv*vec2(4.,13.) + seed*47.));
    col *= 1. + plate.y*(.13*(grain-.5)-.16*step(.95,grain));

    if (roof > .5) {
      // Broken moonbeams rake across the terrace. Leave negative space
      // around the central lane and the violet spill under the canopy.
      float u = world.x - .64*world.z;
      float edge = max(abs(world.x)*.078, abs(world.z)*.116);
      float shaft = smoothstep(-6.,-3.,u)*(1.-smoothstep(-1.,5.,u))
        + .47*smoothstep(4.,5.,u)*(1.-smoothstep(6.,11.,u));
      col *= (.56+.27*seed + .45*shaft) * (1.-.53*smoothstep(.65,1.,edge));
      col += vec3(.001,.008,.027)*shaft;
      float under = (1.-smoothstep(-8.,-4.,world.z))*(1.-smoothstep(2.,6.,abs(world.x)));
      col += vec3(.039,.006,.109)*under;
      // Only the two moon-facing lips catch highlights. Chip their edges
      // independently so individual slabs read without a bright grid.
      vec2 lip = local.xz + blockSize*.5;
      float bevel = min(lip.x,lip.y);
      float chip = hash(floor(local.xz*18.)+seed);
      col += vec3(.048,.08,.148)*step(0.,bevel)*step(bevel,.012+.024*chip)
        *step(.37,grain)*(.34+shaft);
      float wet = smoothstep(world.z+9.,world.z+11.,rain*8.6);
      if (wet > 0.) {
        vec2 p = world.xz;
        float ripple = sin(p.y*10.-time*2.6 + sin(p.x*3.+time)*.7 + grain*1.5);
        float reflection = sin(u*.77 + sin(p.y*2.+time*.44)*.4) + ripple*.64;
        float pool = smoothstep(.23,.84,reflection+seed*.45);
        col *= mix(vec3(1.),vec3(.45,.92,1.08),wet);
        col += wet*(vec3(.001,.039,.076)*pool + vec3(.003,.19,.26)*
          step(1.32,reflection)*step(.46,grain)*(.24+.76*shaft));
        // The tall spring bloom casts a broken reflection toward the camera.
        vec2 offset = p - spring;
        float mirror = length(vec2(offset.x + .14*ripple, .55*offset.y - .67));
        float gleam = (1.-smoothstep(.1,1.26,mirror))*smoothstep(2.,2.8,rain);
        col += gleam * (vec3(.006,.125,.068)*(.7+.3*ripple)
          + vec3(.36,.34,.061)*step(.71,ripple)*step(.42,grain));
      }
    }
    if (world.y < -1.) {
      vec2 p = (viewMatrix * vec4(world,1.)).xy;
      float depth = -world.y;
      float fog = smoothstep(2.,15.,depth+.55*sin(p.x*.52+time*.21));
      vec3 air = skyInk(p,rain);
      col = mix(col,air,fog*.82);
      // Silvery ridges separate the low cloud layers from sunken ruins.
      col += vec3(.091,.047,.21)*smoothstep(9.,13.,depth)*(1.-smoothstep(13.,15.,depth));
      col *= 1.-.45*smoothstep(13.,22.,length(p))*fog;
      float veil = max(smoothstep(10.,19.,abs(p.y)),smoothstep(17.,31.,abs(p.x)));
      col = mix(col,air,veil*fog);
    }
    gl_FragColor = vec4(col, opacity);
    #include <colorspace_fragment>
  }
`

export class Press {
  private readonly materials = new Map<Surface | 'parts', ShaderMaterial>()
  readonly rain = { value: 0 }
  readonly spring = { value: new Vector2() }
  readonly time = { value: 0 }
  readonly view = { value: new Vector2() }

  material = (surface: Surface | 'parts') => {
    let mat = this.materials.get(surface)
    if (!mat) {
      const shadow = surface === 'shadow'
      const parts = surface === 'parts'
      mat = new ShaderMaterial({
        name: surface,
        defines: surface === 'wood' || surface === 'rim' || surface === 'brass' ? { LOOM_ARCS: 1 } : {},
        vertexShader,
        fragmentShader,
        side: surface === 'flower' || surface === 'clay' || surface === 'leaf' ? DoubleSide : FrontSide,
        transparent: shadow,
        depthWrite: !shadow,
        forceSinglePass: true,
        uniforms: {
          seal: { value: new Vector3(LOOM.x, 2.9, LOOM.z - 0.08) },
          pigment: { value: new Color(parts ? '#ffffff' : PALETTE[SURFACES[surface]]) },
          plate: { value: new Vector3(...plates[parts ? 'coat' : surface]) },
          powered: { value: surface === 'porcelain' ? 1 : 0 },
          roof: { value: surface === 'tile' ? 1 : 0 },
          rain: this.rain,
          spring: this.spring,
          time: this.time,
          opacity: { value: shadow ? 0.65 : 1 },
        },
      })
      this.materials.set(surface, mat)
    }
    return mat
  }

  // The sky fills even very wide or tall viewports behind World's terraces.
  readonly sky = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthTest: true,
      depthWrite: false,
      uniforms: { rain: this.rain, time: this.time, view: this.view },
      vertexShader: `varying vec2 v;
      void main() { v = uv; gl_Position = vec4(position.xy, .9999, 1.); }`,
      fragmentShader: /* glsl */ `
      varying vec2 v;
      uniform float time, rain;
      uniform vec2 view;
      ${horizon}
      void main() {
        vec2 p = (v-.5)*view;
        vec3 c = skyInk(p,rain);
        float distanceFade = smoothstep(11.,22.,abs(p.y));
        for (int i=0;i<3;i++) {
          float k = float(i);
          float x = p.x*.42 + 4.1*k + time*.055;
          float h = p.y-k*3.6-.86*cos(x)-.54*sin(x*2.2);
          float wave = mod(h,9.);
          c += distanceFade*vec3(.015,.006,.039)*smoothstep(4.,8.,wave)*(1.-smoothstep(8.,9.,wave));
        }
        // Sparse drifting lights beyond the model on tall screens.
        vec2 cell = p*.61 + vec2(-time*.026,time*.012);
        vec2 id = floor(cell);
        vec2 seed = fract(sin(mat2(33.1,19.4,74.3,61.7)*id)*541.7);
        vec2 delta = fract(cell)-(.1+.8*seed);
        float star = max(0.,1.-length(delta*vec2(37.,19.)));
        c += distanceFade * vec3(.41,.36,.84)*star*(.55+.45*sin(time+seed.y*37.));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )

  constructor() {
    this.sky.frustumCulled = false
    this.sky.renderOrder = 100
  }

  dispose() {
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
    this.sky.geometry.dispose()
    this.sky.material.dispose()
  }
}
