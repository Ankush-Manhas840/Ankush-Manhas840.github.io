/* =========================================================
   Content, menus, sound engine, radio.
   ========================================================= */
(() => {
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k,d){ try{ const v=localStorage.getItem('nc.'+k); return v===null?d:JSON.parse(v);}catch{ return d; } },
  set(k,v){ try{ localStorage.setItem('nc.'+k, JSON.stringify(v)); }catch{} }
};

/* ---------------- content ---------------- */
const GH='https://github.com/Ankush-Manhas840/';
const PROJECTS = [
  { id:'fraud', tier:'legendary', tierName:'LEGENDARY', status:'● LIVE · DEPLOYED',
    name:'Real-Time Fraud Detection', short:'Kafka → Redis → FastAPI',
    tag:'A live payment-fraud pipeline that scores one purchase per second.',
    metrics:[['24.4M','card transactions (IBM TabFormer)'],['199','frauds in the top 1,000 alerts, random ≈ 1'],['0.097','PR-AUC, held at 0.088 on 253 unseen people'],['33 / 78','frauds caught in a live replay of 180,000 purchases']],
    points:[
      'Purchases stream through Kafka. A consumer rebuilds each card\'s history from Redis, builds 9 features and calls a containerised FastAPI /predict endpoint, running on Aiven Kafka, Redis Cloud and Streamlit Community Cloud.',
      'Removed a strong feature that made the model worse: use_chip cut the frauds in the top 1,000 alerts from 150 to 17. Traced it to concept drift (online fraud fell from 66.4 to 0.0 per 10,000 after April 2017) and confirmed it on a second group.',
      'Found label leakage in the first dataset (PaySim): fraud rows never updated receiver balances, and per-card history was impossible. Switched to IBM TabFormer.',
      'Checked training and serving match: replaying one card\'s 5,011 purchases through the live Redis feature code reproduced the training features exactly.',
      'Docker Compose, Pydantic validation, pytest with GitHub Actions CI, an Evidently drift report and a Streamlit dashboard that explains why each alert fired.'
    ],
    stack:['Python','scikit-learn','Kafka','Redis','FastAPI','Docker','Evidently','Streamlit','GitHub Actions'],
    links:[['GITHUB',GH+'fraud-detection-realtime'],['LIVE DEMO','https://fraud-check.streamlit.app/']] },
  { id:'finsight', tier:'epic', tierName:'EPIC', status:'◐ IN PROGRESS',
    name:'FinSight', short:'RAG + LangGraph agent',
    tag:'An analyst agent that reads 250 to 300 page Indian annual reports and cites the page.',
    metrics:[['24','answer values checked by hand, each tied to its PDF page'],['0.55 vs 0.17','right line vs wrong line after query expansion'],['3','companies, FY2025: Maruti, Mahindra, Bajaj']],
    points:[
      'Answers cite the PDF page, and numbers are computed in code instead of letting the model guess them.',
      'Built a hand-verified answer key of 24 values (revenue, net profit, margin, debt to equity, ROE, EPS). Every version is measured against it.',
      'Measured that query expansion beats a bigger embedding model: after "PAT" → "profit after tax", the small all-MiniLM-L6-v2 beat all-mpnet-base-v2 (0.35) and bge-base-en-v1.5 (0.63) without expansion.',
      'Documented the traps in each report: two printed pages per PDF page, ₹ million vs ₹ crore, Indian digit grouping and a mis-decoded ₹ sign.',
      'Next: hybrid BM25 search with reranking, a LangGraph agent with calculator and number-check tools, RAGAS faithfulness, a FastAPI /ask endpoint.'
    ],
    stack:['Python','LangChain','LangGraph','Gemini','sentence-transformers','pypdf','FastAPI'],
    links:[['GITHUB',GH+'finsight']] },
  { id:'crop', tier:'rare', tierName:'RARE', status:'● LIVE · DEPLOYED',
    name:'Crop Yield Prediction', short:'4 crops · Indian states',
    tag:'Predicts yield for four Indian crops from government data, with a live app.',
    metrics:[['246,091','government rows'],['107.63 → 2.04','test MAE, linear baseline → final model'],['83%','overall error cut after fixing bad rows']],
    points:[
      'Caught yields recorded in units other than tonnes, with no unit column to say so: a 175× jump from the median to the upper quartile gave it away.',
      'Traced one crop\'s huge error (MAE 65.15 against 0.55 for the others) to physically impossible outliers.',
      'Deployed as a Streamlit app.'
    ],
    stack:['Python','scikit-learn','pandas','Streamlit'],
    links:[['GITHUB',GH+'crop-yield-prediction'],['LIVE APP','https://crop-yield-prediction-wpnuufdz2fc9tmbm4k8t3y.streamlit.app/']] },
  { id:'car', tier:'uncommon', tierName:'UNCOMMON', status:'● LIVE · DEPLOYED',
    name:'Used Car Price Predictor', short:'Random forest · Indian market',
    tag:'Prices used cars from about 15,400 listings, with error analysis and a live app.',
    metrics:[['0.94','test R², linear model 0.79'],['₹0.92 lakh','mean absolute error'],['0.90–0.95','5-fold cross-validation R²']],
    points:[
      'Ranked the errors and found one ₹3.95 crore listing dominating them.',
      'Removed brands with fewer than 10 listings (9 of 15,407 cars): R² went from 0.72 to 0.94.'
    ],
    stack:['Python','scikit-learn','pandas','Streamlit'],
    links:[['GITHUB',GH+'used-car-price-predictor'],['LIVE APP','https://usedcarchecker.streamlit.app/']] },
  { id:'dsa', tier:'common', tierName:'DAILY', status:'◐ ONGOING',
    name:'Daily DSA + System Design', short:'Python · every day',
    tag:'Data structures and algorithms in Python, solved daily, with notes for each problem.',
    metrics:[['Daily','practice log, recently recursion and backtracking'],['8 weeks','system design track with timed designs']],
    points:[
      'Recent work: N-Queens, word search and combination sum III, each with written notes on the approach.',
      'A separate system design track: notes, timed designs and low-level design practice.'
    ],
    stack:['Python','Recursion','Backtracking','System design'],
    links:[['DSA REPO',GH+'Practice'],['SYSTEM DESIGN',GH+'system-design']] }
];
const SLOTS = [
  { ico:'LLM', name:'LLM & AGENTS', sub:'FinSight', text:'Retrieval, agents and checking answers against ground truth.',
    chips:['RAG','LangChain','LangGraph','Gemini API','JSON output','Prompt design','Embeddings','Query expansion','Evaluation vs ground truth'] },
  { ico:'ML', name:'PYTHON & ML', sub:'Fraud · Crop · Car', text:'Models that are validated by time, checked for leakage and watched for drift.',
    chips:['pandas','NumPy','scikit-learn','XGBoost','Logistic regression','PR-AUC','Time-based validation','Leakage detection','Feature engineering','Drift analysis','SciPy'] },
  { ico:'OPS', name:'BACKEND & CLOUD', sub:'Fraud pipeline', text:'Services that run live, not only in a notebook.',
    chips:['FastAPI','Pydantic','Docker','Docker Compose','Apache Kafka','Redis','Streamlit','SQLite','GitHub Actions','Linux','Git','Claude Code'] },
  { ico:'DAT', name:'DATA', sub:'Everywhere', text:'Getting clean numbers out of big files and messy PDFs.',
    chips:['SQL','Window functions','Joins','Parquet','Chunked loading','PDF extraction','pypdf'] }
];
const JOURNAL = [
  { main:true, type:'CONTRACT', when:'NOV 2026 – PRESENT', where:'Remote', state:'✓ 3 / 3 TASKS ACCEPTED',
    title:'AI Evaluation Task Author', org:'HANDSHAKE AI',
    obj:[
      'Built 3 expert-level tasks in chemistry, mechanical engineering and astrophysics that test frontier AI coding agents. The agent must repair a legacy scientific Python program and pass 10 hidden test cases.',
      'All 3 cleared the full multi-stage review.',
      'Wrote each reference solution (nonlinear least squares, Gauss-Newton model updating, a finite-element eigensolver, orbit determination), seeded data generators and sandboxed verifiers packaged in Docker.',
      'Calibrated difficulty with 5 valid methods and 9+ shortcut strategies per case, so sound methods pass and shortcuts fail. A frontier model solved 0 of 2 attempts on the final runs.'
    ], note:'Python · NumPy · SciPy · FEniCSx · Astropy · RDKit · Docker · GitHub Actions' },
  { type:'EDUCATION', when:'2022 – MAY 2026', where:'Punjab, India', state:'✓ GRADUATED',
    title:'B.Tech, Computer Science', org:'CHANDIGARH UNIVERSITY',
    obj:['Graduated May 2026 with a CGPA of 7.2 / 10.'], note:'' },
  { type:'TRAINING', when:'ONGOING', where:'Self-directed', state:'◐ IN PROGRESS',
    title:'Self-study track', org:'DAILY PRACTICE', open:true,
    obj:['Daily data structures and algorithms in Python, with notes.','8-week system design track.','Generative AI: RAG, agents and evaluation, built into FinSight.'], note:'' }
];
const STATIONS = [
  { f:'89.7',  name:'NEON RAIN',     src:'audio/music_city.mp3',  track:'Cyberpunk City · A. M.' },
  { f:'94.2',  name:'GRIDLOCK',      src:'audio/music_grid.mp3',  track:'Minimal Techno 01 · A. M.' },
  { f:'101.3', name:'STATIC HEART',  src:'audio/music_pulse.mp3', track:'Minimal Emotion · A. M.' },
  { f:'106.6', name:'MACHINE DRUM',  src:'audio/music_drum.mp3',  track:'Machine Drum Vibes · A. M.' }
];

