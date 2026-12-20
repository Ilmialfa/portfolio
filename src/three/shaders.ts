import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(-0.55, 0.58, -0.6).normalize();

/**
 * Golden-hour coastal sky dome with warm horizon glow, zenith turquoise-blue,
 * sun halo disc, and soft procedural wispy clouds.
 */
export function createSkyDome(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.2, 1.0);
        vec3 zenith = vec3(0.08, 0.42, 0.72);
        vec3 midSky = vec3(0.26, 0.68, 0.88);
        vec3 horizon = vec3(0.98, 0.84, 0.67);
        vec3 deepBelow = vec3(0.02, 0.16, 0.28);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, max(h, 0.0)));
        col = mix(col, zenith, smoothstep(0.25, 0.85, max(h, 0.0)));
        if (dir.y < 0.0) {
          col = mix(horizon * 0.7, deepBelow, smoothstep(0.0, -0.18, dir.y));
        }

        // Sun glow & crisp solar disk
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.76, 0.45) * pow(sunAmt, 10.0) * 0.42;
        col += vec3(1.0, 0.96, 0.84) * smoothstep(0.9965, 0.9992, sunAmt) * 1.4;

        // Soft drifting coastal clouds above horizon
        if (dir.y > 0.03) {
          vec2 cuv = dir.xz / (dir.y + 0.18) * 1.55 + vec2(uTime * 0.008, uTime * 0.003);
          float c1 = noise(cuv);
          float c2 = noise(cuv * 2.1 + 3.7);
          float cloud = smoothstep(0.56, 0.82, c1 * 0.65 + c2 * 0.35);
          float fade = smoothstep(0.03, 0.18, dir.y) * smoothstep(0.92, 0.35, dir.y);
          vec3 cloudCol = mix(vec3(1.0, 0.95, 0.9), vec3(1.0, 0.85, 0.68), pow(sunAmt, 3.0));
          col = mix(col, cloudCol, cloud * fade * 0.58);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Dual-sided animated ocean surface:
 * - Above water: sparkling golden-hour turquoise waves with Fresnel sky reflections & pilings foam.
 * - Below water: shimmering Snell's window looking up toward the golden sky & pier silhouette!
 */
export function createOceanSurfaceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uCameraPos: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.x * 0.18 + uTime * 1.25) * cos(wp.z * 0.14 + uTime * 0.95) * 0.24;
        float w2 = sin((wp.x * 0.34 - wp.z * 0.28) + uTime * 1.85) * 0.11;
        float w3 = cos(wp.x * 0.62 + wp.z * 0.52 - uTime * 2.15) * 0.045;
        float h = w1 + w2 + w3;
        wp.y += h;
        vWaveHeight = h;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uCameraPos;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      float waveRipple(vec2 p, float t) {
        return sin(p.x * 0.7 + t * 1.8) * cos(p.y * 0.65 - t * 1.4) * 0.5
             + sin(p.x * 1.6 - p.y * 1.3 + t * 2.5) * 0.25
             + cos(p.x * 3.1 + p.y * 2.7 - t * 3.2) * 0.12;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float e = 0.25;
        float h0 = waveRipple(p, uTime);
        float hx = waveRipple(p + vec2(e, 0.0), uTime);
        float hz = waveRipple(p + vec2(0.0, e), uTime);
        vec3 n = normalize(vec3((h0 - hx) * 0.95, 1.0, (h0 - hz) * 0.95));

        vec3 toCam = uCameraPos - vWorldPos;
        float dist = length(toCam);
        vec3 viewDir = toCam / max(dist, 0.001);
        bool underwater = uCameraPos.y < 0.0;

        float crest = smoothstep(0.14, 0.34, vWaveHeight + h0 * 0.12);

        if (!underwater) {
          float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);
          vec3 deepCol = vec3(0.02, 0.34, 0.52);
          vec3 shallowCol = vec3(0.08, 0.67, 0.74);
          vec3 skyRefl = mix(vec3(0.45, 0.80, 0.95), vec3(1.0, 0.85, 0.68), pow(max(dot(reflect(-viewDir, n), normalize(uSunDir)), 0.0), 4.0));
          float lagoonMask = smoothstep(42.0, 4.0, length(p));
          vec3 waterCol = mix(deepCol, shallowCol, lagoonMask * 0.68 + crest * 0.22);
          vec3 col = mix(waterCol, skyRefl, clamp(fresnel * 0.85 + 0.12, 0.0, 0.9));

          // Sun glitter path across the ocean ripples
          vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
          float spec = pow(max(dot(n, halfVec), 0.0), 96.0);
          col += vec3(1.0, 0.95, 0.82) * spec * 1.45;

          // Animated shoreline foam near lighthouse island (23, 2) + pier pilings
          float islandDist = length(p - vec2(23.0, 2.0));
          float foamRing = smoothstep(10.0, 6.4, islandDist) * smoothstep(3.8, 6.0, islandDist);
          float foamNoise = smoothstep(0.08, 0.58, sin(islandDist * 3.8 - uTime * 2.3) * 0.5 + 0.5 + h0 * 0.34);
          float pierFoam = 0.0;
          for (int i = 0; i < 5; i++) {
            float px = -1.6 + float(i) * 4.0;
            float d1 = length(p - vec2(px, -2.05));
            float d2 = length(p - vec2(px, 2.05));
            float ring1 = smoothstep(0.92, 0.34, d1) * smoothstep(0.18, 0.34, d1);
            float ring2 = smoothstep(0.92, 0.34, d2) * smoothstep(0.18, 0.34, d2);
            float ripple = 0.65 + 0.35 * sin(uTime * 2.6 + float(i) * 1.1 - min(d1, d2) * 5.0);
            pierFoam = max(pierFoam, (ring1 + ring2) * ripple);
          }
          float totalFoam = clamp(foamRing * foamNoise * 0.72 + pierFoam * 0.46 + crest * 0.18, 0.0, 0.85);
          col = mix(col, vec3(0.94, 0.99, 1.0), totalFoam);

          // Distance horizon blend
          float fogAmt = smoothstep(75.0, 210.0, dist);
          col = mix(col, vec3(0.84, 0.85, 0.79), fogAmt * 0.65);

          float alpha = mix(0.92, 0.99, clamp(fresnel + fogAmt, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        } else {
          // Looking UP from underwater -> Snell's Window!
          vec3 downN = -n;
          float cosTheta = max(dot(viewDir, downN), 0.0);
          float snell = smoothstep(0.42, 0.84, cosTheta);
          vec3 darkMirror = vec3(0.02, 0.25, 0.39);
          vec3 skyTransmit = mix(vec3(0.32, 0.86, 0.96), vec3(1.0, 0.95, 0.82), pow(max(dot(normalize(-toCam), normalize(uSunDir)), 0.0), 6.0));
          vec3 col = mix(darkMirror, skyTransmit, snell);
          col += vec3(0.75, 0.98, 1.0) * smoothstep(0.32, 0.7, h0) * 0.24;

          float distFade = smoothstep(14.0, 96.0, dist);
          col = mix(col, vec3(0.024, 0.30, 0.42), distFade * 0.92);
          float alpha = mix(0.92, 0.56, snell) * (1.0 - distFade * 0.22);
          gl_FragColor = vec4(col, alpha);
        }
      }
    `,
  });
}

/**
 * Custom seabed terrain shader with sandy ripples, coral rock cliff coloring,
 * animated dual-layer Voronoi-style underwater caustics, and depth-based indigo abyss blend.
 */
export function createSeabedMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uFogColor: { value: new THREE.Color('#064e6c') },
      uFogNear: { value: 18 },
      uFogFar: { value: 112 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vDist;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mv = viewMatrix * wp;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;

      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vDist;

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float voronoiCaustic(vec2 uv, float t) {
        // Organic water-warped coordinates break up rigid polygon honeycomb lines into real dappled ocean webs!
        vec2 warp = vec2(
          sin(uv.y * 1.35 + t * 0.42) * 0.26 + cos(uv.x * 0.85 - t * 0.28) * 0.16,
          cos(uv.x * 1.25 - t * 0.36) * 0.26 + sin(uv.y * 0.92 + t * 0.32) * 0.16
        );
        vec2 p = uv + warp;
        vec2 n = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.44 * sin(t * 0.95 + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) {
              d2 = d;
            }
          }
        }
        float edge = clamp(sqrt(d2) - sqrt(d1), 0.0, 1.0);
        // Fine soft sunlit filaments rather than thick bright bathroom-tile hexagons!
        return pow(1.0 - smoothstep(0.0, 0.34, edge), 2.8);
      }

      void main() {
        vec3 n = normalize(vNormalW);
        float y = vWorldPos.y;
        float slope = 1.0 - clamp(n.y, 0.0, 1.0);

        // Warm tropical reef sand & sunlit teal mid-depth gradients
        vec3 shallowSand = vec3(0.84, 0.77, 0.58);
        vec3 midSand = vec3(0.38, 0.56, 0.52);
        vec3 deepSilt = vec3(0.05, 0.13, 0.25);
        vec3 rockCol = vec3(0.22, 0.31, 0.34);
        vec3 coastalGrass = vec3(0.20, 0.45, 0.22);

        // Layered sand ripples + fine sediment grain
        float rA = sin(vWorldPos.x * 0.92 + vWorldPos.z * 0.38 + sin(vWorldPos.z * 0.22) * 1.9);
        float rB = sin(vWorldPos.x * 2.1 - vWorldPos.z * 0.95) * 0.35;
        float ripple = (rA + rB) * 0.045;

        vec3 baseCol = mix(midSand, shallowSand, smoothstep(-14.5, -2.5, y));
        baseCol = mix(deepSilt, baseCol, smoothstep(-35.0, -14.0, y));
        baseCol += ripple;

        // Subtle biome sand tinting for visual identity across zones
        float kelpMask = smoothstep(32.0, 8.0, length(vWorldPos.xz - vec2(-50.0, 22.0)));
        baseCol = mix(baseCol, vec3(0.16, 0.38, 0.30), kelpMask * 0.45);
        float eduMask = smoothstep(28.0, 8.0, length(vWorldPos.xz - vec2(48.0, 26.0)));
        baseCol = mix(baseCol, vec3(0.34, 0.36, 0.48), eduMask * 0.38);
        float achMask = smoothstep(28.0, 8.0, length(vWorldPos.xz - vec2(44.0, -30.0)));
        baseCol = mix(baseCol, vec3(0.32, 0.44, 0.48), achMask * 0.35);

        // Steep underwater cliffs become dark layered reef rock
        baseCol = mix(baseCol, rockCol, smoothstep(0.18, 0.50, slope));

        // Above-water islands get warm beach sand + coastal rock + grassy tops
        if (y > -0.8) {
          vec3 drySand = vec3(0.88, 0.78, 0.56);
          baseCol = mix(baseCol, drySand, smoothstep(-0.8, 1.1, y));
          vec3 grassMix = mix(coastalGrass, vec3(0.34, 0.36, 0.33), smoothstep(0.28, 0.62, slope));
          baseCol = mix(baseCol, grassMix, smoothstep(1.6, 3.8, y));
        }

        // Diffuse sunlight + subtle ripple shadow relief
        float ndl = max(dot(n, normalize(uSunDir)), 0.0);
        vec3 lit = baseCol * (0.42 + ndl * 0.66);

        // Soft organic warped sunlit caustics (no rigid polygonal tile grid!)
        if (y < 0.1) {
          float depthFade = smoothstep(-32.0, -4.5, y) * smoothstep(0.0, -1.2, y);
          float c1 = voronoiCaustic(vWorldPos.xz * 0.28 + vec2(uTime * 0.05, -uTime * 0.04), uTime);
          float dapple = 0.58 + 0.42 * sin(vWorldPos.x * 0.22 + uTime * 0.5) * cos(vWorldPos.z * 0.19 - uTime * 0.42);
          float cFacing = smoothstep(0.42, 0.96, n.y);
          float distSoft = 1.0 - smoothstep(32.0, 92.0, vDist) * 0.72;
          vec3 causticCol = mix(vec3(0.35, 0.90, 0.98), vec3(0.95, 0.99, 0.88), c1);
          lit += causticCol * c1 * dapple * depthFade * cFacing * distSoft * 0.34;

          // Subtle turquoise water color absorption with depth
          float absorb = smoothstep(-2.0, -34.0, y);
          lit = mix(lit, vec3(0.025, 0.14, 0.28), absorb * 0.48);

          // Bioluminescent subtle cyan vein glow inside the Abyssal Trench (0, -78)
          float trenchDist = length(vWorldPos.xz - vec2(0.0, -78.0));
          float vein = smoothstep(0.84, 0.98, sin(vWorldPos.x * 0.42) * cos(vWorldPos.z * 0.42 + uTime * 0.55));
          lit += vec3(0.06, 0.88, 0.96) * smoothstep(28.0, 6.0, trenchDist) * vein * 0.58;
        }

        // Apply scene fog smoothly
        float fogFactor = smoothstep(uFogNear, uFogFar, vDist);
        if (y > 0.2) {
          fogFactor *= 0.22;
        }
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Soft additive god-ray sunbeam shafts slicing diagonally from the surface.
 */
export function createGodRayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#67e8f9') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float verticalFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float edgeFade = pow(sin(vUv.x * 3.14159265), 1.6);
        float streaks = 0.55 + 0.45 * sin(vUv.x * 16.0 + uTime * 0.55) * cos(vUv.x * 7.0 - uTime * 0.35);
        float alpha = verticalFade * edgeFade * streaks * 0.26;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Lightweight swaying vertex shader material for instanced kelp ribbons & seagrass.
 */
export function createSwayPlantMaterial(baseColor: string, tipColor: string, swayAmp = 0.55): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uTipColor: { value: new THREE.Color(tipColor) },
      uSwayAmp: { value: swayAmp },
      uFogColor: { value: new THREE.Color('#064e6c') },
      uFogNear: { value: 18 },
      uFogFar: { value: 112 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSwayAmp;
      varying float vHeight;
      varying float vDist;
      void main() {
        vHeight = clamp(uv.y, 0.0, 1.0);
        vec3 pos = position;
        float phase = 0.0;
        #ifdef USE_INSTANCING
          phase = instanceMatrix[3][0] * 0.25 + instanceMatrix[3][2] * 0.21;
        #endif
        float bend = vHeight * vHeight * uSwayAmp;
        pos.x += sin(uTime * 1.15 + phase + pos.y * 0.45) * bend;
        pos.z += cos(uTime * 0.88 + phase * 1.3 + pos.y * 0.35) * bend * 0.65;

        #ifdef USE_INSTANCING
          vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 mv = viewMatrix * modelMatrix * vec4(pos, 1.0);
        #endif
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying float vHeight;
      varying float vDist;
      void main() {
        vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.0, 0.92, vHeight));
        float f = smoothstep(uFogNear, uFogFar, vDist);
        gl_FragColor = vec4(mix(col, uFogColor, clamp(f, 0.0, 1.0)), 1.0);
      }
    `,
  });
}

