import { Color, DoubleSide, FrontSide, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three'
import { PALETTE, SURFACES, type Surface } from '../shared'

export const ink = {
  ...PALETTE,
  black: '#180f29',
  rust: '#a44739',
  ochre: '#d47926',
  peach: '#ffab72',
  white: '#fffef1',
  steam: '#c8fff0',
  blue: '#837da4',
}

// Relative pigment load, engraving strength and self-illumination. The same
// plates print both the room and the moving parts, including tinted instances.
const plates: Record<Surface, [number, number, number]> = {
  tile: [1, 0.65, 0],
  clay: [0.76, 0.8, 0],
  rim: [0.88, 0.25, 0],
  grout: [1.35, 0.3, 0],
  wood: [0.57, 1, 0],
  soil: [1, 0.8, 0],
  leaf: [0.58, 0.35, 0],
  root: [0.72, 0.65, 0],
  brass: [0.87, 0.35, 0.05],
  copper: [1.34, 0.6, 0],
  iron: [1.15, 0.75, 0],
  ink: [0.83, 0.25, 0],
  gutter: [0.78, 0.5, 0],
  water: [1, 0.1, 0.8],
  cloud: [1, 0.32, 0.2],
  storm: [1, 0.9, 0],
  porcelain: [1, 0.22, 0.2],
  flower: [1.22, 0.1, 0.45],
  coat: [1, 0.4, 0.18],
  thread: [1, 0, 1],
  danger: [1, 0.1, 0.92],
  shadow: [1, 0, 1],
}

const vertexShader = /* glsl */ `
  uniform vec3 pigment;
  varying vec3 face, local, world, paint;
  varying float seed;
  varying vec2 blockSize;

  void main() {
    mat4 basis = modelMatrix;
    paint = pigment;
    #ifdef USE_INSTANCING
      basis = modelMatrix * instanceMatrix;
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
      if (size.y < .05) seed = fract(float(gl_InstanceID)*.618034);
    #endif
    world = (basis * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`

// The same bank of colour extends beyond the model on portrait and ultrawide
// screens. Coordinates are camera-plane metres, so clouds never stretch.
const horizon = /* glsl */ `
  vec3 skyInk(vec2 p, float wet) {
    vec3 tint = mix(vec3(.073,.05,.141),vec3(.58,.34,.328),smoothstep(-19.,19.,p.y));
    return tint * mix(vec3(1.),vec3(.53,1.05,1.49),min(1.,wet*.5));
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 plate;
  uniform float roof, rain, opacity, time;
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
    float key = dot(n, vec3(-.73,.63,-.26));
    float light = step(.46, key);
    vec3 base = paint * plate.x;
    vec3 cut = base * vec3(.24,.26,.5) + vec3(.014,.009,.031);
    vec3 mid = base * vec3(.68,.6,.78) + vec3(.009,.006,.023);
    vec3 lit = base * vec3(1.16,1.04,.91) + vec3(.016,.008,.009);
    vec3 col = mix(mix(cut, mid, step(-.22,key)), lit, light);
    col = mix(col, base, plate.z);

    // Short interrupted gouges, anchored to the block even as it turns.
    vec2 uv = vec2(local.x + .38*local.z, local.z - local.y + .36*local.x);
    uv = uv * vec2(2.7, 8.) + seed*41.;
    float grain = hash(floor(uv));
    float mark = step(.69,grain)*step(fract(uv.y),.22)*step(fract(uv.x),.78);
    col *= 1. + plate.y*((grain-.5)*.065 - mark*(.32-.16*light));

    if (roof > .5) {
      // Broad cuts of late sunlight. Keep the middle quiet for the tells.
      float u = world.x - .56*world.z;
      float edge = max(abs(world.x)*.079, abs(world.z)*.116);
      float shade = .29*step(7.6,u) + .26*step(8.3,u) + .1*step(11.3,u)
        + .17*step(u,-10.) + .22*smoothstep(.68,1.06,edge);
      col *= vec3(1.04,1.05,1.) * (1.075-.16*smoothstep(-9.,9.,world.z));
      col = mix(col, cut + vec3(.014,.017,.038), shade);
      // Narrow, windblown slivers of shadow at the hanging rain seam.
      float fringe = world.z + 7.25 + .19*abs(world.x - .8) + .12*sin(world.x*4.+time*.5);
      col *= 1. - .23*step(fringe,0.)*(1.-min(1.,rain*2.));
      // A worn highlight catches the north and west edges of each paver.
      vec2 bevel = local.xz + blockSize*.5;
      float worn = min(bevel.x,bevel.y);
      col += vec3(.119,.071,.039)*step(0.,worn)*step(worn,.019)*step(.42,grain);
      col *= (.91 + .16*seed);
      float wet = smoothstep(world.z+9.,world.z+11.,rain*10.);
      col = mix(col, col*vec3(.19,1.05,1.57) + vec3(.016,.079,.105),wet);
      if (wet > 0.) {
        // Broken, slowly travelling reflections in the wet clay.
        float pool = sin(u*1.2+time*.75+grain*.72)+cos(world.z*7.-time*.55+seed*4.2);
        col += vec3(.045,.115,.122)*wet*(.48*step(1.55,pool)+.52*step(1.89,pool));
      }
    }
    // Recede below the eaves into violet mist.
    float mist = smoothstep(2.8,12.,-world.y);
    vec3 air = mix(vec3(.41,.246,.318),vec3(.055,.042,.133),smoothstep(-22.,3.,world.z));
    air *= mix(vec3(1.),vec3(.53,1.05,1.49),min(1.,rain*.5));
    col = mix(col,air,mist*.49);
    // Sun picks out the crowns of distant cloud banks.
    col += vec3(.19,.105,.055)*smoothstep(11.,13.,-world.y)*smoothstep(-15.,-12.6,world.y)
      * (1.-.65*min(1.,rain));
    if (world.y < -8.) {
      vec2 p = (viewMatrix * vec4(world,1.)).xy;
      float veil = max(smoothstep(10.,19.,abs(p.y)),smoothstep(17.,31.,abs(p.x)));
      col = mix(col,skyInk(p,rain),veil*smoothstep(8.,11.,-world.y));
    }
    gl_FragColor = vec4(col, opacity);
    #include <colorspace_fragment>
  }
`

export class Press {
  private readonly materials = new Map<Surface | 'parts', ShaderMaterial>()
  readonly rain = { value: 0 }
  readonly time = { value: 0 }
  readonly view = { value: new Vector2() }

  material = (surface: Surface | 'parts') => {
    let mat = this.materials.get(surface)
    if (!mat) {
      const shadow = surface === 'shadow'
      const parts = surface === 'parts'
      mat = new ShaderMaterial({
        name: surface,
        vertexShader,
        fragmentShader,
        side: surface === 'flower' || surface === 'clay' ? DoubleSide : FrontSide,
        transparent: shadow,
        depthWrite: !shadow,
        forceSinglePass: true,
        uniforms: {
          pigment: { value: new Color(parts ? '#ffffff' : PALETTE[SURFACES[surface]]) },
          plate: { value: new Vector3(...plates[parts ? 'coat' : surface]) },
          roof: { value: surface === 'tile' ? 1 : 0 },
          rain: this.rain,
          time: this.time,
          opacity: { value: shadow ? 0.48 : 1 },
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
        float distanceFade = smoothstep(19.,28.,abs(p.y));
        for (int i=0;i<3;i++) {
          float k = float(i);
          float x = p.x*.42 + 4.1*k + time*.055;
          float h = p.y-k*3.6-.56*cos(x)-.34*sin(x*2.2);
          c += distanceFade*vec3(.035,.022,.018)*step(3.,mod(h,9.));
        }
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