/* ---------------- render content ---------------- */
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function renderProjects(){
  $('#projList').innerHTML = PROJECTS.map((p,i)=>`
    <button class="cell t-${p.tier}" role="option" aria-selected="${i===0}" data-proj="${i}" data-sfx-hover>
      <span class="bar"></span>
      <span><span class="c-name">${esc(p.name)}</span><span class="c-sub" style="display:block">${esc(p.short)}</span></span>
      <span class="c-tier">${p.tierName}</span>
    </button>`).join('');
  showProject(0, true);
}
function showProject(i, silent){
  const p=PROJECTS[i], d=$('#projDetail');
  $$('.cell').forEach(c=>c.setAttribute('aria-selected', String(+c.dataset.proj===i)));
  d.className='inv-detail cut-lg t-'+p.tier;
  d.innerHTML=`
    <div class="d-top"><span class="d-tier">${p.tierName}</span><span class="d-status">${p.status}</span></div>
    <h3 class="d-title glitch" data-text="${esc(p.name)}">${esc(p.name)}</h3>
    <div class="d-tag">${esc(p.tag)}</div>
    <div class="d-metrics">${p.metrics.map(m=>`<div class="metric"><b>${esc(m[0])}</b><span>${esc(m[1])}</span></div>`).join('')}</div>
    <ul class="d-points">${p.points.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <div class="d-stack">${p.stack.map(s=>`<span>${esc(s)}</span>`).join('')}</div>
    <div class="d-links">${p.links.map((l,k)=>`<a class="btn ${k?'btn-outline':'btn-primary'} cut" href="${l[1]}" target="_blank" rel="noopener" data-sfx="click" data-sfx-hover>${l[0]} <span class="arrow">↗</span></a>`).join('')}</div>`;
  if(!silent){ void d.offsetWidth; d.classList.add('swap'); glitchOnce(d.querySelector('.glitch')); }
}
function renderSkills(){
  $('#slots').innerHTML = SLOTS.map(s=>`
    <div class="slot" data-sfx-hover>
      <div class="slot-head"><span class="slot-ico">${s.ico}</span>
        <div><h3>${s.name}</h3><div class="slot-sub">USED IN: ${esc(s.sub).toUpperCase()} · ${s.chips.length} MODULES</div></div></div>
      <p>${esc(s.text)}</p>
      <div class="chips">${s.chips.map(c=>`<span class="chip" data-sfx-hover="soft">${esc(c)}</span>`).join('')}</div>
    </div>`).join('');
}
function renderJournal(){
  $('#journal').innerHTML = JOURNAL.map(e=>`
    <article class="entry${e.main?' main':''}" data-sfx-hover>
      <div class="e-side"><span class="e-type">${e.type}</span><div class="e-when">${e.when}</div><div class="e-where">${e.where}</div><div class="e-state">${e.state}</div></div>
      <div><h3>${esc(e.title)}</h3><div class="e-org">${e.org}</div>
        <ul class="objectives">${e.obj.map(o=>`<li class="${e.open?'open':''}">${esc(o)}</li>`).join('')}</ul>
        ${e.note?`<div class="e-note">${e.note}</div>`:''}</div>
    </article>`).join('');
}
renderProjects(); renderSkills(); renderJournal();

