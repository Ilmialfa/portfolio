import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(-0.56, 0.44, -0.7).normalize();

/**
 * Stylized Bruno Simon-inspired sky dome with dynamic weather presets:
 * sunny golden coast, overcast slate clouds, misty fog, sunset golden hour,
 * thunderstorm with lightning flashes, and starry moonlit bioluminescent night!
 */
export function createSkyDome(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uSunColor: { value: new THREE.Color('#ffda9e') },
      uZenithCol: { value: new THREE.Color('#173d8f') },
      uMidSkyCol: { value: new THREE.Color('#4785c7') },
      uHorizonCol: { value: new THREE.Color('#ffbd8a') },
      uCloudColor: { value: new THREE.Color('#fae6db') },
      uCloudCover: { value: 0.42 },
      uCloudSpeed: { value: 0.01 },
      uStorm: { value: 0 },
      uNight: { value: 0 },
      uLightning: { value: 0 },
      uUnderwater: { value: 0 },
      uWaterFog: { value: new THREE.Color('#0c5e7c') },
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
      uniform vec3 uSunColor;
      uniform vec3 uZenithCol;
      uniform vec3 uMidSkyCol;
      uniform vec3 uHorizonCol;
      uniform vec3 uCloudColor;
      uniform float uCloudCover;
      uniform float uCloudSpeed;
      uniform float uStorm;
      uniform float uNight;
      uniform float uLightning;
      uniform float uUnderwater;
      uniform vec3 uWaterFog;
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

      float safePow(float x, float e) {
        return x > 0.0001 ? pow(x, e) : 0.0;
      }

      vec3 safeNormalize(vec3 v) {
        float l = length(v);
        return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      void main() {
        vec3 dir = safeNormalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        vec3 zenith = mix(uZenithCol, vec3(0.03, 0.07, 0.16), uStorm * 0.72);
        vec3 midSky = mix(uMidSkyCol, vec3(0.07, 0.14, 0.25), uStorm * 0.75);
        vec3 horizon = mix(uHorizonCol, vec3(0.13, 0.23, 0.34), uStorm * 0.72);
        vec3 deepBelow = mix(vec3(0.03, 0.14, 0.26), vec3(0.01, 0.04, 0.10), uNight);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, max(h, 0.0)));
        col = mix(col, zenith, smoothstep(0.22, 0.85, max(h, 0.0)));
        if (dir.y < 0.0) {
          col = mix(horizon * 0.36, deepBelow, smoothstep(0.0, -0.14, dir.y));
        }

        // Stars & crisp glowing moon during CLEAR night (fade cleanly behind clouds/storm — soft dots, zero square blocks!)
        float starClear = (1.0 - smoothstep(0.35, 0.85, uCloudCover)) * (1.0 - uStorm);
        if (uNight > 0.05 && starClear > 0.02 && dir.y > 0.02) {
          vec2 sGrid = dir.xz / (dir.y + 0.35) * 115.0;
          vec2 suv = floor(sGrid);
          vec2 sf = fract(sGrid) - 0.5;
          float sHash = hash(suv);
          if (sHash > 0.990) {
            float dStar = length(sf - (vec2(fract(sHash * 13.7), fract(sHash * 29.3)) - 0.5) * 0.45);
            float dotStar = smoothstep(0.24, 0.04, dStar);
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + sHash * 900.0);
            float starAlpha = smoothstep(0.02, 0.22, dir.y) * twinkle * uNight * starClear * dotStar;
            col += mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.78), fract(sHash * 17.0)) * starAlpha * 1.25;
          }
          // Soft aurora ribbon shimmer at night!
          float aur = sin(dir.x * 5.0 + uTime * 0.35) * cos(dir.z * 4.0 - uTime * 0.25) * 0.5 + 0.5;
          float aurBand = smoothstep(0.18, 0.42, dir.y) * smoothstep(0.78, 0.42, dir.y) * safePow(aur, 3.0);
          col += mix(vec3(0.08, 0.85, 0.72), vec3(0.45, 0.42, 0.98), aur) * aurBand * uNight * starClear * 0.22;
        }

        // Solar / Lunar glow & crisp disc (completely obscured under dense overcast/storm!)
        float sunAmt = max(dot(dir, safeNormalize(uSunDir)), 0.0);
        float discFade = (1.0 - smoothstep(0.2, 0.85, uStorm)) * (1.0 - smoothstep(0.55, 0.90, uCloudCover));
        col += uSunColor * safePow(sunAmt, mix(8.5, 16.0, uNight)) * mix(0.42, 0.24, uNight) * discFade;
        col += mix(vec3(1.0, 0.94, 0.82), vec3(0.86, 0.94, 1.0), uNight) * smoothstep(0.9968, 0.9992, sunAmt) * mix(1.1, 0.95, uNight) * discFade;

        // Stylized soft layered clouds responding to weather cloud cover & wind speed
        if (dir.y > 0.02) {
          vec2 cuv = dir.xz / (dir.y + 0.19) * 1.45 + vec2(uTime * uCloudSpeed, uTime * uCloudSpeed * 0.45);
          float c1 = noise(cuv);
          float c2 = noise(cuv * 2.25 + 3.7);
          float c3 = noise(cuv * 4.3 - 1.4);
          float nVal = c1 * 0.58 + c2 * 0.30 + c3 * 0.12;
          float lo = mix(0.72, 0.26, clamp(uCloudCover, 0.0, 1.0));
          float hi = mix(0.94, 0.62, clamp(uCloudCover, 0.0, 1.0));
          float cloud = smoothstep(lo, hi, nVal);
          float fade = smoothstep(0.02, 0.16, dir.y) * smoothstep(0.96, 0.34, dir.y);
          vec3 litCloud = mix(uCloudColor, uSunColor * 1.05, safePow(sunAmt, 2.6) * (1.0 - uStorm * 0.8) * 0.55);
          vec3 stormCloud = vec3(0.20, 0.27, 0.37);
          vec3 finalCloud = mix(litCloud, stormCloud, uStorm * 0.65);
          finalCloud += vec3(0.78, 0.88, 1.0) * uLightning * 0.9 * (0.4 + 0.6 * c2);
          col = mix(col, finalCloud, cloud * fade * mix(0.32, 0.9, uCloudCover));
        }

        // Dramatic sky-wide lightning sheet illumination
        col += vec3(0.68, 0.82, 1.0) * uLightning * 0.48 * smoothstep(-0.08, 0.55, dir.y);

        col = mix(col, uWaterFog, uUnderwater);
        gl_FragColor = vec4(clamp(col, 0.0, 8.0), 1.0);
      }
    `,
  });
}

/**
 * Dual-sided animated ocean surface synchronized with JS `waveHeightAt(x, z, time, weather)`!
 * Features:
 * - Weather-coupled wave height, wind direction, choppiness & whitecap foam
 * - Expanding procedural raindrop ripples during drizzle/rain/thunderstorm!
 * - Lightning specular glare & moonpath shimmer at night
 * - Animated beach swash waves washing further up the sand during storms
 * - Smooth Snell's window looking up from underwater (no harsh white horizon stripe!)
 */
export function createOceanSurfaceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWavePhase: { value: 0 },
      uWaveAmp: { value: 1.0 },
      uChop: { value: 0.0 },
      uWindDir: { value: new THREE.Vector2(0.82, 0.57) },
      uFoamBoost: { value: 0.0 },
      uRain: { value: 0.0 },
      uNight: { value: 0.0 },
      uCloudCover: { value: 0.42 },
      uLightning: { value: 0.0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uSunColor: { value: new THREE.Color('#ffda9e') },
      uSkyReflCol: { value: new THREE.Color('#528ee0') },
      uShallowCol: { value: new THREE.Color('#14adc7') },
      uDeepCol: { value: new THREE.Color('#0a3885') },
      uCameraPos: { value: new THREE.Vector3() },
      uCamUnderwater: { value: 0.0 },
      uFogColor: { value: new THREE.Color('#0c5e7c') },
      uFogNear: { value: 26 },
      uFogFar: { value: 158 },
    },
    vertexShader: /* glsl */ `
      uniform float uWavePhase;
      uniform float uWaveAmp;
      uniform float uChop;
      uniform vec2 uWindDir;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float p = uWavePhase;
        float windProj = dot(wp.xz, uWindDir);
        float crossProj = -wp.x * uWindDir.y + wp.z * uWindDir.x;

        float w1 = sin(wp.x * 0.11 + p * 1.15) * cos(wp.z * 0.095 + p * 0.92) * 0.30 * uWaveAmp;
        float w2 = sin(windProj * 0.16 - p * 1.65 + crossProj * 0.06) * (0.14 + uChop * 0.16) * uWaveAmp;
        float w3 = cos(wp.x * 0.24 + wp.z * 0.21 - p * 1.95) * (0.04 + uChop * 0.06) * uWaveAmp;
        float r = length(wp.xz);
        float stormBoost = r > 195.0 ? min(0.95, ((r - 195.0) / 48.0) * 0.85) : 0.0;
        float ang = atan(wp.z, wp.x);
        float stormWave = stormBoost > 0.0 ? sin(r * 0.14 - p * 3.0 + ang * 3.0) * stormBoost : 0.0;
        float raw = w1 + w2 + w3;
        float crestSharpen = (uChop > 0.01 && raw > 0.0001) ? pow(raw, 1.4) * uChop * 0.04 : 0.0;
        float h = raw + crestSharpen + stormWave;
        wp.y += h;
        vWaveHeight = h;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWavePhase;
      uniform float uWaveAmp;
      uniform float uChop;
      uniform vec2 uWindDir;
      uniform float uFoamBoost;
      uniform float uRain;
      uniform float uNight;
      uniform float uCloudCover;
      uniform float uLightning;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyReflCol;
      uniform vec3 uShallowCol;
      uniform vec3 uDeepCol;
      uniform vec3 uCameraPos;
      uniform float uCamUnderwater;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec3 vWorldPos;
      varying float vWaveHeight;

      float waveRipple(vec2 p, float t) {
        float scale = 1.0 + uChop * 0.72;
        return (sin(p.x * 0.55 + t * 1.7) * cos(p.y * 0.5 - t * 1.35) * 0.5
              + sin(p.x * 1.4 - p.y * 1.1 + t * 2.3) * 0.26
              + cos(p.x * 2.7 + p.y * 2.2 - t * 2.9) * 0.14) * scale;
      }

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Fine, realistic expanding raindrop rings (delicate concentric ripples, NOT thick chalky donuts!)
      float rainRipples(vec2 p, float t) {
        vec2 g = p * 1.65;
        vec2 cell = floor(g);
        vec2 f = fract(g) - 0.5;
        float rSum = 0.0;
        for (int ox = -1; ox <= 1; ox++) {
          for (int oy = -1; oy <= 1; oy++) {
            vec2 id = cell + vec2(float(ox), float(oy));
            float h = hash21(id);
            vec2 off = (vec2(h, fract(h * 17.3)) - 0.5) * 0.72 + vec2(float(ox), float(oy));
            float phase = fract(t * (1.35 + h * 0.95) + h * 7.13);
            float d = length(f - off);
            float ring = smoothstep(0.032, 0.0, abs(d - phase * 0.36));
            rSum += ring * (1.0 - phase) * (1.0 - phase) * 0.72;
          }
        }
        return clamp(rSum, 0.0, 1.0);
      }

      float safePow(float x, float e) {
        return x > 0.0001 ? pow(x, e) : 0.0;
      }

      vec3 safeNormalize(vec3 v) {
        float l = length(v);
        return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float r = length(p);
        float e = 0.28;
        float h0 = waveRipple(p, uWavePhase);
        float hx = waveRipple(p + vec2(e, 0.0), uWavePhase);
        float hz = waveRipple(p + vec2(0.0, e), uWavePhase);
        float rainDistFade = smoothstep(68.0, 8.0, length(p - uCameraPos.xz));
        float rr = uRain > 0.02 ? rainRipples(p, uTime) * uRain * rainDistFade : 0.0;
        vec3 n = safeNormalize(vec3((h0 - hx) * 0.9 + rr * 0.12, 1.0, (h0 - hz) * 0.9 + rr * 0.12));

        vec3 toCam = uCameraPos - vWorldPos;
        float dist = length(toCam);
        vec3 viewDir = dist > 0.001 ? toCam / dist : vec3(0.0, 1.0, 0.0);
        bool underwater = uCamUnderwater > 0.5;

        // Normalize wave height by wave amplitude so storm whitecaps hug only the crisp upper crests (no white snow slabs!)
        float normWaveH = vWaveHeight / max(uWaveAmp, 0.65);
        float crestThresh = mix(0.42, 0.28, clamp(uFoamBoost, 0.0, 1.0));
        float crest = smoothstep(crestThresh, crestThresh + 0.34, normWaveH + h0 * (0.14 + uChop * 0.08));

        if (!underwater) {
          float fresnel = safePow(clamp(1.0 - max(dot(viewDir, n), 0.0), 0.0, 1.0), 3.1);
          float lagoonMask = smoothstep(145.0, 26.0, r);
          float stormMask = smoothstep(188.0, 234.0, r);

          vec3 stormCol = vec3(0.03, 0.09, 0.20);
          vec3 skyRefl = mix(
            uSkyReflCol,
            uSunColor,
            safePow(max(dot(reflect(-viewDir, n), safeNormalize(uSunDir)), 0.0), 3.8) * (1.0 - uCloudCover * 0.7)
          );
          vec3 waterCol = mix(uDeepCol, uShallowCol, lagoonMask * 0.72 + crest * 0.18);
          waterCol = mix(waterCol, stormCol, stormMask * 0.82);
          vec3 col = mix(waterCol, skyRefl, clamp(fresnel * 0.78 + 0.1, 0.0, 0.86));

          // Sun / Moon glitter path
          vec3 halfVec = safeNormalize(safeNormalize(uSunDir) + viewDir);
          float spec = safePow(max(dot(n, halfVec), 0.0), mix(84.0, 52.0, uNight));
          col += uSunColor * spec * mix(1.15, 0.85, uNight) * (1.0 - stormMask * 0.8) * (1.0 - uCloudCover * 0.72);
          // Lightning subtle wet-specular sheen across choppy waves (preserves dark moody storm sea!)
          col += vec3(0.62, 0.78, 0.96) * uLightning * (0.09 + crest * 0.16);

          // Animated shoreline contour foam around sandy beach island (38, 12) + swash lines amplified by wave height!
          vec2 beachDiff = (p - vec2(38.0, 12.0)) / vec2(22.0, 25.0);
          float beachEll = length(beachDiff);
          float swashReach = 1.32 + uWaveAmp * 0.14;
          float swashWave = sin(beachEll * 18.0 - uWavePhase * 2.8 + h0 * 2.0) * 0.5 + 0.5;
          float shoreLine = smoothstep(swashReach, 0.94, beachEll) * smoothstep(0.66, 0.92, beachEll);
          float shoreGlow = smoothstep(1.08, 0.96, beachEll) * smoothstep(0.86, 0.96, beachEll);
          float beachFoam = shoreLine * smoothstep(0.42, 0.84, swashWave) * (0.65 + uFoamBoost * 0.25) + shoreGlow * 0.85;

          // Pier pilings subtle foam rings
          float pierFoam = 0.0;
          for (int i = 0; i < 6; i++) {
            float px = -1.6 + float(i) * 4.4;
            float d1 = length(p - vec2(px, -2.05));
            float d2 = length(p - vec2(px, 2.05));
            float ring1 = smoothstep(0.95, 0.34, d1) * smoothstep(0.18, 0.34, d1);
            float ring2 = smoothstep(0.95, 0.34, d2) * smoothstep(0.18, 0.34, d2);
            pierFoam = max(pierFoam, (ring1 + ring2) * (0.65 + 0.35 * sin(uWavePhase * 2.6 + float(i))));
          }

          // Bioluminescent crest sparkles at night!
          float nightBio = uNight * smoothstep(0.2, 0.75, crest + beachFoam * 0.4);
          col += vec3(0.08, 0.92, 0.98) * nightBio * 0.58;

          // Outer swirling storm maelstrom foam spiral!
          float ang = atan(p.y, p.x);
          float spiral = sin(ang * 7.0 + r * 0.24 - uWavePhase * 3.6) * 0.5 + 0.5;
          float vortexFoam = stormMask * smoothstep(0.48, 0.92, spiral) * 0.72;

          float whitecap = crest * (0.10 + uFoamBoost * 0.38);
          float totalFoam = clamp(beachFoam + pierFoam * 0.5 + whitecap + vortexFoam + rr * 0.14, 0.0, 0.86);
          vec3 foamBase = mix(vec3(0.58, 0.86, 0.96), vec3(0.84, 0.91, 0.96), clamp(shoreGlow + vortexFoam + uLightning * 0.32, 0.0, 1.0));
          foamBase = mix(foamBase, vec3(0.32, 0.46, 0.60), max(uNight * 0.50, uFoamBoost * 0.48));
          col = mix(col, foamBase, totalFoam);

          // Fog / horizon blend matching current weather!
          float fogAmt = smoothstep(uFogNear * 0.85, uFogFar * 1.15, dist);
          vec3 hCol = mix(uFogColor, vec3(0.10, 0.18, 0.28), stormMask * 0.65);
          col = mix(col, hCol, clamp(fogAmt * 0.88, 0.0, 0.96));

          float alpha = mix(0.88, 0.99, clamp(fresnel + stormMask * 0.4 + fogAmt, 0.0, 1.0));
          gl_FragColor = vec4(clamp(col, 0.0, 8.0), alpha);
        } else {
          // Looking UP from underwater -> smooth organic Snell's Window blended seamlessly into water fog!
          // Fixes the harsh bright white/blue horizontal band near the horizon!
          vec3 downN = -n;
          float cosTheta = max(dot(viewDir, downN), 0.0);
          float snell = smoothstep(0.42, 0.86, cosTheta);
          vec3 darkMirror = uFogColor * mix(0.84, 0.96, uCloudCover);
          vec3 skyBase = mix(vec3(0.18, 0.62, 0.78), vec3(0.08, 0.20, 0.34), max(uCloudCover * 0.75, uNight * 0.85));
          vec3 sunGlow = uSunColor * safePow(max(dot(safeNormalize(-toCam), safeNormalize(uSunDir)), 0.0), 8.0) * 0.35 * (1.0 - uCloudCover * 0.8) * (1.0 - uNight * 0.7);
          vec3 skyTransmit = skyBase + sunGlow + vec3(0.65, 0.82, 1.0) * uLightning * 0.75;
          vec3 col = mix(darkMirror, skyTransmit, snell * mix(0.68, 0.36, max(uCloudCover * 0.6, uNight * 0.5)));

          // Delicate raindrop impact ripples visible from beneath the surface!
          col += vec3(0.55, 0.85, 0.96) * rr * 0.14;
          col += vec3(0.45, 0.80, 0.90) * smoothstep(0.32, 0.7, h0) * 0.08 * (1.0 - smoothstep(0.0, 1.0, dist / max(uFogFar, 1.0)));

          // Tighter horizontal distance fade suppresses any bright horizon band right above the reef!
          float distFade = smoothstep(uFogNear * 0.45, uFogFar * 0.52, dist);
          col = mix(col, uFogColor, clamp(distFade, 0.0, 1.0));
          float alpha = mix(mix(0.95, 0.78, snell), 1.0, distFade);
          gl_FragColor = vec4(clamp(col, 0.0, 8.0), alpha);
        }
      }
    `,
  });
}

/**
 * Stylized natural seabed & beach shader coupled to weather caustics, sun tint, night & lightning!
 */
export function createSeabedMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uSunColor: { value: new THREE.Color('#f5e0c2') },
      uCausticMul: { value: 1.0 },
      uNight: { value: 0.0 },
      uLightning: { value: 0.0 },
      uFogColor: { value: new THREE.Color('#074666') },
      uFogNear: { value: 26 },
      uFogFar: { value: 155 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vDist;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec3 nw = mat3(modelMatrix) * normal;
        float nl = length(nw);
        vNormalW = nl > 0.0001 ? nw / nl : vec3(0.0, 1.0, 0.0);
        vec4 mv = viewMatrix * wp;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uCausticMul;
      uniform float uNight;
      uniform float uLightning;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;

      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vDist;

      float safePow(float x, float e) {
        return x > 0.0001 ? pow(x, e) : 0.0;
      }

      vec3 safeNormalize(vec3 v) {
        float l = length(v);
        return l > 0.0001 ? v / l : vec3(0.0, 1.0, 0.0);
      }

      float softCaustic(vec2 p, float t) {
        float a = sin(p.x * 0.42 + t * 0.72 + sin(p.y * 0.35 - t * 0.5) * 1.6);
        float b = cos(p.y * 0.38 - t * 0.65 + cos(p.x * 0.31 + t * 0.48) * 1.5);
        float c = sin((p.x + p.y) * 0.28 + t * 0.55);
        float v = abs(a + b + c * 0.5) / 2.5;
        return safePow(clamp(1.0 - v, 0.0, 1.0), 3.6);
      }

      void main() {
        vec3 n = safeNormalize(vNormalW);
        float y = vWorldPos.y;
        float slope = 1.0 - clamp(n.y, 0.0, 1.0);

        vec3 wetSand = vec3(0.50, 0.40, 0.30);
        vec3 shallowSand = vec3(0.32, 0.50, 0.48);
        vec3 midSand = vec3(0.16, 0.36, 0.42);
        vec3 deepSilt = vec3(0.04, 0.10, 0.22);
        vec3 rockCol = vec3(0.20, 0.28, 0.36);

        float ripple = (sin(vWorldPos.x * 0.85 + vWorldPos.z * 0.32) + sin(vWorldPos.x * 1.9 - vWorldPos.z * 0.8) * 0.35) * 0.025;

        vec3 baseCol = mix(midSand, shallowSand, smoothstep(-13.5, -2.5, y));
        baseCol = mix(deepSilt, baseCol, smoothstep(-40.0, -14.5, y));
        baseCol += ripple;

        float kelpMask = smoothstep(42.0, 10.0, length(vWorldPos.xz - vec2(-66.0, 30.0)));
        baseCol = mix(baseCol, vec3(0.14, 0.38, 0.30), kelpMask * 0.48);
        float eduMask = smoothstep(36.0, 9.0, length(vWorldPos.xz - vec2(72.0, 46.0)));
        baseCol = mix(baseCol, vec3(0.34, 0.32, 0.50), eduMask * 0.42);
        float achMask = smoothstep(34.0, 8.0, length(vWorldPos.xz - vec2(58.0, -42.0)));
        baseCol = mix(baseCol, vec3(0.32, 0.42, 0.52), achMask * 0.36);

        float caveDist = length(vWorldPos.xz - vec2(132.0, -108.0));
        float caveMask = smoothstep(34.0, 16.0, caveDist);
        baseCol = mix(baseCol, vec3(0.10, 0.20, 0.30), caveMask * 0.72);
        baseCol = mix(baseCol, rockCol, smoothstep(0.18, 0.48, slope));

        if (y > -0.65) {
          float sandGrain = sin(vWorldPos.x * 5.2 + vWorldPos.z * 3.9) * cos(vWorldPos.x * 3.1 - vWorldPos.z * 4.7) * 0.02;
          baseCol = mix(baseCol, wetSand * 0.92, smoothstep(-0.65, 0.25, y));
          baseCol = mix(baseCol, vec3(0.84, 0.69, 0.44) + sandGrain, smoothstep(0.25, 1.45, y));
          vec3 topMix = mix(vec3(0.22, 0.50, 0.22), vec3(0.32, 0.33, 0.37), smoothstep(0.24, 0.56, slope));
          baseCol = mix(baseCol, topMix, smoothstep(2.1, 4.3, y));
          baseCol = mix(baseCol, vec3(0.28, 0.30, 0.34), smoothstep(9.5, 16.5, y) * 0.85);
        }

        float ndl = max(dot(n, safeNormalize(uSunDir)), 0.0);
        vec3 shadowTint = mix(vec3(0.40, 0.48, 0.64), vec3(0.16, 0.22, 0.38), uNight * 0.7);
        vec3 sunTint = mix(uSunColor, vec3(0.65, 0.80, 1.0), uLightning * 0.6);
        vec3 lit = baseCol * mix(shadowTint, sunTint, clamp(ndl * 0.88 + 0.14, 0.0, 1.0));
        lit += vec3(0.38, 0.52, 0.72) * uLightning * (y > 0.0 ? 0.45 : 0.16 * smoothstep(-24.0, -1.0, y));

        if (y < 0.05) {
          float depthFade = smoothstep(-32.0, -3.5, y) * smoothstep(0.0, -0.8, y) * (1.0 - caveMask);
          float c = softCaustic(vWorldPos.xz * 0.88 + vec2(uTime * 0.12, -uTime * 0.08), uTime);
          float cFacing = smoothstep(0.45, 0.96, n.y);
          lit += mix(vec3(0.32, 0.74, 0.88), uSunColor * 0.85, 0.2) * c * depthFade * cFacing * (0.28 * uCausticMul + uLightning * 0.35);

          float absorb = smoothstep(-3.0, -44.0, y);
          lit = mix(lit, vec3(0.02, 0.11, 0.26), absorb * 0.52);

          // Bioluminescent sand ripples at night in shallows!
          float bioGlow = uNight * smoothstep(-10.0, -0.8, y) * smoothstep(0.75, 0.98, sin(vWorldPos.x * 0.6 + uTime * 0.8) * cos(vWorldPos.z * 0.6 - uTime * 0.7));
          lit += vec3(0.06, 0.88, 0.98) * bioGlow * 0.38;

          float trenchDist = length(vWorldPos.xz - vec2(0.0, -104.0));
          float vein = smoothstep(0.84, 0.98, sin(vWorldPos.x * 0.38) * cos(vWorldPos.z * 0.38 + uTime * 0.55));
          lit += vec3(0.08, 0.90, 1.0) * smoothstep(42.0, 8.0, trenchDist) * vein * (0.58 + uNight * 0.35);

          float pool = smoothstep(0.6, 0.96, sin(vWorldPos.x * 0.26 + uTime * 0.4) * cos(vWorldPos.z * 0.26 - uTime * 0.3));
          lit += vec3(0.18, 0.92, 0.95) * caveMask * pool * 0.32;
        }

        float fogFactor = smoothstep(uFogNear, uFogFar, vDist);
        if (y > 0.25) fogFactor *= 0.25;
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(clamp(finalCol, 0.0, 8.0), 1.0);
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
      uIntensity: { value: 1.0 },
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
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float verticalFade = smoothstep(0.0, 0.44, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float sx = clamp(sin(vUv.x * 3.14159265), 0.0, 1.0);
        float edgeFade = sx > 0.0001 ? pow(sx, 1.6) : 0.0;
        float streaks = 0.55 + 0.45 * sin(vUv.x * 16.0 + uTime * 0.55) * cos(vUv.x * 7.0 - uTime * 0.35);
        float alpha = clamp(verticalFade * edgeFade * streaks * 0.22 * uIntensity, 0.0, 1.0);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(clamp(uColor, 0.0, 4.0), alpha);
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
      uFogColor: { value: new THREE.Color('#074666') },
      uFogNear: { value: 26 },
      uFogFar: { value: 155 },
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
      uFogColor: { value: new THREE.Color('#074666') },
      uFogNear: { value: 26 },
      uFogFar: { value: 155 },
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

/**
 * Swirling outer storm maelstrom wall shader (fog-aware so calm lagoon horizons stay seamless!).
 */
export function createVortexWallMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color('#0c5e7c') },
      uFogNear: { value: 26 },
      uFogFar: { value: 158 },
      uUnderwater: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uUnderwater;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        float ang = vUv.x * 6.2831853 * 6.0;
        float swirl = sin(ang + vUv.y * 12.0 - uTime * 3.4) * 0.5 + 0.5;
        float bands = sin(ang * 2.0 - vUv.y * 8.0 - uTime * 5.2) * 0.5 + 0.5;
        float foam = smoothstep(0.45, 0.92, swirl * 0.65 + bands * 0.45);
        float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.26, vUv.y);
        vec3 col = mix(vec3(0.03, 0.12, 0.28), vec3(0.58, 0.94, 1.0), foam);
        float distFade = smoothstep(uFogNear * 0.92, uFogFar * 1.02, vDist);
        col = mix(col, uFogColor, distFade * mix(0.45, 1.0, uUnderwater));
        // Hide glowing underwater horizon wall completely until player nears outer storm ring!
        float alphaVis = mix(1.0, 1.0 - distFade, uUnderwater);
        float alpha = vFade * (0.34 + foam * 0.56) * alphaVis;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
