/* Модель данных, хранение в localStorage, награды, экспорт и импорт */
(function(){
const D=window.SZ_DATA;
function mergeBanks(){const B=window.SZ_BANKS;if(!B||!D)return;
 if(B.sources)D.sources=Object.assign({},D.sources,B.sources);
 if(B.lands){D.lands=Object.assign({},D.lands);Object.keys(B.lands).forEach(g=>{D.lands[g]=B.lands[g]});}
 const have=new Set((D.topics||[]).map(x=>x.id));
 (B.topics||[]).forEach(x=>{if(!have.has(x.id)){D.topics.push(x);have.add(x.id)}})}
mergeBanks();
const K={app:'sz:app',students:'sz:students',stu:id=>'sz:student:'+id,req:'sz:requests',wishes:'sz:wishes'};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const now=()=>Date.now();
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dstr(new Date());
const uid=p=>p+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3);

// ---------- игровые данные: data/*.json (заменяемые модули) ----------
let G=null;const X={};
function init(game){G=game;const H=G.heroes,M=G.monsters,I=G.items,P=G.progression;
 X.HEROES=H.heroes;X.COMPANIONS=H.companions||[];X.CRESTS=H.crests;X.VOICES=H.voices||{};X.MON=M.monsters;X.LAND_MON=M.landGuards;X.BOSS=M.bosses;X.MINI=M.minibosses;X.FAST=M.fastBoss;
 X.ITEMS=I.equipment;X.SHOP=I.shop;X.SLOTS=I.slots;X.ABIL=I.abilities;X.STAGES=P.stages;X.P=P;
 X.SPELLS=P.spells.byGrade;X.BASE_SPELL=P.spells.base;X.ULTIMATE=P.battle.ultimate.name;X.TREE=P.skillTree;
 X.RULES={passShare:P.crystals.passShare,testQ:P.test.questions,repeatXP:P.xp.repeatShare,testNeed:Math.ceil(P.crystals.passShare*P.test.questions-1e-9)};
 Object.assign(window.SZ,X)}
const hero=s=>X.HEROES.find(h=>h.id===s.character)||X.HEROES[0];
function heroStage(s,n){const h=hero(s);return h.stages.find(x=>x.n===n)||h.stages[h.stages.length-1]}
function monsterFor(g,land,rnd){const R=G.monsters.rareGuest&&G.monsters.rareGuest[g];const ids=mathLandMons(g);let id=ids[land];if(rnd&&R&&Math.random()<R.chance)id=R.id;const m=monInfo(id)||{};const hp=typeof m.hp==='object'?(m.hp[g]||m.hp[3]||m.hp[5]||80):(m.hp||80);return Object.assign({id:id||'guard',name:m.name||id||'Страж'},m,{hp})}
// ---------- темы ----------
function topicReady(t){if(!t||t.ready===false||t.status==='not-ready'||t.notReady)return false;return !!(t.gen||lessonSpec(t))}
const topicsOf=(g,subj)=>{subj=subj==null?'math':subj;return D.topics.filter(t=>!t.archived&&t.grade===g&&(t.subject||'math')===subj)};
const reqTopicsOf=(g,subj)=>topicsOf(g,subj).filter(t=>!t.bonus&&topicReady(t));
const topic=id=>D.topics.find(t=>t.id===id);
const landTopics=(g,l,subj)=>topicsOf(g,subj).filter(t=>t.land===l&&topicReady(t));
const srcList=t=>(t.sources||[]).map(k=>D.sources[k]).filter(Boolean);
function lessonSpec(t){const B=window.SZ_LESSONS;return (B&&B.byId&&t&&B.byId[t.id])||null}
function lessonDone(s,t){return !!(s.topics[t.id]&&s.topics[t.id].lesson)}
function canEnterBattle(s,t){return !!(t&&t.gen&&topicAvailable(s,t)&&(lessonDone(s,t)||window.__skipLesson))}
function landName(t){if(!t)return '';const sub=t.subject||'math';if(sub==='math'&&D.lands[t.grade]&&D.lands[t.grade][t.land])return D.lands[t.grade][t.land].name;const W=window.SZ_WORLD,mp=W&&W.maps&&W.maps[sub+'-'+t.grade],L=mp&&mp.lands&&mp.lands[t.land];return (L&&L.name)||''}
function lessonBack(t){return mapHref(t.grade,t.subject||'math')}
function guardFor(t,rnd){const sub=t.subject||'math';if(sub==='math'&&X.LAND_MON&&X.LAND_MON[t.grade])return monsterFor(t.grade,t.land,rnd);
 const W=window.SZ_WORLD,mp=W&&W.maps&&W.maps[sub+'-'+t.grade],L=mp&&mp.lands&&mp.lands[t.land],mid=L&&L.mon,m=(W&&W.monsters&&W.monsters[mid])||{};
 const hp=typeof m.hp==='object'?(m.hp[t.grade]||m.hp[3]||m.hp[5]||80):(m.hp||80);
 return Object.assign({id:mid||'guard',name:m.name||mid||'Страж',img:m.img||('assets/characters/monsters/'+(mid||'pyhtik')+'.png'),attack:m.attack||8,desc:m.desc||''},m,{hp})}
function synthOpen(s){return !!(s.unlocks&&s.unlocks.synth)}
function openSynth(s){s.unlocks=s.unlocks||{};if(s.unlocks.synth)return false;s.unlocks.synth=true;return true}

// ---------- приложение ----------
const app=()=>LS.get(K.app,{version:1,parentPinHash:null,pinSalt:null,activeStudentId:null,settings:{sound:true,freeOrder:false}});
const saveApp=a=>LS.set(K.app,a);
const students=()=>LS.get(K.students,[]);
const wishes=()=>LS.get(K.wishes,null)||(LS.set(K.wishes,G.items.wishesDefault),G.items.wishesDefault);
const requests=()=>LS.get(K.req,[]);
function newStudent({name,crest,character,grade,ratingNick}){
 const id=uid('s');
 const s={version:2,id,name,crest,character:X.HEROES[0].id,grade:3,createdAt:new Date().toISOString(),
  hero:{xp:0,aura:{},titles:[]},topics:{},boss:{},mini:{},crystals:{balance:0,history:[]},
  inventory:JSON.parse(JSON.stringify(G.items.starter)),skills:{points:0,ranks:{}},abilities:{sparks:{},learned:[],active:[]},
  spells:{selected:'spark',circle2:{}},streak:{days:0,lastDay:null},stats:{tests:0,perfect:0,threeStars:0},log:[],
  unlocks:{looksMigrated:true,looks:['pupil'],stonesMigrated:true,stones:{},stoneExtra:0},party:['lumik'],story:{seen:{},queue:[]},fought:{},ratingNick:(ratingNick||'').trim(),ratingWithdrawn:false,publicKey:null,region:'general'};
 if(!s.inventory.mat)s.inventory.mat={};
 const list=students();list.push({id,name,crest,createdAt:s.createdAt});LS.set(K.students,list);
 saveStudent(s);return s;
}
// приводит старые и импортированные сохранения к текущей схеме
function normalize(s){if(!s)return s;
 if(!X.HEROES.find(h=>h.id===s.character))s.character=X.HEROES[0].id;
 if(!s.crystals||typeof s.crystals!=='object')s.crystals={balance:0,earned:0,history:[]};if(!Number.isFinite(s.crystals.balance)||s.crystals.balance<0)s.crystals.balance=0;if(!Array.isArray(s.crystals.history))s.crystals.history=[];if(!Number.isFinite(s.crystals.peak)||s.crystals.peak<s.crystals.balance)s.crystals.peak=s.crystals.balance;s.workshop=s.workshop&&typeof s.workshop==='object'?s.workshop:{};
 s.mini=s.mini||{};s.boss=s.boss||{};s.stats=s.stats||{tests:0,perfect:0,threeStars:0};s.log=Array.isArray(s.log)?s.log:[];
 s.hero.aura=s.hero.aura||{};s.hero.titles=Array.isArray(s.hero.titles)?s.hero.titles:[];
 const sk=s.skills||{};s.skills={points:Number.isFinite(sk.points)?sk.points:0,ranks:sk.ranks&&typeof sk.ranks==='object'?sk.ranks:{}};s.spells=s.spells&&typeof s.spells==='object'?s.spells:{};s.spells.circle2=s.spells.circle2&&typeof s.spells.circle2==='object'?s.spells.circle2:{};
 const ab=s.abilities||{};s.abilities={sparks:ab.sparks||{},learned:Array.isArray(ab.learned)?ab.learned:[],active:Array.isArray(ab.active)?ab.active:[]};
 const inv=s.inventory;const ids=new Set(X.ITEMS.map(i=>i.id));inv.owned=(inv.owned||[]).filter(i=>ids.has(i));
 for(const st of G.items.starter.owned)if(!inv.owned.includes(st))inv.owned.push(st);
 const eq={};for(const k in (inv.equipped||{})){const it=X.ITEMS.find(i=>i.id===inv.equipped[k]);if(it&&it.slot===k&&inv.owned.includes(it.id))eq[k]=it.id}
 if(!eq.weapon)eq.weapon=G.items.starter.equipped.weapon;inv.equipped=eq;
 const bag={};for(const x of X.SHOP)bag[x.id]=Math.max(0,Math.floor(+((inv.bag||{})[x.id])||0));inv.bag=bag;
 inv.mat=inv.mat&&typeof inv.mat==='object'?inv.mat:{};
 s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};
 ensureQmem(s);
 s.party=Array.isArray(s.party)&&s.party.length?s.party:['lumik'];
 s.fought=s.fought&&typeof s.fought==='object'?s.fought:{};
 if(s.ratingNick!=null)s.ratingNick=String(s.ratingNick); if(s.ratingWithdrawn==null)s.ratingWithdrawn=false; if(s.publicKey==null)s.publicKey=null;

 s.story=s.story&&typeof s.story==='object'?s.story:{};s.story.seen=s.story.seen&&typeof s.story.seen==='object'?s.story.seen:{};s.story.queue=Array.isArray(s.story.queue)?s.story.queue:[];
 healLessonPass(s);
 migrateSubjectChain(s);
 migrateLooks(s);
 migrateAmarant(s); migrateStoryHeroes(s);
 if(s.region!=='msk-mo')s.region='general';
 migrateStones(s);
 migrateHeroGear(s);
 migrateGrade4Scope(s);
 migrateGradeLock(s);
 if(window.SZW&&SZW.tick)SZW.tick(s);
 towerState(s);
 s.towerLessons=s.towerLessons&&typeof s.towerLessons==='object'?s.towerLessons:{};
 return s}
const loadStudent=id=>normalize(LS.get(K.stu(id),null));
function saveStudent(s){LS.set(K.stu(s.id),s);const l=students();const i=l.findIndex(x=>x.id===s.id);if(i>=0){l[i]={id:s.id,name:s.name,crest:s.crest,createdAt:s.createdAt};LS.set(K.students,l)}try{window.SZ_AUTH&&SZ_AUTH.scheduleSync&&SZ_AUTH.scheduleSync('save')}catch(e){}try{if(s&&s.ratingNick&&!s.ratingWithdrawn&&window.SZ_CLOUD&&SZ_CLOUD.pushRating)SZ_CLOUD.pushRating(s)}catch(e){}}
function deleteStudent(id){LS.del(K.stu(id));LS.set(K.students,students().filter(x=>x.id!==id));LS.set(K.req,requests().filter(r=>r.studentId!==id));const a=app();if(a.activeStudentId===id){a.activeStudentId=null;saveApp(a)}}

// ---------- расчёты героя ----------
const isPassed=(s,id)=>!!(s.topics[id]&&s.topics[id].passed);
// обязательные темы (бонусные сверх ФОП не считаются)
const topicSubj=t=>t.subject||t.subj||'math';
const passedCount=(s,g,subj)=>{const sub=subj==null?'math':subj;return D.topics.filter(t=>!t.archived&&(!g||t.grade===g)&&topicSubj(t)===sub&&!t.bonus&&topicReady(t)&&isPassed(s,t.id)).length};
const bonusPassed=(s,g,subj)=>{const sub=subj==null?'math':subj;return D.topics.filter(t=>!t.archived&&(!g||t.grade===g)&&topicSubj(t)===sub&&t.bonus&&isPassed(s,t.id)).length};
function firstMiniOf(g,subj){subj=subj||'math';const W=window.SZ_WORLD;const mp=W&&W.maps&&W.maps[subj+'-'+g];const m=mp&&mp.minis&&mp.minis[0];if(m)return m;const list=(typeof mathMinis==='function'&&mathMinis(g))||[];return list[0]||null}
function firstMiniDefeated(s,g,subj){const m=firstMiniOf(g,subj||'math');return !!(m&&miniDefeated(s,m.key||m.id))}
function subjectBossDefeated(s,subj,g){return miniDefeated(s,'sboss-'+(subj||'math')+'-'+g)}
function stageUnlockMet(s,st){if(!s||!st||st.wave===2)return false;const u=st.unlock||{type:'start'};if(u.type==='start')return true;if(u.type==='mini')return firstMiniDefeated(s,u.grade,u.subject||'math');if(u.type==='subjectBoss')return subjectBossDefeated(s,u.subject||'math',u.grade);if(u.type==='classBoss')return !!(s.boss&&s.boss[u.grade]&&s.boss[u.grade].defeated);return false}
function stageUnlockLabel(st){if(!st)return '';if(st.wave===2)return 'откроется в следующих классах';const u=st.unlock||{};if(u.type==='start')return 'с начала пути';if(u.type==='mini')return 'после первого мини-босса математики '+u.grade+' класса';if(u.type==='subjectBoss')return 'после босса предмета математики '+u.grade+' класса';if(u.type==='classBoss')return 'после босса класса '+u.grade;return ''}
// ---------- замок 4 и 5 класса ----------
function gradeLockHint(g){return +g===4?'4 класс откроется, когда ты пройдёшь все обязательные темы 3 класса.':'5 класс откроется после прохождения 4 класса.'}
function gradeProgress(s,g){const has=o=>o&&typeof o==='object'&&Object.keys(o).length>0;for(const id of Object.keys(s.topics||{})){const tp=topic(id);const r=s.topics[id];if(tp&&tp.grade>=g&&r&&(r.passed||r.lesson))return true}return has((s.boss||{})[g])}
function gradeOpen(s,g){g=+g;if(g<=3)return true;if(!s)return false;s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};const u=s.unlocks;if(u['grade'+g])return true;if(g===4&&u.grade5){u.grade4=true;return true}
 const met=g===4?coresDone(s,3):(gradeOpen(s,4)&&coresDone(s,4));
 if(met||gradeProgress(s,g)||(+s.grade>=g)){u['grade'+g]=true;return true}return false}
