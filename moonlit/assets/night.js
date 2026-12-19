// Painted once onto local canvases. The scene and character have no image dependencies.
const NightArt = (() => {
  const TAU = Math.PI * 2, skyBlue = "#132237", ink = "#101d31", near = "#0d1b2b";
  let ctx, title, sky, middle, skyline, sceneClock = 0, lastSceneTime = -1;
  const stars = [], embers = [];
  const v = (x,y) => ctx.translate(x,y);
  function withTransform(x,y,s,angle,fn) {
    ctx.save(); v(x,y); ctx.scale(s,s); if (angle) ctx.rotate(angle); fn(); ctx.restore();
  }
  function seeded(initial) {
    let seed = initial >>> 0;
    return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function grad(x1,y1,x2,y2,rows) {
    const fill = ctx.createLinearGradient(x1,y1,x2,y2);
    for (const [position, color] of rows) fill.addColorStop(position,color);
    return fill;
  }
  function circle(x,y,r,color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill();
  }
  function oval(x,y,w,h,color,angle=0) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x,y,w,h,angle,0,TAU); ctx.fill();
  }
  function rect(x,y,w,h,color) {
    ctx.fillStyle = color; ctx.fillRect(x,y,w,h);
  }
  function softRect(x,y,w,h,r,color) {
    roundedRect(ctx,x,y,w,h,r); ctx.fillStyle=color; ctx.fill();
  }
  function glow(x,y,r,center) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,center); g.addColorStop(1,"rgba(255,175,100,0)"); rect(x-r,y-r,r*2,r*2,g);
  }
  const paths = new Map();
  function vector(d) {
    let shape = paths.get(d);
    if (!shape) { shape=new Path2D(d); if (paths.size<1400) paths.set(d,shape); }
    return shape;
  }
  function path(d,color,border,width=1) {
    const p = vector(d);
    if (color) { ctx.fillStyle=color; ctx.fill(p); }
    if (border) { ctx.lineWidth=width; ctx.strokeStyle=border; ctx.stroke(p); }
  }
  function line(x0,y0,x1,y1,width,color) {
    ctx.lineWidth=width; ctx.strokeStyle=color; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
  }
  function paint(w,h,fn) {
    const old=ctx, surface=document.createElement("canvas");
    surface.width=w*2; surface.height=h*2;
    ctx=surface.getContext("2d"); ctx.scale(2,2); ctx.lineCap="round"; ctx.lineJoin="round";
    fn(); ctx=old; return surface;
  }
  function sparkle(x,y,s,color) {
    withTransform(x,y,s,0,()=>path("M0 -6 Q.65 -1 4 0 Q.8 .6 0 6 Q-.7 .6 -4 0 Q-.65 -1 0 -6",color));
  }
  function wisp(x,y,s,color) {
    withTransform(x,y,s,0,()=>{
      path("M-126 6Q-90 4 -79 0Q-62 -7 -46 -4C-39 -21 -20 -20 -11 -16C1 -53 49 -45 54 -17Q79 -21 87 -6Q98 -3 137 0Q86 6 20 7Z",color);
      path("M-71 11Q40 7 73 9Q29 15 -71 11M65 -26L148 -29Q143 -25 65 -26",color);
    });
  }
  function mountain(base,amp,color,seed) {
    const r = seeded(seed);
    ctx.beginPath(); ctx.moveTo(-6,560);
    let lift = 0;
    for (let x=-5;x<=970;x+=5) {
      lift = .85*lift + (r()-.5)*9;
      const a=Math.sin(x*.0128 +seed) + .38*Math.sin(x*.036+seed*2) + .11*Math.sin(x*.064-seed);
      ctx.lineTo(x,base + a*amp + lift);
    }
    ctx.lineTo(970,560); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function background(isTitle) {
    const rng=seeded(731);
    const mx=isTitle ? 681 : 711, my=isTitle ? 175 : 136, mr=isTitle ? 118 : 70;
    rect(0,0,960,540,grad(0,0,0,490,[[0,"#101d39"],[.34,"#245370"],[.56,"#64949c"],[.74,"#efaa85"],[.89,"#e88768"],[1,"#604766"]]));
    glow(mx,my,mr*2.2,"#ffce7b55");
    for (let n=0;n<168;n++) {
      const x=rng()*960,y=rng()*245,r=rng();
      if (Math.hypot(x-mx,y-my)<mr+2) continue;
      circle(x,y,r*.87+.14,r>.55?"#ffe7b499":"#cbddd8a8");
      if (r>.954) sparkle(x,y,r*.92,"#ffeac1");
    }
    for(let r=3;r>0;r--) circle(mx,my,mr+r*9,"#fff4bf0b");
    circle(mx,my,mr+.8,"#ffe9b7");
    circle(mx,my,mr,grad(0,my-mr,0,my+mr,[[0,"#fff2c0"],[.5,"#ffdfa0"],[1,"#ffbd82"]]));
    ctx.save();ctx.beginPath();ctx.arc(mx,my,mr,0,TAU);ctx.clip();
    for(let i=0;i<86;i++) {
      const x=mx+(rng()*2-1)*mr,y=my+(rng()*2-1)*mr;
      circle(x,y,1+Math.pow(rng(),4)*mr*.19,"#ee995417");
    }
    for(let i=0;i<350;i++) {
      const x=mx+(rng()*2-1)*mr,y=my+(rng()*2-1)*mr;
      line(x,y,x+rng()*14,y,.55,"#fff5c842");
    }
    ctx.restore();
    wisp(952,119,.97,"#a4c9c348"); wisp(502,112,.56,"#a8d5d342");
    wisp(789,220,.9,"#ffda9e9c"); wisp(502,244,.98,"#bbdad062");
    wisp(115,166,.83,"#73afc042"); wisp(233,273,.6,"#ffdabb4a");
    wisp(913,277,.53,"#ffd0a969"); wisp(650,296,.52,"#facd9b7a");
    mountain(328,33,"#5e7888",9);
    mountain(365,31,"#416478",13);
    for(let i=0;i<3;i++) {
      const x=470+i*23, y=163-Math.sin(i*1.82)*16;
      withTransform(x,y,.65-i*.09,-.16+i*.13,()=>path("M-11 -6Q-5 -6 0 0Q3 -8 12 -9Q5 -5 0 4Q-3 -2 -11 -6", "#1a3248"));
    }
    rect(0,373,960,167,grad(0,373,0,540,[[0,"#7ba1a6"],[.4,"#436879"],[1,"#182e49"]]));
    for (let i=0;i<200;i++) {
      const y=376+rng()*153, x=mx+(rng()-.5)*(y-265)*1.6;
      rect(x,y,rng()*37+3,rng()*1.4+.2,i%2?"#ffdb9f7a":"#ffc6854d");
    }
    for(let i=0;i<50;i++) rect(rng()*960,380+rng()*145,6+rng()*87,.8,"#abdacd25");
    // Distant city on the far bank.
    for(let x=-6;x<970;) {
      const w=9+rng()*24, h=5+rng()*28+Math.cos(x/45)*6;
      rect(x,374-h,w,h+6,"#33566a");
      if(rng()>.4) rect(x+2,374-h-5,3,6,"#33566a");
      for(let i=x+2;i<x+w-2;i+=5) for(let y=378-h;y<374;y+=6) if(rng()>.4) rect(i,y,2.5,2.5,"#e9bb87aa");
      x+=w+1;
    }
    if(isTitle) {
      pagoda(390,390,.51,"#31526a","#f4bc78");
      pagoda(904,388,.84,"#263f56","#f0b26b");
      pagoda(64,396,.4,"#365970","#d9ae7e");
      mountain(480,28,"#203d52",77);
      for(let x=-20;x<975;x+=45) house(x,452+16*Math.sin(x/39)+rng()*22,45+rng()*32,"#18354c",rng);
      rect(0,0,960,540,grad(0,0,580,30,[[0,"#05172baf"],[.44,"#091b31ae"],[.78,"#0e223454"],[1,"#0e223400"]]));
      rect(0,370,960,180,grad(0,370,0,540,[[0,"#0d233500"],[1,"#0a172cd4"]]));
    } else {
      pagoda(490,382,.44,"#395b70","#ffca80");
      pagoda(932,386,.61,"#335365","#ffd180");
      rect(0,0,960,540,"#0c183322");
    }
    // Fine ink grain is baked into the stationary layer.
    for(let i=0;i<26500;i++) rect(rng()*960,rng()*540,rng()*1.6+.15,.55,i%2?"#ffdfb411":"#00142c14");
  }
  function house(x,y,w,c,rng) {
    rect(x,y,w,155,c);rect(x-4,y,w+8,3,c);
    rect(x+7,y-4,w*.24,5,c);
    if (rng()>.4) {
      rect(x+w*.62,y-12,2,13,c);rect(x+w*.62-5,y-10,12,1,c);
    }
    for (let i=4;i<w-3;i+=7) for (let j=7;j<92;j+=10) {
      if (rng()>.34) rect(x+i,y+j,3+rng()*1.8,4,rng()>.55?"#fcc48698":"#ffdf9e3b");
    }
  }
  function pagoda(x,y,s,color,light) {
    withTransform(x,y,s,0,()=>{
      rect(-34,-158,68,167,color);rect(-19,-207,38,78,color);
      for(let j=0;j<5;j++){
        const w=76-j*8, top=-44-j*37;
        rect(-w*.62,top,w*1.24,35,color);
        for(let p=-w*.54;p<w*.56;p+=8) rect(p,top+12,4,11,light);
        withTransform(0,top,w/70,0,()=>{
          path("M-78 -5Q-69 4 -57 0Q-21 -8 0 -28Q21 -8 57 0Q69 4 78 -5L69 7L45 10L-45 10L-69 7Z",color);
          path("M-76 -4Q-65 3 -58 0Q-17 -12 0 -28Q27 -6 60 1Q71 2 76 -4",null,"#a2bbb077",1.7);
        });
        rect(-w*.71,top+25,w*1.42,4,color);
      }
      rect(-2,-251,4,44,color);
      for(let n=0;n<6;n++) rect(-6+n*.5,-215-n*5,12-n,2.6,color);
      circle(0,-250,2.7,light);
    });
  }
  function lantern(x,y,s,angle=0) {
    withTransform(x,y,s,angle,()=>{
      glow(0,0,46,"#ff983f77"); rect(-1,-22,2,58,"#ac4729");
      rect(-3,21,6,11,"#d46136"); rect(-2,22,1,9,"#ffc159");
      softRect(-12,-17,24,34,8,"#8e3332");
      softRect(-11,-16,22,32,7,grad(-11,0,11,0,[[0,"#e9512b"],[.4,"#ffbc53"],[.7,"#ff9943"],[1,"#e95531"]]));
      rect(-7,-19,14,4,ink); rect(-7,15,14,4,ink);
      for(let i=-10;i<=11;i+=5) rect(-11,i,22,.8,"#c839329e");
      path("M0 -8 5 0 0 8 -5 0Z","#ffdf8b");
    });
  }
  function pine(x,y,s,a) {
    withTransform(x,y,s,a,()=>{
      path("M0 6C26 -8 25 5 55 -9Q74 -17 88 -16L88 -13Q66 -12 56 -5C27 10 24 1 0 12Z",near);
      for(let i=0;i<6;i++) {
        withTransform(i*15,-i*2+3,.7+Math.sin(i/1.9)*.4,-.4+i*.03,()=>{
          path("M-3 3Q-5 -4 1 -8Q-5 -13 10 -14Q19 -22 24 -15Q37 -16 38 -8Q49 -4 41 -1L35 -1 39 1 15 2 20 1 2 3Z",near);
        });
      }
    });
  }
  function gate() {
    path("M358 434Q504 444 633 353L788 335L966 361V550H343Z","#0c1a2c");
    path("M423 430Q534 437 652 366L718 363L967 384V550H505Z","#1c3344");
    for(let i=0;i<13;i++){
      const x=525+i*35; rect(x,409,22,131,i%2?"#102136":"#10263a");
      rect(x+3,432,15,50,"#d77a4d");rect(x+3,435,15,40,"#feb85e");
      for(let k=0;k<3;k++) rect(x+3,444+12*k,15,2,near);
      rect(x+9.5,432,2,50,near); glow(x+11,466,43,"#ff8c412f");
    }
    path("M326 415Q430 468 700 325Q855 360 990 325L990 411Q740 459 443 462Q349 451 326 415Z","#0d1a2c");
    path("M329 412Q442 455 698 321Q878 357 991 319L991 379Q785 426 452 442Q358 443 329 412Z","#325064");
    for(let i=0;i<50;i++) {
      const t=i/50, x=t*680+330, y=t<.55?410 +22*Math.sin(t*7)-t*127 : 323+13*Math.sin((t-.55)*8);
      const base=437-61*t+9*Math.sin(t*3);
      line(x,y+3,x+9,base,5,"#233b51");
    }
    path("M329 414Q442 448 700 320Q879 347 989 317",null,"#14283d",13);
    path("M329 411Q442 445 700 317Q879 344 989 314",null,"#83a29f",4);
    path("M334 429Q475 477 700 357Q872 390 978 361",null,"#0a1829",9);
    path("M343 434Q467 478 704 363Q869 394 972 365",null,"#d18354",2.5);
    path("M335 419Q314 413 317 398Q322 388 331 395Q339 402 326 403Q335 410 345 407",null,"#14283b",6);
    for(const [x,y,s] of [[473,451,.86],[718,409,1.02],[860,415,1.04],[914,410,1.5]]) {
      line(x,y-24,x,y+7,2,"#111e30");lantern(x,y+22,s);
    }
    path("M964 10Q924 37 919 61Q887 68 863 58Q828 56 816 67Q829 51 865 53Q922 58 933 10Z",near);
    pine(957,8,-.92,-.04);pine(825,61,.54,-.24);pine(899,40,.82,-.18);
    pine(-12,468,1.03,-.18);pine(-38,498,1.65,.13);pine(51,502,.96,.25);
    path("M0 489Q74 499 101 537L0 539Z",near);
  }
  function drawFarCity() {
    const r=seeded(92);
    for(let i=0;i<2;i++) {
      const color=i ? "#142e44" : "#264659";
      for(let x=-14; x<1010;) {
        const w=30+r()*48, h=375+i*59+r()*68;
        house(x,h,w,color,r);x+=w-2;
      }
    }
    rect(0,405,960,135,grad(0,405,0,540,[[0,"#0b173200"],[1,"#0e1c30"]]));
  }
  function initialize() {
    title=paint(960,540,()=>{ background(true); gate(); });
    sky=paint(960,540,()=>background(false));
    skyline=paint(960,540,drawFarCity);
    middle=paint(960,540,()=>{
      const r=seeded(322);
      for(let n=0;n<6;n++){
        const x=48+160*n,h=280+r()*80;
        line(x,h,x,540,5,"#243c4f");line(x-16,h+11,x+15,h+11,3,"#243c4f");
        line(x-9,h+6,x-9,h+11,3,"#243c4f");line(x+9,h+6,x+9,h+11,3,"#243c4f");
        if(n!==5) path("M"+x+" "+(h+12)+"q75 36 160 20",null,"#243c4f",1.3);
      }
    });
    const r=seeded(3805);
    for(let n=0;n<20;n++) stars.push([r()*950,r()*202,r()*6]);
    for(let n=0;n<34;n++) embers.push([r()*1000,r()*338,r()*.8+.3,r()*TAU]);
  }
  // Bend the knee between the hip and a moving target. The toe stays at the
  // target as the body compresses on contact, even during a short landing.
  function legIK(x,dx,dy,color,outline,cream) {
    const length = Math.hypot(dx,dy);
    const bend = Math.max(2,Math.min(10,(24-length)*.75));
    const kx = x+dx*.47+bend, ky = -21+dy*.46 - dx*.16;
    const fx=x+dx, fy=-21+dy;
    for(const [w,c] of [[13,outline],[9.5,color]]) {
      ctx.beginPath();ctx.moveTo(x,-21);ctx.quadraticCurveTo(kx+3,ky-2,fx,fy);
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    }
    withTransform(fx,fy,1,-dx*.016,()=>{
      oval(1,0,8.1,5.8,outline);oval(1,-.6,6.6,4.8,cream);
    });
  }
  function cat(x,y,s,pose,t,turn=0,rig=null,rope=null) {
    const outer="#091625", fur="#14243a", lighter="#293c52", cream="#ffeed2", scarf="#ed5137";
    const stride=Math.sin(t);
    withTransform(x,y,s,turn,()=>{
      if (rig) {
        v(-15,-40+rig.body);ctx.rotate(rig.tilt);v(15,40);
      }
      if(pose==="die") { v(-9,-37);ctx.rotate(-.45);v(9,37); }
      if(!rig && pose==="run") v(0,-2+lift*2);
      // Thick, curved tail, with a pale tip.
      withTransform(-33,-28,1,rig ? rig.tail : -.12+.13*stride,()=>{
        if (rig) ctx.scale(1-.32*rig.tuck,1-.25*rig.tuck);
        path("M5 6C-18 12 -28 4 -33 -9C-41 -30 -56 -16 -53 -9C-62 -17 -57 -36 -39 -34C-22 -33 -29 -2 -2 -6Z",fur,outer,2);
        path("M-48 -21Q-55 -17 -53 -10C-63 -22 -52 -37 -39 -34L-40 -27Z",cream);
        path("M-32 -25Q-24 -5 -14 -4",null,lighter,2);
      });
      legIK(-27,rig?.rearX ?? -17,rig?.rearY ?? 10,"#0c1b30",outer,cream);
      legIK(-11,rig?.foreX ?? 13,rig?.foreY ?? 14,fur,outer,cream);
      path("M-36 -17Q-46 -29 -35 -43L-16 -51Q1 -46 0 -28Q1 -14 -17 -12L-24 -12Z",fur,outer,2.4);
      path("M-20 -39Q-29 -20 -9 -17Q0 -22 -4 -36Z",cream);
      // Silken scarf tails billow independently.
      withTransform(-25,-46,1,rig ? rig.silk : .055*stride,()=>{
        if (rig) ctx.scale(1-.46*rig.tuck,1);
        path("M2 6C-14 7 -34 -3 -51 4Q-42 -3 -45 -9Q-32 -11 -16 -4L0 -5Z","#ba3a31",outer,1.1);
        path("M4 -2C-14 -2 -28 -25 -50 -16Q-65 -9 -80 -20L-73 -10L-82 -5Q-66 -1 -52 -7C-34 -16 -20 12 0 7Z",scarf,outer,1.3);
        path("M-73 -14Q-65 -6 -50 -13C-31 -20 -24 -5 -10 -3",null,"#ff9870",1.6);
      });
      withTransform(-13,-62,1,rig ? rig.head : -.03,()=>{
        path("M-26 -5L-31 -28Q-31 -32 -26 -29L-10 -20Q-2 -23 9 -20L24 -31Q27 -33 27 -28L27 -8Q33 3 26 12Q17 22 0 22Q-21 23 -26 11Q-30 5 -26 -5Z",fur,outer,2.3);
        path("M-25 -23L-21 -10L-14 -17ZM22 -25L22 -13L15 -18Z","#e79076");
        path("M-26 -3Q-27 -12 -19 -14L-10 -18Q0 -21 11 -17Q-5 -15 -8 -10Z",lighter);
        path("M-8 10Q-4 3 5 8Q15 3 24 9Q22 19 7 19Q-4 19 -8 10Z",cream);
        if(pose==="die") {
          path("M-13 -4L-5 4M-13 4L-5 -4M11 -4L18 4M11 4L18 -4",null,cream,2);
        } else {
          path("M-15 -7Q-8 -4 -3 -4Q-3 6 -10 5Q-16 4 -15 -7M11 -4Q19 -5 22 -9Q23 3 17 4Q11 5 11 -4","#ffdd80");
          oval(-7,.1,2.4,4.4,outer);oval(18,-.6,2.2,4.1,outer);
          circle(-7,-1.5,1.15,"#fff");circle(18,-2,1,"#fff");
        }
        path("M4 7L10 7L7 10Z","#893932");
        path("M7 10Q6 14 2 12M7 10Q9 13 12 11",null,outer,1);
        path("M-18 6L-32 3M-18 9L-32 11M23 6L32 3M23 9L33 10",null,"#ffeac9",1);
        path("M-31 -26L-10 -17Q2 -20 10 -17L24 -29",null,"#fdd98c",1.15);
        path("M-6 -15L-2 -11L2 -15L-2 -18Z","#ffc469");
      });
      path("M-38 -48Q-14 -40 8 -47L5 -38Q-19 -30 -36 -39Z",scarf,outer,1.6);
      path("M-35 -44Q-7 -38 6 -44",null,"#ff9467",1.4);
      circle(-2,-37,4.8,"#794532");circle(-2,-38,4,"#ffcb66");circle(-3.3,-39,1.2,"#fff3ad");
      withTransform(-18,-31,1,rig ? rig.arm : -1.96,()=>{
        path("M-6 0Q-3 -8 4 -3L7 14Q1 21 -6 15Z",lighter,outer,1.65);
        oval(1,16,6,5.3,cream);
      });
      if(!rig) { path("M0 -36L11 -47L16 -39L7 -27Z",fur,outer,1.5);circle(14,-45,5.4,cream); }
      else if (rig.hook>0) {
        // The paw and the tether share the same point, even during a swing.
        const angle=rig.aim-rig.tilt;
        const u=7+rig.hook*(10+10*Math.sin(angle));
        const w=-31-rig.hook*(5+19*Math.cos(angle));
        if (rope) {
          const dx=(rope.x-x)/s+15,dy=(rope.y-y)/s+40-rig.body;
          const cos=Math.cos(rig.tilt), sin=Math.sin(rig.tilt);
          const ex=dx*cos+dy*sin-15,ey=dy*cos-dx*sin-40;
          line(u,w,ex,ey,5,ink);line(u,w,ex,ey,2.3,"#fff3bd");
          circle(ex,ey,6,ink);circle(ex,ey,4,"#fff2ce");
          if(rope.mode==="caught") sparkle(ex,ey,2.1,"#fff6ac");
        }
        line(0,-31,u,w,12,outer);line(0,-31,u,w,8.5,fur);
        circle(u,w,6.1,outer);circle(u,w,4.9,cream);
      }
    });
  }
  function markers(t) {
    for(const [x,y,k] of stars) {
      ctx.globalAlpha=.35+.35*Math.cos(k+t*1.9);
      sparkle(x,y,.57+.35*Math.cos(k+t*1.4),"#fff9cf");
    }
    ctx.globalAlpha=1;
    for(const [x,y,s,k] of embers) {
      const dx=(x+1030-(t*11*s)%1030)%1030-30,dy=487-((y+t*s*8)%373);
      ctx.globalAlpha=.46+Math.cos(k+t*1.6)*.36;
      oval(dx,dy,s*1.95,s*.97,"#ffd585",Math.sin(k+t));
    }
    ctx.globalAlpha=1;
  }
  function rooftop(span,distance) {
    const x=span.start,w=span.end-span.start,y=365;
    ctx.save();v(x,y);
    rect(2,6,w-4,131,grad(0,0,0,124,[[0,"#253344"],[.38,"#162236"],[1,"#101c2d"]]));
    // Keep the roof pattern anchored when offscreen tiles leave the map.
    const phase=(period,base)=>base+((-(x+distance+100)%period)+period)%period;
    for(let p=phase(26,10);p<w-18;p+=26) {
      rect(p,20,17,93,"#0b1525");
      rect(p+2,26,13,48,"#e88e53");
      rect(p+2,26,13,45,"#ffca73");
      for(let j=0;j<3;j++) rect(p,35+j*12,17,2,ink);
      rect(p+7.5,24,2,52,ink);
      rect(p,82,17,26,"#22354b");
    }
    rect(1,17,w-2,7,near);
    rect(0,0,w,15,"#102334");
    rect(0,0,w,7,"#436572");
    for(let j=phase(12,4);j<w-3;j+=12) {
      line(j,2,j-3,10,5,"#263e53");
      circle(j-3,10,2.75,"#182734");
    }
    rect(0,-1.6,w,3.4,"#ffe2a1");
    rect(2,15,w-4,2,"#b4714e");
    for(let p=phase(136,26);p<w-18;p+=136) { line(p,15,p,30,1.8,ink); lantern(p,39,.56); }
    ctx.restore();
  }
  function tower(x) {
    withTransform(x,0,1,0,()=>{
      path("M-60 486L-44 126H44L60 486Z","#19314b","#142943",2);
      rect(-38,135,76,360,"#102942");
      for (let y=150;y<480;y+=50) {
        for(let j=-29;j<30;j+=12) {
          rect(j,y,9,26,"#cf855e");rect(j,y+1,8,20,"#ffcc7b");
          rect(j+3,y,1,26,ink);rect(j,y+10,9,2,ink);
        }
        path("M-47 "+(y+34)+"q47 6 94 0l-6 8h-82Z","#203c54");
      }
      path("M-107 131L-76 84L101 84L64 132Z","#244e58","#0a1b2e",3);
      path("M-107 130L-77 85L100 85L63 131Z",null,"#7edad1",3);
      for(let j=-65;j<80;j+=17) path("M"+j+" 90l-21 34",null,"#347376",4);
      path("M-104 132L62 132L65 140L-87 140Z","#122037");
      path("M-95 129H62",null,"#ffcf76",4);
      withTransform(-7,107,.89,0,()=>{
        circle(0,0,19,ink);circle(0,0,16,"#ffd684");circle(0,0,12,"#19495a");
        path("M-5 -5L4 -5L4 3Q4 9 -2 7Q-6 6 -6 2M-9 4L-6 1L-3 4",null,"#fff4ba",2.3);
      });
      for(const pos of [-64,61]){line(pos,136,pos,158,1.5,ink);lantern(pos,163,.68);}
      path("M-52 84Q-28 77 1 54Q28 76 59 84Z",skyBlue);
      line(1,42,1,78,3,ink);circle(1,40,3.8,"#ffce7c");
    });
  }
  function coin(x,y,gold,t) {
    withTransform(x,y,1,0,()=>{
      const rim=gold?"#ffe79d":"#def7f4", shade=gold?"#d78128":"#539eac", fill=gold?"#ffbd44":"#a4e0df";
      ctx.scale(.92+Math.sin(t*5+x*.008)*.07,1);
      circle(0,1,11.4,ink);circle(0,0,10.6,shade);circle(0,-1.1,9.6,rim);circle(0,-1,7.8,fill);
      path("M0 -7L2 -3L6 -1L2 1L0 5L-2 1L-6 -1L-2 -3Z",shade);
      sparkle(-3,-5,.55,"#fffce5");
    });
  }
  function label(string,x,y,size,color,align="left") {
    ctx.font="bold "+size+'px "Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';
    ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(string,x,y);
  }
  function gameHud(g) {
    softRect(17,17,191,42,12,"#09182ddc"); coin(40,38,true,0);
    label(String(g.score).padStart(5,"0"),59,37,19,"#fff1ca");
    label("最高 "+g.bestScore,196,39,11,"#aec5d5","right");
    softRect(731,17,212,42,12,"#09182ddc");
    label("第 "+Math.min(6,g.level+1)+" 段",745,38,13,"#ffdda7");
    const pct=Math.min(1,g.count/(LEVEL_LIMITS[g.level]||1));
    for(let i=0;i<6;i++) {
      const fill = g.level>i?1:g.level===i?pct:0, x=803+i*21;
      softRect(x,35,18,6,3,"#294559");
      if(fill>0) softRect(x,35,Math.max(2,18*fill),6,3,"#94e4ca");
    }
    if(g.rescueTicks>0) {
      softRect(380,22,200,35,13,"#123745ee");
      label("已救援  ·  继续前进",480,40,15,"#abf6db","center");
    }
  }
  function drawWorld(g,t,alpha) {
    ctx.drawImage(sky,0,0,960,540);
    const p=g.motion.sample(alpha);
    const distance=p.travel;
    for(const [layer,divisor] of [[middle,12],[skyline,7]]) {
      const offset=-(distance/divisor % 960);
      ctx.drawImage(layer,offset,0,960,540);
      ctx.drawImage(layer,offset+960,0,960,540);
    }
    markers(t);
    ctx.save();v(VIEW_OFFSET_X,VIEW_OFFSET_Y);ctx.scale(VIEW_SCALE,VIEW_SCALE);
    v(0,p.camera);
    ctx.save();v(g.travel-distance,0);
    for (const b of g.blocks) if(b.type===3) tower(b.x);
    for (const span of g.groundIntervals()) rooftop(span,g.travel);
    for(const item of g.items) coin(item.x,item.y,item.kind==="gold",t);
    for(const e of g.effects) if(e.kind==="pickup") {
      ctx.globalAlpha=.77;
      for(let n=0;n<4;n++) {
        const a=n*TAU/4+.7,r=8+e.frame*2;
        sparkle(e.x+26+Math.cos(a)*r,e.y+25+Math.sin(a)*r,1.35-e.frame*.15,"#fff5ba");
      }
      ctx.globalAlpha=1;
    }
    ctx.restore();
    const shade=Math.max(0,1-Math.abs(GROUND_Y-p.y)/132);
    if(shade>0 && g.hasGroundAt(p.x-(g.travel-distance))) {
      ctx.globalAlpha=shade;
      oval(p.x-14,GROUND_Y+1,22+14*shade,4,"#00091fa6");
      ctx.globalAlpha=1;
    }
    if(g.rescueTicks>18) {
      const a=(30-g.rescueTicks)/12;
      ctx.globalAlpha=1-a;ctx.beginPath();ctx.arc(p.x-8,p.y-43,50+a*49,0,TAU);
      ctx.strokeStyle="#acf5e4";ctx.lineWidth=4;ctx.stroke();ctx.globalAlpha=1;
    }
    if(p.rig.tuck>.04) {
      ctx.save();v(p.x-14,p.y-36);ctx.rotate(p.rig.tilt);
      ctx.globalAlpha=.64*p.rig.tuck;
      for(const a of [.4,3.54]) {
        ctx.beginPath();ctx.arc(0,0,53,a,a+1.32);
        ctx.lineWidth=2.8;ctx.strokeStyle="#ffda92";ctx.stroke();
      }
      ctx.restore();
    }
    cat(p.x,p.y,.91,p.status,0,0,p.rig,p.rope);
    for(const e of g.effects){
      if(["speed","best","bonus"].includes(e.kind)){
        ctx.globalAlpha=Math.min(1,(27-e.frame)/7);
        const x=e.kind==="bonus"?205:364,y=e.kind==="bonus"?223-e.frame*1.4:83-e.frame*.6;
        softRect(x-51,y-15,102,30,12,"#112138de");
        label(({speed:"速度提升",best:"新纪录",bonus:"连收奖励"})[e.kind],x,y,15,"#ffe29a","center");
        ctx.globalAlpha=1;
      }
    }
    ctx.restore(); gameHud(g);
  }
  function draw(g,c,alpha) {
    ctx=c;ctx.lineCap="round";ctx.lineJoin="round";
    if(!title)initialize();
    if(!g.paused) { const now=performance.now();sceneClock+=lastSceneTime<0?0:Math.min(80,now-lastSceneTime);lastSceneTime=now; }
    const t=sceneClock*.001;
    if(g.state==="title" || g.state==="help" || g.state==="ending" || g.state==="endingTransition") {
      ctx.drawImage(title,0,0,960,540);
      markers(t);
      cat(706,316+Math.sin(t*2)*2.3,1.93,"glide",t*4,-.14);
      for(const [x,y,s] of [[500,281,.36],[570,125,.43],[861,169,.62],[398,350,.28],[912,280,.32]]) {
        lantern(x+Math.sin(t*.65+y)*3,y+Math.cos(t*.94+x)*4,s,Math.sin(t+y)*.07);
      }
    } else drawWorld(g,t,alpha);
  }
  return { draw };
})();