/**
 * Alpha-tested swaying lacy sea-fan (gorgonian) coral shader with warm instanced tinting.
 */
export function createSwayFanMaterial(alphaMap: THREE.Texture, swayAmp = 0.22): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: alphaMap },
      uSwayAmp: { value: swayAmp },
      uFogColor: { value: new THREE.Color('#064e6c') },
      uFogNear: { value: 18 },
      uFogFar: { value: 112 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSwayAmp;
      varying vec2 vUv;
      varying float vDist;
      varying vec3 vColor;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(1.0, 0.5, 0.58);
        #endif
        vec3 pos = position;
        float phase = 0.0;
        #ifdef USE_INSTANCING
          phase = instanceMatrix[3][0] * 0.28 + instanceMatrix[3][2] * 0.22;
        #endif
        float bend = uv.y * uv.y * uSwayAmp;
        pos.z += sin(uTime * 1.4 + phase) * bend;
        pos.x += cos(uTime * 1.05 + phase) * bend * 0.35;
        #ifdef USE_INSTANCING
          vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 mv = viewMatrix * modelMatrix * vec4(pos, 1.0);
        #endif
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec2 vUv;
      varying float vDist;
      varying vec3 vColor;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.32) discard;
        vec3 col = tex.rgb * vColor * mix(0.75, 1.18, vUv.y);
        float f = smoothstep(uFogNear, uFogFar, vDist);
        gl_FragColor = vec4(mix(col, uFogColor, clamp(f, 0.0, 1.0)), tex.a);
      }
    `,
  });
}
