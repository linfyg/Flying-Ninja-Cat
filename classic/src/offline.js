// Every media URL resolves within index.html. No server or folder picker.
const OfflinePack = (() => {
  const el = id => document.getElementById(id);
  const payload = JSON.parse(el("local-pack").textContent);
  const clean = path => path.split("?")[0];
  const expected = () => Array.from(new Set([
    ...imageEntries().map(([,src]) => clean(src)), ...Object.values(AUDIO_MANIFEST)
  ]));
  function url(path) {
    const key = clean(path), value = payload[key];
    if (typeof value !== "string" || !/^data:(?:image\/(?:jpeg|png)|audio\/mpeg);base64,/.test(value)) {
      throw new Error("缺少内嵌素材 " + key);
    }
    return value;
  }
  function connect(game) {
    const focus=()=>el("game").focus({preventScroll:true});
    let timer;
    const flash=el("rescue-flash");
    game.onRescue=count=>{
      clearTimeout(timer);
      flash.hidden=!count;
      if (!count) return;
      flash.textContent="已救援 "+count+" 次";
      timer=setTimeout(()=>{flash.hidden=true;},950);
    };
    el("restart-button").onclick=()=>{ game.restart(); focus(); };
    el("play").onclick=()=>{
      game.setAutoPilot(false);
      game.setRescueEnabled(false);
      game.restart();
      focus();
    };
    el("auto-play").onclick=()=>{
      game.setRescueEnabled(true);
      game.setAutoPilot(true,{start:true,timeScale:4});
      focus();
    };
    el("game-controls").addEventListener("click",e=>{if(e.target.closest("button")) focus();});
    const dialog=el("help-dialog");
    let restore=false;
    el("help-open").onclick=()=>{
      restore=game.state==="playing" && !game.paused;
      if(restore) game.setPaused(true);
      dialog.showModal();
    };
    dialog.addEventListener("close",()=>{
      if(restore) game.setPaused(false);
      focus();
    });
    dialog.querySelectorAll(".close").forEach(btn=>btn.onclick=()=>dialog.close());
  }
  let last="";
  function syncScene(game) {
    if(last===game.state) return;
    last=game.state;
    el("hint").hidden=!["title","ending","gameover"].includes(last);
    el("start-hint").textContent=last==="title" ? "点画面中的「开始游戏」沿用当前设置" :
      "本局得分 "+(game.score||0)+"  ·  救援 "+(game.autopilot?.rescues||0)+" 次";
    if(!el("hint").hidden) el("autopilot-panel").hidden=true;
    if(last!=="playing") el("rescue-flash").hidden=true;
    el("pause-button").disabled=last!=="playing" && !game.paused;
  }
  function failed(e) { el("status").textContent="无法启动。"+e.message; }
  return { url, connect, syncScene, expected, failed };
})();
