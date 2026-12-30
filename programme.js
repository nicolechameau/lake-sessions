/* Programme : une page par jour, plans au choix, cartes. Les données arrivent déchiffrées de direct.js. Horaires de bus : livret Stagecoach Lakes, hiver 2026-2027. */
LAKE.ouvert.then(({J,TRACES,mois})=>{
const $=id=>document.getElementById(id),{dessinerTitre,svgNotes}=window.LAKE;
const gmaps=q=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const LIVRET='https://tiscon-maps-stagecoachbus.s3.amazonaws.com/Timetables/Cumbria/Lakes%20Connection/Winter26/Lakes_by_Bus_Winter26_WEB.pdf';
const PLUS={crete:'Crêtes',vent:'Exposé au vent',tres:'Très exposé',humide:'Humide'};
const TRAILS=J.filter(x=>x.plans);

/* ---------- choix : lus en ligne, publiés depuis le téléphone de l'auteur ---------- */
const D=LAKE.direct;
let choix={};
function decoder(s){const o={};[...String(s||'')].slice(0,TRAILS.length).forEach((c,i)=>{const x=TRAILS[i];if(c==='T'||Object.hasOwn(x.plans,c))o[x.d]=c});return o}
const encoder=()=>TRAILS.map(x=>choix[x.d]||'-').join('');
choix=decoder(D.etat.plans);
const vu={};TRAILS.forEach(x=>vu[x.d]=choix[x.d]||'A');

/* ---------- traces ---------- */
const points=k=>{let a=0,b=0;const t=TRACES[k]?.t||[],o=[];for(let i=0;i<t.length;i+=2){a+=t[i];b+=t[i+1];o.push([a/1e5,b/1e5])}return o};
const RANGS=20,HAUT=960; // même échelle pour tous les plans : on compare d'un coup d'œil
function profil(k,coul){
  const p=TRACES[k].p,r=p.map(a=>Math.max(0,RANGS-1-Math.floor(a/HAUT*RANGS))),m=Math.min(...r),dy=1080/32*22/33.75;
  return`<svg class="profil" viewBox="0 0 1080 ${(RANGS-m)*dy}" role="img" aria-label="Profil d’altitude de la trace">${svgNotes(r.map(v=>v-m),1080,0,coul)}</svg>`;
}
const TUILES=['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'© OpenStreetMap, SRTM, OpenTopoMap (CC-BY-SA)'}];
const FIN=L.divIcon({className:'pin nuit',iconSize:[22,16]}),DEBUT=L.divIcon({className:'pin',iconSize:[22,16]});
function tracer(map,k,actif){
  const p=points(k);
  map.gr?.remove();
  map.gr=L.layerGroup([L.polyline(p,{color:actif?'#DAD8D0':'#14181A',weight:8,interactive:false}),L.polyline(p,{color:actif?'#A84F27':'#A9B0AE',weight:4.5,interactive:false}),L.marker(p[0],{icon:DEBUT,interactive:false,keyboard:false}),L.marker(p[p.length-1],{icon:FIN,interactive:false,keyboard:false})]).addTo(map);
  map.fitBounds(L.latLngBounds(p),{paddingTopLeft:[22,22],paddingBottomRight:[22,58],animate:false});
}
const cartes={};
function carte(x){
  const c=document.querySelector(`#j${x.d} .carte`),k=vu[x.d];
  if(!c||!TRACES[x.i+k]||!c.clientWidth)return;
  if(!cartes[x.d]){
    cartes[x.d]=L.map(c,{zoomControl:false,attributionControl:false,dragging:false,touchZoom:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,zoomSnap:.25});
    L.tileLayer(...TUILES).addTo(cartes[x.d]);
  }
  cartes[x.d].invalidateSize({animate:false});tracer(cartes[x.d],x.i+k,choix[x.d]===k);
}
let grande=null;
function agrandir(x){
  const k=vu[x.d];$('plein').showModal();$('pleinT').textContent=`${x.long[0].toUpperCase()+x.long.slice(1)}, plan ${k}`;
  if(!grande){grande=L.map('grande',{zoomControl:false});grande.attributionControl.setPrefix('');L.tileLayer(...TUILES).addTo(grande)}
  grande.invalidateSize();tracer(grande,x.i+k,true);
}
$('fermerCarte').onclick=()=>$('plein').close();

/* ---------- écrans ---------- */
const ligne=(h,html,cl='')=>`<li class="${cl}"><time>${h}</time><div>${html}</div></li>`;
const simple=([h,t,n])=>ligne(h,`<h3>${t}</h3>${n?`<p class="note">${n}</p>`:''}`);
const trajet=x=>`<li class="tr"><time>${x.a[0]}</time><div><h3>${x.t} <span class="no">${x.no}</span></h3><p>${x.a[1]}</p></div><time class="arr">${x.b[0]}</time><div class="arr"><p>${x.b[1]}</p><p class="note">${x.par}.${x.note?' '+x.note:''}</p></div></li>`;
const nombre=n=>n.toLocaleString('fr-FR');
const dejeuner=m=>m?`<p>Déjeuner : <a href="${gmaps(m+', Cumbria')}" target="_blank" rel="noopener">${m}</a></p>`:'';
function bouton(x,k,on){
  const nom=k==='T'?'Trajet en bus':`Plan ${k}`;
  if(!D.auteur())return on?`<p class="prevu">${nom} prévu</p>`:'';
  return`<button class="go" data-choisir="${on?'':k}"${on?' disabled':''}>${on?nom+' choisi':k==='T'?'Je prends le bus':`Je pars sur le plan ${k}`}</button>`;
}
function vuePlan(x){
  const k=vu[x.d],on=choix[x.d]===k,p=x.plans[k];
  const corps=k==='T'?`<div class="chiffres"><span>En bus</span></div><div class="corps"><p>${x.bus.intro}</p>${x.bus.v.map((v,i)=>`<details${i?'':' open'}><summary>${v[0][2]} <i>→</i> ${v[v.length-1][4]}</summary>${v.map(b=>`<p class="etape"><span class="no">${b[0]}</span><span>${b[2]} ${b[1]}<br>${b[4]} ${b[3]}</span></p>`).join('')}</details>`).join('')}${x.bus.fin?`<p>${x.bus.fin}</p>`:''}<p class="note"><a href="${LIVRET}" target="_blank" rel="noopener">Horaires Stagecoach, hiver 2026-2027</a></p></div>`
  :`<div class="chiffres"><span>${p.km} km</span><span>D+ ${nombre(p.dp)} m</span><span>max ${p.max} m</span></div>${TRACES[x.i+k]?`<button class="voir" aria-label="Agrandir la carte du plan ${k}"><span class="carte"></span><span class="loupe">Agrandir</span></button>${profil(x.i+k,on?'#A84F27':'#A9B0AE')}`:'<p class="corps note">Trace GPX à venir.</p>'}<div class="corps">${p.risques.length?`<ul class="risques">${p.risques.map(r=>`<li>${PLUS[r]}</li>`).join('')}</ul>`:''}${p.note?`<p><i>${p.note}</i></p>`:''}${TRACES[x.i+k]?.haut?`<p>${TRACES[x.i+k].haut.toLocaleString('fr-FR')} km au-dessus de 600 m</p>`:''}${dejeuner(p.midi)}</div>`;
  return`<div class="plans" role="tablist" aria-label="Plans du ${x.long}">${[...Object.keys(x.plans),'T'].map(c=>`<button role="tab" data-plan="${c}" aria-selected="${c===k}" class="${choix[x.d]===c?'choisi':''}"><span class="vh">${c==='T'?'':'Plan '}</span>${c==='T'?'Bus':c}</button>`).join('')}</div>
  <div class="plan${on?' actif':''}" role="tabpanel">${corps}${bouton(x,k,on)}${choix[x.d]?'':'<p class="note centre">Rien de choisi pour ce jour.</p>'}</div>`;
}
function page(x){
  const l=x.lignes?x.lignes.map(y=>Array.isArray(y)?simple(y):trajet(y)).join('')
   :ligne('Matin',`<h3>Petit déjeuner à l’hôtel</h3>${x.matin?`<p class="note">${x.matin}</p>`:''}`)+`<li class="etape-trail"><div class="choix"></div></li>`+ligne(x.nuitTombe,'<h3>Coucher du soleil</h3>')+ligne('Soir',`<h3>Dîner ${x.soir?'à Ambleside':'à l’hôtel'}</h3>${x.soir?`<p class="note">${x.soir}</p>`:''}`);
  const n=x.nuit?ligne('Nuit',`<h3>${x.nuit[0]}</h3><p>${x.nuit[1]}</p><a class="lien" href="${gmaps(x.nuit[2])}" target="_blank" rel="noopener">Ouvrir dans Google Maps</a>`,'dodo'):'';
  return`<section class="jour" id="j${x.d}" aria-label="${x.long}" tabindex="-1"><h2><canvas role="img" aria-label="${x.titre}"></canvas></h2><p class="de">${x.de}</p><a class="mini" href="#meteo" aria-label="Météo du ${x.long}, voir le détail"></a><ol class="tl">${l}${n}</ol><p class="note centre direct"></p><button class="partager">Partager le lien</button><p class="note centre" role="status"></p></section>`;
}
TRAILS.forEach((x,i)=>x.i=String(i+1));
const defil=$('defil'),barre=$('jours');
defil.innerHTML=J.map(page).join('');
barre.innerHTML=J.map((x,i)=>`<button data-i="${i}" aria-label="${x.long}"><i>${x.j}</i>${x.d}</button>`).join('');
const majPlan=x=>{document.querySelector(`#j${x.d} .choix`).innerHTML=vuePlan(x);cartes[x.d]?.remove();delete cartes[x.d];if(J[actif]===x)carte(x)};
const majMini=()=>J.forEach(x=>document.querySelector(`#j${x.d} .mini`).innerHTML=METEO.mini(x.d));
let actif=0;
function marquer(i){
  actif=i;[...barre.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  [...defil.children].forEach((s,k)=>s.inert=k!==i);
  if(J[i].plans)carte(J[i]);
  dispatchEvent(new CustomEvent('jour',{detail:i}));
}
const aller=(i,doux)=>{defil.scrollTo({left:i*defil.clientWidth,behavior:doux&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});marquer(i)};
let minut=0;
defil.addEventListener('scroll',()=>{clearTimeout(minut);minut=setTimeout(()=>{if(!defil.clientWidth)return;const i=Math.round(defil.scrollLeft/defil.clientWidth);if(i!==actif)marquer(i)},90)},{passive:true});
barre.addEventListener('click',e=>{const b=e.target.closest('button');if(b)aller(+b.dataset.i,Math.abs(b.dataset.i-actif)===1)});
defil.addEventListener('click',async e=>{
  const x=J[actif],b=e.target.closest('button');if(!b)return;
  if(b.dataset.plan){vu[x.d]=b.dataset.plan;majPlan(x);document.querySelector(`#j${x.d} [data-plan="${vu[x.d]}"]`).focus({preventScroll:true})}
  else if(b.dataset.choisir){choix[x.d]=b.dataset.choisir;majPlan(x);D.publier(encoder())}
  else if(b.classList.contains('voir'))agrandir(x);
  else if(b.classList.contains('partager')){
    const url=location.origin+location.pathname,msg=b.nextElementSibling;
    try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Lake Sessions',url});return}
      await navigator.clipboard.writeText(url);msg.textContent='Lien copié. Donne aussi le mot de passe à tes proches.'}
    catch(err){if(err.name!=='AbortError')msg.textContent=url}
  }
});
const quand=t=>new Date(t).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).replace(':','h');
const majDirect=()=>{const m=D.message||(D.etat.t?`Itinéraires mis à jour ${quand(D.etat.t)}.`:'');document.querySelectorAll('.direct').forEach(p=>p.textContent=m)};
addEventListener('direct',e=>{
  if(e.detail==='tout'){const n=decoder(D.etat.plans);TRAILS.forEach(x=>{if(choix[x.d]!==n[x.d]&&n[x.d])vu[x.d]=n[x.d]});choix=n;TRAILS.forEach(majPlan)}
  majDirect();
});
majDirect();
addEventListener('meteo',majMini);
addEventListener('vue',e=>{if(e.detail==='programme')aller(actif)});
new ResizeObserver(()=>{if(defil.clientWidth)aller(actif)}).observe(defil);
TRAILS.forEach(x=>document.querySelector(`#j${x.d} .choix`).innerHTML=vuePlan(x));
majMini();
const t=new Date(),[an,mo]=mois.split('-'),n=t.getFullYear()===+an&&t.getMonth()===mo-1?t.getDate()-J[0].d:0;
aller(Math.max(0,Math.min(6,n)));
const titres=()=>{J.forEach(x=>dessinerTitre(document.querySelector(`#j${x.d} canvas`),[x.titre],'#DAD8D0',true,1080));dessinerTitre($('titreM'),['MÉTÉO'],'#DAD8D0',true,1080)};
document.fonts.load("100px 'Seize Pas'").then(titres,titres);
});