function setRegion(s,reg){if(!s)return 'general';s.region=(reg==='msk-mo'?'msk-mo':'general');saveStudent(s);return s.region}
function migrateGrade4Scope(s){
 if(!s)return s;
 s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};
 if(s.unlocks.g4ScopeMigrated)return s;
 const tp=s.topics||{};
 const fullMap=[
  ['rus-4-07',['rus-4n-25']],['rus-4-08',['rus-4n-26']],['rus-4-10',['rus-4n-14','rus-4n-15','rus-4n-16']],
  ['rus-4-14',['rus-4n-36']],['rus-4-15',['rus-4n-39']],['rus-4-16',['rus-4n-32']],['rus-4-18',['rus-4n-33']],
  ['rus-4-19',['rus-4n-13']],['rus-4-23',['rus-4n-03']],
  ['wld-4-03',['wld-4n-18']],['wld-4-14',['wld-4n-08']],['wld-4-15',['wld-4n-09']],
  ['wld-4-16',['wld-4n-47']],['wld-4-17',['wld-4n-49']],['wld-4-18',['wld-4n-48']],
  ['read-4-01',['read-4n-02']],['read-4-03',['read-4n-01']],['read-4-04',['read-4n-03']],
  ['read-4-07',['read-4n-07']],['read-4-09',['read-4n-18']],
  ['eng-4-08',['eng-4n-13']],['fin-4-01',['fin-4n-05']],['fin-4-03',['fin-4n-03']]
 ];
 const partialMap=[
  ['rus-4-09',['rus-4n-27','rus-4n-28','rus-4n-29']],['rus-4-11',['rus-4n-17','rus-4n-22']],
  ['rus-4-12',['rus-4n-16']],['rus-4-17',['rus-4n-32']],['rus-4-20',['rus-4n-13']],
  ['rus-4-21',['rus-4n-13']],['rus-4-22',['rus-4n-02']],
  ['wld-4-01',['wld-4n-18']],['wld-4-02',['wld-4n-18']],['wld-4-06',['wld-4n-06','wld-4n-07']],
  ['wld-4-07',['wld-4n-02']],['wld-4-08',['wld-4n-01']],['wld-4-19',['wld-4n-05','wld-4n-04']],
  ['wld-4-20',['wld-4n-29','wld-4n-30','wld-4n-35']],['wld-4-21',['wld-4n-38','wld-4n-40','wld-4n-41','wld-4n-45']],
  ['read-4-02',['read-4n-02']],['read-4-05',['read-4n-16','read-4n-10']],['read-4-06',['read-4n-10']],
  ['read-4-08',['read-4n-08']],['read-4-10',['read-4n-18']],['read-4-11',['read-4n-18']],['read-4-12',['read-4n-18']],
  ['eng-4-03',['eng-4n-03']],['eng-4-04',['eng-4n-03']],['eng-4-05',['eng-4n-04']],['eng-4-06',['eng-4n-04']],['eng-4-07',['eng-4n-13']],
  ['art-4-05',['art-4n-06']],['art-4-06',['art-4n-06']],['art-4-07',['art-4n-17']],['art-4-08',['art-4n-17']],
  ['fin-4-04',['fin-4n-02']],['fin-4-05',['fin-4n-06','fin-4n-07']],['fin-4-07',['fin-4n-08']],['fin-4-08',['fin-4n-09']]
 ];
 for(const [oldId,newIds] of fullMap){
  const r=tp[oldId];
  if(r&&r.passed){
   for(const nid of newIds){
    const curR=tp[nid]||(tp[nid]={});
    if(!curR.passed){curR.passed=true;curR.lesson=true;curR.best=Math.max(curR.best||0,r.best||10);curR.attempts=Math.max(curR.attempts||0,1);curR.migratedFrom=oldId;}
   }
  }
 }
 for(const [oldId,newIds] of partialMap){
  const r=tp[oldId];
  if(r&&(r.passed||r.lesson)){
   for(const nid of newIds){
    const curR=tp[nid]||(tp[nid]={});
    if(!curR.lesson){curR.lesson=true;curR.migratedPartialFrom=oldId;}
   }
  }
 }
 s.unlocks.g4ScopeMigrated=true;
 return s;
}
function migrateGradeLock(s){if(!s)return s;gradeOpen(s,5);gradeOpen(s,4);if(!gradeOpen(s,s.grade))s.grade=3;return s}
function migrateAmarant(s){if(!s)return s;s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};if(s.unlocks.amarantMigrated)return s;
 if(subjectStarted(s,'finance')||s.unlocks.elya)s.unlocks.amarant=true;
 s.unlocks.amarantMigrated=true;return s}
function migrateStoryHeroes(s){
 if(!s)return s;
 s.story=s.story&&typeof s.story==='object'?s.story:{};s.story.seen=s.story.seen&&typeof s.story.seen==='object'?s.story.seen:{};
 s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};
 if(s.unlocks.storyHeroSwapMigrated)return s;
 // старая сценка meet-elya была про финансы: не показываем её снова и считаем встречу с Амарантом пройденной
 if(s.story.seen['meet-elya']&&!s.story.seen['meet-amarant']&&(s.unlocks.elya||subjectStarted(s,'finance'))){
  s.story.seen['meet-amarant']=true;
  s.unlocks.amarant=true;s.unlocks.amarantSeen=true;
 }
 s.unlocks.storyHeroSwapMigrated=true;return s}

function migrateLooks(s){if(!s)return s;s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};s.unlocks.looks=Array.isArray(s.unlocks.looks)?s.unlocks.looks.slice():[];if(s.unlocks.looksMigrated)return s;const n=passedCount(s);['pupil'].concat(n>=5?['apprentice']:[]).concat(n>=12?['mage']:[]).concat(n>=20?['star-archmage']:[]).forEach(id=>{if(!s.unlocks.looks.includes(id))s.unlocks.looks.push(id)});s.unlocks.looksMigrated=true;return s}
function earnedLookIds(s){migrateLooks(s);const got=new Set(s.unlocks.looks||[]);(X.STAGES||[]).forEach(st=>{if(stageUnlockMet(s,st))got.add(st.id||String(st.n))});return got}
function stageOf(s){const got=earnedLookIds(s);let best=(X.STAGES&&X.STAGES[0])||{n:1,id:'pupil',name:'Ученик'};for(const st of (X.STAGES||[])){if(got.has(st.id||String(st.n))&&st.n>=best.n)best=st}return best}
function visibleStages(){return (X.STAGES||[]).filter(x=>x.wave!==2)}
const xpNeed=L=>X.P.level.xpBase+X.P.level.xpPerLevel*L;
function levelOf(s){let L=1,x=s.hero.xp;while(x>=xpNeed(L)){x-=xpNeed(L);L++}return{level:L,into:x,need:xpNeed(L)}}
function itemStats(s,hid){const r={power:0,mp:0,hp:0,time:0,speed:0};for(const id of Object.values(gearOf(s,hid))){const it=X.ITEMS.find(i=>i.id===id);if(it&&it.stats)for(const k in it.stats)r[k]=(r[k]||0)+it.stats[k]}return r}
// эффекты дерева профессий
function skillMods(s){const r={};if(!X.TREE||!X.TREE.enabled)return r;for(const n of X.TREE.nodes){const k=(s.skills.ranks||{})[n.id]||0;for(let i=0;i<k&&i<n.ranks.length;i++){const e=n.ranks[i].effect;for(const t in e)r[t]=(r[t]||0)+e[t]}}return r}
function stats(s,hid){const L=levelOf(s).level,b=itemStats(s,hid),B=X.P.baseStats,m=skillMods(s);return{level:L,hp:B.hp+B.hpPerLevel*L+b.hp+(m.hpBonus||0),mp:B.mp+B.mpPerLevel*L+b.mp+(m.mpBonus||0),power:B.power+B.powerPerLevel*L+b.power,time:Math.min(G.items.timeCap||15,b.time),speed:b.speed||0}}
const landDone=(s,g,l,subj)=>{const req=landTopics(g,l,subj).filter(t=>!t.bonus);return req.length>0&&req.every(t=>isPassed(s,t.id))};
const gradeDone=(s,g)=>{const t=reqTopicsOf(g);return t.length>0&&t.every(x=>isPassed(s,x.id))};
const readyTopicsOf=(g,subj)=>reqTopicsOf(g,subj).filter(t=>topicReady(t));
const subjectDone=(s,g,subj)=>{const t=readyTopicsOf(g,subj);return t.length>0&&t.every(x=>isPassed(s,x.id))};
function coreSubjects(g){const W=window.SZ_WORLD;const raw=W&&W.classBosses&&W.classBosses[g];return (raw&&raw.needCores)||(g===5?['math','russian','literature','history']:['math','russian','reading','world'])}
function coresDone(s,g){return coreSubjects(g).every(sub=>subjectDone(s,g,sub))}
function coresProgress(s,g){const names={};((window.SZ_WORLD||{}).subjects||[]).forEach(x=>names[x.id]=x.name);return coreSubjects(g).map(sub=>{const req=readyTopicsOf(g,sub);return{id:sub,name:names[sub]||sub,p:req.filter(t=>isPassed(s,t.id)).length,tot:req.length,done:subjectDone(s,g,sub)}})}
function classBoss(g){const W=window.SZ_WORLD;const raw=(W&&W.classBosses&&W.classBosses[g])||{};
 const phases=raw.phases||[{name:'Взор математики',below:1,effect:'none',weakTo:['lightning'],resist:[],text:'Слаб к молнии математики Люмика.'},{name:'Свет правила',below:0.66,effect:'shuffle',weakTo:['light'],resist:['lightning'],text:'Слаб к свету русского языка Миры, к прежней слабости уже устойчив.'},{name:'Ветер сюжета',below:0.33,effect:'time_minus',value:5,weakTo:['wind'],resist:['light'],text:'Слаб к ветру Киры, к прежней слабости уже устойчив.'}];
 return Object.assign({retryHours:24,timeSec:35,hp:3600,questions:16,title:'Класс собран · '+g,home:'Двор Четырёх Предметов',name:'Босс класса',desc:'Итоговое испытание по четырём основным предметам класса.',needCorrect:10},raw,{phases,needCores:coreSubjects(g)})}
function classBossPool(g){return coreSubjects(g).flatMap(sub=>readyTopicsOf(g,sub).filter(t=>t.gen))}
function subjectBoss(subj,g){const W=window.SZ_WORLD;const mp=W&&W.maps&&W.maps[subj+'-'+g];const world=mp&&mp.boss||null;const math=(subj==='math'&&X.BOSS&&X.BOSS[g])||null;if(!world&&!math)return null;return Object.assign({},math||{},world||{})}
function miniDefeated(s,key){const r=s.mini&&s.mini[key];return !!(r&&r.defeated)}
const mathLandCount=g=>{if(D.lands&&D.lands[g]&&D.lands[g].length)return D.lands[g].length;const W=window.SZ_WORLD,mp=W&&W.maps&&W.maps['math-'+g];if(mp&&mp.lands&&mp.lands.length)return mp.lands.length;const sp=(X.SPELLS&&(X.SPELLS[g]||X.SPELLS[String(g)]))||[];return sp.length};
const landsDoneCount=s=>[3,4,5].reduce((a,g)=>{const n=mathLandCount(g);let c=0;for(let i=0;i<n;i++)if(landDone(s,g,i))c++;return a+c},0);
function spellNames(g){const S=X.SPELLS||{};return S[g]||S[String(g)]||[]}
function spellsOf(s,g){const SP=X.P.spells;const m=skillMods(s);const down=m.mpCostDown||0;const c2=SP.circle2||{};const r=[Object.assign({land:-1,grade:g,open:true,circle:1,element:'spark'},SP.base,{mp:Math.max(1,SP.base.mp-down)})];spellNames(g).forEach((n,i)=>{const baseMp=SP.landMpBase+Math.floor(i/SP.landMpStep);const up=circle2Done(s,g,i);const rec={id:`g${g}l${i}`,name:n,land:i,grade:g,circle:up?2:1,mp:Math.max(1,baseMp+(up?(c2.mpAdd||2):0)-down),mult:up?(c2.mult||2):SP.landMult,open:landDone(s,g,i),effect:((SP.effects||{})[n]||{}).type||null,element:(SP.elements&&SP.elements[n])||'lightning'};if(up)rec.weakMult=c2.weakMult||2.5;r.push(rec)});
 const c3=SP.circle3||{};
 [3,4,5].forEach(gg=>{if(!riteDone(s,gg))return;const list=c3[gg]||c3[String(gg)]||[];list.forEach(sp=>{r.push(Object.assign({circle:3,land:-2,grade:gg,open:true},sp,{mp:Math.max(1,(sp.mp||10)-down),element:sp.element||((SP.elements||{})[sp.name])||'typeless'}))})});
 return r}
