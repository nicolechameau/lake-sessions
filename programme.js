/* Programme : une page par jour, plans au choix, cartes. Les données arrivent déchiffrées de direct.js. Horaires de bus : livret Stagecoach Lakes, hiver 2026-2027. */
LAKE.ouvert.then(({J,TRACES,mois})=>{
const $=id=>document.getElementById(id),{dessinerTitre}=window.LAKE;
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
/* Position sur la trace à une fraction f de sa longueur ; C : distances cumulées. */
function longueurs(q){
  const C=[0],K=Math.cos(q[0][0]*Math.PI/180);
  for(let i=1;i<q.length;i++)C.push(C[i-1]+Math.hypot(q[i][0]-q[i-1][0],(q[i][1]-q[i-1][1])*K));
  const T=C[C.length-1];
  return{C,K,T,lieu:f=>{const s=f*T;let i=1;while(i<C.length-1&&C[i]<s)i++;const r=(s-C[i-1])/((C[i]-C[i-1])||1);return[q[i-1][0]+r*(q[i][0]-q[i-1][0]),q[i-1][1]+r*(q[i][1]-q[i-1][1])]}};
}
/* Profil : 320 altitudes à distance égale, du premier au dernier point du GPX. */
function profil(k,coul,midi,W=680,H=242){
  const p=TRACES[k].p,km=TRACES[k].km,G=66,X=W-16,haut=52,bas=H-36;
  const lo=Math.min(...p),hi=Math.max(...p),pas=[25,50,100,200,250].find(q=>(hi-lo)/q<=4)||250;
  const y0=Math.floor(lo/pas)*pas,y1=Math.max(Math.ceil(hi/pas)*pas,y0+pas*2);
  const x=v=>+(G+(X-G)*v).toFixed(1),y=a=>+(bas-(bas-haut)*(a-y0)/(y1-y0)).toFixed(1);
  const pts=p.map((a,i)=>x(i/(p.length-1))+' '+y(a)).join('L');
  let g='';
  for(let a=y0;a<=y1;a+=pas)g+=`<path class="gr" d="M${G} ${y(a)}H${X}"/><text x="${G-10}" y="${y(a)+8}" text-anchor="end">${a}</text>`;
  const pk=[1,2,5,10].find(q=>km/q<=5);
  for(let d=pk;d<=km;d+=pk)g+=`<text x="${Math.min(x(d/km),X-30)}" y="${H-6}" text-anchor="middle">${d} km</text>`;
  const note=(v,c)=>`<rect x="${x(v)-11}" y="${y(p[Math.round(v*(p.length-1))])-8}" width="22" height="16" rx="5" fill="${c}" stroke="#1E2427" stroke-width="3"/>`;
  const m=p.indexOf(hi)/(p.length-1);
  return{x,y,G,X,haut,bas,H,svg:`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Profil d’altitude : de ${lo} à ${hi} mètres sur ${nombre(km)} kilomètres">${g}<path d="M${pts}L${X} ${bas}L${G} ${bas}Z" fill="${coul}" opacity=".28"/><path d="M${pts}" fill="none" stroke="${coul}" stroke-width="4" stroke-linejoin="round"/>${midi?.km?note(midi.km/km,'#E0A24A'):''}${note(m,'#DAD8D0')}<text class="haut" x="${Math.min(Math.max(x(m),G+44),X-44)}" y="${y(hi)-23}" text-anchor="middle">${hi} m</text><g class="curseur"></g></svg>`};
}
const TUILES=['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'© OpenStreetMap, SRTM, OpenTopoMap (CC-BY-SA)'}];
const FIN=L.divIcon({className:'pin nuit',iconSize:[22,16]}),DEBUT=L.divIcon({className:'pin',iconSize:[22,16]}),MIDI=L.divIcon({className:'pin midi',iconSize:[18,18]});
const carre=c=>L.divIcon({className:'pin carre '+c,iconSize:[14,14]}); // grande carte : repères discrets
function tracer(map,k,actif,grand,midi){
  const p=points(k);
  map.gr?.remove();
  map.gr=L.layerGroup([L.polyline(p,{color:actif?'#DAD8D0':'#14181A',weight:8,interactive:false}),L.polyline(p,{color:actif?'#A84F27':'#A9B0AE',weight:4.5,interactive:false}),L.marker(p[0],{icon:grand?carre(''):DEBUT,interactive:false,keyboard:false}),L.marker(p[p.length-1],{icon:grand?carre('nuit'):FIN,interactive:false,keyboard:false}),...(midi?.km?[L.marker(longueurs(p).lieu(Math.min(1,midi.km/TRACES[k].km)),{icon:MIDI,interactive:false,keyboard:false,zIndexOffset:500})]:[])]).addTo(map);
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
  cartes[x.d].invalidateSize({animate:false});tracer(cartes[x.d],x.i+k,choix[x.d]===k,false,x.plans[k].midi);
}
let grande=null,ici=null,repere=null;
/* Carte agrandie : un même repère glisse sur la carte et sur le profil. */
function agrandir(x){
  const k=vu[x.d],t=x.i+k,{p,km}=TRACES[t],plan=x.plans[k];
  $('plein').showModal();$('pleinT').textContent=`${x.long[0].toUpperCase()+x.long.slice(1)}, plan ${k}`;
  if(!grande){grande=L.map('grande',{zoomControl:false});grande.attributionControl.setPrefix('');L.tileLayer(...TUILES).addTo(grande)}
  grande.invalidateSize();tracer(grande,t,true,true);
  const z=$('zoneProfil'),R=2,o=profil(t,'#C8643A',plan.midi,z.clientWidth*R,z.clientHeight*R);
  z.innerHTML=o.svg;
  /* dénivelés cumulés, calés sur le D+ annoncé du plan */
  const n=p.length-1,U=[0],V=[0];
  for(let i=1;i<=n;i++){const e=p[i]-p[i-1];U.push(U[i-1]+Math.max(0,e));V.push(V[i-1]+Math.max(0,-e))}
  const su=plan.dp/(U[n]||1),sv=Math.max(0,plan.dp-(p[n]-p[0]))/(V[n]||1);
  const q=points(t),{C,K,T,lieu}=longueurs(q);
  /* point de la trace le plus proche du doigt ; à distance égale, celui qui prolonge la position actuelle */
  const proche=({lat,lng},libre)=>{let b=1/0,f=ici;for(let i=1;i<q.length;i++){const[a,c]=q[i-1],dy=q[i][0]-a,dx=(q[i][1]-c)*K,l=dy*dy+dx*dx,r=l?Math.max(0,Math.min(1,((lat-a)*dy+(lng-c)*K*dx)/l)):0,g=(C[i-1]+r*(C[i]-C[i-1]))/T,e=Math.hypot(lat-a-r*dy,(lng-c)*K-r*dx)/T+(libre?0:.04*Math.abs(g-ici));if(e<b){b=e;f=g}}return f};
  const cur=z.querySelector('.curseur');
  function poser(f){
    ici=Math.max(0,Math.min(1,f));
    const v=ici*n,i=Math.min(n-1,Math.floor(v)),r=v-i,en=A=>A[i]+(A[i+1]-A[i])*r,alt=en(p),X=o.x(ici),Y=o.y(alt);
    cur.innerHTML=`<path d="M${X} ${Y}V${o.bas}"/><rect x="${X-13}" y="${Y-13}" width="26" height="26" rx="6"/>`;
    repere.setLatLng(lieu(ici));
    const val=[['km',(ici*km).toFixed(1).replace('.',',')],['altitude',Math.round(alt)+' m'],['D+',nombre(Math.round(en(U)*su))+' m'],['D−',nombre(Math.round(en(V)*sv))+' m']];
    $('valeurs').innerHTML=val.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    z.setAttribute('aria-valuenow',Math.round(ici*100));z.setAttribute('aria-valuetext',val.map(a=>a.join(' ')).join(', '));
  }
  repere?.remove();ici=0;
  repere=L.marker(q[0],{icon:L.divIcon({className:'pin ici',iconSize:[44,44],html:'<i></i>'}),draggable:true,autoPan:true,zIndexOffset:1000,keyboard:false}).addTo(grande);
  repere.on('drag',e=>poser(proche(e.latlng)));
  grande.off('click').on('click',e=>poser(proche(e.latlng,true)));
  const doigt=e=>{const b=z.getBoundingClientRect();poser(((e.clientX-b.left)*R-o.G)/(o.X-o.G))};
  z.onpointerdown=e=>{z.setPointerCapture(e.pointerId);doigt(e)};
  z.onpointermove=e=>{if(z.hasPointerCapture(e.pointerId))doigt(e)};
  z.onkeydown=e=>{const s={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(s){e.preventDefault();poser(ici+s*.01)}};
  poser(p.indexOf(Math.max(...p))/n);
}
$('fermerCarte').onclick=()=>$('plein').close();

/* ---------- écrans ---------- */
const ligne=(h,html,cl='')=>`<li class="${cl}"><time>${h}</time><div>${html}</div></li>`;
const lien=([t,u])=>`<a class="lien" href="${u}" target="_blank" rel="noopener">${t}</a>`;
const simple=([h,t,n,l])=>ligne(h,`<h3>${t}</h3>${n?`<p class="note">${n}</p>`:''}${l?lien(l):''}`);
// Suivi des vols : Flightradar24 veut le code IATA de la compagnie, pas le code OACI.
const IATA={AFR:'AF',BAW:'BA',EJU:'EC',EZY:'U2',RYR:'FR'};
const suivi=x=>x.t==='Vol'?lien(['Suivre le vol','https://www.flightradar24.com/data/flights/'+x.no.replace(/\s/g,'').replace(/^[A-Z]{3}(?=\d)/,c=>IATA[c]||c).toLowerCase()]):'';
const trajet=x=>`<li class="tr"><time>${x.a[0]}</time><div><h3>${x.t} <span class="no">${x.no}</span></h3><p>${x.a[1]}</p><p class="dir">Direction ${x.dir}</p><p class="note">${x.par}.${x.note?' '+x.note:''}</p>${suivi(x)}</div><time class="arr">${x.b[0]}</time><div class="arr"><p>${x.b[1]}</p>${(x.notes||[]).map(n=>`<p class="note">${n}</p>`).join('')}</div></li>`;
const nombre=n=>n.toLocaleString('fr-FR');
const dejeuner=m=>m?`<ol class="tl midi">${ligne('Midi',`<h3>${m.url?`<a href="${m.url}" target="_blank" rel="noopener">${m.nom}</a>`:m.nom}</h3><p class="note">${m.lieu}${m.km?`, km ${nombre(m.km)}`:''}.${m.note?' '+m.note:''}</p>`)}</ol>`:'';
function bouton(x,k,on){
  const nom=k==='T'?'Trajet en bus':`Plan ${k}`;
  if(!D.auteur())return on?`<p class="prevu">${nom} prévu</p>`:'';
  return on?`<p class="prevu">${nom} choisi</p><button class="retirer" data-choisir="">Retirer ce choix</button>`:`<button class="go choisir" data-choisir="${k}">Choisir le ${k==='T'?'bus':`plan ${k}`}</button>`;
}
/* Tout ce qu'il faut savoir du plan, en une phrase. */
function faits(x,k,p){
  const h=TRACES[x.i+k]?.haut,t=[...p.risques.map(r=>PLUS[r]),...(h?[`${nombre(h)} km à plus de 600 m`]:[])].map((v,i)=>i?v[0].toLowerCase()+v.slice(1):v).join(', ');
  return t||p.note?`<p class="faits">${t?t+'. ':''}${p.note?`<i>${p.note}</i>`:''}</p>`:'';
}
function vuePlan(x){
  const k=vu[x.d],on=choix[x.d]===k,p=x.plans[k];
  const corps=k==='T'?`<div class="chiffres"><span>En bus</span></div><div class="corps"><p>${x.bus.intro}</p>${x.bus.v.map((v,i)=>`<details${i?'':' open'}><summary>${v[0][2]} <i>→</i> ${v[v.length-1][4]}</summary>${v.map(b=>`<p class="etape"><span class="no">${b[0]}</span><span>${b[2]} ${b[1]}<i class="dir">Direction ${b[5]}</i>${b[4]} ${b[3]}</span></p>`).join('')}</details>`).join('')}${x.bus.fin?`<p>${x.bus.fin}</p>`:''}<p class="note"><a href="${LIVRET}" target="_blank" rel="noopener">Horaires Stagecoach, hiver 2026-2027</a></p></div>`
  :`<div class="chiffres"><span>${p.km} km</span><span>D+ ${nombre(p.dp)} m</span></div>${TRACES[x.i+k]?`<button class="voir" aria-label="Agrandir la carte du plan ${k}"><span class="carte"></span><span class="loupe">Agrandir</span></button><div class="profil">${profil(x.i+k,on?'#C8643A':'#A9B0AE',p.midi).svg}</div>`:'<p class="corps note">Trace GPX à venir.</p>'}${faits(x,k,p)}${dejeuner(p.midi)}`;
  return`<div class="plans" role="tablist" aria-label="Plans du ${x.long}">${[...Object.keys(x.plans),'T'].map(c=>`<button role="tab" data-plan="${c}" aria-selected="${c===k}" class="${choix[x.d]===c?'choisi':''}"><span class="vh">${c==='T'?'':'Plan '}</span>${c==='T'?'Bus':c}</button>`).join('')}</div>
  <div class="plan${on?' actif':''}" role="tabpanel">${corps}${bouton(x,k,on)}</div>`;
}
function page(x){
  const l=x.lignes?x.lignes.map(y=>Array.isArray(y)?simple(y):trajet(y)).join('')
   :ligne('Matin',`<h3>Petit déjeuner à l’hôtel</h3>${x.matin?`<p class="note">${x.matin}</p>`:''}`)+ligne(x.jourLeve,'<h3>Lever du soleil</h3>')+`<li class="etape-trail"><div class="choix"></div></li>`+ligne(x.nuitTombe,'<h3>Coucher du soleil</h3>')+(x.apres?simple(x.apres):'')+ligne('Soir',`<h3>Dîner ${x.soir?'à Ambleside':'à l’hôtel'}</h3>${x.soir?`<p class="note">${x.soir}</p>`:''}`);
  const n=x.nuit?ligne('Nuit',`<h3>${x.nuit[0]}</h3><p>${x.nuit[1]}</p><a class="lien" href="${gmaps(x.nuit[2])}" target="_blank" rel="noopener">Ouvrir dans Google Maps</a>`,'dodo'):'';
  return`<section class="jour" id="j${x.d}" aria-label="${x.long}" tabindex="-1"><h2><canvas role="img" aria-label="${x.titre}"></canvas></h2><p class="de">${x.de}</p><a class="mini" href="#meteo" aria-label="Météo du ${x.long}, voir le détail"></a><ol class="tl">${l}${n}</ol><p class="note centre direct" role="status"></p></section>`;
}
TRAILS.forEach((x,i)=>x.i=String(i+1));
const defil=$('defil'),barre=$('jours');
defil.innerHTML=J.map(page).join('');
barre.innerHTML='<span class="glisse" aria-hidden="true"></span>'+J.map((x,i)=>`<button data-i="${i}" aria-label="${x.long}"><i>${x.j}</i>${x.d}</button>`).join('');
const majPlan=x=>{document.querySelector(`#j${x.d} .choix`).innerHTML=vuePlan(x);cartes[x.d]?.remove();delete cartes[x.d];if(J[actif]===x)carte(x)};
const animer=(x,cl,sens)=>{const p=document.querySelector(`#j${x.d} .plan`);if(sens)p.style.setProperty('--sens',sens);p.classList.add(cl);p.parentNode.querySelector('[aria-selected=true]').classList.add('fondu')};
const majMini=()=>J.forEach(x=>document.querySelector(`#j${x.d} .mini`).innerHTML=METEO.mini(x.d));
let actif=0;
function marquer(i){
  const a=J[actif];actif=i;
  if(a!==J[i]&&a.plans&&choix[a.d]&&vu[a.d]!==choix[a.d]){vu[a.d]=choix[a.d];majPlan(a)} // on quitte ce jour : son plan choisi revient devant
  barre.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  [...defil.children].forEach((s,k)=>s.inert=k!==i);
  if(J[i].plans)carte(J[i]);
  dispatchEvent(new CustomEvent('jour',{detail:i}));
}
/* La pastille des jours suit le doigt : même position que le défilement des pages. */
const suivre=()=>{if(defil.clientWidth)barre.style.setProperty('--pos',defil.scrollLeft/defil.clientWidth)};
let saut=0;
const aller=(i,doux)=>{if(!doux&&i!==actif){barre.classList.add('saut');clearTimeout(saut);saut=setTimeout(()=>barre.classList.remove('saut'),320)}defil.scrollTo({left:i*defil.clientWidth,behavior:doux&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});suivre();marquer(i)};
let minut=0;
defil.addEventListener('scroll',()=>{suivre();clearTimeout(minut);minut=setTimeout(()=>{if(!defil.clientWidth)return;const i=Math.round(defil.scrollLeft/defil.clientWidth);if(i!==actif)marquer(i)},90)},{passive:true});
barre.addEventListener('click',e=>{const b=e.target.closest('button');if(b)aller(+b.dataset.i,Math.abs(b.dataset.i-actif)===1)});
defil.addEventListener('click',e=>{
  const x=J[actif],b=e.target.closest('button');if(!b)return;
  if(b.dataset.plan){if(b.dataset.plan===vu[x.d])return;const o=[...Object.keys(x.plans),'T'],sens=o.indexOf(b.dataset.plan)>o.indexOf(vu[x.d])?1:-1;vu[x.d]=b.dataset.plan;majPlan(x);animer(x,'entre',sens);document.querySelector(`#j${x.d} [data-plan="${vu[x.d]}"]`).focus({preventScroll:true})}
  else if('choisir'in b.dataset){if(b.dataset.choisir)choix[x.d]=b.dataset.choisir;else delete choix[x.d];majPlan(x);animer(x,'change');document.querySelector(`#j${x.d} [data-choisir]`).focus({preventScroll:true});D.publier(encoder())}
  else if(b.classList.contains('voir'))agrandir(x);
});
const majDirect=()=>{const m=D.message;document.querySelectorAll('.direct').forEach(p=>p.textContent=m)};
addEventListener('direct',e=>{
  if(e.detail==='tout'){const n=decoder(D.etat.plans);TRAILS.forEach(x=>{if(choix[x.d]!==n[x.d]&&n[x.d])vu[x.d]=n[x.d]});choix=n;TRAILS.forEach(majPlan)}
  majDirect();
});
majDirect();
addEventListener('meteo',majMini);
addEventListener('vue',e=>{if(e.detail==='programme')aller(actif)});
addEventListener('jourM',e=>{if(e.detail!==actif)aller(e.detail)}); // jour choisi dans la Météo
new ResizeObserver(()=>{if(defil.clientWidth)aller(actif)}).observe(defil);
TRAILS.forEach(x=>document.querySelector(`#j${x.d} .choix`).innerHTML=vuePlan(x));
majMini();
const t=new Date(),[an,mo]=mois.split('-'),n=t.getFullYear()===+an&&t.getMonth()===mo-1?t.getDate()-J[0].d:0;
aller(Math.max(0,Math.min(6,n)));
const titres=()=>{J.forEach(x=>dessinerTitre(document.querySelector(`#j${x.d} canvas`),[x.titre],'#DAD8D0',true,1080));dessinerTitre($('titreM'),['MÉTÉO'],'#DAD8D0',true,1080)};
document.fonts.load("100px 'Seize Pas'").then(titres,titres);
});
