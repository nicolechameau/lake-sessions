/* Météo : prévisions Open-Meteo (5 modèles) et relevé Weatherline (préparé par .github/workflows/bulletin.yml). */
{
const $=id=>document.getElementById(id);
const JOURS=[ // point le plus haut du plan A ; la vallée pour les jours de transport
  [3,'dim','Ambleside',54.4306,-2.9624,60],[4,'lun','Ambleside – Langdale',54.40,-3.09,800],[5,'mar','Langdale – Seatoller',54.47,-3.17,800],
  [6,'mer','Seatoller – Manesty',54.52,-3.24,800],[7,'jeu','Manesty – Glenridding',54.527,-3.016,800],[8,'ven','Glenridding – Ambleside',54.49,-2.97,800],[9,'sam','Ambleside',54.4306,-2.9624,60]];
const MODELES=[['ukmo_seamless','Met Office'],['ecmwf_ifs025','ECMWF'],['icon_seamless','ICON'],['meteofrance_seamless','Météo-France'],['gfs_seamless','GFS']];
const NIVEAUX=[1000,925,850,700];
const BULLETIN='https://raw.githubusercontent.com/nicolechameau/lake-sessions/bulletin/bulletin.json';
const WEATHERLINE='https://lakedistrict.gov.uk/explore/plan-your-visit/lake-district-weather/weatherline/';
const lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mediane=a=>{const b=a.filter(x=>x!=null).sort((x,y)=>x-y),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:null};
const nb=(x,d=0)=>x==null?'–':(+x.toFixed(d)||0).toLocaleString('fr-FR').replace('-','−');

/* Altitude du 0 °C : interpolée entre les niveaux de pression, en partant du haut. */
function zero(h,m,i){
  const v=h['freezing_level_height_'+m]?.[i];
  if(v!=null)return v;
  const N=NIVEAUX.map(p=>[h[`geopotential_height_${p}hPa_${m}`]?.[i],h[`temperature_${p}hPa_${m}`]?.[i]]);
  if(N.some(n=>n[0]==null||n[1]==null))return null;
  if(N[3][1]>0)return N[3][0];
  for(let k=2;k>=0;k--)if(N[k][1]>0)return N[k][0]+(N[k+1][0]-N[k][0])*N[k][1]/(N[k][1]-N[k+1][1]);
  return 0;
}
function resumer(h,m,crete){
  const s=(k,a,b)=>{const v=(h[k+'_'+m]||[]).slice(a,b);return v.length===b-a&&v.every(x=>x!=null)?v:null};
  const T=s('temperature_2m',0,24),P=s('precipitation',0,24),V=s(crete?'wind_speed_925hPa':'wind_speed_10m',8,18),R=s('wind_gusts_10m',8,18);
  const Z=[...Array(10)].map((_,i)=>zero(h,m,i+8)),t=T?.slice(8,18),max=v=>v&&Math.max(...v);
  let neige=null,pluie=null;
  if(T&&P){neige=pluie=0;P.forEach((p,i)=>T[i]<=1?neige+=p*.7:pluie+=p)}
  return{min:t?Math.min(...t):null,max:max(t),neige,pluie,vent:max(V),raf:max(R),zb:Z.some(z=>z==null)?null:Math.min(...Z),zh:Z.some(z=>z==null)?null:Math.max(...Z)};
}
async function jour(j){
  const[d,,,la,lo,alt]=j,date=`2027-01-${String(d).padStart(2,'0')}`;
  const vars=['temperature_2m','precipitation','wind_speed_10m','wind_gusts_10m','wind_speed_925hPa','freezing_level_height',...NIVEAUX.flatMap(p=>[`temperature_${p}hPa`,`geopotential_height_${p}hPa`])];
  const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&elevation=${alt}&timezone=Europe/London&start_date=${date}&end_date=${date}&models=${MODELES.map(m=>m[0])}&hourly=${vars}`);
  if(!r.ok)throw Error(r.status);
  const{hourly}=await r.json();
  return MODELES.map(m=>resumer(hourly,m[0],alt>500));
}
let M=lire('lake-meteo')||{t:0,j:{}},B=lire('lake-bulletin'),etat='',etatB='',actif=0,enCours=false;
const prevenir=()=>dispatchEvent(new Event('meteo'));
async function charger(force){
  if(enCours||(!force&&Date.now()-M.t<36e5&&Object.keys(M.j).length===7&&B))return;
  enCours=true;etat='Mise à jour…';dessiner();
  let ok=0;const file=[...JOURS],suite=async()=>{ // deux demandes à la fois, un second essai : le service limite les rafales
    for(let j;j=file.shift();)for(let e=0;e<2;e++)try{M.j[j[0]]=await jour(j);ok++;dessiner();prevenir();break}catch{await new Promise(r=>setTimeout(r,1500))}
  };
  await Promise.all([bulletin().then(dessiner),suite(),suite()]);
  if(ok===7){M.t=Date.now();ecrire('lake-meteo',M)}
  etat=ok===7?'':'Prévisions injoignables pour le moment.';enCours=false;
  dessiner();prevenir();
}
async function bulletin(){
  try{const r=await fetch(BULLETIN,{cache:'no-store'});if(!r.ok)throw 0;B=await r.json();ecrire('lake-bulletin',B);etatB=''}catch{etatB='injoignable'}
}
const quand=t=>new Date(t).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).replace(':','h');
const med=(d,k)=>mediane((M.j[d]||[]).map(x=>x[k]));

/* Petit composant du Programme */
window.METEO={JOURS,mini(d){
  const j=JOURS.find(x=>x[0]===d);
  if(!M.j[d])return`<p class="note">${etat||'Prévision à venir.'}</p>`;
  const n=med(d,'neige');
  return`<span><b>${nb(med(d,'min'))} / ${nb(med(d,'max'))} °C</b>${j[5]>500?'à 800 m':'à Ambleside'}</span><span>${n>=.5&&med(d,'pluie')<.5?`<b>${nb(n)} cm</b>de neige`:`<b>${nb(med(d,'pluie'))} mm</b>${n>=.5?`et ${nb(n)} cm de neige`:'de pluie'}`}</span><span><b>${nb(med(d,'vent'))} km/h</b>${j[5]>500?'vent en crête':'de vent'}</span>`;
}};

const MES={'Temperature':'Température','Max wind speed':'Vent max','Avg wind speed':'Vent moyen','Wind chill':'Ressenti','Wind direction':'Direction'};
const CAP=t=>t.replace(/W/g,'O');
const mesure=(k,v)=>{const n=parseFloat(v);return/mph/.test(v)?`${nb(n*1.609344)} km/h`:/°C/.test(v)?`${nb(n,1)} °C`:k==='Wind direction'?CAP(v):esc(v)};
function dessinerBulletin(){
  if(!B)return`<p>${etatB?'Le bulletin ne répond pas pour le moment.':'Je cherche le dernier bulletin…'}</p><a class="lien" href="${WEATHERLINE}" target="_blank" rel="noopener">Lire Weatherline (en anglais)</a>`;
  const[a,m,j]=B.date.split('-'),vieux=(Date.now()-new Date(B.date))/864e5>2;
  const date=new Date(+a,m-1,+j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  return`<p class="note">Sommet du Helvellyn, ${date} à ${esc(B.heure).replace(':','h')}${vieux?'. <i>Pas de relevé plus récent.</i>':''}</p>
  <dl class="mes">${Object.entries(MES).filter(([k])=>B.mesures[k]).map(([k,l])=>`<div><dt>${l}</dt><dd>${mesure(k,B.mesures[k])}</dd></div>`).join('')}</dl>
  ${B.conditions_fr?.length?`<p><i>${esc(B.conditions_fr.map((c,i)=>i?c[0].toLowerCase()+c.slice(1):c).join(', '))}</i></p>`:''}
  <p id="btxt" class="${lu?'':'court'}" lang="${vo||!B.fr?'en':'fr'}">${esc(vo||!B.fr?B.en:B.fr)}</p>
  ${B.fr?'':'<p class="note">Traduction pas encore prête, voici le texte anglais.</p>'}
  <div class="row"><button data-b="lu">${lu?'Réduire':'Lire tout'}</button>${B.fr?`<button data-b="vo">${vo?'En français':'En anglais'}</button>`:''}</div>
  <p class="note">Relevé des Fell Top Assessors, traduit automatiquement. <a href="${WEATHERLINE}" target="_blank" rel="noopener">Source : Weatherline</a>${etatB?'. Dernière version gardée sur ce téléphone.':''}</p>`;
}
let lu=false,vo=false;
function dessiner(){
  $('bulletin').innerHTML=dessinerBulletin();
  const j=JOURS[actif],d=j[0],L=M.j[d]||MODELES.map(()=>({})),crete=j[5]>500;
  $('joursM').innerHTML=JOURS.map((x,i)=>`<button data-i="${i}" aria-pressed="${i===actif}"><i>${x[1]}</i>${x[0]}</button>`).join('');
  const ecart=(k,u,f=0)=>{const v=L.map(x=>x[k]).filter(x=>x!=null);if(v.length<2)return v.length?'une seule source':'pas encore prévu';const a=nb(Math.min(...v),f),b=nb(Math.max(...v),f);return a===b?`les ${v.length} sources d’accord`:`de ${a} à ${b} selon la source`};
  const bloc=(t,v,u,e)=>`<div><h3>${t}</h3><b>${v} <small>${u}</small></b><span>${e}</span></div>`;
  const cent=x=>x==null?null:Math.round(x/50)*50;
  $('synthese').innerHTML=bloc('Neige',nb(med(d,'neige')),'cm',ecart('neige'))+bloc('Zéro degré',nb(cent(med(d,'zb'))),'m',med(d,'zh')==null?'pas encore prévu':`au plus haut ${nb(cent(med(d,'zh')))} m`)+bloc('Pluie',nb(med(d,'pluie')),'mm',ecart('pluie'))+bloc(crete?'Vent en crête':'Vent',nb(med(d,'vent')),'km/h',ecart('vent'));
  $('lieuM').textContent=`${j[2]}, ${crete?'vers 800 m':'en vallée'}`;
  $('sources').innerHTML=`<thead><tr><th scope="col">Source</th><th scope="col">Neige<i>cm</i></th><th scope="col">Zéro<i>m</i></th><th scope="col">Pluie<i>mm</i></th><th scope="col">Vent<i>km/h</i></th><th scope="col">Rafales<i>km/h</i></th></tr></thead><tbody>${MODELES.map((m,i)=>{const x=L[i];return`<tr><th scope="row">${m[1]}</th><td>${nb(x.neige)}</td><td>${nb(cent(x.zb))}</td><td>${nb(x.pluie)}</td><td>${nb(x.vent)}</td><td>${nb(x.raf)}</td></tr>`}).join('')}</tbody>`;
  $('majM').textContent=etat||(M.t?`Prévisions lues ${quand(M.t)}.`:'');
}
$('joursM').addEventListener('click',e=>{const b=e.target.closest('button');if(b){actif=+b.dataset.i;dessiner();$('joursM').children[actif].focus({preventScroll:true})}});
$('bulletin').addEventListener('click',e=>{const k=e.target.dataset?.b;if(k==='lu')lu=!lu;else if(k==='vo'){vo=!vo;lu=true}else return;dessiner();document.querySelector(`[data-b=${k}]`)?.focus({preventScroll:true})});
$('rafraichir').onclick=()=>charger(true);
addEventListener('jour',e=>{actif=e.detail;dessiner()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)charger()});
addEventListener('online',()=>charger());
dessiner();charger();
}