function circle2Key(g,land){return String(g)+':'+String(land)}
function circle2Of(s){s.spells=s.spells&&typeof s.spells==='object'?s.spells:{};s.spells.circle2=s.spells.circle2&&typeof s.spells.circle2==='object'?s.spells.circle2:{};return s.spells.circle2}
function circle2Done(s,g,land){return !!(s&&circle2Of(s)[circle2Key(g,land)])}
function circle2Ready(s,g,land){const c2=(X.P.spells&&X.P.spells.circle2)||{};const cost=c2.costSP||1;return !!(s&&firstMiniDefeated(s,g,'math')&&landDone(s,g,land)&&!circle2Done(s,g,land)&&(s.skills.points||0)>=cost)}
function upgradeCircle2(s,g,land){if(!circle2Ready(s,g,land))return 'Нельзя усилить это заклинание';const cost=((X.P.spells.circle2)||{}).costSP||1;s.skills.points-=cost;circle2Of(s)[circle2Key(g,land)]=true;saveStudent(s);return null}
function mathLandMons(g){if(X.LAND_MON&&X.LAND_MON[g]&&X.LAND_MON[g].length)return X.LAND_MON[g];const W=window.SZ_WORLD,mp=W&&W.maps&&W.maps['math-'+g];return ((mp&&mp.lands)||[]).map(L=>L.mon).filter(Boolean)}
function mathMinis(g){if(X.MINI&&X.MINI[g]&&X.MINI[g].length)return X.MINI[g];const W=window.SZ_WORLD,mp=W&&W.maps&&W.maps['math-'+g];return ((mp&&mp.minis)||[]).map(m=>Object.assign({grade:+g,subject:'math'},m))}
function monInfo(id){if(!id)return null;if(X.MON&&X.MON[id])return X.MON[id];const W=window.SZ_WORLD;return (W&&W.monsters&&W.monsters[id])||null}
function companionSubject(c,g){if(!c)return '';if(c.id==='elya')return c.role||'призывательница-целитель';if(+g===5&&c.id==='kira')return 'Литература и история';if(+g===5&&c.id==='shustrik')return 'География и биология';return c.subject||''}
function companionShown(c,g){if(!c)return false;if(+g===5&&c.id==='elya')return false;return true}
function companionLook(s,c){const looks=(c&&c.looks)||[{n:0,id:'base',img:c&&c.img,unlock:{type:'join'}}];let best=looks[0]||{img:c&&c.img};for(const L of looks){if(L.wave===2)continue;const u=L.unlock||{};if(u.type==='join'||u.type==='none'||!u.type){if(heroOpen(s,c.id))best=L;continue}if(u.type==='subjectBoss'&&subjectBossDefeated(s,u.subject,u.grade))best=L}return best}
const reserved=s=>{const wish=requests().filter(r=>r.studentId===s.id&&r.status==='pending').reduce((a,r)=>a+r.price,0);const pig=(s.workshop&&s.workshop.piggy&&s.workshop.piggy.held)?Math.max(0,+s.workshop.piggy.amount||0):0;return wish+pig};
const available=s=>Math.max(0,s.crystals.balance-reserved(s));
function topicAvailable(s,t){if(t.grade>=4&&!gradeOpen(s,t.grade))return false;if(app().settings.freeOrder)return true;const list=topicsOf(t.grade,t.subject||'math').filter(x=>!x.bonus&&topicReady(x)||x.id===t.id);const i=list.findIndex(x=>x.id===t.id);for(let j=0;j<i;j++){const p=list[j];if(topicReady(p)&&!isPassed(s,p.id))return false}return true}
function nextTopic(s,g,subj){const c=topicsOf(g,subj).filter(t=>!isPassed(s,t.id)&&topicReady(t)&&topicAvailable(s,t));return c.find(t=>!t.bonus)||c[0]||null}
function landProgress(s,g,l,subj){const lt=landTopics(g,l,subj);const req=lt.filter(t=>!t.bonus);const done=req.filter(t=>isPassed(s,t.id)).length;const nx=req.find(t=>topicReady(t)&&!isPassed(s,t.id)&&topicAvailable(s,t))||lt.find(t=>topicReady(t)&&!isPassed(s,t.id)&&topicAvailable(s,t))||null;const allDone=req.length>0&&req.every(t=>isPassed(s,t.id));const first=lt.find(t=>topicReady(t)&&topicAvailable(s,t))||null;let kind,reason,href;if(nx){kind='lesson';href='#/lesson/'+nx.id}else if(allDone){kind='done';href=first?('#/lesson/'+first.id):null;reason='Все темы этой земли пройдены. Можно повторить.'}else if(first){kind='lesson';href='#/lesson/'+first.id}else{kind='locked';reason='Эта земля откроется после предыдущих тем.'}return {nx,first,allDone,req,done,count:req.length,kind,reason,href}}
function nextStep(s,g,subj){const t=nextTopic(s,g,subj);if(t)return {kind:'lesson',topic:t,href:'#/lesson/'+t.id};const blocked=topicsOf(g,subj).filter(x=>!x.bonus&&topicReady(x)&&!isPassed(s,x.id)&&!topicAvailable(s,x));if(blocked[0])return {kind:'locked',topic:blocked[0],reason:'Эта тема откроется после предыдущих тем.'};const ready=reqTopicsOf(g,subj);if(ready.length&&ready.every(x=>isPassed(s,x.id)))return {kind:'done',reason:'Все обязательные темы этого курса пройдены.'};return {kind:'empty',reason:'Следующий урок сейчас недоступен. Открой карту или попроси родителя проверить прогресс.'}}
function healLessonPass(s){if(!s||!s.topics||typeof s.topics!=='object')return s;Object.keys(s.topics).forEach(id=>{const rec=s.topics[id],t=topic(id);if(!rec||!t)return;const spec=lessonSpec(t);if(rec.lesson&&!rec.passed&&spec&&(spec.passOnLesson||!t.gen)){rec.passed=true;if(!rec.stars)rec.stars=1}});return s}
function hasIllustratedMap(g){return !!(D.lands&&D.lands[g]&&D.lands[g].length)}
function lastSubjOf(s){const v=s&&s.lastSubj;if(typeof v!=='string'||!/^[a-z]+$/.test(v))return 'math';return v}
function setLastSubj(s,subj){if(!s||!subj||typeof subj!=='string')return;if(s.lastSubj!==subj){s.lastSubj=subj;try{saveStudent(s)}catch(e){}}}
function playMapHref(s){return mapHref((s&&s.grade)||3,lastSubjOf(s))}
function mapHref(g,subj){subj=subj||'math';if(subj==='math'&&hasIllustratedMap(g))return '#/map/'+g;return '#/wmap/'+subj+'/'+g}
function bossState(s,g){const b=s.boss[g]||{};const bd=classBoss(g);const open=coresDone(s,g);const wait=b.lastLoss?Math.max(0,b.lastLoss+(bd.retryHours||24)*3600000-now()):0;const fast=s.streak.days>=(X.FAST&&X.FAST.streakDays||7);return{open,defeated:!!b.defeated,wait,attempts:b.attempts||0,fast}}
function miniState(s,mb){const subj=mb.subject||'math';const need=(mb.lands||[]).filter(l=>landTopics(mb.grade,l,subj).some(t=>!t.bonus));const open=need.length>0&&need.every(l=>landDone(s,mb.grade,l,subj));return{open,defeated:!!(s.mini[mb.key]&&s.mini[mb.key].defeated)}}
const miniFor=key=>{const math=[3,4,5].flatMap(g=>mathMinis(g)).find(m=>m&&(m.key===key||m.id===key));if(math)return math;const W=typeof window!=='undefined'?window.SZ_WORLD:null;const maps=W&&W.maps||{};for(const mid of Object.keys(maps)){const raw=((maps[mid]&&maps[mid].minis)||[]).find(m=>m&&(m.key===key||m.id===key));if(!raw)continue;const mm=String(mid).match(/^(.*)-(\d+)$/);return Object.assign({key:raw.key||raw.id,grade:mm?+mm[2]:raw.grade,subject:mm?mm[1]:(raw.subject||'')},raw)}return null};
// камни силы и способности
function migrateStones(s){if(!s)return;s.unlocks=s.unlocks||{};if(s.unlocks.stonesMigrated)return;const oldStart=3;const ev=5;const old=oldStart+Math.floor(levelOf(s).level/ev);const used=(s.abilities&&s.abilities.active||[]).reduce((a,id)=>a+(((X.ABIL||{})[id]||{}).stones||0),0);const neu=(G.items.powerStones.start||1)+Object.keys((s.unlocks&&s.unlocks.stones)||{}).length;s.unlocks.stoneExtra=Math.max(0,Math.max(old,used)-neu);s.unlocks.stonesMigrated=true}
function grantStone(s,why){if(!s||!why)return;s.unlocks=s.unlocks||{};s.unlocks.stones=s.unlocks.stones&&typeof s.unlocks.stones==='object'?s.unlocks.stones:{};if(s.unlocks.stones[why])return false;s.unlocks.stones[why]=true;return true}
const stonesOf=s=>{migrateStones(s);const start=(G.items.powerStones&&G.items.powerStones.start)||1;const extra=(s.unlocks&&s.unlocks.stoneExtra)||0;const got=s.unlocks&&s.unlocks.stones?Object.keys(s.unlocks.stones).length:0;return start+got+extra};
const stonesUsed=s=>s.abilities.active.reduce((a,id)=>a+((X.ABIL[id]||{}).stones||0),0);
function wornAbilities(s,hid){return Object.values(gearOf(s,hid)).map(id=>(X.ITEMS.find(i=>i.id===id)||{}).ability).filter(Boolean)}
function activeAbilities(s){return new Set([...wornAbilities(s),...s.abilities.active.filter(a=>s.abilities.learned.includes(a))])}
function toggleAbility(s,id){const A=s.abilities;if(!A.learned.includes(id))return 'Способность ещё не выучена';const i=A.active.indexOf(id);if(i>=0){A.active.splice(i,1)}else{if(stonesUsed(s)+X.ABIL[id].stones>stonesOf(s))return 'Не хватает камней силы';A.active.push(id)}saveStudent(s);return null}
// искры: 1 за верный ответ (2 за суперкрит) каждой способности надетых предметов
function addSparks(s,n){const out=[];for(const id of wornAbilities(s)){const a=X.ABIL[id];if(!a||s.abilities.learned.includes(id))continue;s.abilities.sparks[id]=(s.abilities.sparks[id]||0)+n;if(s.abilities.sparks[id]>=a.sparks){s.abilities.learned.push(id);out.push(id)}}return out}
const STATUS_GUARD={confuse:'secondChance',yawn:'frostCalm',silence:'coralVoice',slow:'hourglass'};
const SPEED_SLOW_RESIST=4;
function heroSpeed(s){return (itemStats(s).speed||0)}
function statusProtected(s,st){const ab=STATUS_GUARD[st];if(ab&&activeAbilities(s).has(ab))return true;if(st==='slow'&&heroSpeed(s)>=SPEED_SLOW_RESIST)return true;return false}
function statusProtectName(s,st){const ab=STATUS_GUARD[st];if(ab&&activeAbilities(s).has(ab)){const worn=X.ITEMS.find(i=>i.ability===ab&&s.inventory.equipped[i.slot]===i.id);if(worn)return worn.name;const a=X.ABIL[ab];if(a&&a.name)return a.name}if(st==='slow'&&heroSpeed(s)>=SPEED_SLOW_RESIST)return 'Высокая Скорость';return ''}

// дерево профессий
function nodeState(s,n){const r=(s.skills.ranks[n.id]||0);const L=levelOf(s).level;const reqOk=n.requires.every(([id,k])=>(s.skills.ranks[id]||0)>=k);const next=n.ranks[r];return{rank:r,max:n.ranks.length,next,reqOk,levelOk:L>=n.minLevel,can:!!next&&reqOk&&L>=n.minLevel&&s.skills.points>=next.cost}}
function buyRank(s,id){const n=X.TREE.nodes.find(x=>x.id===id);if(!n)return 'Нет такого узла';const st=nodeState(s,n);if(!st.next)return 'Узел уже изучен полностью';if(!st.levelOk)return `Нужен ${n.minLevel} уровень`;if(!st.reqOk)return 'Сначала изучи предыдущие узлы';if(s.skills.points<st.next.cost)return 'Не хватает очков навыков';
 s.skills.points-=st.next.cost;s.skills.ranks[id]=st.rank+1;if(n.title&&s.skills.ranks[id]>=n.ranks.length&&!s.hero.titles.includes(n.title))s.hero.titles.push(n.title);log(s,{type:'skill',node:id,rank:st.rank+1});saveStudent(s);return null}

// ---------- награды ----------
function touchStreak(s,ev){const t=today();if(s.streak.lastDay===t)return;const y=new Date();y.setDate(y.getDate()-1);const ys=dstr(y);const y2=new Date();y2.setDate(y2.getDate()-2);const ys2=dstr(y2);
 let cont=s.streak.lastDay===ys;
 if(!cont&&s.streak.lastDay===ys2&&s.inventory.owned.includes('streakglass')){const wk=Math.floor(now()/604800000);if(s.streak.savedWeek!==wk){s.streak.savedWeek=wk;cont=true;ev.push({type:'streakSaved'})}}
 s.streak.days=cont?s.streak.days+1:1;s.streak.lastDay=t;if(s.streak.days>1){const v=X.P.xp.streakDay;s.hero.xp+=v;ev.push({type:'streak',xp:v,days:s.streak.days})}
 const SP=X.P.skillPoints;if(s.streak.days%SP.streakEvery===0){s.skills.points+=SP.streakPoints;ev.push({type:'sp',n:SP.streakPoints,why:`${s.streak.days} дней подряд`})}}
// баланс никогда не уходит в минус: трата больше баланса не проходит
function addCrystals(s,n,reason){n=Math.round(+n||0);if(!Number.isFinite(s.crystals.balance)||s.crystals.balance<0)s.crystals.balance=0;if(n<0&&s.crystals.balance+n<0)return false;s.crystals.balance+=n;if(!Number.isFinite(s.crystals.peak)||s.crystals.peak<s.crystals.balance)s.crystals.peak=s.crystals.balance;s.crystals.history.push({at:new Date().toISOString(),delta:n,reason});if(s.crystals.history.length>200)s.crystals.history=s.crystals.history.slice(-200);return true}
function addSP(s,n,why,ev){if(!n)return;s.skills.points+=n;ev.push({type:'sp',n,why})}
function grantItem(s,id,ev){if(s.inventory.owned.includes(id))return;const it=X.ITEMS.find(i=>i.id===id);if(!it)return;s.inventory.owned.push(id);if(!s.inventory.equipped[it.slot])s.inventory.equipped[it.slot]=id;ev.push({type:'item',item:it})}
function grantTrophy(s,id,ev){if(!id)return;if(isMat(id)){s.inventory.mat=s.inventory.mat||{};s.inventory.mat[id]=(s.inventory.mat[id]||0)+1;const mat=(G.items.materials||[]).find(m=>m.id===id);ev.push({type:'mat',id,name:(mat&&mat.name)||id});return}grantItem(s,id,ev)}
function log(s,e){s.log.push(Object.assign({at:new Date().toISOString()},e));if(s.log.length>300)s.log=s.log.slice(-300)}
// урок: опыт за первое прохождение; повтор даёт 10%, но не чаще раза в день на тему (без фарма перелистыванием)
function finishLesson(s,t){const ev=[];const rec=s.topics[t.id]||(s.topics[t.id]={});const first=!rec.lesson;const XL=X.P.xp.lesson;let xp=0;
 const before={level:levelOf(s).level,stage:stageOf(s).n};
 if(first)xp=XL;else if(rec.lessonDay!==today())xp=Math.max(1,Math.round(XL*X.P.xp.repeatShare));
 rec.lesson=true;rec.lessonDay=today();
 const spec=lessonSpec(t);if(spec&&spec.passOnLesson||(!t.gen&&spec)){if(!rec.passed){rec.passed=true;rec.stars=rec.stars||1}}
 s.hero.xp+=xp;touchStreak(s,ev);
 let unlock=null;s.unlocks=s.unlocks||{};s.party=s.party||['lumik'];
 const subj=t.subject||t.subj||'math';
 if(first&&subj==='math'&&!s.unlocks.mira){
  if(window.__skipStory){s.unlocks.mira=true;if(!s.party.includes('mira'))s.party.push('mira');unlock='mira';ev.push({type:'unlock',id:'mira'});markStorySeen(s,'meet-mira')}
 }
 log(s,{type:'lesson',topic:t.id});
 noteGrowth(s,before);saveStudent(s);return{xp,ev,unlock}}
function landBonus(s,t,wasLand,ev){if(!wasLand&&landDone(s,t.grade,t.land)){addSP(s,X.P.skillPoints.landComplete,'земля пройдена',ev);return true}return false}
function finishTest(s,t,correct,total,seconds,extra){extra=extra||{};
 const ev=[];const before={level:levelOf(s).level,stage:stageOf(s).n};
 const P=X.P,share=total?correct/total:0;
 const passed=extra.won!=null?!!extra.won:correct>=Math.ceil(P.crystals.passShare*total-1e-9);const rec=s.topics[t.id]||(s.topics[t.id]={});const repeat=!!rec.passed;
 const hs=P.combat&&P.combat.starsHp,hpShare=extra.hpShare;
 const stars=passed?(hpShare!=null?(hpShare>=((hs&&hs['3'])||0.45)?3:hpShare>=((hs&&hs['2'])||0.2)?2:1):(share>=P.test.stars['3']?3:share>=P.test.stars['2']?2:share>=P.test.stars['1']?1:0)):0;
 let xp=P.xp.testBase+Math.round(P.xp.testShare*share)+(stars===3?P.xp.threeStars:0)+(extra.critXP||0);if(repeat)xp=Math.max(1,Math.round(xp*P.xp.repeatShare));if(extra.hinted)xp=Math.max(1,Math.round(xp*0.5));
 if(!passed){const f=P.xp.failShare;if(f!=null&&f<1)xp=Math.max(0,Math.round(xp*f))}
 let cr=0;const C=P.crystals;if(passed){cr=repeat?C.onRepeat:C.min+Math.round((C.max-C.min)*(share-C.passShare)/(1-C.passShare));maybeDrop(s,t,repeat)}
 const firstThree=stars===3&&(rec.stars||0)<3;
 rec.attempts=(rec.attempts||0)+1;rec.best=Math.max(rec.best||0,share);rec.stars=Math.max(rec.stars||0,stars);
 s.stats.tests++;if(stars===3){s.stats.threeStars++}if(share===1&&seconds<120)s.stats.fastPerfect=true;
 let landXP=0,newSpell=null;
 const wasLand=landDone(s,t.grade,t.land);
 if(passed&&!repeat){rec.passed=true;rec.passedAt=today();addSP(s,P.skillPoints.firstPass,'новая тема',ev)}
 if(firstThree)addSP(s,P.skillPoints.firstThreeStars,'первые три звезды',ev);
 if(landBonus(s,t,wasLand,ev)){landXP=P.xp.landComplete;newSpell=(spellNames(t.grade)||[])[t.land]}
 s.hero.xp+=xp+landXP;if(cr)addCrystals(s,cr,'test:'+t.id);
 touchStreak(s,ev);
 log(s,{type:'test',topic:t.id,correct,total,seconds,passed});
 noteGrowth(s,before);
 saveStudent(s);
 const after={level:levelOf(s).level,stage:stageOf(s).n};
 return{passed,share,stars,xp,landXP,crystals:cr,repeat,newSpell,ev,levelUp:after.level>before.level,stageUp:after.stage>before.stage,level:after.level,hinted:!!extra.hinted};
}
function markRecitation(s,poemId,on){s.recitations=s.recitations&&typeof s.recitations==='object'?s.recitations:{};if(on){if(!s.recitations[poemId]){s.recitations[poemId]={at:(typeof today==='function'?today():new Date().toISOString().slice(0,10)),rewarded:true};if(typeof addCrystals==='function')addCrystals(s,2,'стих наизусть')}else{s.recitations[poemId].on=true}}else if(s.recitations[poemId]){s.recitations[poemId].on=false}saveStudent(s)}
function markManual(s,t,on){const rec=s.topics[t.id]||(s.topics[t.id]={});const ev=[];const was=landDone(s,t.grade,t.land);
 if(on&&!rec.passed){rec.passed=true;rec.manual=true;rec.passedAt=today();s.hero.xp+=X.P.xp.manualTopic;if(landBonus(s,t,was,ev))s.hero.xp+=X.P.xp.landComplete}
 else if(!on&&rec.manual){rec.passed=false;rec.manual=false}
 saveStudent(s)}
