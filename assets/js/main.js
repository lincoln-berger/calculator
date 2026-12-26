const ICONS = {
  "Dodging": "assets/media/dodging.png",
  "Dexterity": "assets/media/dexterity.png",
  "Strength": "assets/media/strength.png",
  "Charisma": "assets/media/charisma.png",
  "Health Points": "assets/media/health-points.png",
  "Mobility": "assets/media/mobility.png",
  "Hiding": "assets/media/hiding.png",
  "Leadership": "assets/media/leadership.png",
  "Resistance": "assets/media/resistance.png",
  "Aiming": "assets/media/aiming.png",
  "Defend": "assets/media/defend.png",
  "Attack": "assets/media/attack.png",
  "Damage": "assets/media/damage.png",
  "Setting Traps": "assets/media/setting-traps.png"
};

const STRUCT = [
  {key:'S', name:'Strength',  img:'Strength',  skills:[{key:'S1', name:'Health Points', img:'Health Points'}]},
  {key:'M', name:'Mobility',  img:'Mobility',  skills:[{key:'M1', name:'Dodging', img:'Dodging'},{key:'M2', name:'Hiding', img:'Hiding'}]},
  {key:'D', name:'Dexterity', img:'Dexterity', skills:[{key:'D1', name:'Aiming', img:'Aiming'},{key:'D2', name:'Setting Traps', img:'Setting Traps'}]},
  {key:'C', name:'Charisma',  img:'Charisma',  skills:[{key:'C1', name:'Leadership', img:'Leadership'}]},
];
const BONUSES = [
  {key:'B1', name:'Attack', img:'Attack'},
  {key:'B2', name:'Defend', img:'Defend'},
  {key:'B5', name:'Damage', img:'Damage'},
  {key:'B4', name:'Resistance', img:'Resistance'},
];
const MULT = ['S','S1','M','M1','M2','D','D1','D2','C','C1','B3'];  // B3 = weapon damage bonus
const KEYS = ['L','S','S1','AD','M','M1','M2','D','D1','D2','C','C1','Wmin','Wmax','B1','B2','B3','B4','B5'];
const MAX = 9999;
const COPY_SVG = `<svg class="i-copy" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg class="i-ok" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const r2 = x => Math.round((x+Number.EPSILON)*100)/100;
const f2 = x => x.toFixed(2);
const r4 = x => Math.round((x+Number.EPSILON)*10000)/10000;
const fmt = x => String(r4(x));      // input values: up to 4 decimals
const fmt2 = x => String(r2(x));     // computed totals: 2 decimals
// Health. Level as multiplier + Added Health: Level * (Strength + Health Points) * 10 (Soldier: 15)
// Level as multiplier + Maximum Health Points: 100 + (Level - 1) * 10 + (Strength + Health Points) * 10 (15)
// Otherwise: (Strength + Health Points) * 10 (15)
const health = () => { const hp=(state.S+state.S1)*(soldier?15:10); return fmt2(maxMode()?100+(state.L-1)*10+hp:(levelMult?state.L:1)*hp); };
const maxMode = () => levelMult&&hpMode==='max';
const hpTip = () => maxMode()?'Maximum Health Points':'Added Health Points';

const DEFAULTS = Object.fromEntries(KEYS.map(k=>[k,k==='L'?250:0]));
const RESET_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;
const state = Object.fromEntries(KEYS.map(k=>[k,0]));
state.L = 250;
let soldier=false;

let levelMult=true;   // Use Level as Multiplier

let hpMode='added';   // Strength card toggle: 'added' or 'max'

let autoAssign=false;
const popEl=document.createElement('div'); popEl.id='pop'; popEl.className='pop'; popEl.setAttribute('role','tooltip'); popEl.hidden=true; document.body.appendChild(popEl);
const pop={btn:null,pinned:false};
const applyAuto=()=>{ if(autoAssign&&maxMode()) state.S1=Math.min(MAX,1+(state.L-1)*4+state.AD); };   // Auto-Assign: 1 point + 4 per level above 1 (Level 1 = 1, Level 2 = 5, ...) + the constant Add

function calc(s0){
  const s={...s0}; if(levelMult) MULT.forEach(k=>{ s[k]=s[k]*s0.L; });
  const C=s.C+s.C1, D1=s.D+s.D1, D2=s.D+s.D2, M1=s.M+s.M1, M2=s.M+s.M2, H=s.S+s.S1;
  const p=Math.pow, res=H+110;
  const WB=(s.Wmin+s.Wmax)/2+s.B3+s.B5, damage=Math.round(WB+WB*C/res);
  return {
    def:{ damage, attack:r2(p(C,.5)+p(D1,.5)+p(D2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(D2,.6)+10), resist:r2(300*D2/res) },
    att:{ damage, attack:r2(p(C,.5)+p(D1,.5)+p(M2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(M2,.6)+10), resist:r2(300*M2/res) }
  };
}

const NAMES = {};
[...STRUCT.flatMap(a=>[a,...a.skills]),...BONUSES].forEach(o=>NAMES[o.key]=o.name);
NAMES.AD='Add'; NAMES.Wmin='Minimum Weapon Damage'; NAMES.Wmax='Maximum Weapon Damage'; NAMES.L='Level'; NAMES.B3='Weapon Damage Bonus';
const touch=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
function field(key,extra=''){
  const n=NAMES[key];
  return `<div class="num"><button type="button" tabindex="-1" data-dec="${key}" aria-label="Decrease ${n}">&minus;</button>
    <input id="in-${key}" data-key="${key}" type="text" inputmode="${key==='L'?'numeric':'decimal'}"${touch?' enterkeyhint="go"':''} autocomplete="off" value="${fmt(state[key])}" aria-label="${n}">
    <button type="button" tabindex="-1" data-inc="${key}" aria-label="Increase ${n}">+</button></div><div class="tools">${extra}<button type="button" tabindex="-1" class="reset" data-reset="${key}" aria-label="Reset ${n}" title="Reset ${n}">${RESET_SVG}</button></div>`;
}
const infoBtn=(tip,label)=>`<button type="button" tabindex="-1" class="info" data-tip="${tip}" aria-expanded="false" aria-label="Info: ${label}">i</button>`;
const TIPS = {
  S1:'Reduce Damage and Resistance.', M1:'Increases Defend.', M2:'Increases Attack, Defend, and Resistance for Attackers.',
  D1:'Increases Attack.', D2:'Increases Attack, Defend, and Resistance for Defenders.', C1:'Increases Attack, Defend, and Damage.',
  B1:'Added Attack', B2:'Added Defend', B5:'Added Damage', B4:'Added Resistance', B3:'Added Damage'
};
const RESULT_TIPS = {
  Attack:'Increases the chance of hitting the enemy.', Defend:'Increases the chance of not being hit by the enemy.',
  Resistance:'Reduces the Damage inflicted by the enemy.', Damage:'Applies a Damage multiplier against the enemy.'
};
const tipBtn=key=>infoBtn(TIPS[key],NAMES[key]);
const PER_LEVEL='<span class="sub per-level">Per Level</span>';
function build(){
  let h='';
  h+=`<section class="card"><div class="row weapon"><div class="name">Level</div>${field('L',infoBtn('Used as multiplier for Attributes, Skills, and Weapon Damage Bonuses.','Level'))}</div>
    <label class="soldier level-mult"><input type="checkbox" role="switch" id="levelmult"${levelMult?' checked':''}><span>Use Level as Multiplier</span></label></section>`;
  const weaponCard=`<section class="card"><h2>Weapon Damage</h2>
    <div class="row weapon-dmg"><div class="name">Minimum</div>${field('Wmin')}</div>
    <div class="row weapon-bonus"><div class="name">Maximum</div>${field('Wmax')}</div>
    <div class="row weapon-bonus"><div class="name">Bonus${PER_LEVEL}</div>${field('B3',tipBtn('B3'))}</div></section>`;
  h+=`<section class="card"><h2>Attributes</h2><div class="attr-list">`;
  for(const a of STRUCT) h+=`<div class="row attr"><img src="${ICONS[a.img]}" alt=""><div class="name">${a.name}${PER_LEVEL}</div>${field(a.key)}</div>`;
  h+=`</div></section>`;
  h+=`<section class="card"><h2>Skills</h2><div class="skills">`;
  const skillRow=s=>`<div class="skill"><div class="row"><img src="${ICONS[s.img]}" alt=""><div class="name">${s.name}${PER_LEVEL}</div>${field(s.key,tipBtn(s.key))}</div></div>`;
  for(const a of STRUCT){
    if(a.key!=='S'){ h+=a.skills.map(skillRow).join(''); continue; }
    // Health Points keeps its Add field and Available panel directly underneath
    h+=`<div class="hp-group">${a.skills.map(skillRow).join('')}<div class="skill add-row" id="add-row" hidden><div class="row"><div class="name">Add</div>${field('AD')}</div></div>`;
    h+=`<div class="avail" id="avail"><div class="avail-top"><span class="label">Available</span><span class="avail-val" id="avail-val">0</span></div>
      <div class="avail-actions"><button type="button" tabindex="-1" class="assign" id="assign-all">Assign All</button><button type="button" tabindex="-1" class="assign" id="auto-assign" aria-pressed="${autoAssign}" title="Keep Health Points at 1 + 4 per level above 1 (plus Add) as Level changes">Auto-Assign</button></div></div></div>`;
  }
  h+=`</div>`;
  h+=`<label class="soldier soldier-row"><input type="checkbox" role="switch" id="soldier"${soldier?' checked':''}><span>Soldier</span></label>`;
  h+=`<div id="hp-mode" role="radiogroup" aria-label="Health type">${[['added','Added Health'],['max','Maximum Health Points']].map(([m,t])=>
    `<label class="soldier soldier-row"><input type="radio" role="switch" name="hpmode" tabindex="-1" value="${m}"${hpMode===m?' checked':''}><span>${t}</span></label>`).join('')}</div>`;
  h+=`</section>`;
  h+=`<section class="card"><h2>Bonuses</h2><div class="bonus-list">`;
  for(const b of BONUSES){
    const ic=b.img?`<img src="${ICONS[b.img]}" alt="">`:`<span class="dot" aria-hidden="true">+</span>`;
    h+=`<div class="bonus"><label for="in-${b.key}">${ic}<span>${b.name}</span></label>${field(b.key,tipBtn(b.key))}</div>`;
  }
  h+=`</div></section>`;
  h+=weaponCard;
  document.getElementById('inputs').innerHTML=h;
  document.getElementById('extras').innerHTML=`<div class="total"><img class="total-icon" src="${ICONS['Damage']}" alt=""><span class="total-label">Damage</span><span class="total-val" id="dmg-total">0</span>
      ${infoBtn(RESULT_TIPS.Damage,'Damage')}
      <button type="button" tabindex="-1" class="copy" id="dmg-copy" data-copy="0" aria-label="Copy Damage" title="Copy 0">${COPY_SVG}</button></div>
    <div class="total" id="hp-row"><span class="total-label">Health</span><span class="total-val" id="hp-total">0</span>
        ${infoBtn('Added Health Points','Health')}
        <button type="button" tabindex="-1" class="copy" id="hp-copy" data-copy="0" aria-label="Copy Health" title="Copy 0">${COPY_SVG}</button></div>`;
}

function side(title, v){
  const row=(label,img,k,bk,int)=>{
    const base=v[k], tot=int?base:r2(base+state[bk]);
    const txt = int?String(tot):f2(tot);
    return `<div class="stat"><div class="label"><img src="${ICONS[img]}" alt="">${label}</div>
      <div class="valrow"><div class="val">${txt}</div><div class="val-tools">${infoBtn(RESULT_TIPS[label],label+' for '+title)}<button type="button" tabindex="-1" class="copy" data-copy="${txt}" aria-label="Copy ${label} for ${title}" title="Copy ${txt}">${COPY_SVG}</button></div></div></div>`;
  };
  return `<h3>${title}</h3>`+row('Attack','Attack','attack','B1')+row('Defend','Defend','defend','B2')+row('Resistance','Resistance','resist','B4');
}
function render(){
  const r=calc(state);
  document.getElementById('res-def').innerHTML=side('Defenders',r.def);
  document.getElementById('res-att').innerHTML=side('Attackers',r.att);
  if(pop.btn&&!pop.btn.isConnected){
    const b=document.querySelector(`.info[aria-label="${pop.btn.getAttribute('aria-label')}"]`);
    if(b) showPop(b,pop.pinned); else hidePop();
  }
  const tot=(o,k,bk)=>f2(r2(o[k]+state[bk]));
  const hp=health();
  const cd=document.getElementById('copy-def'), ca=document.getElementById('copy-att');
  const line=o=>[tot(o,'attack','B1'),tot(o,'defend','B2'),tot(o,'resist','B4'),String(o.damage),hp].join('\t');
  cd.dataset.copy=line(r.def); ca.dataset.copy=line(r.att);
  const pool=(state.L-1)*4, av=Math.max(0,r4(pool-state.S1));   // 4 points per level above 1, minus Health Points entered (display only)
  document.getElementById('avail-val').textContent=fmt(av);
  document.getElementById('assign-all').disabled=av<=0;
  document.getElementById('auto-assign').setAttribute('aria-pressed',String(autoAssign));
  document.getElementById('avail').hidden=!maxMode();
  document.getElementById('hp-mode').hidden=!levelMult;
  document.getElementById('inputs').classList.toggle('per-level-on',levelMult);
  document.querySelectorAll('[name=hpmode]').forEach(i=>{ i.checked=i.value===hpMode; });
  const info=document.querySelector('#hp-row .info'); info.dataset.tip=hpTip();
  document.getElementById('add-row').hidden=!maxMode()||!autoAssign;   // Add field is only active together with Auto-Assign
  if(autoAssign){ const i=document.getElementById('in-S1'); if(i&&document.activeElement!==i) i.value=fmt(state.S1); }
  document.querySelectorAll('[data-reset]').forEach(b=>{ b.disabled = state[b.dataset.reset]===DEFAULTS[b.dataset.reset]; });
  const changed=KEYS.some(k=>state[k]!==DEFAULTS[k]);
  document.getElementById('reset').classList.toggle('changed',changed);
  document.querySelector('.results').classList.toggle('changed',KEYS.some(k=>k!=='L'&&state[k]!==DEFAULTS[k]));   // Copy All gets its colours once a value other than Level is entered
  document.getElementById('hp-total').textContent=hp;
  const dm=String(r.def.damage);
  document.getElementById('dmg-total').textContent=dm;
  const db=document.getElementById('dmg-copy'); db.dataset.copy=dm; if(!db.classList.contains('done')) db.title='Copy '+dm;
  const hb=document.getElementById('hp-copy'); hb.dataset.copy=hp; if(!hb.classList.contains('done')) hb.title='Copy '+hp;
}

const copyAllTip=btn=>`Copy all Results for ${btn.dataset.side==='att'?'Attackers':'Defenders'}.`;
function copyText(btn){
  const all=btn.classList.contains('copy-all');
  if(all&&btn.classList.contains('done')) return;   // still pressed: no copying
  const text=btn.dataset.copy;
  const ok=()=>{ btn.classList.add('done'); btn.title='Copied'; clearTimeout(btn._t); if(!all) btn._t=setTimeout(()=>{ btn.classList.remove('done'); btn.title='Copy '+text; },1300); };
  const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=text; ta.style.cssText='position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); try{ if(document.execCommand('copy')) ok(); }catch(e){} ta.remove(); };
  try{ navigator.clipboard.writeText(text).then(ok,fallback); }catch(e){ fallback(); }
}
/* Copy All stays pressed until a click or tap anywhere outside it */
document.addEventListener('click',e=>{
  document.querySelectorAll('.copy-all.done').forEach(b=>{ if(!b.contains(e.target)){ b.classList.remove('done'); b.title=copyAllTip(b); } });
},true);
document.querySelector('.wrap').onclick=()=>{};   // lets iPhone / iPad report taps on empty space
document.addEventListener('touchstart',()=>{},{passive:true});   // lets iPhone / iPad show the pressed state
function setVal(k,n){ const [lo,hi]=k==='L'?[1,250]:[0,MAX]; state[k]=Math.min(hi,Math.max(lo,k==='L'?Math.round(n):r4(n))); if(k==='S1'&&autoAssign){ autoAssign=false; } applyAuto(); render(); }

/* Animated switch between Added Health and Maximum Health Points: the panel grows/shrinks and new rows slide in; the Health value changes instantly */
function switchMode(mode){
  const box=document.getElementById('avail').parentElement;
  const from=box.offsetHeight;   // taken mid-animation too, so quick taps don't jump
  box.getAnimations().forEach(a=>a.cancel());
  hpMode=mode; applyAuto(); render();
  document.getElementById('in-S1').value=fmt(state.S1);
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ease='cubic-bezier(.22,1,.36,1)';
  box.animate([{height:from+'px',overflow:'hidden'},{height:box.offsetHeight+'px',overflow:'hidden'}],{duration:420,easing:ease});
  if(mode==='max') ['add-row','avail'].forEach((id,i)=>{ const el=document.getElementById(id); if(!el.hidden) el.animate([{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],{duration:380,delay:80+i*70,easing:ease,fill:'backwards'}); });
}

/* Health type: clicking the unchecked switch selects it; clicking the checked one turns it off and selects the other */
document.addEventListener('click',e=>{
  if(e.target.name!=='hpmode') return;
  const v=e.target.value;
  switchMode(v!==hpMode ? v : v==='max'?'added':'max');
});

/* Mouse wheel over the selected value: up = +1, down = -1. Small trackpad deltas are added up so the value doesn't race */
let wheelAcc=0, wheelTime=0, wheelDir=0, wheelEl=null;
document.addEventListener('wheel',e=>{
  const el=e.target, k=el.dataset&&el.dataset.key;
  if(!k||el!==document.activeElement||e.ctrlKey||!e.deltaY) return;   // only the selected field; Ctrl + wheel stays browser zoom
  e.preventDefault();                    // don't scroll the page while changing a value
  const dir=e.deltaY<0?1:-1, fresh=el!==wheelEl||dir!==wheelDir||e.timeStamp-wheelTime>200;
  wheelAcc=fresh?0:wheelAcc+Math.abs(e.deltaY)*(e.deltaMode===1?33:1);
  wheelEl=el; wheelDir=dir; wheelTime=e.timeStamp;
  if(!fresh&&wheelAcc<50) return;
  wheelAcc=0;
  setVal(k,state[k]+dir);
  el.value=fmt(state[k]); el.dataset.last=el.value;
},{passive:false});

document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t) return;
  if(t.dataset.reset){ const k=t.dataset.reset; setVal(k,DEFAULTS[k]); document.getElementById('in-'+k).value=fmt(state[k]); return; }
  if(t.dataset.tip){ if(pop.btn===t&&pop.pinned) hidePop(); else showPop(t,true); return; }
  if(t.id==='auto-assign'){ autoAssign=!autoAssign; applyAuto(); render(); document.getElementById('in-S1').value=fmt(state.S1); return; }
  if(t.id==='assign-all'){
    const av=Math.max(0,r4((state.L-1)*4-state.S1));
    if(av>0){ setVal('S1',state.S1+av); document.getElementById('in-S1').value=fmt(state.S1); }
    return;
  }
  if(t.dataset.copy!==undefined){ copyText(t); return; }
  const k=t.dataset.inc||t.dataset.dec; if(!k) return;
  setVal(k,state[k]+(t.dataset.inc?1:-1));
  document.getElementById('in-'+k).value=fmt(state[k]);
});
/* Calculations: + - * / with the usual order (* and / first). An unfinished part ("12+") counts as what is already complete */
const NUM=String.raw`(?:\d{1,4}(?:\.\d{0,4})?|\.\d{1,4})`;
const EXPR=new RegExp(String.raw`^(?:${NUM}(?:[+\-*/]${NUM})*(?:[+\-*/]\.?)?|\.)?$`);
function evaluate(t){
  const parts=t.replace(/[+\-*/.]+$/,'').match(/[+\-*/]|[\d.]+/g);
  if(!parts) return 0;
  let sum=0, sign=1, term=Number(parts[0]);
  for(let i=1;i<parts.length;i+=2){
    const op=parts[i], n=Number(parts[i+1]);
    if(op==='*') term*=n;
    else if(op==='/') term/=n;
    else { sum+=sign*term; sign=op==='+'?1:-1; term=n; }
  }
  return sum+sign*term;
}
document.addEventListener('input',e=>{
  const el=e.target, k=el.dataset&&el.dataset.key; if(!k) return;
  const v=el.value.replace(/,/g,'.').replace(/\u00d7/g,'*').replace(/\u00f7/g,'/').replace(/[\u2212\u2013]/g,'-');
  const t=v.replace(/\s/g,'');
  if(!EXPR.test(t)||(k==='L'&&/^\d+$/.test(t)&&Number(t)>250)){ el.value=el.dataset.last||''; return; }
  el.value=v; el.dataset.last=v;
  const n=evaluate(t);
  if(!Number.isFinite(n)||(k==='L'&&n<1)) return;   // division by zero, or no Level yet: keep the last value
  setVal(k,n);
});
let skipCenter=false;
function centerInput(el){
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vv=window.visualViewport;
  const go=()=>{
    const h=vv?vv.height:window.innerHeight, top=vv?vv.offsetTop:0, r=el.getBoundingClientRect();
    const y=window.scrollY+r.top+r.height/2-(top+h/2);
    window.scrollTo({top:Math.max(0,y),behavior:calm?'auto':'smooth'});
  };
  go();
  if(vv){ // re-centre once the on-screen keyboard has finished resizing the visible area
    const again=()=>{ vv.removeEventListener('resize',again); if(document.activeElement===el) go(); };
    vv.addEventListener('resize',again);
    setTimeout(()=>vv.removeEventListener('resize',again),800);
  }
}
let before=null;   // value of the selected field when it was selected, for Esc
document.addEventListener('focusin',e=>{
  const el=e.target;
  if(el.dataset&&el.dataset.key){
    if(before&&before.el===el) return;   // back from another window: leave the text and cursor as they were
    before={el,value:state[el.dataset.key],auto:autoAssign};
   el.dataset.last=el.value; el.select(); if(!skipCenter) centerInput(el); }
});
document.addEventListener('change',e=>{
  if(e.target.id==='soldier'){ soldier=e.target.checked; render(); }
  if(e.target.id==='levelmult'){ levelMult=e.target.checked; applyAuto(); render(); document.getElementById('in-S1').value=fmt(state.S1); }
});
document.addEventListener('focusout',e=>{
  const el=e.target; if(!el.dataset||!el.dataset.key) return;
  if(document.activeElement===el) return;   // switching windows or tabs: the field stays selected, with the unfinished text
  el.value=fmt(state[el.dataset.key]); before=null;
});
document.addEventListener('keydown',e=>{
  const el=e.target, k=el.dataset&&el.dataset.key;
  if(!k||(e.key!=='Enter'&&e.key!=='Escape')||(touch&&e.key==='Enter')) return;
  e.preventDefault();
  if(e.key==='Escape'&&before&&before.el===el){
    if(k==='S1') autoAssign=before.auto;
    state[k]=before.value; applyAuto(); render();
  }
  el.blur();
});
function focusStrength(){ const el=document.getElementById('in-S'); if(!el) return; skipCenter=true; el.focus({preventScroll:true}); el.select(); skipCenter=false; }
document.getElementById('reset').addEventListener('click',()=>{
  KEYS.forEach(k=>{state[k]=k==='L'?250:0; const el=document.getElementById('in-'+k); if(el) el.value=String(state[k]);}); soldier=false; hpMode='added'; autoAssign=false; levelMult=true; document.getElementById('levelmult').checked=true; document.getElementById('soldier').checked=false; render(); goTop();
  focusStrength();
});

/* Info pop-up: hover (mouse) or tap/click (touch, mouse) */
function placePop(){
  const b=pop.btn; if(!b) return;
  const br=b.getBoundingClientRect(), pw=popEl.offsetWidth, ph=popEl.offsetHeight, m=12, gap=10;
  let left=Math.max(m,Math.min(br.left+br.width/2-pw/2,window.innerWidth-pw-m));
  let top=br.top-ph-gap, below=false;
  if(top<m){ top=br.bottom+gap; below=true; }
  popEl.style.left=left+'px'; popEl.style.top=top+'px';
  popEl.style.setProperty('--ax',Math.max(14,Math.min(pw-14,br.left+br.width/2-left))+'px');
  popEl.dataset.side=below?'below':'above';
}
function showPop(b,pinned){
  if(pop.btn&&pop.btn!==b) pop.btn.setAttribute('aria-expanded','false');
  pop.btn=b; pop.pinned=pinned;
  popEl.textContent=b.dataset.tip; popEl.hidden=false;
  b.setAttribute('aria-expanded','true'); b.setAttribute('aria-describedby','pop');
  placePop();
}
function hidePop(){
  if(!pop.btn) return;
  pop.btn.setAttribute('aria-expanded','false'); pop.btn.removeAttribute('aria-describedby');
  pop.btn=null; pop.pinned=false; popEl.hidden=true;
}
document.addEventListener('click',e=>{ if(!e.target.closest('.info')&&!e.target.closest('#pop')) hidePop(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') hidePop(); });
window.addEventListener('scroll',placePop,{passive:true});
window.addEventListener('resize',placePop);
build(); render(); focusStrength();
// Tab cycle: Strength (first) <-> last input on the page (weapon Bonus); Level and the checkboxes are skipped
['in-L','levelmult','soldier'].forEach(id=>{ const el=document.getElementById(id); if(el) el.tabIndex=-1; });
/* Next field: Tab on a keyboard, or the action key of a phone keyboard. From the last field it goes back to the first */
document.addEventListener('keydown',e=>{
  const el=e.target; if(!el.dataset||!el.dataset.key) return;
  const tab=e.key==='Tab'||e.keyCode===9, go=touch&&e.key==='Enter';
  if(!tab&&!go) return;
  e.preventDefault();
  const list=[...document.querySelectorAll('#inputs input[data-key]')].filter(i=>i.dataset.key!=='L'&&i.offsetParent);
  const i=list.indexOf(el), back=tab&&e.shiftKey;
  const next=i<0?list[back?list.length-1:0]:list[(i+(back?-1:1)+list.length)%list.length];
  next.focus();
});
const hovered=e=>{ const b=e.pointerType==='mouse'&&e.target.closest('.info'); return b&&!b.contains(e.relatedTarget)?b:null; };
document.addEventListener('pointerover',e=>{ const b=hovered(e); if(b) showPop(b,pop.btn===b&&pop.pinned); });
document.addEventListener('pointerout',e=>{ const b=hovered(e); if(b&&pop.btn===b&&!pop.pinned) hidePop(); });


const toTop=document.getElementById('to-top');
toTop.addEventListener('click',goTop);
function goTop(){
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:0,behavior:calm?'auto':'smooth'});
}

/* Day / night theme: follows the device, live; the button switches it until the next reload or device change */
const setTheme=t=>{
  document.documentElement.setAttribute('data-theme',t);
  const b=document.getElementById('theme'), tip=t==='dark'?'Switch to Light Mode.':'Switch to Dark Mode.';
  b.title=tip; b.setAttribute('aria-label',tip);
};
setTheme(document.documentElement.getAttribute('data-theme'));
document.getElementById('theme').addEventListener('click',()=>setTheme(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'));
if(window.matchMedia){
  const dark=window.matchMedia('(prefers-color-scheme: dark)');
  const follow=()=>setTheme(dark.matches?'dark':'light');
  if(dark.addEventListener) dark.addEventListener('change',follow); else dark.addListener(follow);
}


/* Touch screens: + − × ÷ next to the selected field, because the numeric keyboard has no operators */
if(touch){
  const bar=document.createElement('div'); bar.className='ops'; bar.hidden=true;
  bar.innerHTML=[['+','+','Add'],['-','\u2212','Subtract'],['*','\u00d7','Multiply'],['/','\u00f7','Divide']]
    .map(([op,sign,label])=>`<button type="button" tabindex="-1" data-op="${op}" aria-label="${label}">${sign}</button>`).join('');
  document.body.appendChild(bar);
  let field=null;
  const place=()=>{
    if(!field) return;
    const r=field.getBoundingClientRect(), w=bar.offsetWidth, m=8;
    bar.style.left=Math.max(m,Math.min(r.left+r.width/2-w/2,document.documentElement.clientWidth-w-m))+window.scrollX+'px';
    bar.style.top=r.bottom+window.scrollY+8+'px';
  };
  const show=el=>{ if(!el.dataset||!el.dataset.key) return; field=el; bar.hidden=false; place(); };
  document.addEventListener('focusin',e=>{ if(!skipCenter) show(e.target); });   // not when the page selects a field by itself
  document.addEventListener('click',e=>show(e.target));                          // tap on a field that is already selected
  document.addEventListener('focusout',e=>{ if(e.target===field&&document.activeElement!==field){ field=null; bar.hidden=true; } });
  window.addEventListener('resize',place);
  bar.addEventListener('mousedown',e=>e.preventDefault());   // the field stays selected and the keyboard stays open
  bar.addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b||!field) return;
    field.value=field.value.replace(/[+\-*/.]\s*$/,'')+b.dataset.op;   // a second operator replaces the first
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.setSelectionRange(field.value.length,field.value.length);
  });
}

/* Results taller than the window: it scrolls with the page until its bottom shows, then stays there */
const results=document.querySelector('.results');
function stickResults(){
  results.style.top=Math.min(16,window.innerHeight-results.offsetHeight-16)+'px';
}
new ResizeObserver(stickResults).observe(results);
window.addEventListener('resize',stickResults);
