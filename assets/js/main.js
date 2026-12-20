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
];
const KEYS = ['S','S1','M','M1','M2','D','D1','D2','C','C1','B1','B2','B4'];
const MAX = 9999;
const r2 = x => Math.round((x+Number.EPSILON)*100)/100;
const f2 = x => x.toFixed(2);
const fmt = x => String(r2(x));

const state = Object.fromEntries(KEYS.map(k=>[k,0]));
try{ const s=JSON.parse(localStorage.getItem('adr-state')||'{}'); KEYS.forEach(k=>{ if(Number.isFinite(s[k])&&s[k]>=0&&s[k]<=MAX) state[k]=r2(s[k]); }); }catch(e){}
const save = () => { try{ localStorage.setItem('adr-state',JSON.stringify(state)); }catch(e){} };

function calc(s){
  const C=s.C+s.C1, D1=s.D+s.D1, D2=s.D+s.D2, M1=s.M+s.M1, M2=s.M+s.M2, H=s.S+s.S1;
  const p=Math.pow, res=H+110;
  return {
    def:{ attack:r2(p(C,.5)+p(D1,.5)+p(D2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(D2,.6)+10), resist:r2(300*D2/res) },
    att:{ attack:r2(p(C,.5)+p(D1,.5)+p(M2,.6)+15+10), defend:r2(p(C,.5)+p(M1,.5)+p(M2,.6)+10), resist:r2(300*M2/res) }
  };
}

const NAMES = {};
[...STRUCT.flatMap(a=>[a,...a.skills]),...BONUSES].forEach(o=>NAMES[o.key]=o.name);
function field(key){
  const n=NAMES[key];
  return `<div class="num"><button type="button" tabindex="-1" data-dec="${key}" aria-label="Decrease ${n}">−</button>
    <input id="in-${key}" data-key="${key}" type="text" inputmode="decimal" autocomplete="off" value="${fmt(state[key])}" aria-label="${n}">
    <button type="button" tabindex="-1" data-inc="${key}" aria-label="Increase ${n}">+</button></div>`;
}
function build(){
  let h='';
  for(const a of STRUCT){
    h+=`<section class="card"><div class="row attr"><img src="${ICONS[a.img]}" alt="">
      <div class="name">${a.name}</div>${field(a.key)}</div><div class="skills">`;
    for(const s of a.skills){
      h+=`<div class="skill"><div class="row"><img src="${ICONS[s.img]}" alt=""><div class="name">${s.name}</div>${field(s.key)}</div></div>`;
    }
    h+=`</div></section>`;
  }
  h+=`<section class="card"><h2>Bonuses</h2><p class="hint">Added to the matching result.</p><div class="bonus-list">`;
  for(const b of BONUSES){
    const ic=b.img?`<img src="${ICONS[b.img]}" alt="">`:`<span class="dot" aria-hidden="true">+</span>`;
    h+=`<div class="bonus"><label for="in-${b.key}">${ic}<span>${b.name}</span></label>${field(b.key)}</div>`;
  }
  h+=`</div></section>`;
  document.getElementById('inputs').innerHTML=h;
}

function side(title, v, other, bonus){
  const row=(label,img,k,bk)=>{
    const base=v[k], tot=r2(base+state[bk]), otot=r2(other[k]+state[bk]);
    const hi = tot>otot ? ' hi':'';
    const isHi = !!hi;
    return `<div class="stat"><div class="label"><img src="${ICONS[img]}" alt="">${label}${isHi?'<span class="pill">Higher</span>':''}</div>
      <div class="valrow"><div class="val${hi}">${f2(tot)}</div><button type="button" tabindex="-1" class="copy" data-copy="${f2(tot)}" aria-label="Copy ${label} for ${title}" title="Copy ${f2(tot)}"><svg class="i-copy" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg class="i-ok" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>
      <div class="break">Base ${f2(base)} + bonus ${f2(state[bk])}</div></div>`;
  };
  return `<h3>${title}</h3>`+row('Attack','Attack','attack','B1')+row('Defend','Defend','defend','B2')+row('Resistance','Resistance','resist','B4');
}
function render(){
  const r=calc(state);
  document.getElementById('res-def').innerHTML=side('Defenders',r.def,r.att);
  document.getElementById('res-att').innerHTML=side('Attackers',r.att,r.def);
}

function copyText(btn){
  const text=btn.dataset.copy;
  const ok=()=>{ btn.classList.add('done'); btn.title='Copied'; clearTimeout(btn._t); btn._t=setTimeout(()=>{ btn.classList.remove('done'); btn.title='Copy '+text; },1300); };
  const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=text; ta.style.cssText='position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); try{ if(document.execCommand('copy')) ok(); }catch(e){} ta.remove(); };
  try{ navigator.clipboard.writeText(text).then(ok,fallback); }catch(e){ fallback(); }
}
function setVal(k,n){ state[k]=Math.min(MAX,Math.max(0,r2(n))); save(); render(); }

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
  if(!/^\d{0,4}(\.\d{0,2})?$/.test(v)){ el.value=el.dataset.last||''; return; }
  el.value=v; el.dataset.last=v;
  setVal(k,parseFloat(v)||0);
});
document.addEventListener('focusin',e=>{ const el=e.target; if(el.dataset&&el.dataset.key){ el.dataset.last=el.value; el.select(); } });
document.addEventListener('focusout',e=>{ const el=e.target; if(el.dataset&&el.dataset.key) el.value=fmt(state[el.dataset.key]); });
document.getElementById('reset').addEventListener('click',()=>{
  KEYS.forEach(k=>{state[k]=0; const el=document.getElementById('in-'+k); if(el) el.value='0';}); save(); render();
});

build(); render();