/* =========================================================
   SOUND ENGINE
   Web Audio when served over http(s); plain <audio> fallback
   when the page is opened straight from disk (file://).
   ========================================================= */
const SFX_FILES = {
  hover:'hover_tone', soft:'hover_game', click:'click_device', select:'click_select', option:'click_option',
  back:'back', tab:'whoosh_fast', tab2:'sweep_scifi', glitch1:'glitch_break', glitch2:'glitch_quick', glitch3:'glitch_electric',
  glitch4:'glitch_small', crackle:'glitch_crackle', boot:'boot_textglitch',
  impact:'impact_tech', confirm:'confirm', affirm:'affirm', zoom:'zoom', power:'bass_power'
};
const SFX_VOL = { hover:.22, soft:.12, click:.5, select:.45, option:.45, back:.4, tab:.42, tab2:.35, glitch1:.4, glitch2:.38, glitch3:.35,
  glitch4:.38, crackle:.5, boot:.55, start:.5, type:.35, impact:.6, stomp:.5, confirm:.5, affirm:.45, zoom:.35, power:.55, machine:.45,
  rewind:.4, whoosh:.45, door:.4, hum:.3 };

const A = {
  ctx:null, ok:false, web:location.protocol!=='file:', buf:{}, el:{},
  sfxOn:store.get('sfx',true), rainOn:store.get('rain',true), muted:false,
  musicVol:store.get('vol',55)/100, station:store.get('station',0), playing:false,
  music:null, musicGain:null, sfxGain:null, ambGain:null, master:null, analyser:null, rain:null, rainSrc:null, typeSrc:null,

  async init(){
    if(this.ok) return; this.ok=true;
    this.music=new Audio(); this.music.loop=true; this.music.preload='auto';
    this.rain=new Audio('audio/rain.mp3'); this.rain.loop=true;
    if(this.web){
      try{
        const C=window.AudioContext||window.webkitAudioContext;
        this.ctx=new C();
        this.master=this.ctx.createGain();
        const comp=this.ctx.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=3;
        this.master.connect(comp); comp.connect(this.ctx.destination);
        this.sfxGain=this.ctx.createGain(); this.sfxGain.connect(this.master);
        this.musicGain=this.ctx.createGain(); this.musicGain.gain.value=0;
        this.analyser=this.ctx.createAnalyser(); this.analyser.fftSize=128; this.analyser.smoothingTimeConstant=.78;
        this.ctx.createMediaElementSource(this.music).connect(this.musicGain);
        this.musicGain.connect(this.analyser); this.analyser.connect(this.master);
        this.ambGain=this.ctx.createGain(); this.ambGain.gain.value=0; this.ambGain.connect(this.master);
        this.ctx.createMediaElementSource(this.rain).connect(this.ambGain);
        await Promise.all(Object.entries(SFX_FILES).map(async([k,f])=>{
          const r=await fetch('audio/'+f+'.mp3'); this.buf[k]=await this.ctx.decodeAudioData(await r.arrayBuffer());
        }));
      }catch(e){ console.warn('Web Audio unavailable, using simple audio', e); this.web=false; this.ctx=null; }
    }
    if(!this.web){
      for(const [k,f] of Object.entries(SFX_FILES)){ const a=new Audio('audio/'+f+'.mp3'); a.preload='auto'; this.el[k]=a; }
    }
    this.applyLevels();
  },
  play(name,{vol=1,rate=1,detune=0}={}){
    if(!this.ok||!this.sfxOn||this.muted) return null;
    if(Array.isArray(name)) name=name[(Math.random()*name.length)|0];
    const v=(SFX_VOL[name]??.4)*vol;
    if(this.web&&this.buf[name]){
      const s=this.ctx.createBufferSource(); s.buffer=this.buf[name];
      s.playbackRate.value=rate; if(s.detune) s.detune.value=detune;
      const g=this.ctx.createGain(); g.gain.value=v; s.connect(g); g.connect(this.sfxGain); s.start();
      return s;
    }
    const base=this.el[name]; if(!base) return null;
    const a=base.cloneNode(); a.volume=Math.min(1,v); a.playbackRate=rate; a.play().catch(()=>{}); return a;
  },
  stop(src){ try{ src&&(src.stop?src.stop():src.pause()); }catch{} },
  fade(param,to,sec){ if(!param) return; const t=this.ctx.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value,t); param.linearRampToValueAtTime(to,t+sec); },
  applyLevels(fadeSec=.6){
    const m=this.muted?0:this.musicVol*(this.playing?1:0);
    const r=this.muted||!this.rainOn?0:.42;
    if(this.web&&this.ctx){
      this.fade(this.musicGain.gain,m*.9,fadeSec); this.fade(this.ambGain.gain,r,fadeSec*1.5);
    }else if(this.music){ this.music.volume=Math.min(1,m*.9); this.rain.volume=r; }
    if(this.rain){ if(r>0) this.rain.play().catch(()=>{}); else setTimeout(()=>{ if(!(this.rainOn&&!this.muted)) this.rain.pause(); }, fadeSec*1600); }
  },
  setStation(i,{announce=true}={}){
    this.station=(i+STATIONS.length)%STATIONS.length; store.set('station',this.station);
    const st=STATIONS[this.station];
    $('#stFreq').textContent=st.f; $('#stName').textContent=st.name; $('#stTrack').textContent=st.track;
    if(!this.ok) return;
    if(announce){ this.play('crackle'); radioTear(); }
    const wasPlaying=this.playing;
    this.music.src=st.src; this.music.currentTime=0;
    if(wasPlaying) this.music.play().catch(()=>{});
  },
  async startMusic(){
    if(!this.music.src) this.setStation(this.station,{announce:false});
    if(this.ctx&&this.ctx.state==='suspended') await this.ctx.resume();
    this.playing=true; try{ await this.music.play(); }catch{}
    this.applyLevels(2.2); updatePlayBtn();
  },
  pauseMusic(){ this.playing=false; this.applyLevels(.4); setTimeout(()=>{ if(!this.playing) this.music.pause(); },450); updatePlayBtn(); }
};

