// Exercise the standalone release with offline DOM and media stand-ins.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /connect-src 'none'/);
assert.doesNotMatch(html, /<(?:script|audio|source|img)\b[^>]+\bsrc\s*=|@import\s|url\(\s*["']?https?:|<link\b[^>]*stylesheet/i);
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(code);
assert.doesNotMatch(code, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
const packed = html.match(/<script id="local-pack" type="application\/json">([^<]*)<\/script>/)[1];
const data = JSON.parse(packed);
const nodes = new Map();
const node = id => {
  if (!nodes.has(id)) {
    assert.ok(html.includes('id="'+id+'"') || id.startsWith("."),id);
    nodes.set(id, {dataset:{}, hidden:true, addEventListener(){},querySelectorAll(){return []},
      setAttribute(){}, getContext(){return {};}, focus(){}});
  }
  return nodes.get(id);
};
node("local-pack").textContent = packed;
let images=0;
class Picture {
  set src(src) {
    assert.match(src,/^data:image\//);
    images++;
    this.onload();
  }
}
const sandbox={document:{getElementById:node,querySelector:sel=>node(sel.replace(/^#/,""))},Image:Picture,console};
sandbox.window=sandbox;
vm.runInNewContext(code.split("drawLoading(0);")[0]+
  "\nglobalThis.test = { OfflinePack,loadAssets };})();",sandbox);
const { OfflinePack:pack,loadAssets }=sandbox.test;
const names = Array.from(pack.expected()).sort();
assert.deepEqual(Object.keys(data).sort(),names);
assert.equal(names.filter(n=>n.endsWith(".mp3")).length,17);
assert.equal(names.filter(n=>/\.(png|jpg)$/.test(n)).length,169);
for (const key of names) {
  const src=pack.url(key+"?v=test");
  assert.equal(src,data[key]);
  const [tag,b64]=src.split(",");
  const buf=Buffer.from(b64,"base64");
  assert.equal(buf.toString("base64"),b64);
  if (key.endsWith(".mp3")) {
    assert.equal(tag,"data:audio/mpeg;base64");
    assert.ok(buf.subarray(0,3).toString()==="ID3" || buf[0]===255 && (buf[1]&224)===224);
  } else if (key.endsWith(".jpg")) {
    assert.equal(tag,"data:image/jpeg;base64");
    assert.equal(buf.readUInt16BE(0),0xffd8);
  } else {
    assert.equal(tag,"data:image/png;base64");
    assert.equal(buf.readUInt32BE(0),0x89504e47);
  }
}
let progress=0;
const assets=await loadAssets(p=>{assert.ok(p>progress);progress=p;});
assert.equal(progress,1);
assert.ok(images>=169);
assert.equal(assets.help.length,6);
const demo = {
  state:"title",
  setAutoPilot(on,opts){this.auto=on;this.speed=opts?.timeScale??1;if(opts?.start)this.restart();},
  setRescueEnabled(on){this.rescue=on;},
  restart(){this.state="playing";}
};
pack.connect(demo);
pack.syncScene(demo);
assert.equal(node("hint").hidden,false);
node("play").onclick();
assert.deepEqual([demo.auto,demo.rescue,demo.speed,demo.state],[false,false,1,"playing"]);
pack.syncScene(demo);
assert.equal(node("hint").hidden,true);
demo.state="gameover";
pack.syncScene(demo);
assert.equal(node("hint").hidden,false);
node("auto-play").onclick();
assert.deepEqual([demo.auto,demo.rescue,demo.speed,demo.state],[true,true,4,"playing"]);
console.log("Standalone file, 186 media URLs, six help pages and both launch buttons passed.");
