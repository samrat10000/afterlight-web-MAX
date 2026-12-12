/* ============================================================
   AFTERLIGHT POST (AR6, Version 6) — the camera and the air, shared by the lab and the town.
   Load right after look.js (before town.js builds its shaders). See docs/RESEARCH-REALISM.md for why each piece is here.
   1. Height fog: every fogged material gets fog that thins with height, starts a little way off the lens,
      and turns sun-coloured when you look toward the sun (Unreal's exponential height fog, in a few lines).
   2. The lens pass (linear light, before the grade): halation (warm fringe round the hottest edges), light shafts from a
      low sun, long streak reflections of lights on wet ground, an anamorphic streak on night lamps, a far rain sheet,
      rain drops on the lens for the film cameras, and a touch of chromatic aberration at the frame edge.
   3. The grade: linear to sRGB, a soft S-curve, saturation, split toning (cool shadows, warm highlights), vignette,
      grain, and an optional letterbox. Defaults keep the Version 5 look; the town and the lab set their own.
   4. TK.post(...) builds the whole chain: MSAA on WebGL2 at full quality, FXAA otherwise, bloom, lens, grade.
   5. TK.checkPrograms(...): if any shader of ours fails to compile on a device, switch that part off and carry on.
============================================================ */
/* ---------- 1. height fog, patched into three's own fog chunks ---------- */
/* Plain objects (not Vector3) so three's uniform cloning shares them by reference with every material. */
TK.FOG = { H: { x: .018, y: 0, z: 8, w: 0 }, S: { x: 0, y: 1, z: 0 }, C: { x: 0, y: 0, z: 0 } };
{ const add = u => { if (!u || !u.fogColor || u.uFogH) return; u.uFogH = { value: TK.FOG.H }; u.uFogS = { value: TK.FOG.S }; u.uFogC = { value: TK.FOG.C }; };
  add(THREE.UniformsLib.fog); for (const k in THREE.ShaderLib) add(THREE.ShaderLib[k].uniforms);
  const C = THREE.ShaderChunk; TK.FOG.chunks0 = { fog_vertex: C.fog_vertex, fog_pars_vertex: C.fog_pars_vertex, fog_fragment: C.fog_fragment, fog_pars_fragment: C.fog_pars_fragment };
  C.fog_pars_vertex = "#ifdef USE_FOG\n\tvarying float fogDepth;\n\tvarying vec3 vFogW;\n#endif\n";
  // world position from the view-space position, with no extra uniform: w = R^T (mv - t)
  C.fog_vertex = "#ifdef USE_FOG\n\tfogDepth = - mvPosition.z;\n\tvec3 fogT = mvPosition.xyz - viewMatrix[3].xyz;\n\tvFogW = vec3(dot(viewMatrix[0].xyz, fogT), dot(viewMatrix[1].xyz, fogT), dot(viewMatrix[2].xyz, fogT));\n#endif\n";
  C.fog_pars_fragment = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float fogDepth;
	varying vec3 vFogW;
	uniform vec4 uFogH;
	uniform vec3 uFogS;
	uniform vec3 uFogC;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif
`;
  C.fog_fragment = `#ifdef USE_FOG
	vec3 fogCol = fogColor;
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
		if ( uFogH.w > 0.0 ) {
			vec3 fogRay = vFogW - cameraPosition; float fogDist = max( length( fogRay ), 1e-3 );
			float fogS = max( fogDist - uFogH.z, 0.0 );
			float fogK = uFogH.x * fogRay.y * ( fogS / fogDist );
			float fogLine = abs( fogK ) > 1e-3 ? ( 1.0 - exp( - fogK ) ) / fogK : 1.0;
			float fogOD = uFogH.w * exp( - uFogH.x * ( cameraPosition.y - uFogH.y ) ) * fogS * fogLine + uFogH.w * .18 * fogS;
			fogFactor = min( 1.0 - exp( - fogOD ), .985 );
			float fogSun = pow( max( dot( fogRay / fogDist, uFogS ), 0.0 ), 6.0 );
			fogCol += uFogC * fogSun;
		}
	#else
		float fogFactor = smoothstep( fogNear, fogFar, fogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogCol, fogFactor );
#endif
`;
}
/* set the height fog from the sky: density per metre at the base height, falloff per metre, sun direction and inscatter colour */
TK.setFog = (on, density, falloff, base, start, sunDir, sunCol) => { const F = TK.FOG;
  F.H.w = on ? density : 0; F.H.x = falloff; F.H.y = base; F.H.z = start;
  if (sunDir){ F.S.x = sunDir.x; F.S.y = sunDir.y; F.S.z = sunDir.z; } if (sunCol){ F.C.x = sunCol.r; F.C.y = sunCol.g; F.C.z = sunCol.b; } };

/* ---------- 2. the lens ---------- */
TK.lensShader = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(.5, .5, 0) }, uSunCol: { value: new THREE.Color(1, .8, .6) }, uShaft: { value: 0 },
    uHal: { value: .35 }, uCA: { value: .6 }, uWet: { value: 0 }, uStreak: { value: 0 }, uDrops: { value: 0 }, uSheet: { value: 0 }, uSheetCol: { value: new THREE.Color(.5, .55, .6) }, uFull: { value: 1 }, uBarrel: { value: 0 }, uSoft: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uShaft, uHal, uCA, uWet, uStreak, uDrops, uSheet, uFull, uBarrel, uSoft; uniform vec3 uSun, uSunCol, uSheetCol; varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
    float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    vec3 hot(vec2 uv, float thr){ vec3 c = texture2D(tDiffuse, clamp(uv, vec2(.001), vec2(.999))).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); return c*smoothstep(thr, thr*1.8 + .2, l); }
    void main(){
      vec2 uv = vUv, px = 1./uRes, q = uv - .5;
      // a real lens: a little barrel bend (scaled so the corners stay in the picture)
      if (uBarrel > 0.){ uv = .5 + q*(1. + uBarrel*dot(q, q))/(1. + uBarrel*.5); q = uv - .5; }
      // rain drops on the lens: each cell may hold a bead that bends the picture behind it, and some run down
      if (uDrops > 0.){ vec2 g = uv*vec2(uRes.x/uRes.y, 1.)*7.; vec2 id = floor(g), f = fract(g) - .5; float r = h21(id);
        float life = fract(uTime*.07 + r*7.); float slide = step(.75, r)*life*life*1.6; f.y += slide - .25*step(.75, r);
        float rad = .12 + .14*h21(id + 3.1); float d = length(f*vec2(1., .85)); float m = smoothstep(rad, rad*.65, d)*step(.35, r)*smoothstep(1., .7, life)*uDrops;
        uv += f*m*.06; }
      // chromatic aberration at the frame edge
      vec2 ca = q*dot(q, q)*uCA*.018;
      vec3 col = vec3(texture2D(tDiffuse, uv + ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ca).b);
      // soft corners: the picture loses a little sharpness toward the edge, as a fast lens wide open does
      if (uSoft > 0.){ float r = dot(q, q)*uSoft*10.; vec3 b = vec3(0.); for (int i = 0; i < 6; i++){ float a = float(i)*1.0472; b += texture2D(tDiffuse, uv + vec2(cos(a), sin(a))*px*r).rgb; } col = mix(col, b/6., clamp(r*.35, 0., .7)); }
      if (uFull > .5){
        // halation: a warm fringe sampled in a ring round the hottest pixels
        vec3 hal = vec3(0.); for (int i = 0; i < 8; i++){ float a = float(i)*.785398; hal += hot(uv + vec2(cos(a), sin(a))*px*7., 1.1); }
        col += hal*vec3(1., .32, .14)*.07*uHal;
        // light shafts: march toward the sun through the bright sky
        if (uShaft > 0.01 && uSun.z > 0.){ vec2 d = (uSun.xy - uv)/24.; vec2 p = uv; float w = 1.; vec3 acc = vec3(0.);
          for (int i = 0; i < 24; i++){ p += d; acc += hot(p, .9)*w; w *= .93; }
          col += acc*uSunCol*uShaft*.045*uSun.z; }
        // anamorphic streak on night lamps
        if (uStreak > 0.01){ vec3 s = vec3(0.); for (int i = 1; i < 11; i++){ float o = float(i)*px.x*9.; float k = 1. - float(i)/11.; s += (hot(uv + vec2(o, 0.), 2.) + hot(uv - vec2(o, 0.), 2.))*k*k; }
          col += s*vec3(.45, .6, 1.)*.05*uStreak; }
        // wet ground: long broken streaks of every light above, on the darker lower part of the frame
        if (uWet > 0.01){ float l0 = dot(col, vec3(.2126, .7152, .0722)); float ground = smoothstep(.78, .3, uv.y)*smoothstep(.5, .05, l0);
          float jit = (n21(vec2(uv.x*uRes.x*.08, uTime*.5)) - .5)*px.x*6.; vec3 s = vec3(0.); float w = 1.;
          for (int i = 1; i < 17; i++){ s += hot(uv + vec2(jit, float(i)*.016), .8)*w; w *= .86; }
          float rivulet = .45 + .55*n21(vec2(uv.x*uRes.x*.03, uv.y*12.));
          col += s*ground*rivulet*uWet*.16; }
      }
      // a far sheet of rain: thin slanted streaks that move, lit by the sky colour
      if (uSheet > 0.01){ vec2 r = vec2(uv.x*uRes.x/uRes.y*90. + uv.y*14., uv.y*3. + uTime*5.5); float s = smoothstep(.93, 1., n21(vec2(r.x, r.y*.6))) + smoothstep(.95, 1., n21(vec2(r.x*1.7 + 13., r.y*1.1 + uTime*2.)))*.6;
        col += uSheetCol*s*uSheet*.09; }
      gl_FragColor = vec4(col, 1.); }` };