// бой с боссом: попытка записывается в начале боя, уход с боя засчитывается как поражение
function startBoss(s,g,fast){const b=s.boss[g]||(s.boss[g]={});b.attempts=(b.attempts||0)+1;b.inFight={at:now(),fast:!!fast};b.lastLoss=now();saveStudent(s)}
function finishBoss(s,g,won,correct,fast){const b=s.boss[g]||(s.boss[g]={});delete b.inFight;const ev=[];let xp=0,cr=0;
 const bd=classBoss(g);const before={level:levelOf(s).level,stage:stageOf(s).n};
 if(won){const first=!b.defeated;b.defeated=true;b.defeatedAt=today();b.lastLoss=null;if(first){xp=(bd.xp!=null?bd.xp:X.P.xp.boss);cr=(bd.crystals!=null?bd.crystals:X.P.crystals.boss);s.hero.aura[g]=true;if(bd.title&&!s.hero.titles.includes(bd.title))s.hero.titles.push(bd.title);addSP(s,bd.skillPoints!=null?bd.skillPoints:X.P.skillPoints.boss,'победа над боссом',ev);if(bd.trophy)grantTrophy(s,bd.trophy,ev);grantStone(s,'class:'+g);openSynth(s);offerStory(s,'aura-'+g)}else xp=Math.round((bd.xp!=null?bd.xp:X.P.xp.boss)*X.P.xp.repeatShare);
  if(fast&&X.FAST&&X.FAST.title&&!s.hero.titles.includes(X.FAST.title)){s.hero.titles.push(X.FAST.title);ev.push({type:'title',title:X.FAST.title})}}
 else{b.lastLoss=now();xp=Math.round(correct*X.P.xp.bossLossPerCorrect)}
 s.hero.xp+=xp;if(cr)addCrystals(s,cr,'boss:'+g);touchStreak(s,ev);log(s,{type:'boss',grade:g,won,correct,fast:!!fast});
 noteGrowth(s,before);saveStudent(s);return{xp,crystals:cr,ev}}
function finishMini(s,mb,won,correct){const r=s.mini[mb.key]||(s.mini[mb.key]={});r.attempts=(r.attempts||0)+1;const ev=[];let xp=0,cr=0;
 const before={level:levelOf(s).level,stage:stageOf(s).n};
 const isSub=String(mb.key||'').indexOf('sboss-')===0||mb.kind==='sboss'||mb.isSubjectBoss;
 if(won){if(!r.defeated){r.defeated=true;r.at=today();xp=(mb.reward&&mb.reward.xp)||(isSub?120:0);cr=(mb.reward&&mb.reward.crystals)||(isSub?50:0);addSP(s,(mb.reward&&mb.reward.skillPoints)||(isSub?3:0),isSub?'босс предмета':'мини-босс',ev);openSynth(s);if(isSub){grantStone(s,'sboss:'+mb.key);const title=mb.title||(mb.reward&&mb.reward.title);if(title){s.hero.titles=s.hero.titles||[];if(!s.hero.titles.includes(title)){s.hero.titles.push(title);ev.push({type:'title',title})}}} }else xp=Math.round(((mb.reward&&mb.reward.xp)||(isSub?120:0))*X.P.xp.repeatShare)}
 else xp=correct;
 s.hero.xp+=xp;if(cr)addCrystals(s,cr,'mini:'+mb.key);touchStreak(s,ev);log(s,{type:'mini',key:mb.key,won,correct});
 noteGrowth(s,before);saveStudent(s);return{xp,crystals:cr,ev,title:((ev[0]&&ev[0].type==='title')&&ev[0].title)||null}}

// ---------- желания и покупки (общий счёт кристаллов) ----------
function requestWish(s,w){if(available(s)<w.price)return false;const r=requests();r.push({id:uid('r'),studentId:s.id,wishId:w.id,title:w.title,icon:w.icon,price:w.price,status:'pending',createdAt:new Date().toISOString(),decidedAt:null});LS.set(K.req,r);return true}
function pendingOf(s){return requests().filter(r=>r.studentId===s.id&&r.status==='pending')}
function proposeWish(s,title,price,icon){
 title=String(title||'').trim().slice(0,60);const priceStr=String(price==null?'':price).trim();
 if(!title)return 'Напишите название желания';if(!/^\d+$/.test(priceStr))return 'Цена от 1 до 9999 кристаллов';price=Number(priceStr);if(!isInt(price,1,9999))return 'Цена от 1 до 9999 кристаллов';
 if(pendingOf(s).length>=3)return 'Сначала дождитесь решения по другим желаниям';
 if(available(s)<price)return 'Не хватает кристаллов';
 const r=requests();r.push({id:uid('r'),studentId:s.id,wishId:null,title,icon:icon||'🎁',price,status:'pending',createdAt:new Date().toISOString(),decidedAt:null,proposed:true});LS.set(K.req,r);return null}
function editRequest(id,title,price){
 const r=requests(),q=r.find(x=>x.id===id);
 if(!q||q.status!=='pending')return 'Запрос уже обработан';
 let nextTitle=q.title,nextPrice=q.price;
 if(title!=null){
  const t=String(title).trim().slice(0,60);
  if(!t)return 'Напишите название желания';
  nextTitle=t;
 }
 if(price!=null&&String(price).trim()!==''){
  const pStr=String(price).trim();
  if(!/^\d+$/.test(pStr))return 'Цена должна быть целым числом от 1 до 9999';
  const raw=Number(pStr);
  if(!Number.isFinite(raw)||!Number.isInteger(raw)||raw<1||raw>9999)return 'Цена должна быть целым числом от 1 до 9999';
  const s=loadStudent(q.studentId);
  if(s){
   const otherRes=Math.max(0,reserved(s)-q.price);
   const maxPrice=Math.max(0,((s.crystals&&s.crystals.balance)||0)-otherRes);
   if(raw>maxPrice)return 'Не хватает кристаллов: свободно с учётом резерва '+maxPrice+', новая цена '+raw;
  }
  nextPrice=raw;
 } else if(price!=null){
  return 'Укажите цену в кристаллах';
 }
 q.title=nextTitle;q.price=nextPrice;
 LS.set(K.req,r);return null;
}
function telegramNick(){const u=((app().settings||{}).parentTelegram||'').replace(/^@/,'').trim();return/^[A-Za-z0-9_]{5,32}$/.test(u)?u:''}
function olympWeekKey(d){
 const x=d?new Date(d):new Date();
 const day=(x.getDay()+6)%7;
 const m=new Date(x.getFullYear(),x.getMonth(),x.getDate()-day);
 const mm=String(m.getMonth()+1).padStart(2,'0'), dd=String(m.getDate()).padStart(2,'0');
 return m.getFullYear()+'-'+mm+'-'+dd;
}
function towerState(s){
 if(!s)return {};
 s.tower=s.tower&&typeof s.tower==='object'?s.tower:{};
 const k=olympWeekKey();
 if(s.tower.weekKey!==k){s.tower.weekKey=k;s.tower.weekEntries=0}
 if(!Number.isFinite(s.tower.weekEntries))s.tower.weekEntries=0;
 return s.tower;
}
const OLYMP_HALLS=[
 {id:'olymp',name:'Олимпиада',why:'Курс «Готовимся к олимпиаде» по математике класса.'},
 {id:'horizon',name:'Кругозор',why:'Общие знания. Это не замена урока «Окружающий мир».'},
 {id:'encyclo',name:'Энциклопедия',why:'Короткие факты и связи разных тем.'}
];
function olympHalls(){return OLYMP_HALLS}
function olympHallOf(pack){return (pack&&pack.hall)||'olymp'}
function hallOpen(s,g,hid){
 g=+(g!=null?g:((s&&s.grade)||3));
 if(hid==='olymp')return subjectBossDefeated(s,'math',g);
 if(hid==='horizon')return firstMiniDefeated(s,g,'math');
 if(hid==='encyclo')return riteDone(s,g);
 return false;
}
function hallHint(s,g,hid){
 g=+(g!=null?g:((s&&s.grade)||3));
 if(hallOpen(s,g,hid))return '';
 if(hid==='olymp')return g===3?'Откроется после победы над Путаником.':g===4?'Откроется после победы над Громадоном.':'Откроется после победы над боссом математики своего класса.';
 if(hid==='horizon')return 'Откроется после первого мини-босса математики своего класса.';
 if(hid==='encyclo')return 'Откроется после посвящения к боссу своего класса.';
 return '';
}

function towerLessonOf(id){const list=window.SZ_TOWER_LESSONS||[];return list.find(x=>x.id===id)||null}
function towerLessonsOf(g,hid){return (window.SZ_TOWER_LESSONS||[]).filter(x=>x.grade===g&&x.hall===hid).slice().sort((a,b)=>a.n-b.n)}
function towerLessonRec(s){if(!s)return {};s.towerLessons=s.towerLessons&&typeof s.towerLessons==='object'?s.towerLessons:{};return s.towerLessons}
function towerLessonDone(s,id){const r=s&&s.towerLessons&&s.towerLessons[id];return !!(r&&r.lesson)}
function finishTowerLesson(s,les){if(!s||!les)return {xp:0,first:false};const rec=towerLessonRec(s)[les.id]||(towerLessonRec(s)[les.id]={});const first=!rec.lesson;let xp=0;const XL=(X.P&&X.P.xp&&X.P.xp.lesson)||0;if(first)xp=XL;else if(rec.lessonDay!==today())xp=Math.max(1,Math.round(XL*((X.P.xp&&X.P.xp.repeatShare)||0)));rec.lesson=true;rec.lessonDay=today();if(xp&&s.hero)s.hero.xp+=xp;saveStudent(s);return {xp,first}}
function olympPacksOf(g,hid){
 const all=(window.SZ_OLYMP&&SZ_OLYMP.packs)||[];
 return all.filter(pp=>pp.grade===g&&olympHallOf(pp)===(hid||'olymp'));
}
function olympFailToday(s,packId){
 const rec=s&&s.olymp&&s.olymp[packId];
 return !!(rec&&rec.failedOn&&rec.failedOn===today());
}
function canStartOlymp(s,g,pack){
 if(!s||!pack)return 'Пачка не найдена.';
 if(!gradeDone(s,g))return 'Башня откроется, когда будут пройдены все обязательные темы математики '+g+' класса.';
 const hid=olympHallOf(pack);
 if(!hallOpen(s,g,hid))return hallHint(s,g,hid)||'Этот зал ещё закрыт.';
 const need=pack.needLessons||[];
 if(need.length&&need.some(id=>!towerLessonDone(s,id)))return need.length>1?'Сначала пройди уроки к этой пачке.':'Сначала пройди урок к этой пачке.';
 const tw=towerState(s);
 if((tw.weekEntries||0)>=2)return 'На этой неделе уже зачтены две пачки Башни. Новые можно начать на следующей неделе.';
 if(olympFailToday(s,pack.id))return 'Сегодня эта пачка не зачтена. Начать снова можно завтра.';
 return null;
}
function finishOlymp(s,pack,correct,wrong){
 s.olymp=s.olymp||{};
 const rec=s.olymp[pack.id]||(s.olymp[pack.id]={});
 rec.attempts=(rec.attempts||0)+1;
 const need=pack.need||6;
 const errs=Math.max(0,+(wrong!=null?wrong:0));
 const failedByErrors=errs>=3;
 const passed=!failedByErrors&&correct>=need;
 const first=passed&&!rec.passed;
 const ev=[];
 let xp=0,cr=0,sp=0;
 const tw=towerState(s);
 if(passed){
  tw.weekEntries=(tw.weekEntries||0)+1;
  rec.passed=true;rec.at=today();rec.failedOn=null;rec.best=Math.max(rec.best||0,correct);
  if(first){cr=15;sp=1;if(s.hero)s.hero.xp+=(xp=80)}
  else {cr=2}
  if(cr)addCrystals(s,cr,'башня:'+pack.id);
  if(sp)addSP(s,sp,'башня:первая пачка',ev);
 } else {
  rec.best=Math.max(rec.best||0,correct);
  rec.failedOn=today();
 }
 saveStudent(s);
 return {passed,xp,crystals:cr,sp,correct,need,wrong:errs,weekEntries:tw.weekEntries,retryTomorrow:!passed};
}


function subjectHero(subj){return ({math:'lumik',russian:'mira',reading:'kira',literature:'kira',world:'shustrik',english:'bronek',tech:'nyamka',inf:'nyamka',finance:'amarant',art:'aglaya',history:'kira',geo:'shustrik',bio:'shustrik'})[subj]||null}
function subjectStarted(s,subj){if(!s)return false;return [3,4,5].some(g=>(topicsOf(g,subj)||[]).some(t=>{const r=(s.topics||{})[t.id];return !!(r&&(r.lesson||r.passed||r.attempts))}))}
function subjectOpen(s,subj,g){if(!s)return false;g=+(g!=null?g:s.grade||3);subj=subj||'math';if(subj==='math')return true;const hid=subjectHero(subj);if(hid&&heroOpen(s,hid))return true;return false}
function subjectOpenHint(s,subj,g){const gr=+(g!=null?g:(s&&s.grade)||3);const hints={russian:'Откроется после первого урока математики, когда вы встретите Миру.',reading:'Откроется после победы над Путаником в Топи Путаника, когда вы встретите Киру.',literature:'Откроется после победы над боссом математики, когда вы встретите Киру.',world:'Откроется после победы над Буквоедом, первым мини-боссом русского языка, когда вы встретите Шустрика.',english:gr===5?'Откроется после первого мини-босса литературы, когда вы встретите Сэра Бронека.':'Откроется после первого мини-босса литературного чтения, когда вы встретите Сэра Бронека.',tech:gr===5?'Откроется после первого мини-босса географии или биологии, когда вы встретите Нямку.':'Откроется после первого мини-босса окружающего мира, когда вы встретите Нямку.',inf:'Откроется после первого мини-босса окружающего мира, когда вы встретите Нямку.',finance:'Откроется после первой земли английского языка, когда вы встретите Амаранта.',art:gr===5?'Откроется после прохождения курса технологии, когда вы встретите Аглаю.':'Откроется, когда будет пройден курс информатики, технологии или финансовой грамотности, и вы встретите Аглаю.',history:'Откроется, когда в отряде будет Кира.',geo:'Откроется, когда в отряде будет Шустрик.',bio:'Откроется, когда в отряде будет Шустрик.'};return hints[subj]||'Этот предмет откроется по сюжету, когда вы встретите его героя.'}
function migrateSubjectChain(s){if(!s)return s;s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};if(s.unlocks.chainMigrated)return s;const map={russian:'mira',reading:'kira',literature:'kira',world:'shustrik',english:'bronek',tech:'nyamka',inf:'nyamka',finance:'amarant',art:'aglaya',history:'kira',geo:'shustrik',bio:'shustrik'};Object.keys(map).forEach(sub=>{if(subjectStarted(s,sub)){const hid=map[sub];if(hid){s.unlocks[hid]=true;s.unlocks[hid+'Seen']=s.unlocks[hid+'Seen']||true}}});s.unlocks.chainMigrated=true;return s}

const SUBJ_FALLBACK={math:'Математика',russian:'Русский язык',reading:'Литературное чтение',literature:'Литература',world:'Окружающий мир',english:'Английский язык',tech:'Технология',inf:'Информатика',finance:'Финансовая грамотность',art:'Изобразительное искусство',history:'История',geo:'География',bio:'Биология',music:'Музыка',pe:'Физическая культура',fizra:'Физическая культура',sport:'Физическая культура'};
function subjectName(subj){subj=subj||'math';const W=window.SZ_WORLD;const r=W&&W.subjects&&W.subjects.find(x=>x.id===subj);return (r&&(r.nameRu||r.name))||SUBJ_FALLBACK[subj]||subj}
function subjectHeroInfo(s,subj){const hid=subjectHero(subj||'math')||'lumik';
 if(hid!=='lumik'){const c=(X.COMPANIONS||[]).find(x=>x.id===hid);if(c){const L=companionLook(s,c)||{};return {id:c.id,name:c.name,role:c.role||'',img:L.img||c.img,css:'',subject:c.subject||subjectName(subj)}}}
 const h=hero(s),st=heroStage(s,stageOf(s).n);return {id:h.id||'lumik',name:h.name,role:'чёрный маг',img:st.img,css:st.css?('filter:'+st.css+';'):'',subject:'Математика'}}
