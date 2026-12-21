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
  "Sector Damage": "assets/media/sector-damage.png",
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
  {key:'B4', name:'Resistance', img:'Resistance'},
  {key:'B5', name:'Sector Damage', img:'Sector Damage'},
];
const MULT = ['S','S1','M','M1','M2','D','D1','D2','C','C1','B3'];  // B3 = Duelling weapon bonus + Gun bonus
const KEYS = ['L','S','S1','M','M1','M2','D','D1','D2','C','C1','W','B1','B2','B3a','B3b','B4','B5'];
const MAX = 9999;
const COPY_SVG = `<svg class="i-copy" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg class="i-ok" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const r2 = x => Math.round((x+Number.EPSILON)*100)/100;
const f2 = x => x.toFixed(2);
const r4 = x => Math.round((x+Number.EPSILON)*10000)/10000;
const fmt = x => String(r4(x));      // input values: up to 4 decimals
const fmt2 = x => String(r2(x));     // computed totals: 2 decimals

const state = Object.fromEntries(KEYS.map(k=>[k,0]));
state.L = 250;
try{ const s=JSON.parse(localStorage.getItem('adr-state')||'{}'); KEYS.forEach(k=>{ if(Number.isFinite(s[k])&&s[k]>=0&&s[k]<=MAX) state[k]=r4(s[k]); }); }catch(e){}
if(!(state.L>=1&&state.L<=250)) state.L=250;
const save = () => { try{ localStorage.setItem('adr-state',JSON.stringify(state)); }catch(e){} };

let soldier=false;
try{ soldier=localStorage.getItem('adr-soldier')==='1'; }catch(e){}
const saveSoldier=()=>{ try{ localStorage.setItem('adr-soldier',soldier?'1':'0'); }catch(e){} };

function calc(s0){
  const s={...s0, B3:s0.B3a+s0.B3b}; MULT.forEach(k=>{ s[k]=s[k]*s0.L; });
  const C=s.C+s.C1, D1=s.D+s.D1, D2=s.D+s.D2, M1=s.M+s.M1, M2=s.M+s.M2, H=s.S+s.S1;
  const p=Math.pow, res=H+110;
  const WB=s.W+s.B3+s.B5, damage=Math.round(WB+WB*C/res);
  return {
    def:{ damage, attack:r2(p(C,.5)+p(D1,.5)+p(D2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(D2,.6)+10), resist:r2(300*D2/res) },
    att:{ damage, attack:r2(p(C,.5)+p(D1,.5)+p(M2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(M2,.6)+10), resist:r2(300*M2/res) }
  };
}

const NAMES = {};
[...STRUCT.flatMap(a=>[a,...a.skills]),...BONUSES].forEach(o=>NAMES[o.key]=o.name);
NAMES.W='Weapon Damage'; NAMES.L='Level'; NAMES.B3a='Duelling weapon bonus'; NAMES.B3b='Gun bonus';
function field(key){
  const n=NAMES[key];
  return `<div class="num"><button type="button" tabindex="-1" data-dec="${key}" aria-label="Decrease ${n}">&minus;</button>
    <input id="in-${key}" data-key="${key}" type="text" inputmode="decimal" autocomplete="off" value="${fmt(state[key])}" aria-label="${n}">
    <button type="button" tabindex="-1" data-inc="${key}" aria-label="Increase ${n}">+</button></div>`;
}
function build(){
  let h='';
  h+=`<section class="card"><div class="row weapon"><div class="name">Level</div>${field('L')}</div></section>`;
  h+=`<section class="card"><div class="row weapon"><div class="name">Weapon Damage</div>${field('W')}</div>
    <div class="row weapon-bonus"><div class="name">Bonus<span class="sub">Duelling weapon</span></div>${field('B3a')}</div>
    <div class="row weapon-bonus second"><div class="name">Bonus<span class="sub">Gun</span></div>${field('B3b')}</div></section>`;
  for(const a of STRUCT){
    h+=`<section class="card"><div class="row attr"><img src="${ICONS[a.img]}" alt="">
      <div class="name">${a.name}</div>${field(a.key)}</div><div class="skills">`;
    for(const s of a.skills){
      h+=`<div class="skill"><div class="row"><img src="${ICONS[s.img]}" alt=""><div class="name">${s.name}</div>${field(s.key)}</div></div>`;
    }
    h+=`</div>`;
    if(a.key==='S') h+=`<div class="hpcalc"><div class="hpcalc-main"><span class="label">Maximum Health Points</span><span class="hpcalc-val" id="hpx-val">0</span></div>
      <label class="soldier"><input type="checkbox" id="soldier"${soldier?' checked':''}><span>Soldier</span></label></div>`;
    h+=`</section>`;
  }
  h+=`<section class="card"><h2>Bonuses</h2><div class="bonus-list">`;
  for(const b of BONUSES){
    const ic=b.img?`<img${b.key==='B5'?' class="smooth"':''} src="${ICONS[b.img]}" alt="">`:`<span class="dot" aria-hidden="true">+</span>`;
    h+=`<div class="bonus"><label for="in-${b.key}">${ic}<span>${b.name}</span></label>${field(b.key)}</div>`;
  }
  h+=`</div></section>`;
  document.getElementById('inputs').innerHTML=h;
  document.getElementById('extras').innerHTML=`<div class="total"><img class="total-icon" src="${ICONS['Damage']}" alt=""><span class="total-label">Damage</span><span class="total-val" id="dmg-total">0</span>
      <button type="button" tabindex="-1" class="copy" id="dmg-copy" data-copy="0" aria-label="Copy Damage" title="Copy 0">${COPY_SVG}</button></div>
    <div class="total"><span class="total-label">Health</span><span class="total-val" id="hp-total">0</span>
        <button type="button" tabindex="-1" class="copy" id="hp-copy" data-copy="0" aria-label="Copy Health" title="Copy 0">${COPY_SVG}</button></div>`;
}

function side(title, v, other){
  const row=(label,img,k,bk,int)=>{
    const base=v[k], tot=int?base:r2(base+state[bk]), otot=int?other[k]:r2(other[k]+state[bk]);
    const hi = tot>otot ? ' hi':'';
    const txt = int?String(tot):f2(tot);
    return `<div class="stat"><div class="label"><img src="${ICONS[img]}" alt="">${label}${hi?'<span class="pill">Higher</span>':''}</div>
      <div class="valrow"><div class="val${hi}">${txt}</div><button type="button" tabindex="-1" class="copy" data-copy="${txt}" aria-label="Copy ${label} for ${title}" title="Copy ${txt}">${COPY_SVG}</button></div></div>`;
  };
  return `<h3>${title}</h3>`+row('Attack','Attack','attack','B1')+row('Defend','Defend','defend','B2')+row('Resistance','Resistance','resist','B4');
}
function render(){
  const r=calc(state);
  document.getElementById('res-def').innerHTML=side('Defenders',r.def,r.att);
  document.getElementById('res-att').innerHTML=side('Attackers',r.att,r.def);
  const best=(k,bk)=>f2(Math.max(r2(r.def[k]+state[bk]),r2(r.att[k]+state[bk])));
  let dw=0, aw=0;
  [['attack','B1'],['defend','B2'],['resist','B4']].forEach(([k,b])=>{ const x=r2(r.def[k]+state[b]), y=r2(r.att[k]+state[b]); if(x>y) dw++; else if(y>x) aw++; });
  document.getElementById('copy-all').dataset.lead = dw>aw ? 'def' : aw>dw ? 'att' : '';
  document.getElementById('copy-all').dataset.copy=[best('attack','B1'),best('defend','B2'),best('resist','B4'),String(r.def.damage),fmt2((state.S+state.S1)*state.L)].join('\t');
  const mult=soldier?15:10;
  document.getElementById('hpx-val').textContent=fmt2(100+(state.S+state.S1)*mult+(state.L-1)*10);  // standalone result, feeds nothing else
  const hp=fmt2((state.S+state.S1)*state.L);
  document.getElementById('hp-total').textContent=hp;
  const dm=String(r.def.damage);
  document.getElementById('dmg-total').textContent=dm;
  const db=document.getElementById('dmg-copy'); db.dataset.copy=dm; if(!db.classList.contains('done')) db.title='Copy '+dm;
  const hb=document.getElementById('hp-copy'); hb.dataset.copy=hp; if(!hb.classList.contains('done')) hb.title='Copy '+hp;
}

function copyText(btn){
  const text=btn.dataset.copy;
  const ok=()=>{ btn.classList.add('done'); btn.title='Copied'; clearTimeout(btn._t); btn._t=setTimeout(()=>{ btn.classList.remove('done'); btn.title='Copy '+text; },1300); };
  const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=text; ta.style.cssText='position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); try{ if(document.execCommand('copy')) ok(); }catch(e){} ta.remove(); };
  try{ navigator.clipboard.writeText(text).then(ok,fallback); }catch(e){ fallback(); }
}
function setVal(k,n){ const [lo,hi]=k==='L'?[1,250]:[0,MAX]; state[k]=Math.min(hi,Math.max(lo,k==='L'?Math.round(n):r4(n))); save(); render(); }

document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t) return;
  if(t.dataset.copy!==undefined){ copyText(t); return; }
  const k=t.dataset.inc||t.dataset.dec; if(!k) return;
  setVal(k,state[k]+(t.dataset.inc?1:-1));
  document.getElementById('in-'+k).value=fmt(state[k]);
});
document.addEventListener('input',e=>{
  const el=e.target, k=el.dataset&&el.dataset.key; if(!k) return;
  const v=el.value.replace(',','.');
  const re = k==='L' ? /^\d{0,3}$/ : /^\d{0,4}(\.\d{0,4})?$/;
  if(!re.test(v)){ el.value=el.dataset.last||''; return; }
  if(k==='L'){ const n=parseInt(v,10); if(n>250){ el.value=el.dataset.last||''; return; } el.value=v; el.dataset.last=v; if(n>=1) setVal(k,n); return; }
  el.value=v; el.dataset.last=v;
  setVal(k,parseFloat(v)||0);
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
document.addEventListener('focusin',e=>{
  const el=e.target;
  if(el.dataset&&el.dataset.key){ el.dataset.last=el.value; el.select(); if(!skipCenter) centerInput(el); }
});
document.addEventListener('change',e=>{ if(e.target.id==='soldier'){ soldier=e.target.checked; saveSoldier(); render(); } });
document.addEventListener('focusout',e=>{ const el=e.target; if(el.dataset&&el.dataset.key) el.value=fmt(state[el.dataset.key]); });
document.getElementById('reset').addEventListener('click',()=>{
  KEYS.forEach(k=>{state[k]=k==='L'?250:0; const el=document.getElementById('in-'+k); if(el) el.value=String(state[k]);}); soldier=false; saveSoldier(); document.getElementById('soldier').checked=false; save(); render(); goTop();
  const w=document.getElementById('in-W'); skipCenter=true; w.focus({preventScroll:true}); w.select(); skipCenter=false;
});

build(); render();

const toTop=document.getElementById('to-top');
toTop.addEventListener('click',goTop);
function goTop(){
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:0,behavior:calm?'auto':'smooth'});
}
