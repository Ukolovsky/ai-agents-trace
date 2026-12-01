/* Вход: логин и пароль отдельно от публичного ника. В localStorage только сессия (токен), не пароль и не логин. */
(function(){
const SK='sz:authSession';
const LOGIN=/^[A-Za-zА-Яа-яЁё0-9_-]{3,24}$/;
const NICK=/^[A-Za-zА-Яа-яЁё0-9_-]{3,16}$/;
const BLOCK=['admin','админ','moderator','ху','fuck','shit'];
const FORBIDDEN_RATING=['login','логин','password','пароль','player_id','account_id','id','token','email','phone','user_id'];

function badWord(n){const s=String(n||'').toLowerCase();return BLOCK.some(w=>s.includes(w))}
function session(){try{const x=JSON.parse(localStorage.getItem(SK)||'null');if(!x||!x.token)return null;if('password' in x||'login' in x||x.пароль||x.логин){localStorage.removeItem(SK);return null}return x}catch(e){return null}}
function saveSession(x){
  const row={token:String(x.token),publicKey:x.public_key||x.publicKey||null,nick:x.nick||null,grade:x.grade??null,at:Date.now()};
  localStorage.setItem(SK,JSON.stringify(row));
  return session();
}
function clearSession(){try{localStorage.removeItem(SK)}catch(e){}}
function loggedIn(){return !!session()}

function cfg(){return window.SZ_CLOUD_CONFIG||{}}
function canNet(){if(window.SZ_CLOUD_OFF)return false;const c=cfg();return !!(c.url&&c.anonKey)}
function fnUrl(){const c=cfg();const name=(c.functions&&c.functions.authAccount)||'auth-account';return c.url.replace(/\/$/,'')+'/functions/v1/'+name}

async function post(action,body,withToken){
  if(!canNet())return {ok:false,offline:true,msg:'Вход и рейтинг пока недоступны'};
  const headers={'Content-Type':'application/json','apikey':cfg().anonKey};
  const sess=session();
  if(withToken&&sess&&sess.token)headers.Authorization='Bearer '+sess.token;
  const payload=Object.assign({action},body||{});
  if(withToken){delete payload.password;delete payload.login}
  const r=await fetch(fnUrl(),{method:'POST',headers,body:JSON.stringify(payload)});
  let data=null;try{data=await r.json()}catch(e){}
  return {ok:r.ok&&data&&data.ok!==false&&!data.error,status:r.status,data};
}

function cleanProgress(raw){
  if(!raw||typeof raw!=='object')return raw;
  const o=JSON.parse(JSON.stringify(raw));
  const drop=['password','пароль','login','логин','parentPinHash','pinSalt','pin'];
  const walk=x=>{
    if(!x||typeof x!=='object')return;
    for(const k of drop){if(k in x)delete x[k]}
    if(Array.isArray(x))x.forEach(walk);else Object.values(x).forEach(walk);
  };
  walk(o);return o;
}

async function register({login,password,nick,grade,progress}){
  login=String(login||'').trim();password=String(password||'');nick=String(nick||'').trim();
  if(!LOGIN.test(login))return {ok:false,error:'login',msg:'Логин: 3-24 знака, буквы, цифры, дефис или подчёркивание. Настоящее имя лучше не использовать.'};
  if(password.length<8)return {ok:false,error:'password',msg:'Пароль не короче 8 знаков.'};
  if(!NICK.test(nick)||badWord(nick))return {ok:false,error:'nick',msg:'Ник: 3-16 знаков, без настоящего имени и запрещённых слов.'};
  if(badWord(login))return {ok:false,error:'login',msg:'Этот логин нельзя использовать.'};
  const res=await post('register',{login,password,nick,grade,progress:cleanProgress(progress)},false);
  if(!res.ok)return {ok:false,error:res.data&&res.data.error,msg:res.status===409?'Такой логин уже занят. Выберите другой.':'Не удалось создать вход. Попробуйте позже.',offline:res.offline};
  saveSession(res.data);return {ok:true,data:res.data};
}
async function login({login,password}){
  login=String(login||'').trim();password=String(password||'');
  const res=await post('login',{login,password},false);
  if(!res.ok)return {ok:false,error:res.data&&res.data.error,msg:res.offline?(res.msg||'Вход и рейтинг пока недоступны'):'Неверный логин или пароль.',offline:res.offline};
  saveSession(res.data);return {ok:true,data:res.data};
}
async function logout(){
  try{await post('logout',{},true)}catch(e){}
  clearSession();
  return {ok:true};
}
async function pull(){const res=await post('pull',{},true);if(!res.ok)return res;if(res.data)saveSession(Object.assign(session()||{},res.data));return res}
async function push(progress,grade){return post('push',{progress:cleanProgress(progress),grade},true)}
async function setNick(nick){
  nick=String(nick||'').trim();
  if(!NICK.test(nick)||badWord(nick))return {ok:false,error:'nick',msg:'Ник: 3-16 знаков, без настоящего имени и запрещённых слов.'};
  const res=await post('setNick',{nick},true);
  if(res.ok&&res.data)saveSession(Object.assign(session()||{},{nick:res.data.nick}));
  return res.ok?{ok:true,data:res.data}:{ok:false,error:res.data&&res.data.error,msg:res.data&&res.data.error==='held'?'Этот ник нельзя опубликовать. Выберите другой.':'Не удалось сменить ник.'};
}
function sanitizeRating(rows){
  if(!Array.isArray(rows))return [];
  return rows.map(r=>{
    const out={};
    if(r&&typeof r==='object'){
      if(r.public_key!=null)out.public_key=String(r.public_key);
      if(r.nick!=null)out.nick=String(r.nick);
      if(r.grade!=null)out.grade=+r.grade;
      if(r.score!=null)out.score=+r.score;
      if(r.subject!=null)out.subject=String(r.subject);
    }
    return out;
  }).filter(r=>r.nick);
}
function ratingHasPrivate(rows){
  const bad=[];
  (Array.isArray(rows)?rows:[rows]).forEach(r=>{
    if(!r||typeof r!=='object')return;
    Object.keys(r).forEach(k=>{
      const lk=k.toLowerCase();
      if(FORBIDDEN_RATING.includes(lk)||lk.endsWith('_id')||lk==='login'||lk==='password')bad.push(k);
    });
  });
  return bad;
}

function applyProgress(data){
  const A=window.SZ;if(!A)return {ok:false};
  const p=(data&&data.progress)?data.progress:data;
  if(!p)return {ok:true,empty:true};
  try{
    if(p.format==='shkola-znaniy'&&Array.isArray(p.students)){
      A.importAll(p);
      const last=p.students[p.students.length-1];
      if(last&&last.id){const a=A.app();a.activeStudentId=last.id;A.saveApp(a)}
      return {ok:true}
    }
    const s=p.student||p;
    if(s&&s.id&&s.name){A.importStudent(s);const a=A.app();a.activeStudentId=s.id;A.saveApp(a);return {ok:true}}
  }catch(e){return {ok:false,msg:e.message}}
  return {ok:true,empty:true};
}
function localProgress(){
  const A=window.SZ;if(!A)return null;
  try{
    if(A.exportAll)return cleanProgress(A.exportAll());
  }catch(e){}
  const id=(A.app()||{}).activeStudentId;const s=id&&A.loadStudent(id);if(!s)return null;
  return cleanProgress({format:'shkola-znaniy',version:2,student:s});
}

window.SZ_AUTH={session,saveSession,clearSession,loggedIn,register,login,logout,pull,push,setNick,sanitizeRating,ratingHasPrivate,cleanProgress,applyProgress,localProgress,loginOk:s=>LOGIN.test(String(s||'').trim()),nickOk:s=>NICK.test(String(s||'').trim())&&!badWord(s),badWord};
})();