function heroOpen(s,id){if(id==='lumik')return true;return !!(s.unlocks&&s.unlocks[id])}
function storyRec(s){s.story=s.story&&typeof s.story==='object'?s.story:{};s.story.seen=s.story.seen&&typeof s.story.seen==='object'?s.story.seen:{};s.story.queue=Array.isArray(s.story.queue)?s.story.queue:[];return s.story}
function storySeen(s,id){return !!(id&&storyRec(s).seen[id])}
function markStorySeen(s,id){if(!id)return;storyRec(s).seen[id]=true;s.story.queue=s.story.queue.filter(x=>x!==id)}
function offerStory(s,id){if(!id||storySeen(s,id))return false;if(window.__skipStory){markStorySeen(s,id);return false}const st=storyRec(s);if(!st.queue.includes(id))st.queue.push(id);return true}
function noteGrowth(s,before){if(!before)return;const afterL=levelOf(s).level,afterS=stageOf(s).n;const bL=before.level,bS=before.stage!=null?before.stage:before.n;if(afterS>bS)offerStory(s,'form-'+afterS);else if(afterL>bL)offerStory(s,'level:'+afterL)}
function applyStory(s,id){if(!id||storySeen(s,id))return;const sc=window.SZ_STORY&&SZ_STORY.scene(id);if(sc&&sc.unlock)meetHero(s,sc.unlock);if(sc&&sc.openSynth)openSynth(s);markStorySeen(s,id);saveStudent(s)}
function storyReadyIds(s){const ids=[];if(!storySeen(s,'greet'))ids.push('greet');
 for(const id of storyRec(s).queue){if(!storySeen(s,id)&&!ids.includes(id))ids.push(id)}
 const mathLesson=Object.keys(s.topics||{}).some(id=>{const t=topic(id),r=s.topics[id];return t&&(t.subject||t.subj||'math')==='math'&&r&&r.lesson});
 if(mathLesson&&!storySeen(s,'meet-mira'))ids.push('meet-mira');
 if(miniDefeated(s,'sboss-math-3')&&(s.unlocks||{}).mira&&!storySeen(s,'meet-kira'))ids.push('meet-kira');
 if(miniDefeated(s,'bukvoed')&&!storySeen(s,'meet-shustrik'))ids.push('meet-shustrik');
 if(miniDefeated(s,'bayun')&&!storySeen(s,'meet-bronek'))ids.push('meet-bronek');
 if(miniDefeated(s,'listun')&&!storySeen(s,'meet-nyamka'))ids.push('meet-nyamka');
 if((miniDefeated(s,'repeatik')||landDone(s,3,0,'english'))&&!storySeen(s,'meet-amarant'))ids.push('meet-amarant');
 if((landDone(s,3,0,'finance')||landDone(s,4,0,'finance'))&&!storySeen(s,'meet-elya'))ids.push('meet-elya');
 if((subjectDone(s,s.grade||3,'tech')||subjectDone(s,s.grade||3,'inf')||subjectDone(s,s.grade||3,'finance')||subjectDone(s,3,'tech')||subjectDone(s,3,'inf')||subjectDone(s,3,'finance'))&&!storySeen(s,'meet-aglaya'))ids.push('meet-aglaya');
 [3,4,5].forEach(g=>{if(coresDone(s,g)&&!storySeen(s,'class-'+g))ids.push('class-'+g)});
 if(gradeDone(s,s.grade||3)&&!storySeen(s,'tower'))ids.push('tower');
 return ids}
function storyPending(s){if(!s||window.__skipStory)return null;let ids=storyReadyIds(s);if(typeof window!=='undefined'&&window.__skipTowerStory)ids=ids.filter(id=>id!=='tower');return ids[0]||null}
function storyFlush(s){if(!s)return;storyReadyIds(s).forEach(id=>applyStory(s,id))}
function openLandStory(s,subj,g,idx){const id='land:'+subj+':'+g+':'+idx;if(storySeen(s,id))return false;if(window.__skipStory){markStorySeen(s,id);saveStudent(s);return false}offerStory(s,id);saveStudent(s);return true}

