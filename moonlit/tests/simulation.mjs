import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const gamePath = path.resolve(here, "../src/game.js");
const fullSource = fs.readFileSync(gamePath, "utf8");
const source = fullSource.split("drawLoading(0);")[0] +
  "\nglobalThis.__TEST_EXPORTS__ = { FlyingNinjaCat };";

function dummyElement() {
  return {
    hidden: false,
    textContent: "",
    dataset: {},
    addEventListener() {},
    setAttribute() {},
    focus() {},
  };
}

const elements = new Map();
const canvas = dummyElement();
canvas.getContext = () => ({ imageSmoothingEnabled: true });
elements.set("#game", canvas);
elements.set(".game-shell", dummyElement());
elements.set("#status", dummyElement());

const sandbox = {
  console,
  Math,
  Date,
  URLSearchParams,
  performance: { now: () => 0 },
  NINJA_ITEM_PATTERNS: [],
  navigator: { maxTouchPoints: 0 },
  localStorage: {
    getItem: () => null,
    setItem() {},
  },
  document: {
    hidden: false,
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, dummyElement());
      return elements.get(selector);
    },
    addEventListener() {},
  },
  requestAnimationFrame() {},
  Image: class {},
  Audio: class {},
};
sandbox.window = sandbox;
sandbox.matchMedia = () => ({ matches: true, addEventListener() {} });
sandbox.location = { search: "" };
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.resolve(here,"../src/item-data.js"),"utf8"),sandbox);
vm.runInContext(fs.readFileSync(path.resolve(here,"../src/motion.js"),"utf8"),sandbox);
vm.runInContext(source, sandbox, { filename: "game.js" });
const { FlyingNinjaCat } = sandbox.__TEST_EXPORTS__;

const sound = {
  muted: true,
  play() {},
  stop() {},
  stopMusic() {},
  music() {},
  setMuted() {},
  setSuspended() {},
};

function makeGame(seed, { auto = true, rescue = true } = {}) {
  const game = Object.create(FlyingNinjaCat.prototype);
  Object.assign(game, {
    assets: {illustrated:true},
    sound,
    state: "title",
    paused: false,
    isLandscape: true,
    dirty: false,
    accumulator: 0,
    previousTime: 0,
    timeScale: 1,
    bestScore: 0,
    seed: seed >>> 0,
    autopilot: {
      enabled: auto,
      rescueEnabled: rescue,
      mode: "待机",
      detail: "",
      frames: 0,
      runs: 0,
      jumps: 0,
      hooks: 0,
      rescues: 0,
      completed: false,
      lastTerrain: null,
    },
  });
  game.startGame();
  return game;
}

// A manual leap must preserve the original apex, touch-down and input window.
const jump=makeGame(42,{auto:false,rescue:false});
jump.onActionDown();
jump.onActionUp();
let positions=[],poses=[];
for(let n=0;n<23;n++) {
  const old=jump.motion.sample(1);
  jump.update();
  const view=jump.motion.sample(1),half=jump.motion.sample(.5);
  positions.push(jump.player.y);
  poses.push(view.rig);
  assert.equal(view.y,jump.player.y);
  assert.equal(view.camera,0);
  assert.equal(half.y,(old.y+view.y)*.5);
  assert.equal(half.travel,(old.travel+view.travel)*.5);
  assert.ok(Math.abs(view.rig.tilt)<.4);
}
assert.equal(Math.min(...positions),251);
assert.equal(positions.indexOf(365),16);
assert.ok(poses[3].rearX<poses[8].rearX && poses[8].rearX<poses[14].rearX);
assert.ok(poses[8].foreY<poses[14].foreY);
assert.equal(poses[17].land,1);
assert.equal(poses[21].land,0);
const replay=makeGame(0x9e3779b1);
let releases=0,bridged=0;
for(let f=0;f<3700;f++) {
  const prev=replay.motion.sample(1),status=replay.player.status;
  replay.update();
  const curr=replay.motion.sample(1),p=replay.player;
  assert.ok(curr.y+curr.camera>102);
  assert.ok(Number.isFinite(curr.rig.tilt));
  if(status==="rope" && p.status==="spin") {
    releases++;
    if(p.y>prev.y)bridged++;
    assert.ok(curr.y<=prev.y,"release must not bounce downwards");
  }
  if(p.clip==="spin" && p.animationTick>=12) {
    assert.ok(Math.abs(Math.sin(curr.rig.tilt))<.3,"flip should finish in the air");
    assert.equal(curr.y,p.y);
  }
  if(p.rope && prev.rope)assert.ok(Math.abs(replay.motion.sample(.5).rope.x-(prev.rope.x+p.rope.x)/2)<1e-6);
}
assert.ok(bridged>0 && releases>10);
console.log("Jump, interpolated paw/rope motion, landing, camera and",releases,"releases passed.");

