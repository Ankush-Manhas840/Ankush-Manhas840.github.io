/* Neural core: a small network that "scores" a demo stream of card
   transactions. Signals pulse layer by layer, the output node lights
   green (clear) or red (alert), and each result drops into the feed. */
(function(){
  const cv=document.getElementById('net'); if(!cv) return;
  const ctx=cv.getContext('2d');
  const feed=document.getElementById('feed');
  const scoreEl=document.getElementById('coreScore'), verdictEl=document.getElementById('coreVerdict');
  const card=cv.closest('.core-card');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RED='#F75049', CYAN='#5EF6FF', GREEN='#1DED83';
  const SIZES=[9,7,7,4,1];
  const STEP=.2; // seconds per layer hop
  let W=0,H=0,DPR=1,nodes=[],edges=[],pulses=[],t=0,next=.4,tx=null,lastAlert=-99;
  const rnd=(a,b)=>a+Math.random()*(b-a);

  function layout(){
    DPR=Math.min(devicePixelRatio||1,2);
    W=cv.clientWidth; H=cv.clientHeight; if(!W||!H) return;
    cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
    const padX=W*.09, padY=H*.12, usableW=Math.min(W*.58, W-padX-125);
    nodes=SIZES.map((n,l)=>Array.from({length:n},(_,i)=>({
      x:padX+usableW*(l/(SIZES.length-1)),
      y:n===1?H*.5:padY+(H-padY*2)*(i/(n-1)),
      a:0, l
    })));
    edges=[];
    for(let l=0;l<SIZES.length-1;l++) nodes[l].forEach((p,i)=>nodes[l+1].forEach((q,j)=>edges.push({l,p,q,w:Math.random()})));
  }

  function newTx(){
    const fraud=Math.random()<.16;
    const score=fraud?rnd(.81,.99):Math.pow(Math.random(),2.2)*.24;
    const amt=fraud?Math.round(rnd(9000,98000)):Math.round(rnd(80,6500));
    tx={id:'TX-'+(10000+Math.floor(Math.random()*89999)),amt,score,fraud,t0:t};
    for(let l=0;l<SIZES.length-1;l++){
      const pool=edges.filter(e=>e.l===l);
      const k=l===SIZES.length-2?4:Math.min(pool.length,5+(Math.random()*4|0));
      for(let n=0;n<k;n++){ const e=pool[(Math.random()*pool.length)|0]; pulses.push({e,start:t+l*STEP+rnd(0,.06),dur:STEP*.9,hot:fraud&&l>=2}); }
    }
  }

  function finish(){
    const s=tx.score;
    scoreEl.textContent=s.toFixed(2);
    verdictEl.textContent=tx.fraud?'ALERT':'CLEAR';
    card.classList.toggle('alert',tx.fraud);
    const row=document.createElement('div');
    row.className='feed-row'+(tx.fraud?' bad':'');
    row.innerHTML=`<span>${tx.id}</span><span>₹${tx.amt.toLocaleString('en-IN')}</span><span>${s.toFixed(2)}</span><b>${tx.fraud?'ALERT':'CLEAR'}</b>`;
    feed.prepend(row);
    while(feed.children.length>4) feed.lastElementChild.remove();
    if(tx.fraud && t-lastAlert>8){ lastAlert=t; window.Core.onAlert&&window.Core.onAlert(); }
    tx=null;
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    // faint grid
    ctx.strokeStyle='rgba(247,80,73,.07)'; ctx.lineWidth=1;
    for(let x=0;x<W;x+=24){ ctx.beginPath(); ctx.moveTo(x+.5,0); ctx.lineTo(x+.5,H); ctx.stroke(); }
    for(let y=0;y<H;y+=24){ ctx.beginPath(); ctx.moveTo(0,y+.5); ctx.lineTo(W,y+.5); ctx.stroke(); }
    // edges
    for(const e of edges){
      ctx.strokeStyle=`rgba(247,80,73,${.05+e.w*.1})`;
      ctx.beginPath(); ctx.moveTo(e.p.x,e.p.y); ctx.lineTo(e.q.x,e.q.y); ctx.stroke();
    }
    // pulses
    for(let i=pulses.length-1;i>=0;i--){
      const p=pulses[i], k=(t-p.start)/p.dur;
      if(k<0) continue;
      if(k>=1){ p.e.q.a=1; p.e.q.hot=p.hot; pulses.splice(i,1); continue; }
      const x=p.e.p.x+(p.e.q.x-p.e.p.x)*k, y=p.e.p.y+(p.e.q.y-p.e.p.y)*k;
      const col=p.hot?RED:CYAN;
      ctx.strokeStyle=col; ctx.globalAlpha=.55; ctx.lineWidth=1.4;
      const bx=p.e.p.x+(p.e.q.x-p.e.p.x)*Math.max(0,k-.25), by=p.e.p.y+(p.e.q.y-p.e.p.y)*Math.max(0,k-.25);
      ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(x,y); ctx.stroke();
      ctx.globalAlpha=1; ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=10;
      ctx.fillRect(x-1.8,y-1.8,3.6,3.6); ctx.shadowBlur=0; ctx.lineWidth=1;
    }
    // nodes
    nodes.forEach((layer,l)=>layer.forEach(n=>{
      n.a=Math.max(0,n.a-.025);
      const out=l===SIZES.length-1, inp=l===0;
      const r=out?13:inp?3.5:5;
      let col=inp?CYAN:RED;
      if(out) col=card.classList.contains('alert')?RED:GREEN;
      ctx.lineWidth=out?2:1.3;
      if(n.a>0){ ctx.shadowColor=n.hot?RED:CYAN; ctx.shadowBlur=16*n.a; }
      const rgb=out?(card.classList.contains('alert')?'247,80,73':'29,237,131'):(n.hot?'247,80,73':'94,246,255');
      if(out&&n.a>0) ctx.shadowColor=`rgb(${rgb})`;
      ctx.strokeStyle=col; ctx.fillStyle=n.a>.05?`rgba(${rgb},${.25+n.a*.6})`:'rgba(14,14,23,.9)';
      if(out){
        ctx.beginPath();
        for(let i=0;i<6;i++){ const ang=Math.PI/3*i+Math.PI/6; ctx.lineTo(n.x+Math.cos(ang)*r,n.y+Math.sin(ang)*r); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // ring that sweeps while scoring
        if(tx){ const k=(t-tx.t0)/(STEP*(SIZES.length-1)); ctx.strokeStyle=CYAN; ctx.beginPath(); ctx.arc(n.x,n.y,r+7,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,k)); ctx.stroke(); }
      }else if(inp){ ctx.fillRect(n.x-r,n.y-r,r*2,r*2); ctx.strokeRect(n.x-r,n.y-r,r*2,r*2); }
      else { ctx.beginPath(); ctx.arc(n.x,n.y,r,0,Math.PI*2); ctx.fill(); ctx.stroke(); }
      ctx.shadowBlur=0;
    }));
    // layer labels
    ctx.fillStyle='rgba(232,220,219,.4)'; ctx.font='9px "Share Tech Mono", monospace'; ctx.textAlign='center';
    ['IN','H1','H2','H3','OUT'].forEach((s,l)=>ctx.fillText(s,nodes[l][0].x,H-6));
  }

  let last=performance.now();
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000); last=now;
    const b=document.body.classList;
    const visible=cv.offsetParent!==null && !document.hidden && !b.contains('in-menu') && !b.contains('booting');
    if(visible){
      if(!W) layout();
      t+=dt*(reduce?.5:1);
      if(!tx && t>=next){ newTx(); }
      if(tx && t-tx.t0>=STEP*(SIZES.length-1)+.05){ finish(); next=t+(reduce?3:rnd(.9,1.6)); }
      draw();
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize',()=>{ W=0; });
  window.Core={onAlert:null, relayout(){ W=0; }};
  requestAnimationFrame(frame);
})();