function meetHero(s,id){s.unlocks=s.unlocks||{};s.unlocks[id]=true;s.unlocks[id+'Seen']=true;if(!s.party.includes(id)&&s.party.length<4)s.party.push(id);try{migrateHeroGear(s)}catch(e){}saveStudent(s)}
function setParty(s,ids){const keep=['lumik',...(ids||[]).filter(id=>id!=='lumik'&&heroOpen(s,id))];s.party=[...new Set(keep)].slice(0,4);saveStudent(s);return s.party}
function isMat(id){return (G.items.materials||[]).some(m=>m.id===id)}
function matCount(s,id){return (s.inventory.mat&&s.inventory.mat[id])||0}
function maybeDrop(s,t,repeat){if(repeat||!t)return;s.inventory.mat=s.inventory.mat||{};const land=D.lands[t.grade]&&D.lands[t.grade][t.land];const table={pyhtik:'coal',pushok:'fluff',sabelka:'saber_mat',zheleshka:'candy',gromadon:'dust'};const mid=X.LAND_MON[t.grade]&&X.LAND_MON[t.grade][t.land];const mat=table[mid];if(!mat)return;if(Math.random()<0.45)s.inventory.mat[mat]=(s.inventory.mat[mat]||0)+1}
function isShopItem(id){return (X.SHOP||[]).some(x=>x.id===id)}
function canCraft(s,rec){if(!rec||available(s)<rec.cost)return false;for(const [id,n] of Object.entries(rec.need||{})){if(isMat(id)){if(matCount(s,id)<n)return false}else if(isShopItem(id)){if((s.inventory.bag[id]||0)<n)return false}else if(!(s.inventory.owned||[]).includes(id))return false}return true}
function craft(s,recId){const rec=(G.items.synth||[]).find(x=>x.id===recId);if(!rec)return 'Рецепт не найден';if(!canCraft(s,rec))return 'Не хватает материалов или кристаллов';if(!addCrystals(s,-rec.cost,'synth:'+rec.id))return 'Не хватает кристаллов';for(const [id,n] of Object.entries(rec.need||{})){if(isMat(id))s.inventory.mat[id]=matCount(s,id)-n;else if(isShopItem(id))s.inventory.bag[id]=(s.inventory.bag[id]||0)-n}if(rec.bag)s.inventory.bag[rec.out]=(s.inventory.bag[rec.out]||0)+(rec.qty||1);else if(!s.inventory.owned.includes(rec.out))s.inventory.owned.push(rec.out);saveStudent(s);return null}
function accOf(s,hid){const st=itemStats(s,hid);return st.acc||((X.P.miss&&X.P.miss.startAcc)||8)}
function missChance(s,kind,topic,hid){const M=X.P.miss;if(!M)return 0;let L=(M.ease&&M.ease.normal)||1;if(kind==='boss'||kind==='class'||kind==='fast')L=M.ease.boss;else if(kind==='mini')L=M.ease.mini;else if(topic&&(((s.topics[topic.id]||{}).stars>=3)||((topic.land||0)<=2)))L=M.ease.easy;const T=Math.min(40,accOf(s,hid));let p=M.base*L*(1-T/M.accDiv);return Math.max(M.pMin,Math.min(M.pMax,p))}
function battleTime(kind,grade,gearTime,speed){const T=X.P.timer||{};const key=kind==='fast'?'boss':kind==='class'?'classBoss':kind;const map=T[key]||{};let base=map[String(grade)];if(base==null)base=(kind==='test'||kind==='mini')?0:30;const spd=Math.floor((speed||0)/2);if(typeof window!=='undefined'&&window.__noTimer)return kind==='boss'||kind==='fast'?base+(gearTime||0)+spd:0;const cap=(T.cap&&T.cap[String(grade)])||15;const extra=Math.min(cap,(gearTime||0)+spd);return base?base+extra:0}
function isNumericAnswer(a){return /^-?\d+([.,]\d+)?(\s*[а-яёa-z.%₽]+)?$/i.test(String(a).replace(/\u00a0/g,' ').trim())}
function answersEqual(given,expected){const tidy=s=>String(s).replace(/\u00a0/g,' ').replace(/−/g,'-').replace(/(\d),(\d)/g,'$1.$2').trim().toLowerCase();const A0=tidy(given),B0=tidy(expected);if(A0===B0)return true;const A=A0.replace(/ /g,''),B=B0.replace(/ /g,'');const pure=/^-?\d+(\.\d+)?$/;if(pure.test(A)&&pure.test(B)&&Number(A)===Number(B))return true;return false}
function answersMatch(given,expected,item){
  const list=[expected].concat((item&&item.accept)||[]);
  const tidy=s=>String(s).replace(/\u00a0/g,' ').replace(/−/g,'-').replace(/(\d),(\d)/g,'$1.$2').trim();
  const UNIT_MAP={
    'км/с':'km/s','километров в секунду':'km/s','км/ч':'km/h','м/с':'m/s',
    'километров':'km','км':'km','см²':'cm2','дм²':'dm2','м²':'m2','мм²':'mm2',
    'см³':'cm3','дм³':'dm3','м³':'m3','см':'cm','дм':'dm','мм':'mm','м':'m',
    'кг':'kg','г':'g','т':'t','ц':'c','л':'l',
    'градусов':'deg','градуса':'deg','градус':'deg','°c':'deg','°':'deg',
    'часов':'h','часа':'h','час':'h','ч':'h','ч.':'h',
    'минут':'min','минуты':'min','минута':'min','мин':'min','мин.':'min',
    'секунд':'sec','секунды':'sec','секунда':'sec','сек':'sec','с':'sec',
    'лет':'y','году':'y','года':'y','год':'y',
    'рублей':'rub','рубля':'rub','рубль':'rub','руб':'rub','руб.':'rub','₽':'rub',
    '%':'pct','чудес':'misc','части':'misc','частей':'misc',
    'тысяч':'ths','тысяча':'ths','тысячи':'ths','тыс':'ths','тыс.':'ths'
  };
  const parseNumUnit=s=>{
    let t=tidy(s).replace(/·/g,'*')
      .replace(/(\d+)[eE](\d+)/g,(_,a,b)=>String(Number(a)*Math.pow(10,Number(b))))
      .replace(/(\d+)\s*\*\s*10\s*\^\s*(\d+)/g,(_,a,b)=>String(Number(a)*Math.pow(10,Number(b))))
      .replace(/(?<=\d)\s+(?=\d{3}\b)/g,'');
    const m=t.match(/^(-?\d+(?:\.\d+)?)(?:\s*(.+))?$/);
    if(!m)return null;
    const num=Number(m[1]);
    if(!Number.isFinite(num))return null;
    const rawU=(m[2]||'').trim().toLowerCase();
    if(!rawU)return {num,unit:''};
    const u=UNIT_MAP[rawU];
    if(!u)return null;
    return {num,unit:u};
  };
  for(const x of list){
    if(answersEqual(given,x))return true;
    const G=parseNumUnit(given),E=parseNumUnit(x);
    if(G&&E&&G.num===E.num&&(!G.unit||!E.unit||G.unit===E.unit))return true;
  }
  return false;
}
function inputShare(kind,grade){const sh=X.P.input&&X.P.input.share&&X.P.input.share[String(grade)];if(!sh)return 0;return sh[kind==='fast'||kind==='class'?'boss':kind]||0}
function markInput(qs,kind,grade){if((typeof window!=='undefined'&&window.__noInput)||!X.P.input||X.P.input.enabled===false)return qs;const share=inputShare(kind,grade);const cands=qs.filter(q=>!q.input&&isNumericAnswer(q.a));const n=Math.round(cands.length*share);GEN_SHUFFLE(cands).slice(0,n).forEach(q=>{q.input=true});return qs}
function GEN_SHUFFLE(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
// возвращает null при успехе или понятное сообщение; при нехватке кристаллов запрос остаётся в ожидании
function decide(reqId,ok){const r=requests();const q=r.find(x=>x.id===reqId);if(!q||q.status!=='pending')return 'Запрос уже обработан';
 if(ok){const s=loadStudent(q.studentId);if(!s)return 'Ученик этого запроса не найден на устройстве. Запрос остаётся в ожидании.';
  if(s.crystals.balance<q.price||!addCrystals(s,-q.price,'wish:'+q.title))return `Не хватает кристаллов: у ученика ${s.name} ${s.crystals.balance}, желание «${q.title}» стоит ${q.price}. Запрос остаётся в ожидании.`;
  saveStudent(s)}
 q.status=ok?'approved':'declined';q.decidedAt=new Date().toISOString();LS.set(K.req,r);return null}
function buy(s,itemId){const it=X.SHOP.find(i=>i.id===itemId);const pr=shopPrice(s,it);if(!it||(it.needMiniOwnGrade&&!firstMiniDefeated(s,s.grade,'math'))||available(s)<pr||!addCrystals(s,-pr,'shop:'+it.id))return false;s.inventory.bag[it.id]=(s.inventory.bag[it.id]||0)+1;saveStudent(s);return true}
function shopPrice(s,it){if(!it)return 0;const by=it.priceByGrade;if(by&&s){const p=by[String(s.grade)]??by[s.grade];if(p!=null)return +p}return +it.price||0}
function canBuyEquip(s,it){if(!it||it.price==null||it.trophy||it.retired||it.wave===2)return it&&it.retired?'Этот предмет больше не продаётся':'Этот предмет не продаётся';if(s.inventory.owned.includes(it.id))return 'Уже есть';if(it.needLands&&landsDoneCount(s)<it.needLands)return `Откроется после ${it.needLands}-й пройденной земли`;if(it.needMini){const g=it.needMini.grade,sub=it.needMini.subject||'math';if(!firstMiniDefeated(s,g,sub))return 'Откроется после первого мини-босса математики '+g+' класса'}if(it.needMiniOwnGrade&&!firstMiniDefeated(s,s.grade,'math'))return 'Откроется после первого мини-босса математики своего класса';if(available(s)<shopPrice(s,it))return 'Не хватает кристаллов';return null}
function buyEquip(s,id){const it=X.ITEMS.find(i=>i.id===id);const e=canBuyEquip(s,it);if(e)return e;if(!addCrystals(s,-shopPrice(s,it),'equip:'+id))return 'Не хватает кристаллов';s.inventory.owned.push(id);saveStudent(s);return null}
// ---------- С-7: снаряжение по героям ----------
const HERO_IDS=['lumik','mira','kira','shustrik','bronek','nyamka','elya','amarant','aglaya'];
function heroIdOf(x){if(!x)return 'lumik';if(HERO_IDS.includes(x))return x;return subjectHero(x)||'lumik'}
function heroNameOf(id){if(id==='lumik')return (X.HEROES[0]&&X.HEROES[0].name)||'Люмик';const c=(X.COMPANIONS||[]).find(x=>x.id===id);return c?c.name:id}
function itemHeroes(it){if(!it)return null;if(Array.isArray(it.heroes)&&it.heroes.length)return it.heroes;if(it.hero)return [it.hero];return null}
function heroCanWear(it,hid){const hs=itemHeroes(it);if(!hs)return true;return hs.includes(hid||'lumik')}
function gearOf(s,hid){hid=hid||'lumik';if(!s||!s.inventory)return {};if(hid==='lumik')return s.inventory.equipped||{};const g=s.inventory.gear&&s.inventory.gear[hid];return g&&typeof g==='object'?g:{}}
function gearHeroes(){return HERO_IDS.slice()}
function partyHeroes(s){const out=['lumik'];for(const id of HERO_IDS){if(id!=='lumik'&&heroOpen(s,id))out.push(id)}return out}
function heroWeaponElem(s,hid){const id=gearOf(s,hid).weapon;const it=id&&X.ITEMS.find(i=>i.id===id);return (it&&(it.element||it.elem))||'phys'}
function migrateHeroGear(s){const inv=s.inventory;if(!inv)return;inv.gear=inv.gear&&typeof inv.gear==='object'&&!Array.isArray(inv.gear)?inv.gear:{};
 // старое общее снаряжение остаётся у Люмика; если там оказалось оружие другого героя, переносим его этому герою
 const eq=inv.equipped||{};
 for(const k of Object.keys(eq)){const it=X.ITEMS.find(i=>i.id===eq[k]);if(!it)continue;const hs=itemHeroes(it);if(hs&&!hs.includes('lumik')){const h=hs[0];inv.gear[h]=inv.gear[h]||{};if(!inv.gear[h][k])inv.gear[h][k]=it.id;delete eq[k]}}
 if(!eq.weapon)eq.weapon=G.items.starter.equipped.weapon;
 for(const hid of Object.keys(inv.gear)){const g=inv.gear[hid];if(!g||typeof g!=='object'){delete inv.gear[hid];continue}for(const k of Object.keys(g)){const it=X.ITEMS.find(i=>i.id===g[k]);if(!it||it.slot!==k||!inv.owned.includes(it.id)||!heroCanWear(it,hid))delete g[k]}}
 // стартовое снаряжение героев, которые уже вошли в отряд (С-7)
 for(const it of X.ITEMS){if(!Array.isArray(it.startFor))continue;for(const hid of it.startFor){if(hid==='lumik'||!heroOpen(s,hid))continue;if(!inv.owned.includes(it.id))inv.owned.push(it.id);inv.gear[hid]=inv.gear[hid]||{};const g=inv.gear[hid];if(!g[it.slot]&&!wornByOther(s,it.id,hid))g[it.slot]=it.id}}}
function wornByOther(s,id,hid){for(const h of HERO_IDS){if(h===hid)continue;if(Object.values(gearOf(s,h)).includes(id))return h}return null}
function itemHeroOk(s,it,subj){if(!it)return true;return heroCanWear(it,heroIdOf(subj))}
function canEquip(s,id,who){const it=X.ITEMS.find(i=>i.id===id);if(!it||!s.inventory.owned.includes(id))return 'Нет такого предмета.';const hid=heroIdOf(who);if(!heroCanWear(it,hid)){const hs=itemHeroes(it)||[];return 'Этот предмет носит другой герой: '+hs.map(heroNameOf).join(', ')+'.'}return null}
function equip(s,id,who){const err=canEquip(s,id,who);if(err)return err;const it=X.ITEMS.find(i=>i.id===id);const hid=heroIdOf(who);
 for(const h of HERO_IDS){if(h===hid)continue;const g=gearOf(s,h);for(const k of Object.keys(g))if(g[k]===id)delete g[k]}
 if(hid==='lumik'){s.inventory.equipped[it.slot]=id}else{s.inventory.gear=s.inventory.gear||{};const g=s.inventory.gear[hid]||(s.inventory.gear[hid]={});g[it.slot]=id}
 saveStudent(s);return null}
function unequip(s,slot,who){const hid=heroIdOf(who);if(slot==='weapon')return 'Оружие нельзя снять, можно только заменить.';const g=gearOf(s,hid);if(hid==='lumik')delete s.inventory.equipped[slot];else delete g[slot];saveStudent(s);return null}
function healAmount(it,heroMax){if(!it||!it.effect)return 0;const e=it.effect;if(e.pct)return Math.max(1,Math.round((heroMax||0)*e.pct));return +e.value||0}


// ---------- PIN (SHA-256 без внешних библиотек) ----------
function sha256(str){const b=new TextEncoder().encode(str);const K2=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const l=b.length;const n=((l+9+63)>>6)<<6;const m=new Uint8Array(n);m.set(b);m[l]=0x80;const bits=l*8;m[n-4]=bits>>>24;m[n-3]=bits>>>16&255;m[n-2]=bits>>>8&255;m[n-1]=bits&255;
 const w=new Uint32Array(64);const r=(x,k)=>x>>>k|x<<(32-k);
 for(let i=0;i<n;i+=64){for(let t=0;t<16;t++)w[t]=m[i+4*t]<<24|m[i+4*t+1]<<16|m[i+4*t+2]<<8|m[i+4*t+3];for(let t=16;t<64;t++){const s0=r(w[t-15],7)^r(w[t-15],18)^w[t-15]>>>3,s1=r(w[t-2],17)^r(w[t-2],19)^w[t-2]>>>10;w[t]=w[t-16]+s0+w[t-7]+s1|0}
  let[a,b2,c,d,e,f,g,h]=H;for(let t=0;t<64;t++){const S1=r(e,6)^r(e,11)^r(e,25),ch=e&f^~e&g,t1=h+S1+ch+K2[t]+w[t]|0,S0=r(a,2)^r(a,13)^r(a,22),mj=a&b2^a&c^b2&c,t2=S0+mj|0;h=g;g=f;f=e;e=d+t1|0;d=c;c=b2;b2=a;a=t1+t2|0}
  H=[H[0]+a|0,H[1]+b2|0,H[2]+c|0,H[3]+d|0,H[4]+e|0,H[5]+f|0,H[6]+g|0,H[7]+h|0]}
 return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')}
function setPin(pin){const a=app();a.pinSalt=uid('');a.parentPinHash=sha256(a.pinSalt+pin);saveApp(a)}
function checkPin(pin){const a=app();return !!a.parentPinHash&&sha256(a.pinSalt+pin)===a.parentPinHash}

// ---------- экспорт и импорт ----------
function exportAll(){return{format:'shkola-znaniy',version:2,exportedAt:new Date().toISOString(),students:students().map(x=>loadStudent(x.id)).filter(Boolean),wishes:wishes(),requests:requests()}}
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const isInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const isNum=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
// проверка типов и диапазонов; возвращает текст ошибки или null
function checkStudent(s){
 if(!isObj(s))return 'нет данных ученика';
 if(typeof s.id!=='string'||!/^[\w-]{1,40}$/.test(s.id))return 'неверный идентификатор ученика';
 if(typeof s.name!=='string'||!s.name.trim()||s.name.length>40)return 'неверное имя';
 if(s.crest!=null&&(typeof s.crest!=='string'||s.crest.length>8))return 'неверный герб';
 if(s.grade!==3&&s.grade!==4&&s.grade!==5)return 'класс должен быть 3, 4 или 5';
 if(!isObj(s.hero)||!isNum(s.hero.xp,0,1e7))return 'неверный опыт героя';
 if(!isObj(s.topics))return 'нет списка тем';
 for(const k in s.topics){const r=s.topics[k];if(!topic(k))return 'неизвестная тема '+String(k).slice(0,10);if(!isObj(r))return 'неверная запись темы '+k;
  if(r.passed!=null&&typeof r.passed!=='boolean')return 'неверная отметка темы '+k;if(r.stars!=null&&!isInt(r.stars,0,3))return 'неверные звёзды темы '+k;
  if(r.attempts!=null&&!isInt(r.attempts,0,1e5))return 'неверные попытки темы '+k;if(r.best!=null&&!isNum(r.best,0,1))return 'неверный результат темы '+k}
 if(!isObj(s.crystals)||!isInt(s.crystals.balance,0,1e6)||!Array.isArray(s.crystals.history))return 'неверный счёт кристаллов';
 if(!isObj(s.inventory)||!Array.isArray(s.inventory.owned)||!s.inventory.owned.every(x=>typeof x==='string')||!isObj(s.inventory.equipped)||!isObj(s.inventory.bag))return 'неверная сумка';
 for(const k in s.inventory.bag)if(!isInt(s.inventory.bag[k],0,999))return 'неверное число предметов';
 if(s.streak!=null&&(!isObj(s.streak)||!isInt(s.streak.days,0,1e5)))return 'неверная серия дней';
 if(s.boss!=null){if(!isObj(s.boss))return 'неверные данные боссов';
  for(const g in s.boss){const b=s.boss[g];if(g!=='3'&&g!=='4'&&g!=='5')return 'неверный класс босса';if(!isObj(b))return 'неверные данные босса';
   if(b.lastLoss!=null&&!isNum(b.lastLoss,BOSS_T0,now()+5*60000))return 'неверное время поражения босса';
   if(b.defeated!=null&&typeof b.defeated!=='boolean')return 'неверная отметка победы над боссом';
   if(b.attempts!=null&&!isInt(b.attempts,0,1e5))return 'неверное число попыток босса';
   if(b.inFight!=null&&(!isObj(b.inFight)||!isNum(b.inFight.at,BOSS_T0,now()+5*60000)))return 'неверная запись боя с боссом'}}
 if(s.log!=null&&!Array.isArray(s.log))return 'неверный журнал';
 if(s.skills!=null&&(!isObj(s.skills)||(s.skills.points!=null&&!isInt(s.skills.points,0,1e4))))return 'неверные очки навыков';
 return null}
const validStudent=s=>!checkStudent(s);
// раньше этой даты (1.01.2026) поражений быть не может: игра появилась позже
const BOSS_T0=Date.UTC(2026,0,1);
function importAll(obj){if(!isObj(obj)||obj.format!=='shkola-znaniy'||!Array.isArray(obj.students))throw new Error('Это не файл сохранения «Школы знаний»');
 const good=[];const bad=[];for(const s of obj.students){const e=checkStudent(s);if(e)bad.push(e);else good.push(s)}
 if(!good.length)throw new Error('В файле нет исправных учеников'+(bad.length?' ('+bad[0]+')':''));
 for(const s of good)importStudent(s);
 if(Array.isArray(obj.wishes)&&obj.wishes.length){const w=wishes();for(const x of obj.wishes)if(isObj(x)&&typeof x.id==='string'&&typeof x.title==='string'&&isInt(x.price,1,1e5)&&!w.find(y=>y.id===x.id))w.push({id:x.id,title:x.title.slice(0,60),price:x.price,icon:typeof x.icon==='string'?x.icon.slice(0,4):'🎁',active:x.active!==false});LS.set(K.wishes,w)}
 if(Array.isArray(obj.requests)){const r=requests();for(const x of obj.requests)if(isObj(x)&&typeof x.id==='string'&&isInt(x.price,0,1e5)&&['pending','approved','declined'].includes(x.status)&&!r.find(y=>y.id===x.id))r.push(x);LS.set(K.req,r)}
 return good.length}
function importStudent(s){const e=checkStudent(s);if(e)throw new Error('Сохранение повреждено: '+e);s=normalize(JSON.parse(JSON.stringify(s)));
 const old=loadStudent(s.id);if(old&&old.boss)for(const g of ['3','4','5']){const a=old.boss[g],b=s.boss[g]||(s.boss[g]={});if(a&&!b.defeated){const t=Math.max(a.lastLoss||0,(a.inFight&&a.inFight.at)||0,b.lastLoss||0);if(t)b.lastLoss=t}}
 for(const g in s.boss){const b=s.boss[g];if(b&&b.inFight){b.lastLoss=Math.max(b.lastLoss||0,b.inFight.at);delete b.inFight}}
 const l=students();if(!l.find(x=>x.id===s.id)){l.push({id:s.id,name:s.name,crest:s.crest,createdAt:s.createdAt});LS.set(K.students,l)}saveStudent(s)}
const B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function b32enc(u8){let bits=0,val=0,out='';for(const x of u8){val=val<<8|x;bits+=8;while(bits>=5){out+=B32[val>>>(bits-5)&31];bits-=5}}if(bits>0)out+=B32[val<<(5-bits)&31];return out}
function b32dec(s){let bits=0,val=0;const out=[];for(const c of s){const i=B32.indexOf(c);if(i<0)throw new Error('в коде есть лишний символ: '+c);val=(val<<5|i)&0xffff;bits+=5;if(bits>=8){out.push(val>>>(bits-8)&255);bits-=8}}return new Uint8Array(out)}
// контрольная сумма: FNV-1a 32 бита с длиной, 6 символов base32
function crc(s){let h=0x811c9dc5^s.length;for(const c of s){h^=B32.indexOf(c)+1;h=Math.imul(h,0x01000193)>>>0}h=(h^(h>>>15))>>>0;let o='';for(let i=0;i<6;i++){o+=B32[h&31];h>>>=5}return o}
async function pipe(u8,Stream){const cs=new Stream('deflate-raw');const w=cs.writable.getWriter();w.write(u8).catch(()=>{});w.close().catch(()=>{});return new Uint8Array(await new Response(cs.readable).arrayBuffer())}
async function makeCode(s){const c=JSON.parse(JSON.stringify(s));c.log=c.log.slice(-20);c.crystals.history=c.crystals.history.slice(-20);
 const raw=new TextEncoder().encode(JSON.stringify(c));let ver='1',body;
 if(window.CompressionStream){body=b32enc(await pipe(raw,CompressionStream))}else{ver='0';body=b32enc(raw)}
 const full=body+crc(body);return 'SZ'+ver+'-'+full.match(/.{1,4}/g).join('-')}
async function readCode(code){const m=String(code||'').toUpperCase().replace(/\s+/g,'').match(/^SZ([01])-?(.+)$/);if(!m)throw new Error('код должен начинаться с SZ1');
 const s=m[2].replace(/-/g,'');if(s.length<20)throw new Error('код слишком короткий, скопируйте его целиком');const body=s.slice(0,-6),sum=s.slice(-6);if(crc(body)!==sum)throw new Error('код введён с ошибкой: не сходится контрольная сумма');
 let obj;try{let u8=b32dec(body);if(m[1]==='1'){if(!window.DecompressionStream)throw new Error('nods');u8=await pipe(u8,DecompressionStream)}obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(u8))}
 catch(e){if(e&&e.message==='nods')throw new Error('этот браузер не умеет распаковывать код, используйте файл');throw new Error('код повреждён и не читается; проверьте, что он скопирован целиком')}
 importStudent(obj);return obj}

// ---------- отчёт для Telegram ----------
function reportSubjects(g){
 const W=window.SZ_WORLD;
 const raw=(W&&W.subjects)||[{id:'math',name:'Математика',grades:[3,4,5]}];
 return raw.filter(x=>(x.grades||[]).includes(g)&&!((g===3||g===4)&&x.id==='tech')&&!(g===4&&x.id==='music')&&reqTopicsOf(g,x.id).length>0);
}
function report(s){
 const g=s.grade||3,st=stageOf(s),L=levelOf(s).level,hn=hero(s).name;
 const subs=reportSubjects(g);
 let bossesWon=0,bossesTot=0;
 const lines=subs.map(sub=>{
  const tot=reqTopicsOf(g,sub.id).length;
  const p=passedCount(s,g,sub.id);
  const bp=sub.id==='math'?bonusPassed(s,g):0;
  const hasBoss=!!subjectBoss(sub.id,g);
  const bWon=hasBoss&&subjectBossDefeated(s,sub.id,g);
  if(hasBoss){bossesTot++;if(bWon)bossesWon++}
  return '• '+sub.name+': '+p+'/'+tot+(bp?' (+'+bp+' бон.)':'')+(bWon?' · босс ✓':'');
 });
 const cbWon=!!(s.boss&&s.boss[g]&&s.boss[g].defeated);
 const bossLine='Боссы предметов: '+bossesWon+' из '+bossesTot+(cbWon?' · босс класса побеждён':'');
 const pw=pendingOf(s);
 const wishLine=pw.length?('🎁 Желания: '+pw.map(r=>r.title+' ('+r.price+' кр.)').join(', ')):'🎁 Активных желаний нет';
 const last=[...(s.log||[])].reverse().find(e=>e.type==='test');
 let lt='';
 if(last){const t=topic(last.topic);lt='\nПоследнее испытание: «'+(t?t.topic:last.topic)+'», '+last.correct+' из '+last.total}
 return '🏆 '+s.name+' · Школа знаний ('+g+' класс)\n'+hn+': '+st.name+', ур. '+L+' · 💎 '+s.crystals.balance+' · 🔥 '+((s.streak&&s.streak.days)||0)+' дн.\n'+lines.join('\n')+'\n⚔️ '+bossLine+'\n'+wishLine+lt;
}
function shareUrl(s,extra){const text=report(s)+(extra?'\n'+extra:'');const nick=telegramNick();if(nick)return 'https://t.me/'+nick+'?text='+encodeURIComponent(text);const url=/^https?:/.test(location.protocol)?location.href.split('#')[0]:'';return 'https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text)}


// ---- формулы боя (победа по HP, эталон от refHp)
function combatKind(kind){if(kind==='sboss'||kind==='wboss')return 'sboss';return kind==='fast'||kind==='class'||kind==='mini'||kind==='boss'?kind:'test'}
function combatCfg(){return X.P.combat||{}}
function elemTableId(mon){if(!mon)return null;const T=(X.P&&X.P.elements)||{};const ids=T.ids||{};
 if(mon.id&&(T.table||{})[mon.id])return mon.id;
 if(mon.key&&(T.table||{})[mon.key])return mon.key;
 const n=mon.name||mon.short||'';
 if(ids[n])return ids[n];
 const low=(n+'').toLowerCase();
 for(const k of Object.keys(ids)){if(low.indexOf(k.toLowerCase())>=0)return ids[k]}
 return mon.id||mon.key||null}
function elemMultFor(mon,kind,elem,phase){
 const T=(X.P&&X.P.elements&&X.P.elements.table)||{};
 const id=elemTableId(mon);
 const row=(mon&&mon.elements&&typeof mon.elements==='object'?mon.elements:null)||(id&&T[id])||null;
 const hasElem=elem&&elem!=='spark'&&elem!=='weapon'&&elem!=='phys';
 let key=kind==='attack'?(hasElem?elem:'phys'):(hasElem?elem:'mag');
 let m=row?row[key]:undefined;
 if(m==='phase'&&phase){
   const w=(phase.weakTo||[]),r=(phase.resist||[]),im=(phase.immune||[]);
   if(im.includes(key)||im.includes(elem))return 0;
   const isW=w.includes(key)||w.includes(elem);
   const isR=r.includes(key)||r.includes(elem);
   if(isW&&isR)return 0.75;
   if(isW)return 2;
   if(isR)return 0.5;
   return 1;
 }
 if(m==null&&!row&&phase){
   const w=(phase.weakTo||[]),r=(phase.resist||[]),im=(phase.immune||[]);
   const ks=[key,elem,kind==='attack'?'attack':'spell'].filter(Boolean);
   if(ks.some(k=>im.includes(k)))return 0;
   const isW=ks.some(k=>w.includes(k));
   const isR=ks.some(k=>r.includes(k));
   if(isW&&isR)return 0.75;
   if(isW)return 2;
   if(isR)return 0.5;
   return 1;
 }
 const n=Number(m);
 if(m==null||m===''||!Number.isFinite(n))return 1;
 return n;
}

function itemName(it){if(!it)return '';return String(it.nameRu||it.name||'')}
function itemById(id){return (X.ITEMS||[]).find(i=>i.id===id)||(X.SHOP||[]).find(i=>i.id===id)||null}
function hitsToKill(kind){const h=combatCfg().hitsToKill||{};return h[combatKind(kind)]||20}
function combatThreat(kind){const h=combatCfg().threat||{};return h[combatKind(kind)]||1}
function combatRefHp(kind,grade){const r=(combatCfg().refHp||{})[combatKind(kind)];if(r&&typeof r==='object')return r[String(grade)]||r['3']||52;return +r||52}
function playerUnit(monHP,kind,power){const C=hitsToKill(kind),ref=combatCfg().refPower||16,share=(X.P.battle&&X.P.battle.powerDamageShare)||60;return (monHP/Math.max(1,C))*(0.85+(power||0)/share)/(0.85+ref/share)}
function enemyDamage(kind,grade,erred){const C=hitsToKill(kind),K=combatCfg().errorHitMult||1.5,th=combatThreat(kind),refH=combatRefHp(kind,grade);let e=refH*th/Math.max(1,2*C-1);if(erred)e*=K;return Math.max(1,Math.round(e))}

// ---------- полка Р-7 и память недавних вопросов ----------
function qKey(it){specifyPrompt(it);let vis='';try{if(it&&it.vis!=null)vis=JSON.stringify(it.vis)}catch(e){}return String(it&&it.q||'')+'\0'+String(it&&it.a||'')+'\0'+vis}
function shelfOf(id){const S=window.SZ_SHELVES;return S&&S.byId&&S.byId[id]||null}
function neighborTopicIds(t){if(!t)return[];const list=topicsOf(t.grade,t.subject||'math');const i=list.findIndex(x=>x.id===t.id);const out=[];if(i>0)out.push(list[i-1].id);if(i>=0&&i<list.length-1)out.push(list[i+1].id);return out}
function ensureQmem(s){if(!s)return{used:{},recent:[]};if(!s.qmem||typeof s.qmem!=='object')s.qmem={used:{},recent:[]};if(!s.qmem.used||typeof s.qmem.used!=='object')s.qmem.used={};if(!Array.isArray(s.qmem.recent))s.qmem.recent=[];return s.qmem}
function ensureQHist(s,tid){if(!s||!tid)return{keys:[],deck:[],lastKey:''};if(!s.qHistory||typeof s.qHistory!=='object')s.qHistory={};let h=s.qHistory[tid];if(!h||typeof h!=='object')h=s.qHistory[tid]={keys:[],deck:[],lastKey:''};if(!Array.isArray(h.keys))h.keys=[];if(!Array.isArray(h.deck))h.deck=[];if(typeof h.lastKey!=='string')h.lastKey='';if(typeof h.prevKey!=='string')h.prevKey='';return h}
function validQuestion(it){
  if(!it||!it.q||it.a==null||it.a==='')return false;
  const qs=String(it.q),as=String(it.a);
  if(/\b(NaN|undefined|null)\b/.test(qs)||/\b(NaN|undefined|null)\b/.test(as))return false;
  if(Array.isArray(it.opts)&&it.opts.length){
    const seen=new Set();let hits=0;
    for(const o of it.opts){
      const os=String(o);
      if(!os||/\b(NaN|undefined|null)\b/.test(os))return false;
      if(seen.has(os))return false;seen.add(os);
      if(answersMatch(os,as,it))hits++;
    }
    if(hits!==1)return false;
  }
  return true;
}
// Общая формулировка без чисел («Какое число чётное?») совпадает у разных вопросов.
// Дописываем в неё варианты ответа, чтобы соседние вопросы не выглядели одинаково.
const GENERIC_PROMPTS={'Какое число чётное?':'Какое из чисел ','Какой из этих годов високосный?':'Какой из годов '};
function specifyPrompt(it){
  if(!it||!Array.isArray(it.opts)||it.opts.length<2)return;
  const head=GENERIC_PROMPTS[String(it.q||'')];
  if(!head)return;
  const list=it.opts.map(String).slice().sort((a,b)=>(parseFloat(String(a).replace(/\s/g,''))||0)-(parseFloat(String(b).replace(/\s/g,''))||0)||String(a).localeCompare(String(b)));
  it.q=head+list.slice(0,-1).join(', ')+' и '+list[list.length-1]+(head==='Какое из чисел '?' чётное?':' високосный?');
}
function rememberQuestion(s,t,it){
  if(!s||!it)return;
  specifyPrompt(it);
  const m=ensureQmem(s);const k=qKey(it);
  m.recent.push({k,topicId:t&&t.id});if(m.recent.length>80)m.recent=m.recent.slice(-80);
  if(t&&t.id){
    const h=ensureQHist(s,t.id);
    if(h.keys[h.keys.length-1]!==k)h.keys.push(k);
    if(h.keys.length>40)h.keys=h.keys.slice(-40);
    if(h.lastKey!==k)h.prevKey=h.lastKey||'';
    h.lastKey=k;
    h.lastText=qText(it);
    if(it.id){
      const shelf=shelfOf(t.id);const n=(shelf&&shelf.items||[]).length;
      const u=(m.used[t.id]||[]).slice();if(!u.includes(it.id))u.push(it.id);
      m.used[t.id]=(n&&u.length>=n)?[]:u;
    }
    try{if(typeof saveStudent==='function')saveStudent(s)}catch(e){}
  }
}
function forbiddenKeys(s,t,avoid){
  const set=new Set(avoid||[]);
  if(!s||!t)return set;
  const m=ensureQmem(s);const neigh=new Set(neighborTopicIds(t));
  for(const rec of m.recent){if(!rec||!rec.k)continue;if(rec.topicId===t.id||neigh.has(rec.topicId))set.add(rec.k)}
  if(t.id&&s.qHistory&&s.qHistory[t.id]&&Array.isArray(s.qHistory[t.id].keys)){
    for(const k of s.qHistory[t.id].keys)if(k)set.add(k);
  }
  return set;
}
function staticPoolFor(t){
  const seen=new Set();const pool=[];
  const pushIt=it=>{if(!it||!it.q||it.a==null)return;const k=qKey(it);if(seen.has(k))return;seen.add(k);pool.push(it)};
  const sh=shelfOf(t.id);
  if(sh&&Array.isArray(sh.items))sh.items.forEach(pushIt);
  const srcs=[window.SZ_TOPIC_BANKS_G3,window.SZ_TOPIC_BANKS_G3_EXTRA,window.SZ_TOPIC_BANKS_G4,window.SZ_TOPIC_BANKS_G5];
  for(const src of srcs){
    const byId=src&&(src.byId||src.topics||src);
    const entry=byId&&byId[t.id];
    const arr=Array.isArray(entry)?entry:(entry&&Array.isArray(entry.items)?entry.items:null);
    if(arr)arr.forEach(pushIt);
  }
  return pool;
}
function qText(it){specifyPrompt(it);let vis='';try{if(it&&it.vis!=null)vis=JSON.stringify(it.vis)}catch(e){}return String(it&&it.q||'')+'|'+vis}
function recentKeysOf(h){const set=new Set();if(h&&h.lastKey)set.add(h.lastKey);if(h&&h.prevKey)set.add(h.prevKey);return set}
function takeFromDeck(s,t,pool,avoidSet){
  if(!pool.length)return null;
  const h=ensureQHist(s,t.id);
  const byKey=new Map();const allKeys=[];
  for(const it of pool){const k=qKey(it);if(!byKey.has(k)){byKey.set(k,it);allKeys.push(k)}}
  h.deck=(h.deck||[]).filter(k=>byKey.has(k));
  const n=allKeys.length;
  // Стык кругов: первый вопрос нового круга не совпадает с последним вопросом прошлого круга,
  // а при банке от 4 вопросов по возможности не входит и в два последних.
  const refill=()=>{
    const d=GEN_SHUFFLE(allKeys);
    if(n>1&&h.lastKey){
      const recent=recentKeysOf(h);
      let j=-1;
      if(n>=4)j=d.findIndex(k=>!recent.has(k));
      if(j<0)j=d.findIndex(k=>k!==h.lastKey);
      if(j>0){const tmp=d[0];d[0]=d[j];d[j]=tmp}
    }
    h.deck=d;
  };
  if(!h.deck.length)refill();
  const pickFrom=(pred)=>h.deck.findIndex(k=>pred(k));
  const notLast=k=>!(n>1&&h.lastKey&&k===h.lastKey);
  const notRecent=k=>!(n>=4&&recentKeysOf(h).has(k));
  const notAvoid=k=>!avoidSet.has(k);
  let pickIdx=-1;
  const prefs=[
    k=>notAvoid(k)&&notLast(k)&&notRecent(k),
    k=>notAvoid(k)&&notLast(k),
    k=>notLast(k)&&notRecent(k),
    k=>notLast(k)
  ];
  for(const p of prefs){pickIdx=pickFrom(p);if(pickIdx>=0)break}
  if(pickIdx<0){
    // Колода кончилась или в ней остался только прошлый вопрос: новый круг.
    refill();
    for(const p of prefs){pickIdx=pickFrom(p);if(pickIdx>=0)break}
  }
  if(pickIdx<0)pickIdx=0;
  const chosenKey=h.deck.splice(pickIdx,1)[0];
  return byKey.get(chosenKey)||pool[0];
}
function takeQuestionRaw(s,t,avoid){
  if(!t)return null;
  const avoidSet=new Set(avoid||[]);
  const forbid=forbiddenKeys(s,t,avoid);
  const wrap=(it,fixed)=>{
    const q=Object.assign({},it);
    if(Array.isArray(q.opts))q.opts=GEN_SHUFFLE(q.opts.slice());
    rememberQuestion(s,t,q);
    return Object.assign(q,{topic:t,gen:it.gen||t.gen,fixed:!!fixed,opts:(q.opts||[]).slice()});
  };
  const regTB=s&&s.region==='msk-mo'&&window.SZ_TOPIC_BANKS_G4&&SZ_TOPIC_BANKS_G4.regionalMskMo&&SZ_TOPIC_BANKS_G4.regionalMskMo[t.id];
  if(regTB&&window.SZ_GEN){
    const rKey='tb_msk_'+t.id.replace(/-/g,'_');
    for(let i=0;i<30;i++){const cand=SZ_GEN.make(rKey);if(!cand)break;if(validQuestion(cand)&&!forbid.has(qKey(cand)))return wrap(cand,false)}
    for(let i=0;i<15;i++){const cand=SZ_GEN.make(rKey);if(!cand)break;if(validQuestion(cand)&&!avoidSet.has(qKey(cand)))return wrap(cand,false)}
    const fb=SZ_GEN.make(rKey);if(fb)return wrap(fb,false);
  }
  const byTopicKey=window.SZ_GEN&&SZ_GEN.BY_TOPIC&&SZ_GEN.BY_TOPIC[t.id];
  const genKey=byTopicKey||t.gen;
  const isParam=!!(genKey&&window.SZ_GEN&&(byTopicKey||(SZ_GEN.IS_PARAMETRIC&&SZ_GEN.IS_PARAMETRIC(genKey,t.id))));
  if(isParam){
    for(let i=0;i<35;i++){
      const cand=SZ_GEN.make(genKey);
      if(!cand)break;
      if(validQuestion(cand)&&!forbid.has(qKey(cand)))return wrap(cand,false);
    }
    for(let i=0;i<15;i++){
      const cand=SZ_GEN.make(genKey);
      if(!cand)break;
      if(validQuestion(cand)&&!avoidSet.has(qKey(cand)))return wrap(cand,false);
    }
    const fb=SZ_GEN.make(genKey);
    if(fb)return wrap(fb,false);
  }
  const pool=staticPoolFor(t);
  if(pool.length){
    const picked=takeFromDeck(s,t,pool,avoidSet);
    if(picked)return wrap(picked,true);
  }
  if(genKey&&window.SZ_GEN){
    for(let i=0;i<30;i++){
      const cand=SZ_GEN.make(genKey);
      if(!cand)break;
      if(validQuestion(cand)&&!forbid.has(qKey(cand)))return wrap(cand,false);
    }
    for(let i=0;i<15;i++){
      const cand=SZ_GEN.make(genKey);
      if(!cand)break;
      if(validQuestion(cand)&&!avoidSet.has(qKey(cand)))return wrap(cand,false);
    }
    const fb=SZ_GEN.make(genKey);
    if(fb)return wrap(fb,false);
  }
  return null;
}

function takeQuestion(s,t,avoid){
  if(!t)return null;
  const h=s&&t.id?ensureQHist(s,t.id):null;
  const lastK=h?h.lastKey:'';
  const lastT=h&&typeof h.lastText==='string'?h.lastText:'';
  const avoidSet=new Set(avoid||[]);
  const byTopicKey=window.SZ_GEN&&SZ_GEN.BY_TOPIC&&SZ_GEN.BY_TOPIC[t.id];
  const genKey=byTopicKey||t.gen;
  const regTB=s&&s.region==='msk-mo'&&window.SZ_TOPIC_BANKS_G4&&SZ_TOPIC_BANKS_G4.regionalMskMo&&SZ_TOPIC_BANKS_G4.regionalMskMo[t.id];
  let q=takeQuestionRaw(s,t,avoid);
  if(!q||!lastK)return q;
  const sameText=x=>!!lastT&&qText(x)===lastT;
  if(qKey(q)!==lastK&&!sameText(q))return q;
  // Защита от повтора подряд: пробуем получить другой вопрос.
  const pool=staticPoolFor(t);
  const isParam=!!(genKey&&window.SZ_GEN&&(byTopicKey||(SZ_GEN.IS_PARAMETRIC&&SZ_GEN.IS_PARAMETRIC(genKey,t.id))));
  for(let i=0;i<80;i++){
    let cand=null;
    if(isParam&&genKey&&window.SZ_GEN)cand=SZ_GEN.make(genKey);
    else if(pool.length>1)cand=pool[Math.floor(Math.random()*pool.length)];
    else if(genKey&&window.SZ_GEN)cand=SZ_GEN.make(genKey);
    if(!cand||!validQuestion(cand))continue;
    if(qKey(cand)===lastK||sameText(cand))continue;
    if(avoidSet.has(qKey(cand))&&i<50)continue;
    if(h&&h.keys.includes(qKey(cand)))continue;
    const out=Object.assign({},cand);
    if(Array.isArray(out.opts))out.opts=GEN_SHUFFLE(out.opts.slice());
    rememberQuestion(s,t,out);
    return Object.assign(out,{topic:t,gen:out.gen||t.gen,fixed:!isParam,opts:(out.opts||[]).slice()});
  }
  // Свежего вопроса с другой формулировкой нет: оставляем исходный, если он сам не повтор прошлого.
  if(qKey(q)!==lastK)return q;
  for(let i=0;i<80;i++){
    let cand=null;
    if(isParam&&genKey&&window.SZ_GEN)cand=SZ_GEN.make(genKey);
    else if(pool.length>1)cand=pool[Math.floor(Math.random()*pool.length)];
    else if(genKey&&window.SZ_GEN)cand=SZ_GEN.make(genKey);
    if(!cand||!validQuestion(cand))continue;
    if(qKey(cand)===lastK)continue;
    if(avoidSet.has(qKey(cand))&&i<50)continue;
    const out=Object.assign({},cand);
    if(Array.isArray(out.opts))out.opts=GEN_SHUFFLE(out.opts.slice());
    rememberQuestion(s,t,out);
    return Object.assign(out,{topic:t,gen:out.gen||t.gen,fixed:!isParam,opts:(out.opts||[]).slice()});
  }
  return q;
}

// ---------- посвящение к боссу класса (Р-3.4, И-8.4) ----------
function riteNeedOf(g){g=+g;const b=classBoss(g);return (b&&b.riteNeed)||(g===3?{stageId:'mage'}:g===4?{stageId:'senior-mage'}:{type:'subjectBoss',grade:g,subject:'math'})}
function riteNeedStage(g){g=+g;const b=classBoss(g);if(b&&b.riteNeedStage!=null)return b.riteNeedStage;const n=riteNeedOf(g);if(n&&n.stageId){const st=(X.STAGES||[]).find(x=>x.id===n.stageId);return st?st.n:(g===3?3:4)}return g===3?3:4}
function riteDone(s,g){const u=(s&&s.unlocks)||{};const r=u.rite&&typeof u.rite==='object'?u.rite:{};return !!r[String(g)]}
function riteReady(s,g){if(!s)return false;const n=riteNeedOf(g);if(n&&n.stageId){const need=(X.STAGES||[]).find(x=>x.id===n.stageId);return !!(need&&stageOf(s).n>=need.n)}if(n&&n.type==='subjectBoss')return subjectBossDefeated(s,n.subject||'math',n.grade||g);const st=stageOf(s);return !!st&&st.n>=riteNeedStage(g)}
function riteHint(s,g){const n=riteNeedOf(g);if(riteReady(s,g))return '';if(n&&n.stageId){const st=(X.STAGES||[]).find(x=>x.id===n.stageId);return 'Для посвящения нужен облик «'+(st?st.name:n.stageId)+'» ('+stageUnlockLabel(st)+').'}if(n&&n.type==='subjectBoss')return 'Для посвящения нужна победа над боссом предмета математики '+(n.grade||g)+' класса.';return 'Для посвящения нужен более высокий облик Люмика.'}
function riteTopicsLeft(s,g){return riteReady(s,g)?0:0}
function applyRite(s,g){if(!s)return s;s.unlocks=s.unlocks&&typeof s.unlocks==='object'?s.unlocks:{};s.unlocks.rite=s.unlocks.rite&&typeof s.unlocks.rite==='object'?s.unlocks.rite:{};s.unlocks.rite[String(g)]=true;if(s.hero){s.hero.titles=Array.isArray(s.hero.titles)?s.hero.titles:[];const t='готов к испытанию класса · '+g;if(!s.hero.titles.includes(t))s.hero.titles.push(t)}try{if(typeof saveStudent==='function')saveStudent(s)}catch(e){}return s}


function mapGraph(s,g,subj){
  subj=subj||'math';g=+g;
  const W=window.SZ_WORLD||{};
  const mp=W.maps&&W.maps[subj+'-'+g];
  const landList=(subj==='math'&&D.lands&&D.lands[g])||(mp&&mp.lands)||[];
  const n=landList.length;
  const nodes=[],edges=[];
  for(let i=0;i<n;i++)nodes.push({id:'land:'+i,kind:'land',name:(landList[i]&&(landList[i].name||landList[i].title))||('Земля '+(i+1))});
  const cb=classBoss(g);
  nodes.push({id:'cboss',kind:'cboss',name:(cb&&cb.name)||'Босс класса'});
  for(let i=0;i<n-1;i++){
    const open=!s||landDone(s,g,i,subj);
    edges.push({from:'land:'+i,to:'land:'+(i+1),kind:'main',gate:{type:'landDone',land:i,open:!!open,label:open?'':'сначала пройди предыдущую землю'}});
  }
  if(n){
    const open=!s||coresDone(s,g);
    edges.push({from:'land:'+(n-1),to:'cboss',kind:'main',gate:{type:'coresDone',open:!!open,label:open?'':'сначала пройди четыре основных предмета'}});
  }
  const minis=subj==='math'?mathMinis(g):((mp&&mp.minis)||[]).map(m=>Object.assign({grade:g,subject:subj,key:m.key||m.id},m));
  minis.forEach(m=>{
    const key=m.key||m.id;if(!key)return;
    const last=(m.lands&&m.lands.length)?m.lands[m.lands.length-1]:0;
    const id='mini:'+key;
    nodes.push({id,kind:'mini',name:m.name||key});
    const st=s?miniState(s,m):{open:false};
    edges.push({from:'land:'+last,to:id,kind:'side',gate:{type:'miniOpen',open:!!(st&&st.open),label:(st&&st.open)?'':'сначала пройди земли раздела'}});
    edges.push({from:id,to:'land:'+last,kind:'side',gate:null});
  });
  const sb=subjectBoss(subj,g);
  if(sb&&n){
    nodes.push({id:'sboss',kind:'sboss',name:sb.name||'Босс предмета'});
    const all=!s||[...Array(n).keys()].every(i=>!landTopics(g,i,subj).some(t=>!t.bonus)||landDone(s,g,i,subj));
    edges.push({from:'land:'+(n-1),to:'sboss',kind:'side',gate:{type:'allLands',open:!!all,label:all?'':'сначала пройди все земли предмета'}});
    edges.push({from:'sboss',to:'cboss',kind:'side',gate:null});
  }
  if(subj==='math'&&n){
    nodes.push({id:'tower',kind:'tower',name:'Башня Мудрецов'});
    const anchor=Math.min(n-1,8);
    const open=!s||gradeDone(s,g);
    edges.push({from:'land:'+anchor,to:'tower',kind:'side',gate:{type:'gradeDone',open:!!open,label:open?'':'сначала пройди обязательные темы математики'}});
    edges.push({from:'tower',to:'land:'+anchor,kind:'side',gate:null});
  }
  return {nodes,edges,start:'land:0',end:'cboss',grade:g,subject:subj};
}
function mapGraphAudit(graph,mode){
  const nodes=graph.nodes||[],edges=graph.edges||[],start=graph.start,end=graph.end;
  const ids=new Set(nodes.map(n=>n.id));
  const inc={},outc={};
  ids.forEach(id=>{inc[id]=0;outc[id]=0});
  edges.forEach(e=>{if(ids.has(e.from))outc[e.from]++;if(ids.has(e.to))inc[e.to]++});
  const isolated=nodes.filter(n=>inc[n.id]+outc[n.id]===0).map(n=>n.id);
  const noIn=nodes.filter(n=>n.id!==start&&inc[n.id]===0).map(n=>n.id);
  const noOut=nodes.filter(n=>n.id!==end&&outc[n.id]===0).map(n=>n.id);
  const adj=(pred)=>{
    const m={};ids.forEach(id=>m[id]=[]);
    edges.forEach(e=>{if(pred(e)&&ids.has(e.from)&&ids.has(e.to))m[e.from].push(e.to)});
    return m;
  };
  const reach=(from,pred)=>{
    const m=adj(pred),seen=new Set(),q=[from];
    while(q.length){const x=q.pop();if(seen.has(x))continue;seen.add(x);(m[x]||[]).forEach(y=>q.push(y))}
    return seen;
  };
  const top=reach(start,()=>true);
  const open=reach(start,e=>!e.gate||e.gate.open);
  const allOpen=reach(start,()=>true);
  const missingTop=nodes.filter(n=>!top.has(n.id)).map(n=>n.id);
  const missingAll=nodes.filter(n=>!allOpen.has(n.id)).map(n=>n.id);
  const mainToEnd=reach(start,e=>e.kind==='main').has(end);
  return {
    ok:!isolated.length&&!noIn.length&&!noOut.length&&!missingTop.length&&mainToEnd,
    isolated,noIn,noOut,missingTop,missingAll,mainToEnd,
    nNodes:nodes.length,nEdges:edges.length,
    startReachedEnd:top.has(end),
    openReachedEnd:open.has(end)
  };
}


function markFought(s,id){if(!s||!id)return;s.fought=s.fought&&typeof s.fought==='object'?s.fought:{};if(!s.fought[id]){s.fought[id]=Date.now();saveStudent(s)}}
function hasFought(s,id){return !!(s&&s.fought&&s.fought[id])}
function ratingScore(s){if(!s)return 0;const xp=(s.hero&&s.hero.xp)||0;return (passedCount(s)||0)*10+xp}
function ratingNickOf(s){return (s&&s.ratingNick&&String(s.ratingNick).trim())||''}
function setRatingNick(s,nick){
  nick=String(nick||'').trim();
  const why=(window.SZ_AUTH&&SZ_AUTH.nickReason&&SZ_AUTH.nickReason(nick))||(!nick?'Укажи ник':(nick.length<2||nick.length>20)?'Ник от 2 до 20 знаков':'');
  if(why)return {ok:false,msg:why};
  if(s.name&&nick.toLowerCase()===String(s.name).toLowerCase())return {ok:false,msg:'Ник для рейтинга не должен совпадать с именем ученика'};
  s.ratingNick=nick;s.ratingWithdrawn=false;
  if(!s.publicKey)s.publicKey=uid('rk');
  saveStudent(s);
  try{if(window.SZ_CLOUD&&SZ_CLOUD.pushRating)SZ_CLOUD.pushRating(s)}catch(e){}
  return {ok:true};
}
function withdrawRating(s){if(!s)return {ok:false};s.ratingWithdrawn=true;saveStudent(s);try{if(window.SZ_CLOUD&&SZ_CLOUD.withdraw)SZ_CLOUD.withdraw(s)}catch(e){}return {ok:true}}
function journalConsentOf(){const a=app();return !!(a&&a.settings&&a.settings.journalConsent)}
function setJournalConsent(on){const a=app();a.settings=a.settings&&typeof a.settings==='object'?a.settings:{};a.settings.journalConsent=!!on;saveApp(a);return a.settings.journalConsent}
function localRatingRows(){
  return students().map(x=>loadStudent(x.id)).filter(s=>s&&ratingNickOf(s)&&!s.ratingWithdrawn).map(s=>({nick:ratingNickOf(s),grade:s.grade,score:ratingScore(s),updated_at:s.createdAt,public_key:s.publicKey||s.id})).sort((a,b)=>b.score-a.score);
}

window.SZ={lastSubjOf,setLastSubj,setRegion,playMapHref,subjectName,subjectHeroInfo,answersMatch,gradeOpen,gradeLockHint,D,K,LS,init,game:()=>G,hero,heroStage,monsterFor,guardFor,itemStats,xpNeed,topicsOf,reqTopicsOf,topic,topicReady,readyTopicsOf,landTopics,srcList,riteNeedStage,riteDone,riteReady,riteTopicsLeft,applyRite,qKey,shelfOf,neighborTopicIds,takeQuestion,rememberQuestion,forbiddenKeys,lessonSpec,lessonDone,canEnterBattle,landName,lessonBack,synthOpen,openSynth,subjectDone,subjectOpen,subjectHero,subjectOpenHint,subjectStarted,migrateSubjectChain,firstMiniDefeated,firstMiniOf,stageUnlockLabel,earnedLookIds,visibleStages,migrateLooks,riteHint,riteNeedOf,shopPrice,companionLook,grantStone,coreSubjects,coresDone,coresProgress,classBoss,classBossPool,subjectBoss,miniDefeated,app,saveApp,students,wishes,requests,newStudent,loadStudent,saveStudent,deleteStudent,normalize,
 isPassed,passedCount,bonusPassed,stageOf,levelOf,stats,skillMods,landDone,gradeDone,landsDoneCount,spellsOf,spellNames,circle2Done,mapGraph,mapGraphAudit,circle2Ready,upgradeCircle2,grantTrophy,mathLandMons,mathMinis,monInfo,companionSubject,companionShown,reserved,available,topicAvailable,nextTopic,landProgress,nextStep,healLessonPass,hasIllustratedMap,mapHref,bossState,miniState,miniFor,
 stonesOf,stonesUsed,wornAbilities,activeAbilities,toggleAbility,addSparks,heroSpeed,statusProtected,statusProtectName,STATUS_GUARD,SPEED_SLOW_RESIST,nodeState,buyRank,
 finishLesson,finishTest,finishBoss,startBoss,finishMini,markManual,markRecitation,requestWish,proposeWish,editRequest,pendingOf,decide,addCrystals,buy,canBuyEquip,buyEquip,equip,
 sha256,setPin,checkPin,exportAll,importAll,importStudent,checkStudent,validStudent,makeCode,readCode,report,shareUrl,telegramNick,finishOlymp,olympWeekKey,towerState,olympHalls,olympHallOf,hallOpen,hallHint,olympPacksOf,olympFailToday,canStartOlymp,towerLessonOf,towerLessonsOf,towerLessonDone,finishTowerLesson,heroOpen,meetHero,setParty,storyPending,storyFlush,applyStory,offerStory,storySeen,markStorySeen,openLandStory,storyReadyIds,craft,canCraft,matCount,isShopItem,missChance,battleTime,answersEqual,isNumericAnswer,inputShare,markInput,accOf,uid,today,combatKind,combatCfg,hitsToKill,combatThreat,combatRefHp,playerUnit,enemyDamage,elemMultFor,elemTableId,healAmount,canEquip,itemHeroOk,equip,itemName,gearOf,gearHeroes,partyHeroes,heroCanWear,itemHeroes,heroIdOf,heroNameOf,heroWeaponElem,unequip,migrateHeroGear,itemById,markFought,hasFought,ratingScore,ratingNickOf,setRatingNick,withdrawRating,journalConsentOf,setJournalConsent,localRatingRows};
})();