window.NC={A};
/* ---------------- radio UI ---------------- */
function updatePlayBtn(){ $('#rPlay').textContent = A.playing ? '❚❚' : '▶'; }
function radioTear(){ const r=$('#radio'); r.animate([{filter:'none'},{filter:'drop-shadow(3px 0 0 #5EF6FF) drop-shadow(-3px 0 0 #F75049)',transform:'translateX(2px)'},{filter:'none'}],{duration:260,easing:'steps(3)'}); }
A.setStation(A.station,{announce:false});
$('#rVol').value=Math.round(A.musicVol*100);
$('#rPlay').addEventListener('click',async()=>{ await A.init(); A.play('click'); A.playing?A.pauseMusic():A.startMusic(); });
$('#rNext').addEventListener('click',async()=>{ await A.init(); A.setStation(A.station+1); if(!A.playing) A.startMusic(); });
$('#rPrev').addEventListener('click',async()=>{ await A.init(); A.setStation(A.station-1); if(!A.playing) A.startMusic(); });
$('#rVol').addEventListener('input',e=>{ A.musicVol=e.target.value/100; store.set('vol',e.target.value); A.applyLevels(.15); });
function setTog(btn,on){ btn.classList.toggle('on',on); btn.setAttribute('aria-pressed',String(on)); }
setTog($('#tSfx'),A.sfxOn); setTog($('#tRain'),A.rainOn);
$('#tSfx').addEventListener('click',()=>{ A.sfxOn=!A.sfxOn; store.set('sfx',A.sfxOn); setTog($('#tSfx'),A.sfxOn); A.play('select'); });
$('#tRain').addEventListener('click',async()=>{ await A.init(); A.rainOn=!A.rainOn; store.set('rain',A.rainOn); setTog($('#tRain'),A.rainOn); A.play('click'); A.applyLevels(); });
function toggleMute(){ A.muted=!A.muted; setTog($('#tMute'),A.muted); A.applyLevels(.3); if(!A.muted) A.play('select'); }
$('#tMute').addEventListener('click',toggleMute);

