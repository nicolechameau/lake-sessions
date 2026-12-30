/* Mot de passe et choix en direct.
   donnees.chiffre.json : programme et traces, chiffrés (AES-GCM, clé tirée du mot de passe par PBKDF2).
   choix.json, branche « choix » : les plans retenus, chiffrés avec la même clé. Seul le téléphone qui a un jeton GitHub peut l'écrire. */
{
const $=id=>document.getElementById(id);
const API='https://api.github.com/repos/nicolechameau/lake-sessions',BRUT='https://raw.githubusercontent.com/nicolechameau/lake-sessions/choix/choix.json';
const lire=k=>{try{return localStorage.getItem(k)}catch{return null}};
const ecrire=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
const enB64=u=>{let s='';for(const o of new Uint8Array(u))s+=String.fromCharCode(o);return btoa(s)};
const deB64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
let cle=null,coffre=null,ouvrir;
LAKE.ouvert=new Promise(r=>ouvrir=r);
const importer=o=>crypto.subtle.importKey('raw',o,'AES-GCM',false,['encrypt','decrypt']);
const dechiffrer=async(b,k)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:deB64(b.iv)},k,deB64(b.d))));
const chiffrer=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12));return{iv:enB64(iv),d:enB64(await crypto.subtle.encrypt({name:'AES-GCM',iv},cle,new TextEncoder().encode(JSON.stringify(o))))}};

const D=LAKE.direct={etat:{plans:'',t:0},message:'',auteur:()=>!!lire('lake-jeton'),publier};
try{const e=JSON.parse(lire('lake-choix'));if(e)D.etat=e}catch{}
const dire=(quoi,m)=>{if(m!=null)D.message=m;dispatchEvent(new CustomEvent('direct',{detail:quoi}))};
const appel=(chemin,o={})=>fetch(API+chemin,{cache:'no-store',...o,headers:{Accept:'application/vnd.github+json',...(lire('lake-jeton')?{Authorization:'Bearer '+lire('lake-jeton')}:{}),...o.headers}});

/* ---------- lecture ---------- */
let lecture=0;
async function relire(){
  if(!cle||envoi||lire('lake-attente'))return;
  const n=++lecture;
  try{
    let b,r=await appel('/contents/choix.json?ref=choix');
    if(r.ok)b=JSON.parse(new TextDecoder().decode(deB64((await r.json()).content)));
    else if(r.status===404)return; // rien de publié pour l'instant
    else{r=await fetch(BRUT,{cache:'no-store'});if(!r.ok)return;b=await r.json()} // quota atteint : copie, 5 min de retard au plus
    const e=await dechiffrer(b,cle);
    if(n!==lecture||envoi||lire('lake-attente')||!(e.t>D.etat.t))return;
    D.etat=e;ecrire('lake-choix',JSON.stringify(e));dire('tout','');
  }catch{}
}
/* ---------- écriture ---------- */
let envoi=false,encore=false;
async function publier(plans){
  D.etat={plans,t:Date.now()};ecrire('lake-choix',JSON.stringify(D.etat));ecrire('lake-attente','1');
  return envoyer();
}
async function envoyer(){
  if(envoi){encore=true;return}
  envoi=true;dire('','Envoi à tes proches…');let ok=false,refus=false;
  try{
    do{
      encore=false;const quoi=D.etat;
      let r=await appel('/contents/choix.json?ref=choix'),sha;
      if(r.ok)sha=(await r.json()).sha;
      else if(r.status===401||r.status===403){refus=true;break}
      else if(r.status===404){ // première fois : créer la branche
        const b=await appel('/git/ref/heads/choix');
        if(b.status===404){const m=await appel('/git/ref/heads/main');if(!m.ok)throw 0;const c=await appel('/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/choix',sha:(await m.json()).object.sha})});if(!c.ok){refus=c.status===401||c.status===403||c.status===404;throw 0}}
      }else throw 0;
      r=await appel('/contents/choix.json',{method:'PUT',body:JSON.stringify({message:'Choix du jour',branch:'choix',content:btoa(JSON.stringify(await chiffrer(quoi))),...(sha?{sha}:{})})});
      if(!r.ok){refus=r.status===401||r.status===403||r.status===404;throw 0}
      ok=!encore;
    }while(encore);
  }catch{ok=false}
  envoi=false;
  if(ok)ecrire('lake-attente',null);
  dire('',ok?'C’est à jour chez tes proches.':refus?'GitHub refuse le jeton. Refais-le depuis Stories, « Mes choix en direct ».':'Pas encore envoyé. Je réessaie dès que le réseau revient.');
  return ok;
}
const veiller=()=>{if(document.hidden||!cle)return;lire('lake-attente')&&D.auteur()?envoyer():relire()};
addEventListener('online',veiller);document.addEventListener('visibilitychange',veiller);setInterval(veiller,3e5);

/* ---------- mot de passe ---------- */
const verrou=v=>document.body.classList.toggle('ferme',v);
async function entrer(octets){
  const k=await importer(octets),d=await dechiffrer(coffre,k); // échoue si le mot de passe est faux
  cle=k;verrou(false);ouvrir(d);veiller();
}
$('entree').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('entrer'),m=$('msgV');b.disabled=true;m.textContent='J’ouvre…';
  try{
    if(!coffre)await charger();
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode($('mdp').value.trim().normalize('NFC')),'PBKDF2',false,['deriveBits']);
    const o=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:deB64(coffre.sel),iterations:coffre.tours},base,256));
    await entrer(o);ecrire('lake-cle',enB64(o));$('mdp').value='';m.textContent='';LAKE.aller();
  }catch(err){m.textContent=err?.name==='OperationError'?'Ce n’est pas le bon mot de passe.':'Le programme ne se charge pas. Vérifie le réseau.'}
  b.disabled=false;
});
const charger=async()=>{const r=await fetch('donnees.chiffre.json',{cache:'no-cache'});if(!r.ok)throw 0;coffre=await r.json()};
(async()=>{
  try{await charger();const k=lire('lake-cle');if(k)await entrer(deB64(k));else verrou(true)}
  catch(e){if(e?.name==='OperationError')ecrire('lake-cle',null);verrou(true)}
  LAKE.aller();
})();

/* ---------- écran « Mes choix en direct » ---------- */
const etatMoi=()=>{const a=D.auteur();$('formJeton').hidden=a;$('dejaMoi').hidden=!a};
$('formJeton').addEventListener('submit',async e=>{
  e.preventDefault();const m=$('msgJ');
  if(!cle){m.textContent='Ouvre d’abord le Programme avec le mot de passe.';return}
  const j=$('jeton').value.trim();if(!j)return;
  $('okJeton').disabled=true;m.textContent='J’essaie…';
  ecrire('lake-jeton',j);await relire();
  const ok=await publier(D.etat.plans||'-----');
  $('okJeton').disabled=false;$('jeton').value='';
  if(!ok){m.textContent=D.message.startsWith('GitHub')?'GitHub refuse ce jeton. Vérifie le dépôt et le droit « Contents : Read and write ».':'Pas de réponse de GitHub. Vérifie le réseau et recommence.';ecrire('lake-jeton',null);ecrire('lake-attente',null)}
  else m.textContent='';
  etatMoi();dire('tout');
});
$('oublier').onclick=()=>{ecrire('lake-jeton',null);ecrire('lake-attente',null);etatMoi();dire('tout','')};
etatMoi();
}
