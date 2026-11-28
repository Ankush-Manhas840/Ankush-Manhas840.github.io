/* Rainy neon city background, drawn on one canvas.
   Static building layers are painted once per resize into offscreen canvases;
   each frame only moves them (mouse parallax), flickers the signs,
   flies the traffic and drops the rain. */
(function(){
  const cv = document.getElementById('city');
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W=0, H=0, DPR=1, layers=[], signs=[], cars=[], drops=[], t=0;
  let mx=0, my=0, px=0, py=0, flash=0, jolt=0, running=true;

  const RED='#F75049', CYAN='#5EF6FF', GOLD='#F1B537', PINK='#ff3d8b', PURPLE='#9D2BF5';
  const WORDS=['RAG','KAFKA','PYTHON','LLM','FASTAPI','REDIS','AI','EVAL','DOCKER','ML'];
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const pick=a=>a[(Math.random()*a.length)|0];

  function makeLayer(depth){
    // depth 0 = far, 2 = near
    const c=document.createElement('canvas');
    const extra=0.12; // room for parallax
    c.width=Math.ceil(W*(1+extra*2)); c.height=H;
    const g=c.getContext('2d');
    const base=[0.30,0.48,0.62][depth];          // how high the skyline goes (fraction of H)
    const colTop=['#1a1d3a','#120f1f','#0b0a12'][depth];
    const colBot=['#0f1026','#0c0b16','#07070c'][depth];
    let x=-20;
    const blds=[];
    while(x<c.width+20){
      const w=rnd([40,55,70][depth],[110,140,190][depth]);
      const h=H*rnd(base*0.55,base*1.25)+ (Math.random()<.12? H*0.18:0);
      blds.push({x,w,h});
      x+=w+rnd(-4,[6,10,16][depth]);
    }
    for(const b of blds){
      const y=H-b.h;
      const gr=g.createLinearGradient(0,y,0,H);
      gr.addColorStop(0,colTop); gr.addColorStop(1,colBot);
      g.fillStyle=gr;
      // stepped / angled roofs for variety
      g.beginPath();
      const r=Math.random();
      if(r<.25){ g.moveTo(b.x,H); g.lineTo(b.x,y+18); g.lineTo(b.x+b.w*.3,y); g.lineTo(b.x+b.w,y); g.lineTo(b.x+b.w,H); }
      else if(r<.45){ g.moveTo(b.x,H); g.lineTo(b.x,y); g.lineTo(b.x+b.w*.6,y); g.lineTo(b.x+b.w*.6,y-22); g.lineTo(b.x+b.w,y-22); g.lineTo(b.x+b.w,H); }
      else { g.rect(b.x,y,b.w,b.h); }
      g.fill();
      // antenna
      if(Math.random()<.3){ g.fillStyle=colTop; g.fillRect(b.x+b.w*rnd(.2,.8),y-rnd(20,70),2,70); }
      // windows
      const ww=[2,3,3][depth], wh=[2,3,4][depth], gx=[7,9,12][depth], gy=[8,11,14][depth];
      const lit=[.16,.12,.09][depth];
      for(let wy=y+10; wy<H-6; wy+=gy){
        if(Math.random()<.18) continue; // dark floors
        for(let wx=b.x+6; wx<b.x+b.w-6; wx+=gx){
          if(Math.random()<lit){
            const r2=Math.random();
            g.fillStyle = r2<.55? 'rgba(255,190,140,.55)' : r2<.8? 'rgba(94,246,255,.6)' : r2<.93? 'rgba(247,80,73,.75)':'rgba(241,181,55,.7)';
            g.globalAlpha=[.55,.75,.9][depth];
            g.fillRect(wx,wy,ww,wh);
            g.globalAlpha=1;
          }
        }
      }
      // horizontal neon trims on some near/mid buildings
      if(depth>0 && Math.random()<.22){
        const col=pick([RED,CYAN,PINK,GOLD]);
        g.shadowColor=col; g.shadowBlur=14; g.fillStyle=col;
        g.fillRect(b.x,y+rnd(10,60),b.w,2);
        g.shadowBlur=0;
      }
      if(depth>0 && Math.random()<.35) signs.push({layer:depth,x:b.x+b.w*rnd(.15,.6),y:y+rnd(30,Math.min(b.h*.5,220)),word:pick(WORDS),col:pick([RED,CYAN,PINK,GOLD,PURPLE]),vert:Math.random()<.6,ph:Math.random()*10,bad:Math.random()<.25});
    }
    // haze toward the bottom
    const hz=g.createLinearGradient(0,H*.45,0,H);
    hz.addColorStop(0,'rgba(14,14,23,0)'); hz.addColorStop(1,['rgba(37,50,140,.28)','rgba(70,20,40,.22)','rgba(0,0,0,.2)'][depth]);
    g.fillStyle=hz; g.fillRect(0,0,c.width,H);
    return {c,depth,extra};
  }

  function build(){
    DPR=Math.min(window.devicePixelRatio||1,1.5);
    W=innerWidth; H=innerHeight;
    cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
    signs=[]; layers=[makeLayer(0),makeLayer(1),makeLayer(2)];
    // keep the signs that would sit in view
    signs=signs.filter(s=>s.x>0 && s.x<W*1.24).slice(0,16);
    cars=Array.from({length:7},()=>newCar(true));
    const n=Math.round(Math.min(420,(W*H)/4200));
    drops=Array.from({length:reduce?0:n},()=>newDrop(true));
  }
  function newCar(init){
    const dir=Math.random()<.5?1:-1;
    return {x:init?rnd(0,W):(dir>0?-40:W+40),y:H*rnd(.12,.42),v:rnd(40,110)*dir,dir,lane:Math.random(),col:dir>0?'#ff5a4e':'#e9f6ff'};
  }
  function newDrop(init){
    return {x:rnd(-100,W+100),y:init?rnd(-H,H):rnd(-60,-10),l:rnd(10,26),v:rnd(620,980),a:rnd(.08,.28),z:Math.random()};
  }

  function drawSign(s,ox){
    const L=layers[s.layer];
    const x=s.x-W*L.extra+ox, y=s.y;
    // flicker: mostly on, broken signs stutter
    let on=1;
    const k=Math.sin(t*3+s.ph);
    if(s.bad){ on = (Math.sin(t*23+s.ph*7)>.6 || Math.random()<.04)?0.15:1; }
    else if(k>.985) on=.3;
    const fs=s.layer===2?22:15;
    ctx.save();
    ctx.globalAlpha=on*(s.layer===2?.95:.7);
    ctx.font=`700 ${fs}px Orbitron, sans-serif`;
    ctx.shadowColor=s.col; ctx.shadowBlur=18*on;
    ctx.fillStyle=s.col;
    if(s.vert){
      const letters=s.word.split('');
      const pad=6, bw=fs+pad*2, bh=letters.length*(fs+4)+pad*2;
      ctx.strokeStyle=s.col; ctx.lineWidth=1.5; ctx.strokeRect(x,y,bw,bh);
      ctx.fillStyle='rgba(10,8,16,.75)'; ctx.fillRect(x+1,y+1,bw-2,bh-2);
      ctx.fillStyle=s.col;
      letters.forEach((ch,i)=>{ ctx.fillText(ch,x+pad+(fs-ctx.measureText(ch).width)/2,y+pad+fs*.9+i*(fs+4)); });
    }else{
      ctx.fillText(s.word,x,y);
      ctx.fillRect(x,y+5,ctx.measureText(s.word).width,1.5);
    }
    ctx.restore();
  }

  let last=performance.now();
  function frame(now){
    if(!running){ last=now; requestAnimationFrame(frame); return; }
    const dt=Math.min(.05,(now-last)/1000); last=now; t+=dt;
    px+=(mx-px)*.04; py+=(my-py)*.04;
    if(jolt>0) jolt=Math.max(0,jolt-dt*3);

    // sky
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#0b0c22'); sky.addColorStop(.55,'#140d1e'); sky.addColorStop(1,'#1a0c14');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    // city glow on the clouds
    const glow=ctx.createRadialGradient(W*.5,H*.95,10,W*.5,H*.95,W*.8);
    glow.addColorStop(0,'rgba(247,80,73,.22)'); glow.addColorStop(.5,'rgba(157,43,245,.08)'); glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);
    if(flash>0){ ctx.fillStyle=`rgba(190,210,255,${flash*.35})`; ctx.fillRect(0,0,W,H); flash=Math.max(0,flash-dt*2.6); }

    // traffic in the sky, between far and mid layers
    const drawLayer=(i)=>{
      const L=layers[i];
      const amt=[10,24,44][i];
      const jx=jolt>0?(Math.random()-.5)*28*jolt*(i+1):0;
      const ox=-px*amt+jx, oy=-py*amt*.35;
      ctx.drawImage(L.c,-W*L.extra+ox,oy+[8,14,22][i]);
      return ox;
    };
    drawLayer(0);
    for(const c of cars){
      c.x+=c.v*dt;
      if(c.x<-60||c.x>W+60) Object.assign(c,newCar(false));
      const bl=(Math.sin(t*6+c.lane*9)>0)?1:.4;
      ctx.fillStyle=c.col; ctx.shadowColor=c.col; ctx.shadowBlur=10;
      ctx.globalAlpha=.85; ctx.fillRect(c.x-px*16,c.y-py*6,3,2); ctx.fillRect(c.x-px*16-c.dir*7,c.y-py*6,3,2);
      ctx.globalAlpha=bl*.7; ctx.fillStyle='#F75049'; ctx.fillRect(c.x-px*16-c.dir*3,c.y-py*6-4,1.5,1.5);
      ctx.globalAlpha=1; ctx.shadowBlur=0;
    }
    const o1=drawLayer(1);
    for(const s of signs) if(s.layer===1) drawSign(s,o1);
    const o2=drawLayer(2);
    for(const s of signs) if(s.layer===2) drawSign(s,o2);

    // wet street reflection
    const ref=ctx.createLinearGradient(0,H*.86,0,H);
    ref.addColorStop(0,'rgba(247,80,73,0)'); ref.addColorStop(1,'rgba(247,80,73,.14)');
    ctx.fillStyle=ref; ctx.fillRect(0,H*.86,W,H*.14);

    // rain
    ctx.lineCap='round';
    for(const d of drops){
      d.y+=d.v*dt; d.x+=d.v*dt*.12;
      if(d.y>H+30){ Object.assign(d,newDrop(false)); continue; }
      const near=d.z>.85;
      ctx.strokeStyle=near?`rgba(190,230,255,${d.a+.15})`:`rgba(160,190,230,${d.a})`;
      ctx.lineWidth=near?1.4:.8;
      ctx.beginPath(); ctx.moveTo(d.x,d.y); ctx.lineTo(d.x-d.l*.12,d.y-d.l*(near?1.5:1)); ctx.stroke();
    }
    requestAnimationFrame(frame);
  }

  addEventListener('resize',()=>{ clearTimeout(build._t); build._t=setTimeout(build,150); });
  addEventListener('pointermove',e=>{ mx=(e.clientX/W-.5)*2; my=(e.clientY/H-.5)*2; });
  document.addEventListener('visibilitychange',()=>{ running=!document.hidden; });

  window.City={
    lightning(){ if(!reduce) flash=1; },
    jolt(){ if(!reduce) jolt=1; }
  };

  // wait for Orbitron so the neon signs use it
  const start=()=>{ build(); requestAnimationFrame(frame); };
  if(document.fonts && document.fonts.load){ Promise.race([document.fonts.load('700 20px Orbitron'),new Promise(r=>setTimeout(r,1200))]).then(start); }
  else start();
})();