/* equaliser bars */
(function eq(){
  const c=$('#eq'), g=c.getContext('2d'), N=18, data=new Uint8Array(64); let fake=0;
  function draw(){
    g.clearRect(0,0,c.width,c.height);
    let vals;
    if(A.analyser&&A.playing&&!A.muted){ A.analyser.getByteFrequencyData(data); vals=Array.from({length:N},(_,i)=>data[Math.floor(1+i*2.4)]/255); }
    else { fake+=.05; vals=Array.from({length:N},(_,i)=>A.playing&&!A.muted?(.35+.3*Math.sin(fake*3+i*.9)*Math.sin(fake+i)):.06); }
    const w=c.width/N;
    vals.forEach((v,i)=>{ const h=Math.max(2,v*c.height); g.fillStyle=i%5===0?'#5EF6FF':'#F75049'; g.fillRect(i*w+1,c.height-h,w-2,h); });
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ---------------- hover + click sounds (delegated) ---------------- */
let lastHover=null, lastHoverT=0;
document.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-sfx-hover]'); if(!el||el===lastHover) return;
  lastHover=el; const now=performance.now(); if(now-lastHoverT<45) return; lastHoverT=now;
  A.play(el.dataset.sfxHover==='soft'?'soft':'hover',{rate:.95+Math.random()*.12});
});
document.addEventListener('pointerout',e=>{ if(lastHover&&!lastHover.contains(e.relatedTarget)) lastHover=null; });
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-sfx]'); if(el) A.play(el.dataset.sfx);
});

/* ---------------- glitch helpers ---------------- */
function glitchOnce(el){ if(!el||reduce) return; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(()=>el.classList.remove('on'),420); }
function screenTear(){ if(reduce) return; const t=$('#tear'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); setTimeout(()=>t.classList.remove('on'),420);
  document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); setTimeout(()=>document.body.classList.remove('shake'),320); }
// idle glitch on big titles every few seconds (no sound)
setInterval(()=>{ if(document.body.classList.contains('booting')) return; const g=document.body.classList.contains('in-menu')?[$('.menu-title')]:$$('.panel:not([hidden]) .glitch'); if(g.length) glitchOnce(g[(Math.random()*g.length)|0]); },4200);

