/* Programme : une page par jour, plans au choix, cartes. Horaires de bus : livret Stagecoach Lakes, hiver 2026-2027. */
{
const $=id=>document.getElementById(id),{dessinerTitre,svgNotes}=window.LAKE;
const gmaps=q=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const TI=['The Temperance Inn','Ambleside','The Temperance Inn, Lake Road, Ambleside LA22 0BH'];
const nuit=(n,v,q)=>[n,v,q];
/* ---------- données ---------- */
// trajet : [type, numéro, détail, [heure, lieu], [heure, lieu], note]
const LIVRET='https://tiscon-maps-stagecoachbus.s3.amazonaws.com/Timetables/Cumbria/Lakes%20Connection/Winter26/Lakes_by_Bus_Winter26_WEB.pdf';
const PLUS={crete:'Crêtes',vent:'Exposé au vent',tres:'Très exposé',humide:'Humide'};
const P=(km,dp,max,note,risques='',midi='')=>({km,dp,max,note,risques:risques.split(' ').filter(Boolean),midi});
const J=[
 {d:3,j:'dim',long:'dimanche 3 janvier',titre:'ALLER',de:'Rome – Ambleside',
  lignes:[['6h30','Départ vers l’aéroport','Rome Ciampino (CIA)'],
   {t:'Vol',no:'FR3068',par:'Ryanair, bagage compris',a:['10h05','Rome Ciampino'],b:['11h55','Manchester']},
   {t:'Train',no:'Northern direct',par:'2h22, billet valable sur ce train seulement',a:['14h30','Manchester Airport'],b:['16h52','Windermere']},
   {t:'Bus',no:'555',par:'Stagecoach, direction Keswick',a:['17h02','Gare de Windermere'],b:['17h17','Ambleside, Kelsick Road'],note:'Bus suivants : 18h02 et 18h56.'},
   ['Soir','Dîner à Ambleside','À l’hôtel ou ailleurs']],nuit:TI},
 {d:4,j:'lun',long:'lundi 4 janvier',titre:'TRACK 1',de:'Ambleside – Great Langdale',matin:'Les bagages restent à l’hôtel',nuitTombe:'16h01',
  plans:{A:P(31,1500,802,'Beaucoup d’arêtes.','crete vent','Coniston'),B:P(15,800,585,'','','Grasmere'),C:P(12,240,193,'','','Elterwater')},
  bus:{intro:'Un seul bus. Il passe devant ton hôtel environ 1 km avant le terminus, demande l’arrêt au chauffeur.',
   v:[[['516','Ambleside, Kelsick Road','9h25','Old Dungeon Ghyll','9h56']],[['516','Ambleside, Kelsick Road','11h15','Old Dungeon Ghyll','11h46']],[['516','Ambleside, Kelsick Road','13h15','Old Dungeon Ghyll','13h46']],[['516','Ambleside, Kelsick Road','15h15','Old Dungeon Ghyll','15h46']],[['516','Ambleside, Kelsick Road','17h00','Old Dungeon Ghyll','17h31']]]},
  nuit:nuit('New Dungeon Ghyll Hotel','Great Langdale','New Dungeon Ghyll Hotel, Great Langdale LA22 9JX')},
 {d:5,j:'mar',long:'mardi 5 janvier',titre:'TRACK 2',de:'Great Langdale – Seatoller',nuitTombe:'16h02',
  plans:{A:P(25,1500,724,'','','Wasdale'),B:P(16,700,724,''),C:P(36,1260,480,'Terrain propre.','','Wasdale'),D:P(15,450,480,'','humide')},
  bus:{intro:'Trois bus. L’arrêt Old Dungeon Ghyll est à environ 1 km de l’hôtel. À l’arrivée, Glaramara est juste avant Seatoller.',
   v:[[['516','Old Dungeon Ghyll','10h01','Ambleside','10h32'],['555','Ambleside','10h52','Keswick','11h38'],['78','Keswick','11h50','Seatoller','12h18']],
      [['516','Old Dungeon Ghyll','12h01','Ambleside','12h32'],['555','Ambleside','13h22','Keswick','14h08'],['78','Keswick','14h50','Seatoller','15h18']],
      [['516','Old Dungeon Ghyll','14h01','Ambleside','14h32'],['555','Ambleside','14h52','Keswick','15h38'],['78','Keswick','15h50','Seatoller','16h18']]],
   fin:'Après 14h01, plus de correspondance : le dernier 78 quitte Keswick à 16h50.'},
  nuit:nuit('Glaramara Hotel','Seatoller, Borrowdale','Glaramara Hotel, Seatoller, Borrowdale CA12 5XQ')},
 {d:6,j:'mer',long:'mercredi 6 janvier',titre:'TRACK 3',de:'Seatoller – Manesty',nuitTombe:'16h03',
  plans:{A:P(29,2037,840,'','crete vent','Buttermere'),B:P(25,850,530,'','','Buttermere'),C:P(22,331,326,'Tour du lac.','','Keswick'),D:P(6,50,127,'')},
  bus:{intro:'Un seul bus, toutes les heures à la 20 : 9h20, 10h20… jusqu’à 17h20. Il s’arrête à l’hôtel.',
   v:[[['78','Seatoller','9h20','Borrowdale Hotel','9h33']],[['78','Seatoller','13h20','Borrowdale Hotel','13h33']],[['78','Seatoller','17h20','Borrowdale Hotel','17h33']]]},
  nuit:nuit('The Borrowdale Hotel','Manesty, Borrowdale','The Borrowdale Hotel, Borrowdale CA12 5UY')},
 {d:7,j:'jeu',long:'jeudi 7 janvier',titre:'TRACK 4',de:'Manesty – Glenridding',nuitTombe:'16h05',
  plans:{A:P(30,1500,949,'Le plus haut de la semaine.','tres vent','King’s Head Inn, Thirlspot'),B:P(22,930,575,''),C:P(27,746,441,'','','Royal Hotel, Dockray')},
  bus:{intro:'Trois bus, par Keswick et Penrith.',
   v:[[['78','Borrowdale Hotel','9h33','Keswick','9h48'],['X4','Keswick','9h50','Penrith, gare','10h31'],['508','Penrith, gare','10h50','Glenridding','11h39']],
      [['78','Borrowdale Hotel','11h33','Keswick','11h48'],['X5','Keswick','12h20','Penrith, gare','13h01'],['508','Penrith, gare','13h50','Glenridding','14h39']],
      [['78','Borrowdale Hotel','13h33','Keswick','13h48'],['X5','Keswick','14h20','Penrith, gare','15h01'],['508','Penrith, gare','16h00','Glenridding','16h49']]],
   fin:'Le premier n’a que 2 minutes à Keswick. Le 508 de 16h00 est le dernier pour Glenridding.'},
  nuit:nuit('The Ullswater Inn','Glenridding','The Ullswater Inn, Glenridding CA11 0PB')},
 {d:8,j:'ven',long:'vendredi 8 janvier',titre:'TRACK 5',de:'Glenridding – Ambleside',nuitTombe:'16h06',
  plans:{A:P(27,1500,828,'Que des crêtes.','crete vent'),B:P(47,1685,664,'Très beau mais long.'),C:P(16,300,456,'Peut-être humide, sinon de la route.','humide')},
  bus:{intro:'Trois bus, par Penrith et Keswick : le col de Kirkstone n’a pas de bus en hiver.',
   v:[[['508','Glenridding','9h55','Penrith, gare','10h39'],['X5','Penrith, gare','10h50','Keswick','11h30'],['555','Keswick','12h30','Ambleside','13h15']],
      [['508','Glenridding','11h55','Penrith, gare','12h39'],['X5','Penrith, gare','12h50','Keswick','13h30'],['555','Keswick','14h30','Ambleside','15h15']],
      [['508','Glenridding','14h55','Penrith, gare','15h39'],['X5','Penrith, gare','15h55','Keswick','16h35'],['555','Keswick','17h30','Ambleside','18h15']],
      [['508','Glenridding','17h05','Penrith, gare','17h49'],['X5','Penrith, gare','18h05','Keswick','18h45'],['555','Keswick','19h30','Ambleside','20h15']]],
   fin:'Le 508 de 17h05 est le dernier au départ de Glenridding.'},
  soir:'À l’hôtel ou ailleurs',nuit:TI},
 {d:9,j:'sam',long:'samedi 9 janvier',titre:'RETOUR',de:'Ambleside – Paris',
  lignes:[{t:'Bus',no:'516',par:'Stagecoach, direction Kendal',a:['12h34','Ambleside, Kelsick Road'],b:['12h59','Gare de Windermere'],note:'8 minutes avant le train. Plus de marge : le 555 de 12h19 arrive à 12h33.'},
   {t:'Train',no:'Northern direct',par:'2h14, billet valable sur ce train seulement',a:['13h07','Windermere'],b:['15h21','Manchester Airport']},
   {t:'Vol',no:'EZY2113',par:'easyJet, bagage en soute',a:['18h25','Manchester, terminal 2'],b:['21h00','Paris CDG, terminal 2D']}]},
];
const TRAILS=J.filter(x=>x.plans);

/* ---------- choix, gardés sur le téléphone et dans le lien partagé ---------- */
const CLE='lake-plans';
let choix={};
function decoder(s){const o={};[...(s||'')].slice(0,5).forEach((c,i)=>{const x=TRAILS[i];if(c==='T'||x.plans[c])o[x.d]=c});return o}
const encoder=()=>TRAILS.map(x=>choix[x.d]||'-').join('');
const param=new URLSearchParams(location.search).get('plans');
try{choix=decoder(param!=null?param:localStorage.getItem(CLE))}catch{}
const lienPartage=()=>`${location.origin}${location.pathname}?plans=${encoder()}`;
function retenir(){
  try{localStorage.setItem(CLE,encoder())}catch{}
  history.replaceState(null,'',`${location.pathname}?plans=${encoder()}${location.hash}`);
}
if(param!=null)try{localStorage.setItem(CLE,encoder())}catch{}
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
function vuePlan(x){
  const k=vu[x.d],on=choix[x.d]===k,p=x.plans[k];
  const corps=k==='T'?`<div class="chiffres"><span>En bus</span></div><div class="corps"><p>${x.bus.intro}</p>${x.bus.v.map((v,i)=>`<details${i?'':' open'}><summary>${v[0][2]} <i>→</i> ${v[v.length-1][4]}</summary>${v.map(b=>`<p class="etape"><span class="no">${b[0]}</span><span>${b[2]} ${b[1]}<br>${b[4]} ${b[3]}</span></p>`).join('')}</details>`).join('')}${x.bus.fin?`<p>${x.bus.fin}</p>`:''}<p class="note"><a href="${LIVRET}" target="_blank" rel="noopener">Horaires Stagecoach, hiver 2026-2027</a></p></div>`
  :`<div class="chiffres"><span>${p.km} km</span><span>D+ ${nombre(p.dp)} m</span><span>max ${p.max} m</span></div>${TRACES[x.i+k]?`<button class="voir" aria-label="Agrandir la carte du plan ${k}"><span class="carte"></span><span class="loupe">Agrandir</span></button>${profil(x.i+k,on?'#A84F27':'#A9B0AE')}`:'<p class="corps note">Trace GPX à venir.</p>'}<div class="corps">${p.risques.length?`<ul class="risques">${p.risques.map(r=>`<li>${PLUS[r]}</li>`).join('')}</ul>`:''}${p.note?`<p><i>${p.note}</i></p>`:''}${TRACES[x.i+k]?.haut?`<p>${TRACES[x.i+k].haut.toLocaleString('fr-FR')} km au-dessus de 600 m</p>`:''}${dejeuner(p.midi)}</div>`;
  return`<div class="plans" role="tablist" aria-label="Plans du ${x.long}">${[...Object.keys(x.plans),'T'].map(c=>`<button role="tab" data-plan="${c}" aria-selected="${c===k}" class="${choix[x.d]===c?'choisi':''}"><span class="vh">${c==='T'?'':'Plan '}</span>${c==='T'?'Bus':c}</button>`).join('')}</div>
  <div class="plan${on?' actif':''}" role="tabpanel">${corps}<button class="go" data-choisir="${on?'':k}"${on?' disabled':''}>${on?(k==='T'?'Trajet en bus choisi':`Plan ${k} choisi`):k==='T'?'Je prends le bus':`Je pars sur le plan ${k}`}</button>${choix[x.d]?'':'<p class="note centre">Rien de choisi pour ce jour.</p>'}</div>`;
}
function page(x){
  const l=x.lignes?x.lignes.map(y=>Array.isArray(y)?simple(y):trajet(y)).join('')
   :ligne('Matin',`<h3>Petit déjeuner à l’hôtel</h3>${x.matin?`<p class="note">${x.matin}</p>`:''}`)+`<li class="etape-trail"><div class="choix"></div></li>`+ligne(x.nuitTombe,'<h3>Coucher du soleil</h3>')+ligne('Soir',`<h3>Dîner ${x.soir?'à Ambleside':'à l’hôtel'}</h3>${x.soir?`<p class="note">${x.soir}</p>`:''}`);
  const n=x.nuit?ligne('Nuit',`<h3>${x.nuit[0]}</h3><p>${x.nuit[1]}</p><a class="lien" href="${gmaps(x.nuit[2])}" target="_blank" rel="noopener">Ouvrir dans Google Maps</a>`,'dodo'):'';
  return`<section class="jour" id="j${x.d}" aria-label="${x.long}" tabindex="-1"><h2><canvas role="img" aria-label="${x.titre}"></canvas></h2><p class="de">${x.de}</p><a class="mini" href="#meteo" aria-label="Météo du ${x.long}, voir le détail"></a><ol class="tl">${l}${n}</ol><button class="partager">Partager mon programme</button><p class="note centre" role="status"></p></section>`;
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
  else if(b.dataset.choisir){choix[x.d]=b.dataset.choisir;retenir();majPlan(x)}
  else if(b.classList.contains('voir'))agrandir(x);
  else if(b.classList.contains('partager')){
    const url=lienPartage(),msg=b.nextElementSibling;
    try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Lake Sessions',url});return}
      await navigator.clipboard.writeText(url);msg.textContent='Lien copié, avec tes itinéraires choisis.'}
    catch(err){if(err.name!=='AbortError')msg.textContent=url}
  }
});
addEventListener('meteo',majMini);
addEventListener('vue',e=>{if(e.detail==='programme')aller(actif)});
new ResizeObserver(()=>{if(defil.clientWidth)aller(actif)}).observe(defil);
TRAILS.forEach(x=>document.querySelector(`#j${x.d} .choix`).innerHTML=vuePlan(x));
majMini();
const t=new Date(),n=t.getFullYear()===2027&&t.getMonth()===0?t.getDate()-3:0;
aller(Math.max(0,Math.min(6,n)));
const titres=()=>{J.forEach(x=>dessinerTitre(document.querySelector(`#j${x.d} canvas`),[x.titre],'#DAD8D0',true,1080));dessinerTitre($('titreM'),['MÉTÉO'],'#DAD8D0',true,1080)};
document.fonts.load("100px 'Seize Pas'").then(titres,titres);
}
