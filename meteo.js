/* Météo : prévisions Open-Meteo (4 modèles) et relevé Weatherline (préparé par .github/workflows/bulletin.yml). */
LAKE.ouvert.then(({JOURS,mois})=>{
const $=id=>document.getElementById(id);
const MODELES=[['ukmo_seamless','Met Office'],['ecmwf_ifs025','ECMWF'],['icon_seamless','ICON'],['gfs_seamless','GFS']];
const NIVEAUX=[1000,925,850,700];
const BULLETIN='https://raw.githubusercontent.com/nicolechameau/lake-sessions/bulletin/bulletin.json';
const WEATHERLINE='https://lakedistrict.gov.uk/explore/plan-your-visit/lake-district-weather/weatherline/';
const lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mediane=a=>{const b=a.filter(x=>x!=null).sort((x,y)=>x-y),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:null};
const nb=(x,d=0)=>x==null?'–':(+x.toFixed(d)||0).toLocaleString('fr-FR').replace('-','−');

const VALLEE={3:60,4:100,5:120,6:100,7:150,8:150,9:60}; // altitude du fond de vallée, par jour
const alts=d=>[VALLEE[d],500,800];
const DEBUT='2026-12-16'; // début du cumul de neige au sol

/* Valeur à l'altitude z, entre deux niveaux de pression. */
function aAlt(h,s,v,i,z){
  const N=NIVEAUX.map(p=>[h[`geopotential_height_${p}hPa${s}`]?.[i],h[`${v}_${p}hPa${s}`]?.[i]]);
  if(N.some(n=>n[0]==null||n[1]==null))return null;
  if(z<=N[0][0])return N[0][1];
  for(let k=1;k<N.length;k++)if(z<=N[k][0])return N[k-1][1]+(N[k][1]-N[k-1][1])*(z-N[k-1][0])/(N[k][0]-N[k-1][0]);
  return N[N.length-1][1];
}
const plein=a=>a.length&&a.every(x=>x!=null)?a:null,moy=a=>a&&a.reduce((x,y)=>x+y,0)/a.length,mx=a=>a&&Math.max(...a),mn=a=>a&&Math.min(...a);
const H24=[...Array(24).keys()],JOURNEE=H24.slice(8,18);
/* Un modèle, un jour : trois altitudes, plus ce qui vaut pour toute la journée. */
function resumer(h,m,z){
  const s='_'+m,sol=(k,H)=>plein(H.map(i=>h[k+s]?.[i])),P=sol('precipitation',H24);
  return{pj:P&&JOURNEE.reduce((a,i)=>a+P[i],0),nuages:moy(sol('cloud_cover',JOURNEE)),raf:mx(sol('wind_gusts_10m',JOURNEE)),vis:mediane(JOURNEE.map(i=>h['visibility'+s]?.[i])),
    a:z.map((alt,n)=>{
      const v=(bas,haut,H)=>n?plein(H.map(i=>aAlt(h,s,haut,i,alt))):sol(bas,H);
      const T=v('temperature_2m','temperature',H24),t=T&&JOURNEE.map(i=>T[i]),R=v('relative_humidity_2m','relative_humidity',JOURNEE);
      let neige=null,pluie=null;
      if(T&&P){neige=pluie=0;P.forEach((p,i)=>T[i]<=1?neige+=p*.7:pluie+=p)}
      const h1=(f,k)=>T&&P?P.map((p,i)=>(T[i]<=1)===f?+(p*k).toFixed(2):0):null; // heure par heure
      return{min:mn(t),max:mx(t),neige,pluie,hn:h1(true,.7),hp:h1(false,1),vent:mx(v('wind_speed_10m','wind_speed',JOURNEE)),sat:R&&R.filter(r=>r>=95).length/R.length};
    })};
}
const API='https://api.open-meteo.com/v1/forecast?timezone=Europe/London';
const delai=()=>({signal:AbortSignal.timeout?.(15e3)}); // une demande sans réponse ne doit pas bloquer les suivantes
const demander=async u=>{const r=await fetch(API+u,delai());if(!r.ok)throw Error(r.status);return r.json()};
const NIV=v=>NIVEAUX.map(p=>`${v}_${p}hPa`);
async function jour(j){
  const d=j[0],date=`${mois}-${String(d).padStart(2,'0')}`,z=alts(d);
  const vars=['temperature_2m','relative_humidity_2m','precipitation','cloud_cover','visibility','wind_speed_10m','wind_gusts_10m',...['temperature','relative_humidity','wind_speed','geopotential_height'].flatMap(NIV)];
  const{hourly}=await demander(`&latitude=${j[3]}&longitude=${j[4]}&elevation=${z[0]}&start_date=${date}&end_date=${date}&models=${MODELES.map(m=>m[0])}&hourly=${vars}`);
  return MODELES.map(m=>resumer(hourly,m[0],z));
}
/* Neige au sol : ce qui tombe, moins 4 mm d'eau de fonte par degré et par jour. 1 mm d'eau : 0,7 cm de neige du jour, 0,4 cm de neige tassée. */
async function auSol(){
  const fin=`${mois}-${String(JOURS[JOURS.length-1][0]).padStart(2,'0')}`,col=i=>JOURS.map(j=>j[i]);
  const r=await demander(`&latitude=${col(3)}&longitude=${col(4)}&elevation=${JOURS.map(j=>VALLEE[j[0]])}&start_date=${DEBUT}&end_date=${fin}&models=ecmwf_ifs025&hourly=${['temperature_2m','precipitation',...['temperature','geopotential_height'].flatMap(NIV)]}`);
  const o={};
  r.forEach(({hourly:h},n)=>{
    const d=JOURS[n][0],midi=h.time.indexOf(`${mois}-${String(d).padStart(2,'0')}T12:00`);
    o[d]=alts(d).map((alt,a)=>{
      let vieux=0,frais=[];
      for(let i=0;i<=midi;i++){
        const T=a?aAlt(h,'','temperature',i,alt):h.temperature_2m[i],p=h.precipitation[i];
        if(T==null||p==null)return null;
        frais.push(T<=1?p:0);if(frais.length>24)vieux+=frais.shift();
        let f=Math.max(0,T)*4/24,x=Math.min(vieux,f);vieux-=x;f-=x;
        for(let k=0;k<frais.length&&f>0;k++){x=Math.min(frais[k],f);frais[k]-=x;f-=x}
      }
      return vieux*.4+frais.reduce((x,y)=>x+y,0)*.7;
    });
  });
  return o;
}
let M=lire('lake-meteo-7')||{t:0,j:{},sol:{}},B=lire('lake-bulletin'),etat='',etatB='',actif=0,A=2,enCours=false;
const prevenir=()=>dispatchEvent(new Event('meteo'));
const visible=()=>!document.hidden&&!$('meteo').hidden;
/* Seulement quand l'onglet Météo est à l'écran : ni minuterie, ni arrière-plan. Rien de neuf à demander avant 10 min. */
async function charger(){
  if(!visible()||enCours||(Date.now()-M.t<6e5&&Object.keys(M.j).length===7&&B))return;
  enCours=true;etat='Mise à jour…';dessiner();
  let ok=0;const file=[...JOURS],suite=async()=>{ // deux demandes à la fois, un second essai : le service limite les rafales
    for(let j;j=file.shift();)for(let e=0;e<2;e++)try{M.j[j[0]]=await jour(j);ok++;dessiner();prevenir();break}catch{await new Promise(r=>setTimeout(r,1500))}
  };
  await Promise.all([bulletin().then(dessiner),suite(),suite()]);
  try{M.sol=await auSol()}catch{}
  if(ok===7){M.t=Date.now();ecrire('lake-meteo-7',M)}
  etat=ok===7?'':'Prévisions injoignables pour le moment.';enCours=false;
  dessiner();prevenir();
}
async function bulletin(){
  try{const r=await fetch(BULLETIN,{cache:'no-store',...delai()});if(!r.ok)throw 0;B=await r.json();ecrire('lake-bulletin',B);etatB=''}catch{etatB='injoignable'}
}
const med=(d,k,a)=>mediane((M.j[d]||[]).map(x=>a==null?x[k]:x.a[a][k]));
const trail=j=>j[5]>500;

/* ---------- ciel du jour, dessiné en notes ---------- */
const N=(x,y,w,c,h=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(2,h/2)}" fill="${c}"/>`;
const OR='#E0A24A',GRIS='#A9B0AE',BLANC='#DAD8D0',BLEU='#7FA3B5';
const NUAGE=(y,c=GRIS)=>N(15,y,14,c)+N(9,y+6,27,c)+N(5,y+12,38,c);
const SOLEIL=(x,y)=>N(x+6,y,12,OR)+N(x+1,y+6,22,OR)+N(x+1,y+12,22,OR)+N(x+6,y+18,12,OR);
const CIELS={
  soleil:['Soleil',SOLEIL(12,7)],
  eclaircies:['Éclaircies',SOLEIL(22,0)+NUAGE(16)],
  couvert:['Couvert',NUAGE(3,'#6E7A7E')+N(13,22,31,GRIS)+N(3,28,38,GRIS)],
  brume:['Brouillard',N(6,6,26,GRIS)+N(14,14,30,GRIS)+N(4,22,32,GRIS)+N(12,30,26,GRIS)],
  pluie:['Pluie',NUAGE(0)+[[11,20],[23,20],[35,20],[17,29],[29,29]].map(p=>N(p[0],p[1],3,BLEU,7)).join('')],
  neige:['Neige',NUAGE(0)+[[10,21],[22,21],[34,21],[16,29],[28,29]].map(p=>N(p[0],p[1],6,BLANC)).join('')],
  mixte:['Pluie en vallée, neige en hauteur',NUAGE(0)+[[10,21],[22,21],[34,21]].map(p=>N(p[0],p[1],6,BLANC)).join('')+[[13,29],[25,29],[35,29]].map(p=>N(p[0],p[1],3,BLEU,7)).join('')]};
function ciel(d){
  const p=med(d,'pj'),c=med(d,'nuages'),v=med(d,'vis');
  if(p==null||c==null)return null;
  if(p>=1)return med(d,'neige',0)>=.5?'neige':med(d,'neige',2)>=.5?'mixte':'pluie';
  if(v!=null&&v<1000)return'brume';
  return c<35?'soleil':c<75?'eclaircies':'couvert';
}
const icone=k=>k?`<svg viewBox="0 0 48 37" role="img" aria-label="${CIELS[k][0]}">${CIELS[k][1]}</svg>`:'';
/* Visibilité : en vallée, la distance ; plus haut, le temps passé dans le nuage (humidité de 95 % ou plus). */
function voit(d,a){
  if(!a){const v=med(d,'vis');return v==null?null:v<1000?['Faible',2]:v<5000?['Moyenne',1]:['Bonne',0]}
  const s=med(d,'sat',a);return s==null?null:s>=.6?['Faible',2]:s>=.25?['Moyenne',1]:['Bonne',0];
}
function phraseVue(d){
  const v=[0,1,2].map(a=>voit(d,a)?.[1]);
  if(v.some(x=>x==null))return'';
  if(!Math.max(...v))return'Visibilité bonne à toutes les altitudes.';
  if(v[0]===2)return'Visibilité faible dès la vallée.';
  if(v[1]===2)return'Visibilité faible à partir de 500 m.';
  if(v[2]===2)return'Visibilité faible à 800 m, correcte en dessous.';
  return v[0]?'Visibilité moyenne dès la vallée.':v[1]?'Visibilité moyenne à partir de 500 m.':'Visibilité moyenne à 800 m, bonne en dessous.';
}
/* Couleurs, d'après la valeur affichée. Vent soutenu ou rafales : 40 km/h, on est gêné ; 65 km/h (40 mph), marcher devient difficile et une arête dangereuse. */
const teinte=(x,c,t=nb(x))=>x==null||!c?t:`<span class="${c}">${t}</span>`;
const cT=x=>teinte(x,Math.round(x)<0&&'gel');
const cP=x=>teinte(x,Math.round(x)>0&&'eau');
const niveau=x=>x>=64.5?'v3':x>=39.5?'v2':'v1';
const cV=x=>teinte(x,niveau(x));
const degC=(d,a)=>`${cT(med(d,'min',a))} / ${cT(med(d,'max',a))}`;
const deg=(d,a)=>`${nb(med(d,'min',a))} / ${nb(med(d,'max',a))}`;

/* Petit composant du Programme */
window.METEO={JOURS,mini(d){
  const j=JOURS.find(x=>x[0]===d),a=trail(j)?2:0;
  if(!M.j[d])return`<p class="note">${etat||'Ouvre la météo pour charger la prévision.'}</p>`;
  const n=med(d,'neige',a);
  return`${icone(ciel(d))}<span><b>${degC(d,a)} °C</b>${a?'à 800 m':'à '+esc(j[2])}</span><span>${n>=.5&&med(d,'pluie',a)<.5?`<b class="eau">${nb(n)} cm</b>de neige`:`<b class="${Math.round(med(d,'pluie',a))>0?'eau':''}">${nb(med(d,'pluie',a))} mm</b>${n>=.5?`et ${nb(n)} cm de neige`:'de pluie'}`}</span><span><b class="${niveau(med(d,'vent',a))}">${nb(med(d,'vent',a))} km/h</b>de vent</span>`;
}};

const MES={'Temperature':'Température','Max wind speed':'Vent max','Avg wind speed':'Vent moyen','Wind chill':'Ressenti','Wind direction':'Direction'};
const CAP=t=>t.replace(/W/g,'O');
const mesure=(k,v)=>{const n=parseFloat(v);return/mph/.test(v)?`${nb(n*1.609344)} km/h`:/°C/.test(v)?`${nb(n,1)} °C`:k==='Wind direction'?CAP(v):esc(v)};
const teinteB=v=>{const n=parseFloat(v);return/mph/.test(v)?niveau(n*1.609344):/°C/.test(v)&&n<0?'gel':''};
const jourB=(d,o={weekday:'long',day:'numeric',month:'long'})=>{const[a,m,j]=d.split('-');return new Date(+a,m-1,+j).toLocaleDateString('fr-FR',o)};
/* Ligne visible quand la section est repliée. */
function resumeB(){
  if(!B)return etatB?'Bulletin injoignable':'';
  const m=B.mesures||{},t=[m.Temperature&&mesure('Temperature',m.Temperature),m['Max wind speed']&&'vent '+mesure('Max wind speed',m['Max wind speed'])].filter(Boolean).join(', ');
  return`Helvellyn, ${jourB(B.date,{weekday:'long',day:'numeric'})}${t?' : '+t:''}`;
}
/* Photo chargée depuis le site du parc, seulement quand la section est ouverte. */
let vuePhoto='';
function photo(){
  const p=B?.photo,f=$('photo');
  if(!p||!/^https:\/\/lakedistrict\.gov\.uk\//.test(p.url)){f.hidden=true;return}
  if(!$('etat').open||vuePhoto===p.url)return;
  vuePhoto=p.url;f.hidden=false;
  f.innerHTML=`<img src="${esc(p.url)}" alt="${esc(p.fr||p.en)}" referrerpolicy="no-referrer"><figcaption>${esc(p.fr||p.en)}${p.date?`. ${jourB(p.date).replace(/^./,c=>c.toUpperCase())}${p.heure?' à '+esc(p.heure).replace(':','h'):''}`:''}</figcaption>`;
  f.querySelector('img').onerror=()=>{f.hidden=true;vuePhoto=''};
}
/* Webcams : une seule ouverte à la fois, et rien ne se charge avant le toucher. */
const CAMS=[
  ['Old Dungeon Ghyll','Great Langdale','https://vps-a1aa2b8b.vps.ovh.net/camera/?controls=false&autoplay=true&muted=true&playsinline=true','https://www.odg.co.uk/webcam'],
  ['Honister','Fleetwith Pike','','https://honister.com/webcam'],
  ['Wasdale','Great Gable et Kirk Fell, une image toutes les 15 min','https://lvc.wasdale.com/index.php','https://wasdale.com/webcam-weather/',640],
  ['Coppermines','Au-dessus de Coniston','https://g0.ipcamlive.com/player/player.php?alias=6ac394c358395&autoplay=1','https://www.coppermines.co.uk/coppermines-mountain-cottages-webcam/'],
  ['Ullswater','The Quiet Site','https://g0.ipcamlive.com/player/player.php?alias=61b1f0e99c7ed&autoplay=1','https://thequietsite.co.uk/webcam/']];
$('cams').innerHTML=CAMS.map(([n,l,v,s],i)=>v?`<button data-cam="${i}" aria-expanded="false"><span>${n}<small>${l}</small></span><em>Voir</em></button>`:`<a class="cam" href="${s}" target="_blank" rel="noopener"><span>${n}<small>${l}</small></span><em>Ouvrir le site</em></a>`).join('');
function fermerCam(){
  document.querySelector('.ecran')?.remove();
  const b=document.querySelector('#cams [aria-expanded=true]');if(b){b.setAttribute('aria-expanded',false);b.querySelector('em').textContent='Voir'}
}
$('cams').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const ouverte=b.getAttribute('aria-expanded')==='true';fermerCam();if(ouverte)return;
  const c=CAMS[b.dataset.cam];b.setAttribute('aria-expanded',true);b.querySelector('em').textContent='Fermer';
  b.insertAdjacentHTML('afterend',`<div class="ecran"><div class="cadre"><iframe src="${esc(c[2])}" title="Webcam ${c[0]}" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="origin"></iframe></div><a class="lien" href="${c[3]}" target="_blank" rel="noopener">Ouvrir le site</a></div>`);
  if(c[4]){const f=document.querySelector('.cadre iframe');f.style.cssText=`width:${c[4]}px;height:${c[4]*9/16}px;transform:scale(${f.parentNode.clientWidth/c[4]})`} // lecteur de taille fixe : réduit à la largeur du téléphone
});
$('etat').addEventListener('toggle',()=>{if($('etat').open)photo();else fermerCam()});
addEventListener('hashchange',()=>{if(location.hash!=='#meteo')fermerCam()});
function dessinerBulletin(){
  if(!B)return`<p>${etatB?'Le bulletin ne répond pas pour le moment.':'Je cherche le dernier bulletin…'}</p><a class="lien" href="${WEATHERLINE}" target="_blank" rel="noopener">Lire Weatherline (en anglais)</a>`;
  const vieux=(Date.now()-new Date(B.date))/864e5>2;
  const date=jourB(B.date);
  return`<p class="note">Sommet du Helvellyn, ${date} à ${esc(B.heure).replace(':','h')}${vieux?'. <i>Pas de relevé plus récent.</i>':''}</p>
  <dl class="mes">${Object.entries(MES).filter(([k])=>B.mesures[k]).map(([k,l])=>`<div><dt>${l}</dt><dd class="${teinteB(B.mesures[k])}">${mesure(k,B.mesures[k])}</dd></div>`).join('')}</dl>
  ${B.conditions_fr?.length?`<p><i>${esc(B.conditions_fr.map((c,i)=>i?c[0].toLowerCase()+c.slice(1):c).join(', '))}</i></p>`:''}
  <p id="btxt" class="${lu?'':'court'}" lang="${B.fr?'fr':'en'}">${esc(B.fr||B.en)}</p>
  ${B.fr?'':'<p class="note">Traduction pas encore prête, voici le texte anglais.</p>'}
  <div class="row"><button data-b="lu">${lu?'Réduire':'Lire tout'}</button><a class="bouton" href="${WEATHERLINE}" target="_blank" rel="noopener">Weatherline</a></div>
  ${etatB?'<p class="note">Hors ligne : dernière version gardée.</p>':''}`;
}
/* Pluie et neige heure par heure, à l'altitude choisie : rythme moyen des sources, totaux du tableau. */
function courbe(L){
  const S=L.map(x=>x.a[A]).filter(a=>a.hp);
  if(!S.length)return`<p class="note vide">${etat||'Prévision à venir.'}</p>`;
  const m=(k,q)=>{const v=H24.map(i=>S.reduce((t,a)=>t+a[k][i],0)),s=v.reduce((a,b)=>a+b,0),t=mediane(S.map(a=>a[q]));return v.map(x=>s?x/s*t:0)},p=m('hp','pluie'),n=m('hn','neige'),hi=Math.max(...p,...n);
  if(hi<.05)return'<p class="note vide">Aucune précipitation prévue.</p>';
  const W=680,H=250,G=54,X=W-12,haut=16,bas=H-38,pas=[.2,.5,1,2,5,10].find(q=>hi/q<=3)||20,y1=Math.ceil(hi/pas-1e-9)*pas;
  const x=i=>+(G+(X-G)*(i+.5)/24).toFixed(1),xh=h=>G+(X-G)*h/24,y=v=>+(bas-(bas-haut)*v/y1).toFixed(1);
  let g='';
  for(let v=0;v<=y1+1e-9;v+=pas)g+=`<path class="gr" d="M${G} ${y(v)}H${X}"/><text x="${G-12}" y="${y(v)+8}" text-anchor="end">${nb(v,pas<1?1:0)}</text>`;
  for(const h of[0,6,12,18,24])g+=`<text x="${xh(h)}" y="${H-6}" text-anchor="${h?h===24?'end':'middle':'start'}">${h}h</text>`;
  const trait=(v,c)=>{
    if(Math.max(...v)<.03)return'';
    let d=`${G} ${y(v[0])}L${x(0)} ${y(v[0])}`;
    for(let i=1;i<24;i++){const a=x(i-1),b=x(i),c=(a+b)/2;d+=`C${c} ${y(v[i-1])} ${c} ${y(v[i])} ${b} ${y(v[i])}`}
    d+=`L${X} ${y(v[23])}`;
    return`<path d="M${d}L${X} ${bas}L${G} ${bas}Z" fill="${c}" opacity=".25"/><path d="M${d}" fill="none" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/>`;
  };
  const tot=v=>v.reduce((a,b)=>a+b,0),pl=nb(tot(p),tot(p)<1?1:0),ne=nb(tot(n),tot(n)<1?1:0);
  return`<div class="profil"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sur la journée : ${pl} mm de pluie et ${ne} cm de neige">${g}${trait(p,BLEU)}${trait(n,BLANC)}</svg></div><p class="legende"><span><i style="background:${BLEU}"></i>Pluie, mm/h</span><span><i style="background:${BLANC}"></i>Neige, cm/h</span></p>`;
}
let lu=false;
const quand=t=>{const d=new Date(t),h=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}).replace(':','h');return d.toDateString()===new Date().toDateString()?`à ${h}`:`le ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} à ${h}`};
/* Une page par jour, mêmes gestes et mêmes animations que le Programme. */
const defil=$('defilM'),barre=$('joursM');
defil.innerHTML=JOURS.map(j=>`<section class="prevision" aria-label="${j[1]} ${j[0]}"><p class="de">${j[2]}</p><div class="ciel"></div>
  <section class="bloc" aria-label="Prévision par altitude"><table class="synthese"></table></section>
  <section class="bloc" aria-label="Détail par altitude"><div class="alt" role="group" aria-label="Altitude">${['Vallée','500 m','800 m'].map((t,a)=>`<button data-a="${a}">${t}</button>`).join('')}</div>
    <h2>Pluie et neige</h2><div class="courbe"></div>
    <h2>Source par source</h2><table class="sources"></table></section></section>`).join('');