const runs = [];
for (let seed = 1; seed <= 32; seed += 1) {
  const game = makeGame(seed * 0x9e3779b1);
  let frames = 0;
  while (!["ending", "gameover"].includes(game.state) && frames < 15000) {
    game.update();
    frames += 1;
  }

  assert.equal(game.state, "ending", `seed ${seed} did not finish (state=${game.state})`);
  assert.equal(game.autopilot.completed, true, `seed ${seed} missed completion flag`);
  runs.push({
    seed,
    frames,
    jumps: game.autopilot.jumps,
    hooks: game.autopilot.hooks,
    rescues: game.autopilot.rescues,
    score: game.score,
  });
}

const summary = {
  runs: runs.length,
  maxFrames: Math.max(...runs.map((run) => run.frames)),
  minHooks: Math.min(...runs.map((run) => run.hooks)),
  maxHooks: Math.max(...runs.map((run) => run.hooks)),
  maxRescues: Math.max(...runs.map((run) => run.rescues)),
  averageRescues:
    runs.reduce((total, run) => total + run.rescues, 0) / runs.length,
};

assert.ok(summary.minHooks > 0, "autopilot never exercised the rope path in at least one run");

const manualRescueRuns = [];
for (let seed = 1; seed <= 16; seed += 1) {
  const game = makeGame(seed * 0x85ebca6b, { auto: false, rescue: true });
  let frames = 0;
  while (game.autopilot.rescues < 3 && !["ending", "gameover"].includes(game.state) && frames < 3000) {
    game.update();
    frames += 1;
  }

  assert.notEqual(game.state, "gameover", `manual rescue seed ${seed} reached game over`);
  assert.ok(game.autopilot.rescues >= 3, `manual rescue seed ${seed} did not trigger three rescues`);
  assert.equal(game.autopilot.enabled, false, `manual rescue seed ${seed} unexpectedly enabled autopilot`);
  manualRescueRuns.push({ seed, frames, rescues: game.autopilot.rescues, state: game.state });
}

const manualRescueSummary = {
  runs: manualRescueRuns.length,
  minRescues: Math.min(...manualRescueRuns.map((run) => run.rescues)),
  maxFrames: Math.max(...manualRescueRuns.map((run) => run.frames)),
  gameOvers: manualRescueRuns.filter((run) => run.state === "gameover").length,
};

assert.ok(runs.every(run=>run.score>0), "full coin layouts must award points");
const noRescue = makeGame(151, { auto:false, rescue:false });
for(let n=0;n<3000 && noRescue.state!=="gameover";n++) noRescue.update();
assert.equal(noRescue.state,"gameover");
assert.equal(noRescue.autopilot.rescues,0);
const switched = makeGame(22);
switched.setAutoPilot(false);
assert.equal(switched.autopilot.rescueEnabled,true);
switched.setRescueEnabled(false);
switched.setAutoPilot(true);
assert.equal(switched.autopilot.rescueEnabled,false);
switched.setAutoPilot(false);
switched.setRescueEnabled(true);
assert.equal(switched.autopilot.enabled,false);
console.log(JSON.stringify({summary, manualRescueSummary, minScore:Math.min(...runs.map(r=>r.score)), noRescue:noRescue.state},null,2));
