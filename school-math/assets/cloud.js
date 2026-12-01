/* Клиент рейтинга и журнала (Р-15). Без ключей или без сети работает офлайн: очередь в localStorage. */
(function(){
const CFG=()=>window.SZ_CLOUD_CONFIG||{};
const QK='sz:cloudQueue';
const OFF=()=>!!window.SZ_CLOUD_OFF;
const ready=()=>{if(OFF())return false;const c=CFG();return !!(c.url&&c.anonKey)};
const LS={
  get(){try{return JSON.parse(localStorage.getItem(QK)||'[]')}catch(e){return []}},
  set(v){try{localStorage.setItem(QK,JSON.stringify(v.slice(-500)))}catch(e){}}
};
function headers(){const c=CFG();return {'Content-Type':'application/json','apikey':c.anonKey}}
function fnUrl(name){const c=CFG();return c.url.replace(/\/$/,'')+'/functions/v1/'+(c.functions&&c.functions[name]||name)}

async function post(name,body){
  if(OFF()||!ready())return {ok:false,offline:true,off:true};
  const r=await fetch(fnUrl(name),{method:'POST',headers:headers(),body:JSON.stringify(body)});
  let data=null;try{data=await r.json()}catch(e){}
  return {ok:r.ok&&!(!data||data.error),status:r.status,data};
}

function enqueue(kind,body){
  const q=LS.get();q.push({kind,body,at:Date.now()});LS.set(q);
}

async function flush(){
  if(!ready()||!navigator.onLine)return;
  const q=LS.get();if(!q.length)return;
  const keep=[];
  for(const item of q){
    try{
      const name=item.kind==='events'?'submitEvents':item.kind==='delete'?'deletePlayer':'submitProgress';
      const res=await post(name,item.body);
      if(!res.ok&&res.status!==400&&res.status!==403)keep.push(item);
    }catch(e){keep.push(item)}
  }
  LS.set(keep);
}

function cloudId(s){
  if(s.cloudId)return s.cloudId;
  s.cloudId=(crypto.randomUUID&&crypto.randomUUID())||('p'+Math.random().toString(16).slice(2)+Date.now().toString(16));
  return s.cloudId;
}

function settings(){const a=(window.SZ&&SZ.app&&SZ.app())||{settings:{}};return a.settings||{}}

function pushEvent(s,ev){
  const st=settings();
  if(!st.consentJournal)return;
  const body={player_id:cloudId(s),consent_journal:true,events:[ev]};
  if(!ready()||!navigator.onLine)enqueue('events',body);
  else post('submitEvents',body).then(r=>{if(!r.ok)enqueue('events',body)}).catch(()=>enqueue('events',body));
}

function pushRating(s,payload){
  const st=settings();
  if(!st.consentRating)return;
  const body=Object.assign({player_id:cloudId(s),consent_rating:true,grade:s.grade},payload);
  if(!ready()||!navigator.onLine)enqueue('rating',body);
  else post('submitProgress',body).then(r=>{if(!r.ok&&r.status===429)enqueue('rating',body);else if(!r.ok&&r.status!==400&&r.status!==403)enqueue('rating',body)}).catch(()=>enqueue('rating',body));
}

async function withdraw(s){
  const body={player_id:cloudId(s)};
  if(!ready()||!navigator.onLine){enqueue('delete',body);return {ok:false,queued:true}}
  const r=await post('deletePlayer',body);
  if(!r.ok)enqueue('delete',body);
  return r;
}

function sanitizeRating(rows){
  if(window.SZ_AUTH&&SZ_AUTH.sanitizeRating)return SZ_AUTH.sanitizeRating(rows);
  if(!Array.isArray(rows))return [];
  return rows.map(r=>({public_key:r&&r.public_key,nick:r&&r.nick,grade:r&&r.grade,score:r&&r.score,subject:r&&r.subject})).filter(r=>r.nick);
}

async function top10(){
  if(!ready())return [];
  const c=CFG();
  const r=await fetch(c.url.replace(/\/$/,'')+'/rest/v1/rating_top10?select=public_key,nick,grade,score&order=score.desc',{headers:headers()});
  if(!r.ok)return [];
  const rows=await r.json();
  return sanitizeRating(rows);
}

window.SZ_CLOUD={ready,pushEvent,pushRating,withdraw,flush,top10,cloudId,enqueue,sanitizeRating};
window.addEventListener('online',()=>flush());
setInterval(()=>{if(document.visibilityState==='visible')flush()},120000);
})();
