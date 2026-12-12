"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";

const vert = `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const frag = `
varying vec2 u;
uniform float t, asp, cov, dark, rain, snow, star, fl, sun, day;
uniform vec2 m, sp, fp;
uniform vec3 top, bot;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
float cl(vec2 q){ return fbm(q + fbm(q*.5 + t*.01)*.9); }
float rl(vec2 p, float s, float v){
  p *= vec2(s, s*.1); p.x += p.y*.3; p.y += t*v*2.5;
  vec2 g = floor(p), f = fract(p);
  float r = h(g)*.8+.1, on = step(.8, h(g+3.1));
  return on * smoothstep(.09, 0., abs(f.x-r)) * smoothstep(0., .25, f.y) * smoothstep(1., .4, f.y);
}
void main(){
  vec2 p = vec2((u.x-.5)*asp, u.y);
  vec2 pm = p + m * .03;
  vec3 c = mix(bot, top, pow(u.y, .75));

  // ---- sun: disc, glow, rays, horizon glow
  vec2 d0 = pm - sp; float sd = length(d0);
  float warm = 1. - smoothstep(.1, .45, sp.y);
  vec3 sc = mix(vec3(1.,.93,.78), vec3(1.,.5,.25), warm);
  float sa = sun * day;
  c += sa * (sc*.5/(1.+sd*sd*40.) + sc*.12/(1.+sd*3.) + sc*smoothstep(.045,.035,sd)*2.);
  c += sa * warm * sc * exp(-abs(u.y-.08)*7.) * exp(-abs(pm.x-sp.x)*.8) * .4;
  c += sa * sc * pow(n(vec2(atan(d0.y,d0.x)*5., t*.04)), 2.) * exp(-sd*1.6) * .22;

  // ---- night: stars, milky way, moon
  float nt = (1.-day) * star;
  vec2 sg = pm*110.; vec2 gi = floor(sg); float sh = h(gi);
  float stv = step(.982,sh) * smoothstep(.45,0.,length(fract(sg)-.5)) * (.6+.4*sin(t*2.+sh*50.)) * (.5+h(gi+4.));
  float mw = smoothstep(.3,0.,abs(pm.y*.9 - pm.x*.5 - .15)) * fbm(pm*6.);
  vec2 mo = vec2(-.3, .62); float md = length(pm-mo);
  vec3 nc = vec3(.8,.9,1.)*stv + vec3(.35,.4,.7)*mw*.35 + step(.9,h(floor(pm*320.)))*.12*mw
          + vec3(.85,.9,1.)*(smoothstep(.06,.055,md)*(.8+.2*fbm(pm*40.)) + .12/(1.+md*md*80.));
  c += nc * nt;

  // ---- clouds (perspective plane, sun-lit)
  float hz = u.y*.9 + .12;
  vec2 cp = vec2(pm.x/hz, 1./hz)*.5 + vec2(t*.02, 0.);
  float d = cl(cp), lo = 1. - cov;
  float cd = smoothstep(lo-.08, lo+.22, d) * smoothstep(.02, .4, u.y);
  vec2 tw = normalize(sp - pm + 1e-3) * .5;
  float lit = clamp(.55 + (d - cl(cp + vec2(tw.x, -tw.y))) * 4., 0., 1.);
  vec3 dc = mix(vec3(.5,.56,.68), vec3(1.), lit) + sc*warm*.35*lit;
  vec3 nc2 = mix(vec3(.04,.05,.1), vec3(.16,.19,.3), lit);
  vec3 cc = mix(nc2, dc, day);
  cc += cd*(1.-cd)*4. * lit * sa * .4;
  cc *= 1. - dark*.65;
  cc = mix(cc, vec3(dot(cc, vec3(.33))), dark*.6);
  cc += fl * vec3(.6,.65,1.) * (.5 + .8*exp(-length(pm-fp)*2.));
  c = mix(c, cc, cd*.95);

  // ---- mist
  float fog = fbm(vec2(pm.x*2.+t*.05, u.y*3.));
  c = mix(c, bot*.9+.1, (1.-smoothstep(0., .45, u.y)) * (.25 + rain*.2 + fog*.3));

  // ---- rain
  float r = rl(p,60.,3.)*.5 + rl(p+7.3,110.,5.)*.4 + rl(p+2.1,30.,2.2)*.6;
  c += rain * r * vec3(.7,.8,1.) * .45;

  // ---- snow
  float s2 = 0.;
  for (int k = 0; k < 3; k++){
    float z = 14. + float(k)*9.;
    vec2 q = vec2(p.x*z + sin(t*.6+float(k))*1.5, u.y*z + t*(.8+float(k)*.4));
    vec2 g = floor(q), f = fract(q) - .5;
    s2 += step(.8, h(g+float(k))) * smoothstep(.22, 0., length(f + (h(g)-.5)*.4));
  }
  c += snow * s2 * .9;

  // ---- finish
  c *= 1. - .4 * pow(length(u-.5)*1.25, 2.);
  c += (h(u*vec2(1731., 977.) + t) - .5) / 70.;
  gl_FragColor = vec4(c, 1.);
}`;

const fragLite = frag.replace("i<5", "i<3"); // fewer cloud octaves

const P = {
  "clear-d": { cov: .3, dark: 0, rain: 0, snow: 0, star: 0, sun: 1, top: "#1565d8", bot: "#9ed2ff" },
  "clear-n": { cov: .22, dark: .2, rain: 0, snow: 0, star: 1, sun: 0, top: "#02050f", bot: "#162349" },
  "cloud-d": { cov: .62, dark: .12, rain: 0, snow: 0, star: 0, sun: .6, top: "#4a78b5", bot: "#b8cfe6" },
  "cloud-n": { cov: .6, dark: .35, rain: 0, snow: 0, star: .3, sun: 0, top: "#050a18", bot: "#1b2540" },
  "rain-d": { cov: .85, dark: .6, rain: 1, snow: 0, star: 0, sun: 0, top: "#2b3547", bot: "#5b6a7e" },
  "rain-n": { cov: .85, dark: .7, rain: 1, snow: 0, star: 0, sun: 0, top: "#05080f", bot: "#18202e" },
  "storm-d": { cov: .95, dark: .85, rain: 1.3, snow: 0, star: 0, sun: 0, top: "#141a26", bot: "#3a4455" },
  "storm-n": { cov: .95, dark: .9, rain: 1.3, snow: 0, star: 0, sun: 0, top: "#03050a", bot: "#10151f" },
  "snow-d": { cov: .75, dark: .2, rain: 0, snow: 1, star: 0, sun: 0, top: "#6f8bb0", bot: "#cfdbe8" },
  "snow-n": { cov: .7, dark: .4, rain: 0, snow: 1, star: 0, sun: 0, top: "#0b1222", bot: "#2a3650" },
};

function Quad({ kind, day, f, reduced, lite }) {
  const m = useRef(), mouse = useRef([0, 0]);
  const pr = P[`${kind}-${day ? "d" : "n"}`] || P["clear-d"];
  const u = useMemo(() => ({
    t: { value: 0 }, asp: { value: 1 }, fl: { value: 0 }, day: { value: day ? 1 : 0 },
    cov: { value: pr.cov }, dark: { value: pr.dark }, rain: { value: pr.rain }, snow: { value: pr.snow },
    star: { value: pr.star }, sun: { value: pr.sun },
    m: { value: new THREE.Vector2() }, sp: { value: new THREE.Vector2(0, .3) }, fp: { value: new THREE.Vector2(0, .6) },
    top: { value: new THREE.Color(pr.top) }, bot: { value: new THREE.Color(pr.bot) },
  }), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mv = (e) => { mouse.current = [e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight]; };
    addEventListener("pointermove", mv);
    return () => removeEventListener("pointermove", mv);
  }, []);

  useFrame(({ clock, size }, dt) => {
    const v = m.current.uniforms, k = reduced ? 1 : Math.min(1, dt * 1.5), asp = size.width / size.height;
    v.t.value = clock.elapsedTime; v.asp.value = asp;
    ["cov", "dark", "rain", "snow", "star", "sun"].forEach((x) => (v[x].value += (pr[x] - v[x].value) * k));
    v.day.value += ((day ? 1 : 0) - v.day.value) * k;
    v.top.value.lerp(tmp.set(pr.top), k); v.bot.value.lerp(tmp.set(pr.bot), k);
    v.m.value.x += (mouse.current[0] - v.m.value.x) * 0.05; v.m.value.y += (mouse.current[1] - v.m.value.y) * 0.05;
    const ff = Math.min(1, Math.max(0, f || 0.5));
    v.sp.value.set((ff - 0.5) * asp * 0.95, 0.1 + 0.62 * Math.sin(Math.PI * ff));
    if (kind === "storm" && !reduced) {
      if (Math.random() < 0.006) { v.fl.value = 0.9; v.fp.value.set((Math.random() - 0.5) * asp, 0.4 + Math.random() * 0.5); }
      else v.fl.value *= 0.88;
    } else v.fl.value = 0;
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial key={lite ? "l" : "h"} ref={m} vertexShader={vert} fragmentShader={lite ? fragLite : frag} uniforms={u} depthWrite={false} />
    </mesh>
  );
}

function Tick({ ms }) {
  const inv = useThree((s) => s.invalidate);
  useEffect(() => { const t = setInterval(inv, ms); return () => clearInterval(t); }, [ms]);
  return null;
}

export default function Sky({ kind, day, f, reduced, lite }) {
  return (
    <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }}>
      <Canvas dpr={lite ? 0.6 : [1, 1.5]} frameloop={reduced || lite ? "demand" : "always"} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <Quad kind={kind} day={day} f={f} reduced={reduced} lite={lite} />
        {lite && !reduced && <Tick ms={40} />}
      </Canvas>
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,9,20,.22), rgba(5,9,20,.4))" }} />
    </div>
  );
}