/* Вход: логин и пароль отдельно от публичного ника. В localStorage только сессия (токен), не пароль и не логин. */
(function(){
const SK='sz:authSession';
const QK='sz:authSync';
const LOGIN=/^[A-Za-zА-Яа-яЁё0-9_-]{3,24}$/;
const OFFLINE_MSG='нет сети, попробуем позже';
const TOPIC_ID=/^[a-z]{0,8}-?[0-9]{1,2}-[0-9]{1,2}$/i;
const FORBIDDEN_RATING=['login','логин','password','пароль','player_id','account_id','id','token','email','phone','user_id'];
const NICK_MIN=2,NICK_MAX=20;
const NICK_CHAR=/^[A-Za-zА-Яа-яЁё0-9 _-]+$/;
const MAT_ROOTS=['хуй','хуе','хуи','хуя','пизд','ебл','ебан','ебат','ебу','ебн','ебош','ебет','ебеш','ебем','ебен','еби','ебы','заеб','наеб','выеб','уеб','поеб','бляд','блят','мудак','мудач','мудил','залуп','пидр','пидор','пидар','педик','гонд','гандон','шлюх','сучк','сучар','сука','дроч'];
const WHITE_STEMS=['употребл','потребл','истребл','скипидар','мандарин','хулиган','колебан','велосипед','страхуй','себаст','барсук','требух','гондол','лебед','ребен','ребус','дебют','небан','учеб','волшебн','волшеб','сучок','чебур','хлеб','небо'].sort(function(a,b){return b.length-a.length});
const BASE_LAT={a:'а',b:'б',c:'с',d:'д',e:'е',f:'ф',g:'г',i:'и',j:'й',k:'к',l:'л',m:'м',n:'н',o:'о',q:'к',r:'р',s:'с',t:'т',v:'в',w:'ш',x:'х',z:'з'};

function generateNick(){return 'Герой-'+String(1000+Math.floor(Math.random()*9000))}
function makeNick(){return generateNick()}
function nickNorm(s){
  let t=String(s||'').trim().toLowerCase().replace(/ё/g,'е');
  const look={'\u006f':'о','\u0061':'а','\u0065':'е','\u0063':'с','\u0070':'р','\u0078':'х','\u006b':'к','\u0068':'н'};
  t=t.replace(/[\u006f\u0061\u0065\u0063\u0070\u0078\u006b\u0068]/g,ch=>look[ch]||ch);
  t=t.replace(/[_-]+/g,' ');
  t=t.replace(/\s+/g,' ').trim();
  return t;
}
function isContact(nick){
  if(nick.includes('@'))return true;
  if(/https?:|www\./i.test(nick))return true;
  if(/\bwww\b/i.test(nick))return true;
  if(/\.(com|ru|net|org|io|html|info|xyz|me|cc|tv)\b/i.test(nick))return true;
  return nick.replace(/\D/g,'').length>=10;
}
function mapChar(ch,kind,uAs,oneAs,yAs){
  const c=ch.toLowerCase();
  if(c==='ё')return 'е';
  if(/[а-я]/.test(c))return c;
  if(c==='0')return 'о';
  if(c==='3')return 'з';
  if(c==='4')return 'ч';
  if(c==='6')return 'б';
  if(c==='8')return 'в';
  if(c==='1')return oneAs;
  if(c==='u')return uAs;
  if(c==='y')return yAs;
  if(c==='h')return kind==='look'?'н':'х';
  if(c==='p')return kind==='look'?'р':'п';
  return BASE_LAT[c]||'';
}
function unfoldDigraphs(s){
  let t=String(s).toLowerCase();
  t=t.replace(/shch|sch/g,'щ');
  t=t.replace(/yo|jo/g,'е');
  t=t.replace(/yu|ju|iu/g,'ю');
  t=t.replace(/ya|ja|ia/g,'я');
  t=t.replace(/ye|je/g,'е');
  t=t.replace(/zh/g,'ж');
  t=t.replace(/kh/g,'х');
  t=t.replace(/ch/g,'ч');
  t=t.replace(/sh/g,'ш');
  t=t.replace(/ts/g,'ц');
  t=t.replace(/ph/g,'ф');
  return t;
}
function skeletonWord(word,kind,uAs,oneAs,yAs){
  let t='';
  for(const ch of unfoldDigraphs(word))t+=mapChar(ch,kind,uAs,oneAs,yAs);
  t=t.replace(/[^а-я]/g,'');
  t=t.replace(/(.)\1+/g,'$1');
  return t;
}
function stripWhite(sk){
  for(const stem of WHITE_STEMS){if(sk.startsWith(stem))return sk.slice(stem.length)}
  return sk;
}
function splitWords(s){return String(s).split(/[^A-Za-zА-Яа-яЁё0-9]+/).filter(Boolean)}
function hasRoot(sk){
  for(const r of MAT_ROOTS){if(sk.includes(r))return true}
  return false;
}
function skeletonWordRaw(word,kind,uAs,oneAs,yAs,useDig){
  const src=useDig?unfoldDigraphs(word):String(word).toLowerCase();
  let t='';
  for(const ch of src)t+=mapChar(ch,kind,uAs,oneAs,yAs);
  t=t.replace(/[^а-я]/g,'');
  t=t.replace(/(.)\1+/g,'$1');
  return t;
}
function isMat(s){
  const words=splitWords(s);
  if(!words.length)return false;
  for(const kind of ['look','tr']){
    for(const uAs of ['у','и']){
      for(const oneAs of ['и','у']){
        for(const yAs of ['у','й']){
          for(const useDig of [true,false]){
            let glued='';
            for(const w of words){
              const sk=skeletonWordRaw(w,kind,uAs,oneAs,yAs,useDig);
              if(sk==='бля')return true;
              glued+=stripWhite(sk);
            }
            if(hasRoot(glued))return true;
          }
        }
      }
    }
  }
  return false;
}
function nickReason(s){
  const nick=String(s||'').trim();
  if(nick.length<NICK_MIN||nick.length>NICK_MAX)return 'Ник: от 2 до 20 знаков.';
  if(isContact(nick))return 'В нике нельзя указывать телефон, почту, ссылку или @.';
  if(isMat(nick))return 'такое слово нельзя';
  if(!NICK_CHAR.test(nick)||/[<>]/.test(nick)||/&(?:#|[a-zA-Z])/.test(nick))return 'Ник: буквы, цифры, пробел, дефис или подчёркивание.';
  return '';
}
function nickOk(s){return nickReason(s)===''}
function nickAllowed(s){return nickOk(s)}
function badWord(){return false}

function session(){try{const x=JSON.parse(localStorage.getItem(SK)||'null');if(!x||!x.token)return null;if('password' in x||'login' in x||x.пароль||x.логин){localStorage.removeItem(SK);return null}return x}catch(e){return null}}
function saveSession(x){
  const row={token:String(x.token),publicKey:x.public_key||x.publicKey||null,nick:x.nick||null,grade:x.grade??null,at:Date.now()};
  if(x.score!=null)row.score=x.score;
  if(x.place!=null)row.place=x.place;
  localStorage.setItem(SK,JSON.stringify(row));
  return session();
}
function clearSession(){try{localStorage.removeItem(SK)}catch(e){}}
function loggedIn(){return !!session()}

function cfg(){return window.SZ_CLOUD_CONFIG||{}}
function canNet(){if(window.SZ_CLOUD_OFF)return false;const c=cfg();return !!(c.url&&c.anonKey)}
function fnUrl(){const c=cfg();const name=(c.functions&&c.functions.authAccount)||'auth-account';return c.url.replace(/\/$/,'')+'/functions/v1/'+name}

async function post(action,body,withToken){
  if(!canNet()||(typeof navigator!=='undefined'&&navigator.onLine===false))return {ok:false,offline:true,msg:OFFLINE_MSG};
  const headers={'Content-Type':'application/json','apikey':cfg().anonKey};
  const sess=session();
  if(withToken&&sess&&sess.token)headers.Authorization='Bearer '+sess.token;
  const payload=Object.assign({action},body||{});
  if(withToken){delete payload.password;delete payload.login}
  const ac=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=ac?setTimeout(function(){try{ac.abort()}catch(e){}},12000):null;
  try{
    const r=await fetch(fnUrl(),{method:'POST',headers,body:JSON.stringify(payload),signal:ac?ac.signal:undefined});
    let data=null;try{data=await r.json()}catch(e){}
    if(r.status===429)return {ok:false,status:429,data,msg:'Слишком много попыток. Подождите немного и попробуйте снова.',offline:false};
    return {ok:r.ok&&data&&data.ok!==false&&!data.error,status:r.status,data};
  }catch(e){
    return {ok:false,offline:true,msg:OFFLINE_MSG};
  }finally{if(timer)clearTimeout(timer)}
}

function jsonCopy(v){try{return v==null?v:JSON.parse(JSON.stringify(v))}catch(e){return}}
function cleanStudent(s){
  if(!s||typeof s!=='object')return null;
  const id=String(s.id||'');
  if(!/^[\w-]{1,40}$/.test(id))return null;
  const topics={};
  if(s.topics&&typeof s.topics==='object'){
    for(const k of Object.keys(s.topics)){
      if(!TOPIC_ID.test(k))continue;
      const r=s.topics[k];if(!r||typeof r!=='object')continue;
      const row={};
      if(typeof r.passed==='boolean')row.passed=r.passed;
      if(typeof r.lesson==='boolean')row.lesson=r.lesson;
      if(typeof r.stars==='number')row.stars=Math.max(0,Math.min(3,Math.round(r.stars)));
      if(typeof r.attempts==='number')row.attempts=Math.max(0,Math.min(1e5,Math.round(r.attempts)));
      if(typeof r.best==='number')row.best=Math.max(0,Math.min(1,r.best));
      topics[k]=row;
    }
  }
  const boss={};
  if(s.boss&&typeof s.boss==='object'){
    for(const g of ['3','4','5']){
      const b=s.boss[g]||s.boss[+g];
      if(!b||typeof b!=='object')continue;
      boss[g]={defeated:b.defeated===true,attempts:typeof b.attempts==='number'?Math.max(0,Math.min(1e5,Math.round(b.attempts))):0};
    }
  }
  const mini={};
  if(s.mini&&typeof s.mini==='object'){
    for(const k of Object.keys(s.mini)){
      const v=s.mini[k];
      if(v&&typeof v==='object')mini[k]={defeated:v.defeated===true};
    }
  }
  const grade=+s.grade;
  return{
    version:2,id,grade:grade===4||grade===5?grade:3,
    crest:typeof s.crest==='string'?s.crest.slice(0,8):'',
    character:typeof s.character==='string'?s.character.slice(0,24):'',
    createdAt:typeof s.createdAt==='string'?s.createdAt.slice(0,40):undefined,
    hero:{xp:Math.max(0,Math.min(1e7,Number(s.hero&&s.hero.xp)||0)),aura:(s.hero&&s.hero.aura)||{},titles:Array.isArray(s.hero&&s.hero.titles)?s.hero.titles.filter(t=>typeof t==='string').slice(0,20):[]},
    topics,boss,mini,
    crystals:{balance:Math.max(0,Math.min(1e6,Math.round(Number(s.crystals&&s.crystals.balance)||0))),history:[]},
    inventory:s.inventory&&typeof s.inventory==='object'&&jsonCopy(s.inventory)||{},
    skills:jsonCopy(s.skills)||{points:0,ranks:{}},
    abilities:jsonCopy(s.abilities)||{},
    spells:jsonCopy(s.spells)||{},
    streak:s.streak&&typeof s.streak==='object'?{days:Math.max(0,Math.round(Number(s.streak.days)||0)),lastDay:s.streak.lastDay||null}:{days:0,lastDay:null},
    stats:s.stats&&typeof s.stats==='object'?{tests:Math.max(0,Math.round(Number(s.stats.tests)||0)),perfect:Math.max(0,Math.round(Number(s.stats.perfect)||0)),threeStars:Math.max(0,Math.round(Number(s.stats.threeStars)||0))}:{tests:0,perfect:0,threeStars:0},
    unlocks:jsonCopy(s.unlocks)||{},
    party:Array.isArray(s.party)?s.party.filter(x=>typeof x==='string').slice(0,8):['lumik'],
    story:s.story&&typeof s.story==='object'?{seen:s.story.seen||{},queue:[]}:{seen:{},queue:[]},
    olymp:s.olymp&&typeof s.olymp==='object'&&jsonCopy(s.olymp)||{}
  };
}

function cleanProgress(raw){
  if(!raw||typeof raw!=='object')return raw;
  const studentsIn=Array.isArray(raw.students)?raw.students:raw.student?[raw.student]:[];
  const students=studentsIn.map(cleanStudent).filter(Boolean);
  return {format:'shkola-znaniy',version:2,students};
}

function markDirty(){try{localStorage.setItem(QK,'1')}catch(e){}}
function clearDirty(){try{localStorage.removeItem(QK)}catch(e){}}
function isDirty(){try{return localStorage.getItem(QK)==='1'}catch(e){return false}}

async function register({login,password,nick,grade,progress,consent}){
  login=String(login||'').trim();password=String(password||'');nick=String(nick||'').trim();
  if(!LOGIN.test(login))return {ok:false,error:'login',msg:'Логин: 3-24 знака, буквы, цифры, дефис или подчёркивание. Настоящее имя лучше не использовать.'};
  if(password.length<8)return {ok:false,error:'password',msg:'Пароль не короче 8 знаков.'};
  if(!nick)nick=generateNick();
  const why=nickReason(nick);if(why)return {ok:false,error:'nick',msg:why};
  if(badWord(login))return {ok:false,error:'login',msg:'Этот логин нельзя использовать.'};
  if(consent!==true)return {ok:false,error:'consent',msg:'Чтобы создать вход, отметьте, что рейтинг публичный и родитель в курсе.'};
  const res=await post('register',{login,password,nick,grade,progress:cleanProgress(progress),consent_rating:true},false);
  if(!res.ok){const er=res.data&&res.data.error,rs=res.data&&res.data.reason;return {ok:false,error:er,msg:res.offline?OFFLINE_MSG:res.status===429?(res.msg||'Слишком много попыток. Подождите немного.'):(er==='nick'&&rs)?rs:'Не удалось создать вход. Попробуйте другой логин или позже.',offline:res.offline};}
  saveSession(res.data);
  try{
    const a=window.SZ&&SZ.app&&SZ.app();
    if(a){a.settings=a.settings||{};a.settings.consentRating=true;SZ.saveApp(a)}
  }catch(e){}
  return {ok:true,data:res.data};
}
async function login({login,password}){
  login=String(login||'').trim();password=String(password||'');
  const res=await post('login',{login,password},false);
  if(!res.ok)return {ok:false,error:res.data&&res.data.error,msg:res.offline?OFFLINE_MSG:res.status===429?(res.msg||'Слишком много попыток. Подождите немного.'):'Неверный логин или пароль.',offline:res.offline,status:res.status};
  saveSession(res.data);return {ok:true,data:res.data};
}
async function logout(){
  try{await flushSync('logout')}catch(e){}
  try{await post('logout',{},true)}catch(e){}
  clearSession();
  clearDirty();
  return {ok:true};
}
async function pull(){const res=await post('pull',{},true);if(!res.ok)return res;if(res.data)saveSession(Object.assign(session()||{},res.data));return res}
async function push(progress,grade){return post('push',{progress:cleanProgress(progress),grade},true)}
async function syncNow(){
  try{
    if(!loggedIn())return {ok:false,error:'session'};
    if(!navigator.onLine){markDirty();return {ok:false,offline:true,msg:OFFLINE_MSG}}
    const progress=localProgress();
    const g=(window.SZUI&&SZUI.cur&&SZUI.cur()||{}).grade;
    const res=await post('sync',{progress,grade:g},true);
    if(res.ok){
      clearDirty();
      if(res.data)saveSession(Object.assign(session()||{},res.data));
    }else if(res.offline||(res.status&&res.status>=500)||res.status===429){markDirty()}
    return res;
  }catch(e){try{markDirty()}catch(x){}return {ok:false,offline:true,msg:OFFLINE_MSG}}
}
let _syncTimer=null;
function scheduleSync(){
  if(!loggedIn())return;
  markDirty();
  if(_syncTimer)clearTimeout(_syncTimer);
  _syncTimer=setTimeout(function(){flushSync('timer')},1200);
}
async function flushSync(){
  try{
    if(_syncTimer){clearTimeout(_syncTimer);_syncTimer=null}
    if(!loggedIn())return {ok:true};
    if(!isDirty()&&arguments[0]!=='logout'&&arguments[0]!=='hide')return {ok:true};
    return await syncNow();
  }catch(e){return {ok:false,offline:true,msg:OFFLINE_MSG}}
}
async function setNick(nick){
  nick=String(nick||'').trim();
  const whyN=nickReason(nick);if(whyN)return {ok:false,error:'nick',msg:whyN};
  const res=await post('setNick',{nick},true);
  if(res.ok&&res.data)saveSession(Object.assign(session()||{},{nick:res.data.nick}));
  if(res.ok)return {ok:true,data:res.data};
  const rs=res.data&&res.data.reason;return {ok:false,error:res.data&&res.data.error,offline:res.offline,msg:res.offline?OFFLINE_MSG:(res.data&&res.data.error==='nick'&&rs)?rs:'Не удалось сменить ник.'};
}
async function deleteAccount(){
  const res=await post('deleteAccount',{confirm:true},true);
  if(res.ok){clearSession();clearDirty()}
  return res.ok?{ok:true}:{ok:false,offline:res.offline,msg:res.offline?OFFLINE_MSG:'Не удалось удалить аккаунт.'};
}
async function myRating(){
  const res=await post('rating',{},true);
  return res;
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
      if(r.updated_at!=null)out.updated_at=String(r.updated_at);
      if(r.place!=null)out.place=+r.place;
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
    const sess=session();
    const named=s=>{
      if(!s||typeof s!=='object')return s;
      const local=s.id&&A.loadStudent(s.id);
      const name=(local&&local.name)|| (sess&&sess.nick) || 'Ученик';
      const crystals=Object.assign({balance:0,history:[]}, s.crystals||{}, {history:Array.isArray(s.crystals&&s.crystals.history)?s.crystals.history:[]});
      const inventory=s.inventory&&typeof s.inventory==='object'?s.inventory:{owned:[],equipped:{},bag:{}};
      if(!Array.isArray(inventory.owned))inventory.owned=[];
      if(!inventory.equipped||typeof inventory.equipped!=='object')inventory.equipped={};
      if(!inventory.bag||typeof inventory.bag!=='object')inventory.bag={};
      return Object.assign({},s,{name,crystals,inventory});
    };
    if(p.format==='shkola-znaniy'&&Array.isArray(p.students)){
      A.importAll({format:'shkola-znaniy',version:2,students:p.students.map(named)});
      const last=p.students[p.students.length-1];
      if(last&&last.id){const a=A.app();a.activeStudentId=last.id;A.saveApp(a)}
      return {ok:true}
    }
    const s=named(p.student||p);
    if(s&&s.id){A.importStudent(s);const a=A.app();a.activeStudentId=s.id;A.saveApp(a);return {ok:true}}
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

function beaconSync(){
  if(!loggedIn())return;
  if(!canNet()||(typeof navigator!=='undefined'&&navigator.onLine===false)){markDirty();return}
  const sess=session();if(!sess||!sess.token)return;
  const g=(window.SZUI&&SZUI.cur&&SZUI.cur()||{}).grade;
  let progress=null;try{progress=localProgress()}catch(e){}
  const payload=JSON.stringify({action:'sync',progress:cleanProgress(progress),grade:g,token:sess.token});
  const headers={'Content-Type':'application/json','apikey':cfg().anonKey,'Authorization':'Bearer '+sess.token};
  try{
    const r=fetch(fnUrl(),{method:'POST',headers,body:payload,keepalive:true});
    if(r&&r.then)r.then(function(res){if(res&&res.ok)clearDirty();else markDirty()}).catch(function(){markDirty()});
  }catch(e){markDirty()}
}
function installSync(){
  if(window.__szSyncInstalled)return;
  window.__szSyncInstalled=true;
  document.addEventListener('visibilitychange',function(){if(document.hidden)beaconSync()});
  window.addEventListener('pagehide',function(){beaconSync()});
  window.addEventListener('beforeunload',function(){beaconSync()});
  async function catchUp(){
    for(let i=0;i<8;i++){
      await flushSync('online');
      if(!isDirty())return;
      await new Promise(function(res){setTimeout(res,800+i*400)});
    }
  }
  window.addEventListener('online',function(){catchUp()});
  setInterval(function(){if(isDirty()&&navigator.onLine)catchUp()},20000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installSync);
else installSync();

window.SZ_AUTH={session,saveSession,clearSession,loggedIn,register,login,logout,pull,push,syncNow,scheduleSync,flushSync,beaconSync,setNick,deleteAccount,myRating,sanitizeRating,ratingHasPrivate,cleanProgress,applyProgress,localProgress,generateNick,makeNick,nickOk,nickAllowed,nickReason,nickNorm,loginOk:s=>LOGIN.test(String(s||'').trim()),badWord};
})();
