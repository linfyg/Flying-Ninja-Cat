// Offline smoke tests. DOM and media decoders are simulated with synthetic fixtures.
// The release contains no test media and does not use external services.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /connect-src 'none'/);
assert.doesNotMatch(html, /<(?:script|audio|source|img)\b[^>]+\bsrc\s*=|@import\s|url\(\s*["']?https?:|<link\b[^>]*stylesheet/i);
assert.doesNotMatch(html, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
const inline = /<script>([\s\S]*?)<\/script>/;
const packSlot = /<script id="local-pack" type="application\/json">([^<]*)<\/script>/;
const blobs = new Map();
let blobId = 0;
const objectURLs = {
  createObjectURL(blob) { const key = "blob:local/" + (++blobId); blobs.set(key,blob); return key; },
  revokeObjectURL(key) { blobs.delete(key); }
};
class Reader {
  async readAsDataURL(blob) {
    this.result = "data:" + blob.type + ";base64," + Buffer.from(await blob.arrayBuffer()).toString("base64");
    this.onload();
  }
}
class Picture {
  set src(value) {
    assert.match(value,/^(?:blob:local\/|data:image\/)/);
    this.naturalWidth = this.naturalHeight = 1;
    if (this.onload) this.onload();
  }
  async decode() {}
}
class Decoder {
  async decodeAudioData(buffer) {
    if (new Uint8Array(buffer)[3] === 255) throw new Error("test decode failure");
    return {duration:1};
  }
}
function mount(page) {
  const code = page.match(inline)[1];
  new vm.Script(code); // Syntax of the complete single-file build.
  const nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      dataset:{}, hidden:true, addEventListener(){}, querySelectorAll(){return []},
      removeAttribute(key){delete this[key];}, getContext(){return {};}, focus(){}
    });
    return nodes.get(id);
  };
  node("local-pack").textContent = page.match(packSlot)[1];
  const clone = () => {
    const holder = {textContent:node("local-pack").textContent};
    return {
      cloneNode:clone,
      querySelector(selector) { if(selector==="title") return {}; assert.equal(selector,"#local-pack"); return holder; },
      get outerHTML() {
        return page.slice(page.indexOf("<html")).replace(packSlot,
          () => '<script id="local-pack" type="application/json">' + holder.textContent + '</script>');
      }
    };
  };
  const document = {
    getElementById:node, querySelector:sel=>node(sel.replace(/^#/,"")),
    documentElement:{cloneNode:clone}
  };
  const sandbox = {
    Blob, URL:objectURLs, Image:Picture, FileReader:Reader, OfflineAudioContext:Decoder,
    document, addEventListener(){}, console, setInterval(){}, localStorage:{getItem(){},setItem(){}}
  };
  sandbox.window = sandbox;
  const source = code.split("drawLoading(0);")[0] +
    "\nglobalThis.test = {OfflinePack, loadAssets, LanternMusic};})();";
  vm.runInNewContext(source,sandbox);
  const {OfflinePack:pack, loadAssets, LanternMusic} = sandbox.test;
  pack.connect({state:"title"});
  const select = async files => {
    node("folder").files = files;
    await node("folder").onchange();
    return node("import-report").dataset.state;
  };
  return {pack, node, select, loadAssets, LanternMusic, sandbox};
}
const app = mount(html);
assert.equal(app.pack.active,false);
assert.equal((await app.loadAssets(()=>assert.fail("Unexpected media load"))).illustrated,true);
const names = Array.from(app.pack.expected());
assert.equal(names.filter(n=>n.endsWith(".mp3")).length,17);
assert.equal(names.filter(n=>/\.(png|jpg)$/.test(n)).length,169);

function fixture(path, bytes) {
  bytes ??= path.endsWith(".mp3") ? [73,68,51,1] :
    path.endsWith(".png") ? [137,80,78,71,13,10,26,10] : [255,216,255,0];
  return {webkitRelativePath:"fixture/" + path, size:bytes.length,
    async arrayBuffer(){return Uint8Array.from(bytes).buffer;}};
}
const files = names.map(n=>fixture(n));
const bad = (key, data) => names.map(n=>fixture(n,n===key?data:undefined));
const mp3 = names.find(n=>n.endsWith(".mp3"));
const png = names.find(n=>n.endsWith(".png"));
async function blocked(set, pattern) {
  assert.equal(await app.select(set),"error");
  assert.match(app.node("failure-list").textContent,pattern);
  assert.equal(app.node("export").hidden,true);
  assert.equal(app.node("export").href,undefined);
}
await blocked(files.slice(1),/缺少/);
await blocked([...files,files[0]],/重复/);
await blocked(bad(png,[1,2,3,4]),/图片格式错误/);
await blocked(bad(mp3,[1,2,3,4]),/MP3 文件头错误/);
await blocked(bad(mp3,[73,68,51,255]),/test decode failure/);
assert.equal(await app.select([...files, fixture("assets/unrelated.txt")]),"ok");
assert.equal(app.node("export").hidden,false);
const exported = await blobs.get(app.node("export").href).text();
assert.doesNotMatch(exported,/unrelated\.txt/);
assert.equal(exported.match(inline)[1],html.match(inline)[1]);
const reopened = mount(exported);
assert.equal(reopened.pack.active,true);
assert.deepEqual(Object.keys(JSON.parse(reopened.node("local-pack").textContent)), names);
for (const key of names) assert.match(reopened.pack.url(key+"?v=1"),/^data:/);
let loaded = 0;
await reopened.loadAssets(n=>{loaded=n;});
assert.equal(loaded,1);
await blocked(files.slice(1),/缺少/);
assert.equal(blobs.size,0);

// Verify note scheduling and mute/pause behavior without an audio device.
let notes = 0;
const parameter = {setValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(){}};
const audioNode = () => ({
  gain:parameter, frequency:parameter, connect(dest){return dest;},
  start(t){assert.ok(Number.isFinite(t));notes++;}, stop(){}
});
app.sandbox.AudioContext = class {
  currentTime=0; sampleRate=44100; state="running";
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)};}
  createGain=audioNode; createBiquadFilter=audioNode;
  createOscillator=audioNode; createBufferSource=audioNode;
  async resume(){this.state="running";} async suspend(){this.state="suspended";}
};
const music = new app.LanternMusic();
music.unlock();
music.music("gameMusic");
music.play("run",{loop:true});
for (let i=0;i<230;i++){music.ctx.currentTime+=.06; music.schedule();}
assert.ok(notes>160);
const before=notes;
music.setMuted(true); music.play("jump"); assert.equal(notes,before);
music.setMuted(false); music.play("jump"); assert.ok(notes>before);
music.setSuspended(true); assert.equal(music.ctx.state,"suspended");
music.setSuspended(false); assert.equal(music.ctx.state,"running");
console.log("Offline build, synthesized score, media checks and export round trip passed (simulated browser APIs).");