/* ---------------- tabs ---------------- */
const panels=$$('.panel'), tabs=$$('.tab');
let cur=0, switching=false;
function go(i,{sound=true}={}){
  i=(i+panels.length)%panels.length;
  if(i===cur||switching) return;
  switching=true;
  const from=panels[cur], to=panels[i];
  if(sound){ A.play(i>cur?'tab':'tab2'); A.play(['glitch1','glitch2','glitch3','glitch4'],{vol:.7}); }
  screenTear(); window.City&&City.jolt();
  from.classList.add('out');
  setTimeout(()=>{
    from.hidden=true; from.classList.remove('out');
    to.hidden=false; to.style.animation='none'; void to.offsetWidth; to.style.animation='';
    tabs.forEach((t,k)=>t.setAttribute('aria-selected',String(k===i)));
    cur=i; switching=false;
    tabs[i].scrollIntoView({inline:'center',block:'nearest',behavior:reduce?'auto':'smooth'});
    history.replaceState(null,'','#'+to.id);
    window.scrollTo({top:0,behavior:'instant'});
    const g=to.querySelector('.glitch'); glitchOnce(g);
    if(i===0) countUp();
    if(i===4 && sound) setTimeout(()=>A.play('affirm'),180);
  },170);
}
tabs.forEach((t,k)=>t.addEventListener('click',()=>go(k)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(+b.dataset.go)));
$$('[data-tab-link]').forEach(b=>b.addEventListener('click',e=>{ e.preventDefault(); go(+b.dataset.tabLink); }));
$('#projList').addEventListener('click',e=>{
  const c=e.target.closest('.cell'); if(!c) return;
  const i=+c.dataset.proj; if(c.getAttribute('aria-selected')==='true') return;
  A.play('select'); A.play('zoom',{vol:.6}); c.classList.add('flash'); setTimeout(()=>c.classList.remove('flash'),240);
  showProject(i);
  if(innerWidth<1100) $('#projDetail').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
});

/* =========================================================
   MAIN MENU
   ========================================================= */
