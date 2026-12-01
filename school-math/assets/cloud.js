/* Клиент рейтинга и журнала (Р-15). Без ключей или без сети работает офлайн: очередь в localStorage. */
(function(){
const CFG=()=>window.SZ_CLOUD_CONFIG||{};
const QK='sz:cloudQueue';
const OFF=()=>!!window.SZ_CLOUD_OFF;
const OFFLINE_MSG='нет сети, попробуем позже';
const ready=()=>{if(OFF())return false;const c=CFG();return !!(c.url&&c.anonKey)};
const LS={
  get(){try{return JSON.parse(localStorage.getItem(QK)||'[]')}catch(e){return []}},
  set(v){try{localStorage.setItem(QK,JSON.stringify(v.slice(-500)))}catch(e){}}
};
function authHeaders(){
  const c=CFG();
  const h={'Content-Type':'application/json','apikey':c.anonKey};
  const sess=window.SZ_AUTH&&SZ_AUTH.session&&SZ_AUTH.session();
  if(sess&&sess.token)h.Authorization='Bearer '+sess.token;
  return h;
}
function fnUrl(name){const c=CFG();return c.url.replace(/\/$/,'')+'/functions/v1/'+(c.functions&&c.functions[name]||name)}

async function post(name,body){
  if(OFF()||!ready()||(typeof navigator!=='undefined'&&navigator.onLine===false))return {ok:false,offline:true,off:true,msg:OFFLINE_MSG};
  const ac=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=ac?setTimeout(()=>{try{ac.abort()}catch(e){}},12000):null;
  try{
    const r=await fetch(fnUrl(name),{method:'POST',headers:authHeaders(),body:JSON.stringify(body),signal:ac?ac.signal:undefined});
    let data=null;try{data=await r.json()}catch(e){}
    return {ok:r.ok&&!(!data||data.error),status:r.status,data};
  }catch(e){
    return {ok:false,offline:true,msg:OFFLINE_MSG};
  }finally{if(timer)clearTimeout(timer)}
}

function enqueue(kind,body){
  const q=LS.get();q.push({kind,body,at:Date.now()});LS.set(q);
}

async function flush(){
  if(!ready()||!navigator.onLine)return;
  const q=LS.get().filter(item=>item&&item.kind!=='events');
  const keep=[];
  for(const item of q){
    try{
      const name=item.kind==='delete'?'deletePlayer':'submitProgress';
      const res=await post(name,item.body);
      if(!res.ok&&res.status!==400&&res.status!==403&&res.status!==401)keep.push(item);
    }catch(e){keep.push(item)}
  }
  LS.set(keep);
  if(window.SZ_AUTH&&SZ_AUTH.flushSync){
    try{await SZ_AUTH.flushSync('online')}catch(e){}
  }
}

function settings(){const a=(window.SZ&&SZ.app&&SZ.app())||{settings:{}};return a.settings||{}}
function hasSession(){return !!(window.SZ_AUTH&&SZ_AUTH.loggedIn&&SZ_AUTH.loggedIn())}

function slimEvent(ev){
  const out={};
  const type=String(ev&&(ev.event_type||ev.type)||'');
  if(type)out.event_type=type;
  if(ev.topic!=null)out.topic=String(ev.topic);
  if(ev.question_key!=null)out.question_key=String(ev.question_key);
  if(typeof ev.correct==='boolean')out.correct=ev.correct;
  if(ev.duration_ms!=null)out.duration_ms=+ev.duration_ms;
  if(ev.grade!=null)out.grade=+ev.grade;
  if(ev.subject!=null)out.subject=String(ev.subject);
  if(typeof ev.input_mode==='boolean')out.input_mode=ev.input_mode;
  if(ev.battle_kind!=null)out.battle_kind=String(ev.battle_kind);
  return out;
}

function pushEvent(){ /* журнал событий выключен, пока нет отдельной галочки согласия */ return; }

function pushRating(s,payload){
  const st=settings();
  if(!st.consentRating && !(window.SZ_AUTH&&SZ_AUTH.loggedIn&&SZ_AUTH.loggedIn()))return;
  if(!hasSession())return;
  if(window.SZ_AUTH&&SZ_AUTH.scheduleSync){SZ_AUTH.scheduleSync('rating');return}
  const body={consent_rating:true};
  if(!ready()||!navigator.onLine)enqueue('rating',body);
  else post('submitProgress',body).then(r=>{if(!r.ok&&(r.status===429||(r.status&&r.status>=500)||r.offline))enqueue('rating',body)}).catch(()=>enqueue('rating',body));
}

async function withdraw(s){
  if(!hasSession())return {ok:false,error:'session'};
  const body={};
  if(!ready()||!navigator.onLine){enqueue('delete',body);return {ok:false,queued:true,msg:OFFLINE_MSG}}
  const r=await post('deletePlayer',body);
  if(!r.ok)enqueue('delete',body);
  return r;
}

function sanitizeRating(rows){
  if(window.SZ_AUTH&&SZ_AUTH.sanitizeRating)return SZ_AUTH.sanitizeRating(rows);
  if(!Array.isArray(rows))return [];
  return rows.map(r=>({public_key:r&&r.public_key,nick:r&&r.nick,grade:r&&r.grade,score:r&&r.score,subject:r&&r.subject,updated_at:r&&r.updated_at})).filter(r=>r.nick);
}

async function top10(){
  if(!ready())return [];
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return [];
  const c=CFG();
  const ac=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=ac?setTimeout(()=>{try{ac.abort()}catch(e){}},12000):null;
  try{
    const r=await fetch(c.url.replace(/\/$/,'')+'/rest/v1/rating_top10?select=public_key,nick,grade,score,updated_at&order=score.desc',{headers:{'Content-Type':'application/json','apikey':c.anonKey},signal:ac?ac.signal:undefined});
    if(!r.ok)return [];
    const rows=await r.json();
    return sanitizeRating(rows);
  }catch(e){return []}
  finally{if(timer)clearTimeout(timer)}
}

window.SZ_CLOUD={ready,pushEvent,pushRating,withdraw,flush,top10,enqueue,sanitizeRating};
async function catchQueue(){
  for(let i=0;i<8;i++){
    await flush();
    const left=LS.get().filter(x=>x&&x.kind!=='events');
    const dirty=window.SZ_AUTH&&SZ_AUTH.session&&localStorage.getItem('sz:authSync')==='1';
    if(!left.length&&!dirty)return;
    await new Promise(r=>setTimeout(r,800+i*400));
  }
}
window.addEventListener('online',()=>catchQueue());
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine)catchQueue()},20000);
})();