/* ---------- 3. the grade (replaces Version 5's; same uniforms plus the new ones) ---------- */
TK.gradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .32 }, uGrain: { value: .035 }, uLift: { value: new THREE.Vector3(0, 0, 0) },
    uCon: { value: 0 }, uSat: { value: 1 }, uShadowT: { value: new THREE.Vector3(0, 0, 0) }, uHighT: { value: new THREE.Vector3(0, 0, 0) }, uBox: { value: 0 }, uAspect: { value: 1.6 }, uRoll: { value: 0 }, uGrainS: { value: 0 }, uFlick: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uCon, uSat, uBox, uAspect, uRoll, uGrainS, uFlick; uniform vec3 uLift, uShadowT, uHighT; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      col = mix(vec3(1.055)*pow(max(col, vec3(0.)), vec3(1./2.4)) - vec3(.055), col*12.92, vec3(lessThanEqual(col, vec3(.0031308))));
      float l = dot(col, vec3(.2126, .7152, .0722));
      col = mix(vec3(l), col, uSat);
      col += uShadowT*(1. - smoothstep(0., .55, l)) + uHighT*smoothstep(.45, 1., l);
      vec3 s = col*col*(3. - 2.*col); col = mix(col, s, uCon);
      vec2 q = vUv - .5; float v = 1. - dot(q, q)*uVig*2.2; col *= clamp(v, 0., 1.);
      col += uLift*(1. - col);
      // film highlights roll off instead of clipping; the exposure breathes a touch from frame to frame
      if (uRoll > 0.){ vec3 o = max(col - .72, 0.); col -= o*o*uRoll*1.6; }
      if (uFlick > 0.) col *= 1. + (h(vec2(floor(uTime*24.), 3.7)) - .5)*uFlick;
      if (uGrainS > 0.){ float f = floor(uTime*24.); vec2 gp = floor(vUv*vec2(1080., 1920.)/uGrainS);
        vec3 g = vec3(h(gp + f*1.31), h(gp + f*1.73 + 7.1), h(gp + f*2.17 + 13.3)) - .5; g = mix(vec3(g.x), g, .3);
        vec3 g2 = vec3(h(floor(gp*.5) + f*.91 + 3.3) - .5);
        col += (g*.75 + g2*.5)*uGrain*(.3 + 2.6*l*(1. - l)); }
      else col += (h(vUv*vec2(1717., 913.) + fract(uTime)*91.) - .5)*uGrain*(1. - l*.5);
      if (uBox > 0.){ float bar = (1. - uAspect/2.39)*.5*uBox; col *= step(bar, vUv.y)*step(vUv.y, 1. - bar); }
      gl_FragColor = vec4(col, c.a); }` };

/* ---------- 4. the chain ---------- */
/* TK.post(renderer, scene, cam, { quality }) -> { render(), setSize(w, h), setQuality(q), lens, grade, bloom, info } */
TK.post = (renderer, scene, cam, o = {}) => {
  const P = { comp: null, bloom: null, lens: null, grade: null, fxaa: null, quality: o.quality || "high", info: { msaa: false, fxaa: false } };
  const w0 = () => Math.max(1, Math.floor(innerWidth)), h0 = () => Math.max(1, Math.floor(innerHeight));
  function build(){
    P.comp = null; if (!(THREE.EffectComposer && THREE.RenderPass && THREE.ShaderPass)) return;
    try {
      const gl2 = renderer.capabilities.isWebGL2, hi = P.quality !== "low";
      const opt = { type: gl2 ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
      let rt; if (gl2 && hi && THREE.WebGLMultisampleRenderTarget){ rt = new THREE.WebGLMultisampleRenderTarget(w0(), h0(), opt); rt.samples = 4; P.info.msaa = true; } else { rt = new THREE.WebGLRenderTarget(w0(), h0(), opt); P.info.msaa = false; }
      const comp = new THREE.EffectComposer(renderer, rt); comp.addPass(new THREE.RenderPass(scene, cam));
      if (THREE.UnrealBloomPass){ P.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w0(), h0()), .5, .55, .92); comp.addPass(P.bloom); }
      P.lens = new THREE.ShaderPass(TK.lensShader); P.lens.uniforms.uFull.value = hi ? 1 : 0; comp.addPass(P.lens);
      P.grade = new THREE.ShaderPass(TK.gradeShader); comp.addPass(P.grade);
      P.fxaa = null; P.info.fxaa = false;
      if (!P.info.msaa && THREE.FXAAShader){ P.fxaa = new THREE.ShaderPass(THREE.FXAAShader); comp.addPass(P.fxaa); P.info.fxaa = true; }
      P.comp = comp; P.setSize(w0(), h0());
    } catch (e) { console.warn("post chain off:", e); P.comp = null; }
  }
  P.setSize = (w, h) => { if (!P.comp) return; P.comp.setSize(w, h); const pr = renderer.getPixelRatio();
    if (P.lens) P.lens.uniforms.uRes.value.set(w*pr, h*pr); if (P.grade) P.grade.uniforms.uAspect.value = w/h;
    if (P.fxaa) P.fxaa.uniforms.resolution.value.set(1/(w*pr), 1/(h*pr)); };
  P.setQuality = q => { P.quality = q; build(); };
  P.render = () => { if (P.comp && !P.broken) P.comp.render(); else renderer.render(scene, cam); };
  build(); return P;
};
/* where the sun is on screen (x, y in 0..1, z = how much it is in front and in frame) */
TK.sunOnScreen = (cam, dir, out) => { const v = new THREE.Vector3().copy(dir).multiplyScalar(5000).add(cam.position).project(cam);
  const front = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).dot(dir);
  const inside = 1 - Math.min(1, Math.max(0, Math.max(Math.abs(v.x), Math.abs(v.y)) - 1)*1.5);
  out.set(v.x*.5 + .5, v.y*.5 + .5, Math.max(0, front)*inside*(front > 0 ? 1 : 0)); return out; };

/* ---------- 5. safety: a shader that fails on this device is switched off, never a black screen ---------- */
TK.checkPrograms = (renderer, P, scene) => { const out = [], props = renderer.properties;
  const failed = m => { try { const pr = props && props.get(m); const prog = pr && (pr.program || (pr.programs && [...pr.programs.values()][0])); return !!(prog && prog.diagnostics && prog.diagnostics.runnable === false); } catch (e) { return false; } };
  if (P) for (const k of ["lens", "grade", "fxaa"]){ const pass = P[k]; if (pass && pass.enabled && failed(pass.material)){ pass.enabled = false; out.push(k); } }
  const progs = (renderer.info && renderer.info.programs) || [];
  const sceneBad = progs.some(p => p.diagnostics && p.diagnostics.runnable === false && /^Mesh|^Points|^Sprite|^Line/.test(p.name || ""));
  // the baked surface noise (speed pass) is switched off first; the fog patch only if scene shaders still fail after that
  if (sceneBad && TK.LOOK && TK.LOOK.baked){ TK.LOOK.baked = false; out.push("baked surfaces");
    if (scene) scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.needsUpdate = true; }); }); }
  else if (sceneBad && !TK.FOG.restored){ TK.FOG.restored = true; Object.assign(THREE.ShaderChunk, TK.FOG.chunks0); TK.FOG.H.w = 0; out.push("fog");
    if (scene) scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.needsUpdate = true; }); }); }
  return out; };