barre.innerHTML='<span class="glisse" aria-hidden="true"></span>'+JOURS.map((_,i)=>`<button data-i="${i}"></button>`).join('');
function marquer(i){
  const change=i!==actif;actif=i;
  barre.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  [...defil.children].forEach((s,k)=>s.inert=k!==i);
  if(change)dispatchEvent(new CustomEvent('jourM',{detail:i}));
}
const suivre=()=>{if(defil.clientWidth)barre.style.setProperty('--pos',defil.scrollLeft/defil.clientWidth)};
let saut=0,minut=0;
const aller=(i,doux)=>{if(!doux&&i!==actif){barre.classList.add('saut');clearTimeout(saut);saut=setTimeout(()=>barre.classList.remove('saut'),320)}defil.scrollTo({left:i*defil.clientWidth,behavior:doux&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});suivre();marquer(i)};
defil.addEventListener('scroll',()=>{suivre();clearTimeout(minut);minut=setTimeout(()=>{if(!defil.clientWidth)return;const i=Math.round(defil.scrollLeft/defil.clientWidth);if(i!==actif)marquer(i)},90)},{passive:true});
barre.addEventListener('click',e=>{const b=e.target.closest('button');if(b)aller(+b.dataset.i,Math.abs(b.dataset.i-actif)===1)});
new ResizeObserver(()=>{if(defil.clientWidth)aller(actif)}).observe(defil);
function dessinerJour(j,b,s){
  const d=j[0],L=M.j[d]||[],c=ciel(d),q=x=>s.querySelector(x);
  b.innerHTML=`<i>${j[1]}</i>${d}${icone(c)}<small>${M.j[d]?deg(d,0).replaceAll(' ','')+'°':''}</small>`;
  const tete='<th scope="col">Vallée</th><th scope="col">500 m</th><th scope="col">800 m</th>';
  const rang=(t,u,f)=>`<tr><th scope="row">${t} <i>${u}</i></th>${[0,1,2].map(a=>`<td>${f(a)}</td>`).join('')}</tr>`;
  q('.ciel').innerHTML=c?`${icone(c)}<div><p>${CIELS[c][0]}</p><p class="note">${phraseVue(d)}</p></div>`:`<p class="note">${etat||'Pas encore prévu.'}</p>`;
  q('.synthese').innerHTML=`<thead><tr><th scope="col"></th>${tete}</tr></thead><tbody>${
    rang('Temp. max','°C',a=>cT(med(d,'max',a)))+rang('Temp. min','°C',a=>cT(med(d,'min',a)))+rang('Chute de neige','cm',a=>cP(med(d,'neige',a)))+rang('Neige au sol','cm',a=>cP(M.sol?.[d]?.[a]))+rang('Pluie','mm',a=>cP(med(d,'pluie',a)))+rang('Vent','km/h',a=>cV(med(d,'vent',a)))+rang('Rafales','km/h',a=>a?'–':cV(med(d,'raf')))
  }<tr class="mots"><th scope="row">Visibilité</th>${[0,1,2].map(a=>{const v=voit(d,a);return`<td class="${v?.[1]===2?'mal':''}">${v?v[0]:'–'}</td>`}).join('')}</tr></tbody>`;
  s.querySelectorAll('.alt button').forEach((e,a)=>e.setAttribute('aria-pressed',a===A));
  q('.courbe').innerHTML=courbe(L);
  q('.sources').innerHTML=`<thead><tr><th scope="col">Source</th><th scope="col">Temp.<i>°C</i></th><th scope="col">Neige<i>cm</i></th><th scope="col">Pluie<i>mm</i></th><th scope="col">Vent<i>km/h</i></th></tr></thead><tbody>${MODELES.map((m,i)=>{const x=L[i]?.a[A]||{};return`<tr><th scope="row">${m[1]}</th><td>${x.min==null?'–':cT(x.min)+' / '+cT(x.max)}</td><td>${cP(x.neige)}</td><td>${cP(x.pluie)}</td><td>${cV(x.vent)}</td></tr>`}).join('')}</tbody>`;
}
function dessiner(){
  $('bulletin').innerHTML=dessinerBulletin();$('resume').textContent=resumeB();photo();
  JOURS.forEach((j,i)=>dessinerJour(j,barre.querySelectorAll('button')[i],defil.children[i]));
  $('majM').textContent=[etat,M.t&&!enCours?`Mis à jour ${quand(M.t)}.`:''].filter(Boolean).join(' ');
}
$('bulletin').addEventListener('click',e=>{const k=e.target.dataset?.b;if(k==='lu')lu=!lu;else return;dessiner();document.querySelector(`[data-b=${k}]`)?.focus({preventScroll:true})});
defil.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){A=+b.dataset.a;dessiner()}});
addEventListener('jour',e=>{if(e.detail!==actif)aller(e.detail)}); // même jour que le Programme, et inversement (jourM)
addEventListener('vue',e=>{if(e.detail==='meteo')aller(actif)}); // un écran caché perd son défilement
addEventListener('vue',charger); // ouverture de l'onglet
document.addEventListener('visibilitychange',charger); // retour dans l'app, sur l'onglet
addEventListener('online',charger);
marquer(actif);dessiner();charger();
});