const TIER_COL={legendary:'var(--gold)',epic:'var(--purple)',rare:'var(--blue)',uncommon:'var(--green)',common:'var(--grey)'};
const MENU=[
  { label:'PROFILE', go:0, desc:'Who I am, what I build and the numbers behind it.',
    rows:[['AI/ML Engineer · B.Tech CSE, 2026','ROLE'],['24.4M card transactions streamed live','RECORD'],['Open to Bengaluru, Gurugram and remote','STATUS']] },
  { label:'PROJECTS', go:1, desc:'Five builds sorted by tier: three live apps, a RAG agent in progress and a daily practice log.',
    rows:PROJECTS.map(p=>[p.name,p.tierName,TIER_COL[p.tier]]) },
  { label:'SKILLS', go:2, desc:'Four installed slots, from LLM agents to streaming backends.',
    rows:SLOTS.map(s=>[s.name,s.chips.length+' MODULES']) },
  { label:'EXPERIENCE', go:3, desc:'Contract work for Handshake AI, my degree and the daily practice log.',
    rows:JOURNAL.map(j=>[j.title+' · '+j.org.charAt(0)+j.org.slice(1).toLowerCase(),j.state.replace(/^[✓◐] /,'')]) },
  { label:'CONTACT', go:4, desc:'Open a channel. I reply within a day.',
    rows:[['ankushmanhas10736@gmail.com','EMAIL'],['linkedin.com/in/ankush-manhas840','LINKEDIN'],['github.com/Ankush-Manhas840','GITHUB']] },
  'sep',
  { label:'DOWNLOAD RESUME', small:true, action:'resume', desc:'One page: every project, metric and link.', rows:[['Ankush_Manhas_Resume.pdf','PDF']] },
  { label:'QUIT', small:true, action:'quit', desc:'Close the neural link and leave.', rows:[] }
];
const inMenu=()=>document.body.classList.contains('in-menu');
let msel=0, quitTimer=null;
function renderMenu(){
  let n=0;
  $('#menuList').innerHTML=MENU.map((m,i)=>{
    if(m==='sep') return '<li class="sep" aria-hidden="true"></li>';
    const num=m.small?'—':String(++n).padStart(2,'0');
    return `<li style="animation-delay:${.05+i*.05}s"><button class="mi${m.small?' small':''}" role="menuitem" data-mi="${i}"><em>${num}</em>${m.label}<span class="mi-key">ENTER ›</span></button></li>`;
  }).join('');
}
function menuPreview(i,warn){
  const m=MENU[i], el=$('#menuPreview');
  const num=m.go!==undefined?String(m.go+1).padStart(2,'0'):'—';
  el.innerHTML=`
    <div class="mp-top"><b>${num}</b><span>${m.go!==undefined?'FILE // '+m.label:'SYSTEM'}</span></div>
    <div class="mp-title">${m.label}</div>
    <p class="mp-desc">${esc(m.desc)}</p>
    ${m.rows.length?`<div class="mp-rows">${m.rows.map(r=>`<div class="mp-row" style="${r[2]?'--t:'+r[2]:''}"><i></i><span>${esc(r[0])}</span><small>${esc(r[1])}</small></div>`).join('')}</div>`:''}
    ${warn?`<div class="mp-warn">${warn}</div>`:''}
    <div class="mp-go">${m.action==='quit'?'› PRESS ENTER TO DISCONNECT':m.action==='resume'?'› PRESS ENTER TO DOWNLOAD':'› PRESS ENTER TO OPEN'}</div>`;
  el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
}
function selectMenu(i,{sound=true}={}){
  if(MENU[i]==='sep') return;
  if(i===msel && $('.mi.sel')) return;
  msel=i;
  $$('.mi').forEach(b=>b.classList.toggle('sel',+b.dataset.mi===i));
  menuPreview(i);
  if(sound) A.play('hover',{vol:1.6,rate:.9+Math.random()*.15});
}
function stepMenu(d){
  let i=msel;
  do{ i=(i+d+MENU.length)%MENU.length; }while(MENU[i]==='sep');
  selectMenu(i);
}
function activateMenu(i){
  const m=MENU[i];
  if(m.go!==undefined) return openSection(m.go);
  if(m.action==='resume'){
    A.play('confirm');
    const a=document.createElement('a'); a.href='resume.pdf'; a.download='Ankush_Manhas_Resume.pdf'; document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  if(m.action==='quit'){
    A.play('glitch1'); A.play('crackle',{vol:.8}); A.play('back');
    screenTear(); window.City&&City.jolt(); window.City&&City.lightning();
    menuPreview(i,'CONNECTION REFUSED.<br>Nobody logs out of this city that easily. Try CONTACT instead.');
    clearTimeout(quitTimer);
    quitTimer=setTimeout(()=>{ if(inMenu()&&msel===i) selectMenu(MENU.findIndex(x=>x.go===4)); },2200);
  }
}
function showPanel(i){
  panels.forEach((p,k)=>{ p.hidden=k!==i; p.classList.remove('out'); });
  const to=panels[i]; to.style.animation='none'; void to.offsetWidth; to.style.animation='';
  tabs.forEach((t,k)=>t.setAttribute('aria-selected',String(k===i)));
  cur=i;
  history.replaceState(null,'','#'+to.id);
  window.scrollTo({top:0,behavior:'instant'});
  glitchOnce(to.querySelector('.glitch'));
  if(i===0) countUp();
}
function openSection(i){
  A.play('confirm',{vol:.8}); A.play('tab'); A.play('impact',{vol:.6});
  screenTear(); window.City&&City.jolt();
  document.body.classList.remove('in-menu');
  showPanel(i);
  tabs[i].scrollIntoView({inline:'center',block:'nearest'});
  window.Core&&Core.relayout();
  if(i===4) setTimeout(()=>A.play('affirm'),200);
}
function openMenu(){
  if(inMenu()||document.body.classList.contains('booting')) return;
  A.play('back'); A.play('tab2');
  screenTear(); window.City&&City.jolt();
  document.body.classList.add('in-menu');
  history.replaceState(null,'',location.pathname);
  $$('.mi').forEach(b=>b.classList.remove('sel'));
  msel=-1; selectMenu(cur,{sound:false});
  glitchOnce($('.menu-title'));
}
renderMenu(); selectMenu(0,{sound:false});
$('#menuList').addEventListener('pointerover',e=>{ const b=e.target.closest('.mi'); if(b) selectMenu(+b.dataset.mi); });
$('#menuList').addEventListener('click',e=>{ const b=e.target.closest('.mi'); if(!b) return; selectMenu(+b.dataset.mi,{sound:false}); activateMenu(+b.dataset.mi); });
$('#toMenu').addEventListener('click',openMenu);
window.Core&&(Core.onAlert=()=>{ if(!inMenu()&&cur===0) A.play('zoom',{vol:.5,rate:.75}); });

/* ---------------- keyboard ---------------- */
document.addEventListener('keydown',e=>{
  if((e.target.matches&&e.target.matches('input,textarea'))||e.metaKey||e.ctrlKey||e.altKey) return;
  const k=e.key.toLowerCase();
  if(document.body.classList.contains('booting')){ if(k==='enter'&&$('#bootActions').classList.contains('show')) enter(true); return; }
  if(inMenu()){
    if(k==='arrowdown'||k==='s'){ e.preventDefault(); stepMenu(1); }
    else if(k==='arrowup'||k==='w'){ e.preventDefault(); stepMenu(-1); }
    else if(k==='enter'||k===' '){ e.preventDefault(); activateMenu(msel); }
    else if(/^[1-5]$/.test(k)) openSection(+k-1);
    else if(k==='m') toggleMute();
    else if(k==='r'){ A.init().then(()=>{ A.setStation(A.station+1); if(!A.playing) A.startMusic(); }); }
    return;
  }
  if(k==='escape'){ e.preventDefault(); openMenu(); return; }
  if(k==='q') go(cur-1); else if(k==='e') go(cur+1);
  else if(/^[1-5]$/.test(k)) go(+k-1);
  else if(k==='m') toggleMute();
  else if(k==='r'){ A.init().then(()=>{ A.setStation(A.station+1); if(!A.playing) A.startMusic(); }); }
  else if(cur===1&&(k==='arrowdown'||k==='arrowup'||k==='s'||k==='w')){
    e.preventDefault();
    const sel=$$('.cell').findIndex(c=>c.getAttribute('aria-selected')==='true');
    const n=(sel+(k==='arrowdown'||k==='s'?1:-1)+PROJECTS.length)%PROJECTS.length;
    A.play('select'); showProject(n);
  }
});

/* ---------------- profile counters ---------------- */
function countUp(){
  if(reduce) return;
  $$('.stat-v[data-count]').forEach((el,i)=>{
    const to=parseFloat(el.dataset.count), dec=+(el.dataset.dec||0), suf=el.dataset.suf||'';
    const t0=performance.now()+i*90, dur=900;
    const step=now=>{ const p=Math.min(1,Math.max(0,(now-t0)/dur)); const v=to*(1-Math.pow(1-p,3));
      el.textContent=(dec?v.toFixed(dec):Math.round(v).toLocaleString('en-IN'))+suf; if(p<1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ---------------- clocks ---------------- */
function clocks(){
  const d=new Date();
  const ist=d.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour12:false});
  $('#bootClock').textContent='IST '+ist; $('#hudClock').textContent='IST '+ist.slice(0,5); $('#menuClock').textContent='IST '+ist;
}
clocks(); setInterval(clocks,1000);

/* ---------------- custom cursor ---------------- */
(function cursor(){
  if(!matchMedia('(pointer:fine)').matches) return;
  const r=$('#reticle'); let x=innerWidth/2,y=innerHeight/2,tx=x,ty=y;
  addEventListener('pointermove',e=>{ tx=e.clientX; ty=e.clientY; r.classList.toggle('hot',!!e.target.closest('a,button,input,[data-sfx-hover]')); });
  (function loop(){ x+=(tx-x)*.35; y+=(ty-y)*.35; r.style.transform=`translate(${x}px,${y}px)`; requestAnimationFrame(loop); })();
})();

/* =========================================================
   BOOT SEQUENCE
   ========================================================= */
const LOG=[
  ['> establishing neural link','.......',' <span class="ok">OK</span>'],
  ['> loading identity file AM-840','....',' <span class="ok">OK</span>'],
  ['> mounting modules: <span class="hl">python · rag · kafka · fastapi</span>','..',' <span class="ok">OK</span>'],
  ['> verifying record: 3 / 3 expert tasks accepted','...',' <span class="ok">VERIFIED</span>'],
  ['> streaming 24,400,000 transactions','.....',' <span class="ok">DONE</span>'],
  ['> audio subsystem standing by','...',' <span class="warn">AWAITING INPUT</span>']
];
async function bootLog(){
  const pre=$('#bootLog'), bar=$('#bootBar'); let html='';
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<LOG.length;i++){
    const [a,dots,b]=LOG[i];
    html+=a; pre.innerHTML=html+'<span class="blink">▮</span>'; await sleep(reduce?0:140);
    for(const d of dots){ html+=d; pre.innerHTML=html+'<span class="blink">▮</span>'; await sleep(reduce?0:45); }
    html+=b+'\n'; pre.innerHTML=html; bar.style.width=((i+1)/LOG.length*100)+'%'; await sleep(reduce?0:110);
  }
  $('#bootActions').classList.add('show');
  $('#jackIn').focus({preventScroll:true});
}
bootLog();
glitchOnce($('.boot-name')); setInterval(()=>{ if(document.body.classList.contains('booting')) glitchOnce($('.boot-name')); },2600);

let entered=false;
async function enter(withSound){
  if(entered) return; entered=true;
  if(withSound){
    await A.init();
    if(A.ctx&&A.ctx.state==='suspended') await A.ctx.resume();
    A.play('boot'); setTimeout(()=>A.play('impact'),380); setTimeout(()=>A.play('power',{vol:.8}),420);
  }else{
    A.sfxOn=false; setTog($('#tSfx'),false);
  }
  screenTear(); window.City&&City.lightning(); window.City&&City.jolt();
  setTimeout(()=>{
    // a link straight to a section (#projects) skips the menu; otherwise the menu comes first
    const h=location.hash.slice(1), idx=panels.findIndex(p=>p.id===h);
    if(idx>=0){ document.body.classList.remove('booting'); showPanel(idx); }
    else {
      document.body.classList.add('in-menu');
      document.body.classList.remove('booting');
      glitchOnce($('.menu-title'));
    }
    if(withSound){ A.applyLevels(); setTimeout(()=>A.startMusic(),900); }
  },withSound?520:200);
}
$('#jackIn').addEventListener('click',()=>enter(true));
$('#silentIn').addEventListener('click',()=>enter(false));

// occasional lightning, paired with a low rumble from the bass sound
setInterval(()=>{ if(!document.body.classList.contains('booting')&&Math.random()<.35){ window.City&&City.lightning(); } },9000);

document.addEventListener('visibilitychange',()=>{ if(!A.ok) return; if(document.hidden){ A.music&&A.music.pause(); A.rain&&A.rain.pause(); } else { if(A.playing) A.music.play().catch(()=>{}); A.applyLevels(); } });
})();
