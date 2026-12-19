// This file never requests third-party resources. Folder selection is explicitly local.
const OfflinePack = (() => {
  const el = id => document.getElementById(id);
  const initial = document.documentElement.cloneNode(true);
  const payload = JSON.parse(el("local-pack").textContent);
  const active = Object.keys(payload).length !== 0;
  const clean = path => path.split("?")[0];
  const url = path => {
    const key = clean(path), value = payload[key];
    if (!value || !/^data:(?:image\/(?:jpeg|png)|audio\/mpeg);base64,/.test(value)) {
      throw new Error("缺少内嵌素材 " + key);
    }
    return value;
  };
  let last = "", exportUrl = null;
  const expected = () => Array.from(new Set([
    ...imageEntries().map(([,src]) => clean(src)), ...Object.values(AUDIO_MANIFEST)
  ]));
  function setReport(message, state="") {
    el("import-report").textContent = message;
    el("import-report").dataset.state = state;
  }
  function clearExport() {
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = null;
    el("export").hidden = true;
    el("export").removeAttribute("href");
    el("failures").hidden = true;
    el("failure-list").textContent = "";
  }
  function asData(buffer,mime) {
    return new Promise((resolve,reject) => {
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(new Blob([buffer],{type:mime}));
    });
  }
  async function checkFile(file,key,decoder) {
    if (file.size < 4 || file.size > 32*1024*1024) throw new Error("文件为空或大小异常");
    const data=await file.arrayBuffer();
    const bytes=new Uint8Array(data);
    let mime;
    if(key.endsWith(".mp3")){
      if(!decoder) throw new Error("当前浏览器无法检查音频");
      const tag = bytes[0]===73 && bytes[1]===68 && bytes[2]===51;
      if(!tag && !(bytes[0]===255 && (bytes[1]&224)===224)) throw new Error("MP3 文件头错误");
      const audio = await decoder.decodeAudioData(data.slice(0));
      if (!(audio.duration > 0)) throw new Error("音频无有效时长");
      mime = "audio/mpeg";
    } else {
      mime = key.endsWith(".png") ? "image/png" : "image/jpeg";
      const signature = mime === "image/png" ? [137,80,78,71,13,10,26,10] : [255,216,255];
      if(signature.some((value,i)=>bytes[i]!==value)) throw new Error("图片格式错误");
      const temp = URL.createObjectURL(new Blob([data],{type:mime}));
      try {
        const img=new Image(); img.src=temp;
        await img.decode();
        if(!img.naturalHeight || !img.naturalWidth) throw new Error("图片尺寸错误");
      } finally { URL.revokeObjectURL(temp); }
    }
    return asData(data,mime);
  }
  async function pack(files) {
    clearExport();
    const needs=expected(), items=new Map(), duplicates=new Set();
    const needed=new Set(needs);
    for(const file of files){
      const path=(file.webkitRelativePath||file.name).replaceAll("\\","/");
      const segments=path.split("/");
      const at=segments.findLastIndex(part=>part.toLowerCase()==="assets");
      if(at===-1) continue;
      const key="assets/"+segments.slice(at+1).join("/");
      if(!needed.has(key)) continue;
      if(items.has(key)) duplicates.add(key);
      items.set(key,file);
    }
    const empty=needs.filter(key=>!items.has(key));
    const errors=empty.map(key=>"缺少   "+key).concat([...duplicates].map(key=>"重复   "+key));
    if(!errors.length){
      const bytes=Array.from(items.values()).reduce((n,item)=>n+item.size,0);
      if(bytes > 120*1024*1024) throw new Error("所选素材超过 120 MiB，请检查文件夹。");
      const decoder = window.OfflineAudioContext ? new OfflineAudioContext(1,1,44100) : null;
      const ready=Object.create(null);
      let i=0;
      for(const path of needs){
        setReport("正在校验 "+(++i)+" / "+needs.length+"  ·  "+path);
        try { ready[path]=await checkFile(items.get(path),path,decoder); }
        catch (e) { errors.push("损坏   "+path+"  "+e.message); }
      }
      if(!errors.length){
        const copy=initial.cloneNode(true);
        copy.querySelector("title").textContent="飞天忍者猫 · 本地素材版";
        copy.querySelector("#local-pack").textContent=JSON.stringify(ready).replaceAll("<","\\u003c");
        const blob=new Blob(["<!doctype html>\n",copy.outerHTML,"\n"],{type:"text/html;charset=utf-8"});
        exportUrl=URL.createObjectURL(blob);
        el("export").href=exportUrl;
        el("export").hidden=false;
        const size=(blob.size/1048576).toFixed(2);
        setReport(needs.length+" 项均通过校验。离线网页大小为 "+size+" MiB。"+(blob.size>25*1048576?"如需推送到 GitHub，请留意单文件上传限制。":""),"ok");
        return;
      }
    }
    el("failures").hidden=false;
    el("failure-list").textContent=errors.join("\n");
    setReport("有 "+errors.length+" 项未通过校验，未生成文件。请检查后重选。","error");
  }
  function connect(game) {
    const focus=()=>el("game").focus({preventScroll:true});
    const start=()=>{game.restart();focus();};
    el("edition").textContent=active?"当前网页已内嵌 "+Object.keys(payload).length+" 项本地素材。":"当前使用原创月夜场景与合成配乐，已可离线游玩。";
    el("play").onclick=start;
    el("again").onclick=start;
    el("restart-button").onclick=start;
    el("auto-play").onclick=()=>{
      game.setAutoPilot(true,{start:true,timeScale:4});focus();
    };
    el("game-controls").addEventListener("click",e=>{if(e.target.closest("button")) focus();});
    for(const name of ["pack","help"]){
      const dialog=el(name+"-dialog");
      let restore=false;
      el(name+"-open").onclick=()=>{
        restore=game.state==="playing" && !game.paused;
        if (restore) game.setPaused(true);
        dialog.showModal();
      };
      dialog.addEventListener("close",()=>{
        if(restore) game.setPaused(false);
        focus();
      });
      dialog.querySelectorAll(".close").forEach(btn=>btn.onclick=()=>dialog.close());
    }
    const selector=el("folder");
    el("select-files").onclick=()=>{selector.value="";selector.click();};
    selector.onchange=async()=>{
      if(!selector.files?.length) return;
      el("select-files").disabled=true;
      try { await pack(Array.from(selector.files)); }
      catch(e){ clearExport(); setReport("未能导出。"+e.message,"error"); }
      finally { selector.value="";el("select-files").disabled=false; }
    };
  }
  function syncScene(game) {
    if(last===game.state) return;
    last=game.state;
    const end=last==="ending" || last==="gameover";
    el("intro").hidden=active || last!=="title";
    el("hint").hidden=last!=="title" && last!=="help";
    el("result").hidden=!end || active;
    el("pause-button").disabled=last!=="playing" && !game.paused;
    if(end && !active) {
      const won=last==="ending";
      el("result-tag").textContent=won?"RUN COMPLETE":"RUN OVER";
      el("result-title").textContent=won?"平安抵达":"再接再厉";
      el("result-score").textContent=game.score+" 分";
      const a=game.autopilot;
      el("result-detail").textContent="跳跃 "+a.jumps+"   ·   挂钩 "+a.hooks+"   ·   救援 "+a.rescues;
    }
  }
  function failed(e) { el("status").textContent="无法启动。"+e.message; }
  return { active, url, connect, syncScene, expected, failed };
})();
