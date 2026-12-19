// Visual samples are read-only with respect to the 30 Hz game and its hit tests.
// All lengths below are local drawing units; x/y of the player stay at the soles.
class CatMotion {
  constructor(game) {
    this.current = null;
    this.tick = 0;
    this.stride = 0;
    this.landing = -100;
    this.flip = -100;
    this.releaseOffset = 0;
    this.capture(game);
  }

  capture(game) {
    const p = game.player, old = this.current;
    const cut = !old || game.autopilot.rescues !== old.rescues;
    const now = this.tick++;
    const onRoof = p.status === "run";
    const hanging = p.status === "rope";
    const rising = p.status === "spin";
    const hook = p.rope ? { ...p.rope } : null;
    if (cut || onRoof || hook) this.flip = -100;
    if (rising && old?.status !== "spin") {
      this.flip = now;
      // In the legacy simulation a high release can add the upward launch
      // speed using the *rope* sign for one tick (+45 y, then -39.75 y).
      // Bridge that discontinuity only in the drawing and rejoin at the apex.
      this.releaseOffset = old?.status === "rope" && p.y>old.y
        ? old.y - 20 - p.y : 0;
    }
    const displayedY = p.y + this.releaseOffset * Math.max(0,1-(now-this.flip)/8)**2;
    if (!cut && onRoof && old.status !== "run") {
      this.landing = now;
      this.stride = 0;
    }
    const landTime = now - this.landing;
    const land = onRoof ? [0.35,1,.78,.39,.11,0][landTime] || 0 : 0;
    if (onRoof && landTime !== 0) this.stride += .58 + .008 * game.speed;
    const wave = Math.sin(this.stride);
    const pulse = Math.cos(this.stride);
    const lift = Math.sin(now * .52);
    const phase = Math.min(1, (now - this.flip) / 11);
    // Unwrapped for the entire somersault, so crossing 2π cannot turn backwards.
    const roll = this.flip < 0 ? 0 : Math.PI * 2 * phase * phase * (3 - 2 * phase);
    const tuck = Math.sin(Math.PI * phase) ** 2;
    const up = Math.min(1, Math.max(0, p.dy / 26));
    const down = Math.min(1, Math.max(0, -p.dy / 22));
    const falling = Math.min(1,Math.max(0,(p.y-263)/96)) * down;
    const aim = hook ? Math.atan2(hook.x-p.x-4, p.y-40-hook.y) : 0;
    const sway = hanging ? Math.max(-.49, Math.min(.47, aim * .61)) : 0;
    const run = onRoof ? Math.min(1,landTime / 4) : 0;
    const snap = (a,b,m) => a + (b-a)*m;
    const swing = hanging ? Math.max(-1,Math.min(1,p.dy/24)) : -up+down;
    // Feet have distinct contact and free-flight paths. As the forward paw
    // reaches for the tiles the hind paw is still following the hips.
    let rearX = -15 - 10*up + 16*down;
    let rearY = 10 + up*8 + 8*falling;
    let foreX = 15 - 10*up - 7*falling;
    let foreY = 3 + 7*up + 8*down + 5*falling;
    if (hanging) {
      rearX = -11 - 14*sway + 8*swing;
      foreX = 9 - 16*sway - 6*swing;
      rearY = 15 + swing*3;
      foreY = 12 + swing*6;
    }
    if (onRoof) {
      const bob = -3 * wave * wave;
      rearX = snap(-5, -14*wave, run);
      foreX = snap(8, 14*wave, run);
      rearY = 16 - bob - 8*land - run*10*Math.max(0,-pulse);
      foreY = 16 - bob - 8*land - run*10*Math.max(0,pulse);
    }
    const launch = !cut && old.status === "run" && !onRoof;
    const target = {
      rearX:snap(rearX,-3,tuck), rearY:snap(rearY,3,tuck),
      foreX:snap(foreX,9,tuck), foreY:snap(foreY,-1,tuck),
      body:onRoof ? 8*land - 3*wave*wave : tuck*3,
      tilt:onRoof ? land*.092 : hanging ? sway : -.19*up+.17*down,
      head:onRoof ? .044*wave + land*.07 : hanging ? -.17-sway*.42 : .09*swing+.18*tuck,
      arm:onRoof ? -.17+run*.93*wave : hanging ? -.72+sway : -1.57+.85*down+.45*tuck,
      hook:hook ? 1 : 0, aim,
      tail:.09*lift + .36*swing + .27*tuck - .2*land,
      silk:.063*Math.sin(now*.61) + .30*swing + .2*tuck - .15*land,
      tuck, land
    };
    if (launch) {
      for (const k of ["foreX","foreY","rearX","rearY"]) target[k] = snap(old.rig[k],target[k],.57);
    }
    // Give the torso and fabric slightly different reaction times.
    if (!cut) for (const k of ["head","arm","tilt","tail","silk","aim"]) {
      const gain = k==="silk" ? .38 : k==="tail" ? .46 : k==="aim" && hook && !old.rope ? 1 : .64;
      target[k] = snap(old.rig[k],target[k],gain);
    }
    const frame = {x:p.x,y:displayedY,status:p.status,rope:hook,travel:game.travel,
      rescues:game.autopilot.rescues, rig:target, roll};
    this.previous = cut ? frame : old;
    this.current = frame;
  }

  sample(alpha = 1) {
    const a = this.previous, b = this.current;
    const f = Math.max(0, Math.min(1,alpha));
    const mix = (u,v) => u+(v-u)*f;
    const rig = {};
    for (const k in b.rig) rig[k] = mix(a.rig[k],b.rig[k]);
    rig.tilt += mix(b.roll < a.roll ? a.roll - 2*Math.PI : a.roll,b.roll);
    const y=mix(a.y,b.y);
    // Keep the ears and the scarf on screen even for the highest releases.
    const camera = Math.min(128, Math.max(0,220-y)**2 / 410);
    const rope = b.rope ? {
      x:mix(a.rope?.x ?? a.x+ROPE_ORIGIN_X,b.rope.x),
      y:mix(a.rope?.y ?? a.y+ROPE_ORIGIN_Y,b.rope.y),
      mode:f<.5 ? a.rope?.mode || "shoot" : b.rope.mode
    } : null;
    return {x:mix(a.x,b.x),y,rope,rig,camera,travel:mix(a.travel,b.travel),
      status:f<.5 ? a.status : b.status};
  }
}
