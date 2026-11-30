/* Модель данных, хранение в localStorage, награды, экспорт и импорт */
(function(){
const D=window.SZ_DATA;
const K={app:'sz:app',students:'sz:students',stu:id=>'sz:student:'+id,req:'sz:requests',wishes:'sz:wishes'};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const now=()=>Date.now();
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dstr(new Date());
const uid=p=>p+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3);

// ---------- игровые данные: data/*.json (заменяемые модули) ----------
let G=null;const X={};
function init(game){G=game;const H=G.heroes,M=G.monsters,I=G.items,P=G.progression;
 X.HEROES=H.heroes;X.COMPANIONS=H.companions||[];X.CRESTS=H.crests;X.MON=M.monsters;X.LAND_MON=M.landGuards;X.BOSS=M.bosses;X.MINI=M.minibosses;X.FAST=M.fastBoss;
 X.ITEMS=I.equipment;X.SHOP=I.shop;X.SLOTS=I.slots;X.ABIL=I.abilities;X.STAGES=P.stages;X.P=P;
 X.SPELLS=P.spells.byGrade;X.BASE_SPELL=P.spells.base;X.ULTIMATE=P.battle.ultimate.name;X.TREE=P.skillTree;
 X.RULES={passShare:P.crystals.passShare,testQ:P.test.questions,repeatXP:P.xp.repeatShare,testNeed:Math.ceil(P.crystals.passShare*P.test.questions-1e-9)};
 Object.assign(window.SZ,X)}
const hero=s=>X.HEROES.find(h=>h.id===s.character)||X.HEROES[0];
function heroStage(s,n){const h=hero(s);return h.stages.find(x=>x.n===n)||h.stages[h.stages.length-1]}
function monsterFor(g,land,rnd){const R=G.monsters.rareGuest&&G.monsters.rareGuest[g];let id=X.LAND_MON[g][land];if(rnd&&R&&Math.random()<R.chance)id=R.id;const m=X.MON[id];return Object.assign({id},m,{hp:m.hp[g]||m.hp[3]||m.hp[4]})}
// ---------- темы ----------
const topicsOf=g=>D.topics.filter(t=>t.grade===g);
const reqTopicsOf=g=>topicsOf(g).filter(t=>!t.bonus);
const topic=id=>D.topics.find(t=>t.id===id);
const landTopics=(g,l)=>topicsOf(g).filter(t=>t.land===l);
const srcList=t=>t.sources.map(k=>D.sources[k]).filter(Boolean);

// ---------- приложение ----------
const app=()=>LS.get(K.app,{version:1,parentPinHash:null,pinSalt:null,activeStudentId:null,settings:{sound:true,freeOrder:false}});
const saveApp=a=>LS.set(K.app,a);
const students=()=>LS.get(K.students,[]);
const wishes=()=>LS.get(K.wishes,null)||(LS.set(K.wishes,G.items.wishesDefault),G.items.wishesDefault);
const requests=()=>LS.get(K.req,[]);
function newStudent({name,crest,character,grade}){
 const id=uid('s');
 const s={version:2,id,name,crest,character:X.HEROES[0].id,grade,createdAt:new Date().toISOString(),
  hero:{xp:0,aura:{},titles:[]},topics:{},boss:{},mini:{},crystals:{balance:0,history:[]},
  inventory:JSON.parse(JSON.stringify(G.items.starter)),skills:{points:0,ranks:{}},abilities:{sparks:{},learned:[],active:[]},
  spells:{selected:'spark'},streak:{days:0,lastDay:null},stats:{tests:0,perfect:0,threeStars:0},log:[]};
 const list=students();list.push({id,name,crest,createdAt:s.createdAt});LS.set(K.students,list);
 saveStudent(s);return s;
}
// приводит старые и импортированные сохранения к текущей схеме
function normalize(s){if(!s)return s;
 if(!X.HEROES.find(h=>h.id===s.character))s.character=X.HEROES[0].id;
 if(!s.crystals||typeof s.crystals!=='object')s.crystals={balance:0,earned:0,history:[]};if(!Number.isFinite(s.crystals.balance)||s.crystals.balance<0)s.crystals.balance=0;if(!Array.isArray(s.crystals.history))s.crystals.history=[];
 s.mini=s.mini||{};s.boss=s.boss||{};s.stats=s.stats||{tests:0,perfect:0,threeStars:0};s.log=Array.isArray(s.log)?s.log:[];
 s.hero.aura=s.hero.aura||{};s.hero.titles=Array.isArray(s.hero.titles)?s.hero.titles:[];
 const sk=s.skills||{};s.skills={points:Number.isFinite(sk.points)?sk.points:0,ranks:sk.ranks&&typeof sk.ranks==='object'?sk.ranks:{}};
 const ab=s.abilities||{};s.abilities={sparks:ab.sparks||{},learned:Array.isArray(ab.learned)?ab.learned:[],active:Array.isArray(ab.active)?ab.active:[]};
 const inv=s.inventory;const ids=new Set(X.ITEMS.map(i=>i.id));inv.owned=(inv.owned||[]).filter(i=>ids.has(i));
 for(const st of G.items.starter.owned)if(!inv.owned.includes(st))inv.owned.push(st);
 const eq={};for(const k in (inv.equipped||{})){const it=X.ITEMS.find(i=>i.id===inv.equipped[k]);if(it&&it.slot===k&&inv.owned.includes(it.id))eq[k]=it.id}
 if(!eq.weapon)eq.weapon=G.items.starter.equipped.weapon;inv.equipped=eq;
 const bag={};for(const x of X.SHOP)bag[x.id]=Math.max(0,Math.floor(+((inv.bag||{})[x.id])||0));inv.bag=bag;
 return s}
const loadStudent=id=>normalize(LS.get(K.stu(id),null));
function saveStudent(s){LS.set(K.stu(s.id),s);const l=students();const i=l.findIndex(x=>x.id===s.id);if(i>=0){l[i]={id:s.id,name:s.name,crest:s.crest,createdAt:s.createdAt};LS.set(K.students,l)}}
function deleteStudent(id){LS.del(K.stu(id));LS.set(K.students,students().filter(x=>x.id!==id));LS.set(K.req,requests().filter(r=>r.studentId!==id));const a=app();if(a.activeStudentId===id){a.activeStudentId=null;saveApp(a)}}

// ---------- расчёты героя ----------
const isPassed=(s,id)=>!!(s.topics[id]&&s.topics[id].passed);
// обязательные темы (бонусные сверх ФОП не считаются)
const passedCount=(s,g)=>D.topics.filter(t=>(!g||t.grade===g)&&!t.bonus&&isPassed(s,t.id)).length;
const bonusPassed=(s,g)=>D.topics.filter(t=>(!g||t.grade===g)&&t.bonus&&isPassed(s,t.id)).length;
function stageOf(s){const n=passedCount(s);let st=X.STAGES[0];for(const x of X.STAGES)if(n>=x.needTopics)st=x;return st}
const xpNeed=L=>X.P.level.xpBase+X.P.level.xpPerLevel*L;
function levelOf(s){let L=1,x=s.hero.xp;while(x>=xpNeed(L)){x-=xpNeed(L);L++}return{level:L,into:x,need:xpNeed(L)}}
function itemStats(s){const r={power:0,mp:0,hp:0,time:0};for(const id of Object.values(s.inventory.equipped)){const it=X.ITEMS.find(i=>i.id===id);if(it)for(const k in it.stats)r[k]=(r[k]||0)+it.stats[k]}return r}
// эффекты дерева профессий
function skillMods(s){const r={};if(!X.TREE||!X.TREE.enabled)return r;for(const n of X.TREE.nodes){const k=(s.skills.ranks||{})[n.id]||0;for(let i=0;i<k&&i<n.ranks.length;i++){const e=n.ranks[i].effect;for(const t in e)r[t]=(r[t]||0)+e[t]}}return r}
function stats(s){const L=levelOf(s).level,b=itemStats(s),B=X.P.baseStats,m=skillMods(s);return{level:L,hp:B.hp+B.hpPerLevel*L+b.hp+(m.hpBonus||0),mp:B.mp+B.mpPerLevel*L+b.mp+(m.mpBonus||0),power:B.power+B.powerPerLevel*L+b.power,time:Math.min(G.items.timeCap||15,b.time)}}
const landDone=(s,g,l)=>landTopics(g,l).filter(t=>!t.bonus).every(t=>isPassed(s,t.id));
const gradeDone=(s,g)=>reqTopicsOf(g).every(t=>isPassed(s,t.id));
const landsDoneCount=s=>[3,4].reduce((a,g)=>a+D.lands[g].filter((_,i)=>landDone(s,g,i)).length,0);
function spellsOf(s,g){const SP=X.P.spells;const m=skillMods(s);const down=m.mpCostDown||0;const r=[Object.assign({land:-1,grade:g,open:true},SP.base,{mp:Math.max(1,SP.base.mp-down)})];X.SPELLS[g].forEach((n,i)=>r.push({id:`g${g}l${i}`,name:n,land:i,grade:g,mp:Math.max(1,SP.landMpBase+Math.floor(i/SP.landMpStep)-down),mult:SP.landMult,open:landDone(s,g,i),effect:(SP.effects[n]||{}).type||null}));return r}
const reserved=s=>requests().filter(r=>r.studentId===s.id&&r.status==='pending').reduce((a,r)=>a+r.price,0);
const available=s=>Math.max(0,s.crystals.balance-reserved(s));
function topicAvailable(s,t){if(app().settings.freeOrder)return true;const list=topicsOf(t.grade);const i=list.findIndex(x=>x.id===t.id);for(let j=0;j<i;j++){const p=list[j];if(p.gen&&!p.bonus&&!isPassed(s,p.id))return false}return true}
function nextTopic(s,g){const c=topicsOf(g).filter(t=>!isPassed(s,t.id)&&t.gen&&topicAvailable(s,t));return c.find(t=>!t.bonus)||c[0]||null}
function bossState(s,g){const b=s.boss[g]||{};const open=gradeDone(s,g);const wait=b.lastLoss?Math.max(0,b.lastLoss+X.BOSS[g].retryHours*3600000-now()):0;const fast=s.streak.days>=X.FAST.streakDays;return{open,defeated:!!b.defeated,wait,attempts:b.attempts||0,fast}}
function miniState(s,mb){const open=mb.lands.every(l=>landDone(s,mb.grade,l));return{open,defeated:!!(s.mini[mb.key]&&s.mini[mb.key].defeated)}}
const miniFor=key=>[3,4].flatMap(g=>X.MINI[g]).find(m=>m.key===key);
// камни силы и способности
const stonesOf=s=>G.items.powerStones.start+Math.floor(levelOf(s).level/G.items.powerStones.everyLevels);
const stonesUsed=s=>s.abilities.active.reduce((a,id)=>a+((X.ABIL[id]||{}).stones||0),0);
function wornAbilities(s){return Object.values(s.inventory.equipped).map(id=>(X.ITEMS.find(i=>i.id===id)||{}).ability).filter(Boolean)}
function activeAbilities(s){return new Set([...wornAbilities(s),...s.abilities.active.filter(a=>s.abilities.learned.includes(a))])}
function toggleAbility(s,id){const A=s.abilities;if(!A.learned.includes(id))return 'Способность ещё не выучена';const i=A.active.indexOf(id);if(i>=0){A.active.splice(i,1)}else{if(stonesUsed(s)+X.ABIL[id].stones>stonesOf(s))return 'Не хватает камней силы';A.active.push(id)}saveStudent(s);return null}
// искры: 1 за верный ответ (2 за суперкрит) каждой способности надетых предметов
function addSparks(s,n){const out=[];for(const id of wornAbilities(s)){const a=X.ABIL[id];if(!a||s.abilities.learned.includes(id))continue;s.abilities.sparks[id]=(s.abilities.sparks[id]||0)+n;if(s.abilities.sparks[id]>=a.sparks){s.abilities.learned.push(id);out.push(id)}}return out}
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
function addCrystals(s,n,reason){n=Math.round(+n||0);if(!Number.isFinite(s.crystals.balance)||s.crystals.balance<0)s.crystals.balance=0;if(n<0&&s.crystals.balance+n<0)return false;s.crystals.balance+=n;s.crystals.history.push({at:new Date().toISOString(),delta:n,reason});if(s.crystals.history.length>200)s.crystals.history=s.crystals.history.slice(-200);return true}
function addSP(s,n,why,ev){if(!n)return;s.skills.points+=n;ev.push({type:'sp',n,why})}
function grantItem(s,id,ev){if(s.inventory.owned.includes(id))return;const it=X.ITEMS.find(i=>i.id===id);if(!it)return;s.inventory.owned.push(id);if(!s.inventory.equipped[it.slot])s.inventory.equipped[it.slot]=id;ev.push({type:'item',item:it})}
function log(s,e){s.log.push(Object.assign({at:new Date().toISOString()},e));if(s.log.length>300)s.log=s.log.slice(-300)}
// урок: опыт за первое прохождение; повтор даёт 10%, но не чаще раза в день на тему (без фарма перелистыванием)
function finishLesson(s,t){const ev=[];const rec=s.topics[t.id]||(s.topics[t.id]={});const first=!rec.lesson;const XL=X.P.xp.lesson;let xp=0;
 if(first)xp=XL;else if(rec.lessonDay!==today())xp=Math.max(1,Math.round(XL*X.P.xp.repeatShare));
 rec.lesson=true;rec.lessonDay=today();s.hero.xp+=xp;touchStreak(s,ev);log(s,{type:'lesson',topic:t.id});saveStudent(s);return{xp,ev}}
function landBonus(s,t,wasLand,ev){if(!wasLand&&landDone(s,t.grade,t.land)){addSP(s,X.P.skillPoints.landComplete,'земля пройдена',ev);return true}return false}
function finishTest(s,t,correct,total,seconds,extra){extra=extra||{};
 const ev=[];const before={level:levelOf(s).level,stage:stageOf(s).n};
 const P=X.P,share=correct/total,passed=correct>=Math.ceil(P.crystals.passShare*total-1e-9);const rec=s.topics[t.id]||(s.topics[t.id]={});const repeat=!!rec.passed;
 const stars=share>=P.test.stars['3']?3:share>=P.test.stars['2']?2:share>=P.test.stars['1']?1:0;
 let xp=P.xp.testBase+Math.round(P.xp.testShare*share)+(stars===3?P.xp.threeStars:0)+(extra.critXP||0);if(repeat)xp=Math.max(1,Math.round(xp*P.xp.repeatShare));if(extra.hinted)xp=Math.max(1,Math.round(xp*0.5));
 let cr=0;const C=P.crystals;if(passed){cr=repeat?C.onRepeat:C.min+Math.round((C.max-C.min)*(share-C.passShare)/(1-C.passShare));}
 const firstThree=stars===3&&(rec.stars||0)<3;
 rec.attempts=(rec.attempts||0)+1;rec.best=Math.max(rec.best||0,share);rec.stars=Math.max(rec.stars||0,stars);
 s.stats.tests++;if(stars===3){s.stats.threeStars++}if(share===1&&seconds<120)s.stats.fastPerfect=true;
 let landXP=0,newSpell=null;
 const wasLand=landDone(s,t.grade,t.land);
 if(passed&&!repeat){rec.passed=true;rec.passedAt=today();addSP(s,P.skillPoints.firstPass,'новая тема',ev)}
 if(firstThree)addSP(s,P.skillPoints.firstThreeStars,'первые три звезды',ev);
 if(landBonus(s,t,wasLand,ev)){landXP=P.xp.landComplete;newSpell=X.SPELLS[t.grade][t.land]}
 s.hero.xp+=xp+landXP;if(cr)addCrystals(s,cr,'test:'+t.id);
 touchStreak(s,ev);
 log(s,{type:'test',topic:t.id,correct,total,seconds,passed});
 saveStudent(s);
 const after={level:levelOf(s).level,stage:stageOf(s).n};
 return{passed,share,stars,xp,landXP,crystals:cr,repeat,newSpell,ev,levelUp:after.level>before.level,stageUp:after.stage>before.stage,level:after.level,hinted:!!extra.hinted};
}
function markManual(s,t,on){const rec=s.topics[t.id]||(s.topics[t.id]={});const ev=[];const was=landDone(s,t.grade,t.land);
 if(on&&!rec.passed){rec.passed=true;rec.manual=true;rec.passedAt=today();s.hero.xp+=X.P.xp.manualTopic;if(landBonus(s,t,was,ev))s.hero.xp+=X.P.xp.landComplete}
 else if(!on&&rec.manual){rec.passed=false;rec.manual=false}
 saveStudent(s)}
// бой с боссом: попытка записывается в начале боя, уход с боя засчитывается как поражение
function startBoss(s,g,fast){const b=s.boss[g]||(s.boss[g]={});b.attempts=(b.attempts||0)+1;b.inFight={at:now(),fast:!!fast};b.lastLoss=now();saveStudent(s)}
function finishBoss(s,g,won,correct,fast){const b=s.boss[g]||(s.boss[g]={});delete b.inFight;const ev=[];let xp=0,cr=0;
 if(won){const first=!b.defeated;b.defeated=true;b.defeatedAt=today();b.lastLoss=null;if(first){xp=X.P.xp.boss;cr=X.P.crystals.boss;s.hero.aura[g]=true;if(!s.hero.titles.includes(X.BOSS[g].title))s.hero.titles.push(X.BOSS[g].title);addSP(s,X.P.skillPoints.boss,'победа над боссом',ev);if(X.BOSS[g].trophy)grantItem(s,X.BOSS[g].trophy,ev)}else xp=Math.round(X.P.xp.boss*X.P.xp.repeatShare);
  if(fast&&!s.hero.titles.includes(X.FAST.title)){s.hero.titles.push(X.FAST.title);ev.push({type:'title',title:X.FAST.title})}}
 else{b.lastLoss=now();xp=Math.round(correct*X.P.xp.bossLossPerCorrect)}
 s.hero.xp+=xp;if(cr)addCrystals(s,cr,'boss:'+g);touchStreak(s,ev);log(s,{type:'boss',grade:g,won,correct,fast:!!fast});saveStudent(s);return{xp,crystals:cr,ev}}
function finishMini(s,mb,won,correct){const r=s.mini[mb.key]||(s.mini[mb.key]={});r.attempts=(r.attempts||0)+1;const ev=[];let xp=0,cr=0;
 if(won){if(!r.defeated){r.defeated=true;r.at=today();xp=mb.reward.xp;cr=mb.reward.crystals;addSP(s,mb.reward.skillPoints,'мини-босс',ev)}else xp=Math.round(mb.reward.xp*X.P.xp.repeatShare)}
 else xp=correct;
 s.hero.xp+=xp;if(cr)addCrystals(s,cr,'mini:'+mb.key);touchStreak(s,ev);log(s,{type:'mini',key:mb.key,won,correct});saveStudent(s);return{xp,crystals:cr,ev}}

// ---------- желания и покупки (общий счёт кристаллов) ----------
function requestWish(s,w){if(available(s)<w.price)return false;const r=requests();r.push({id:uid('r'),studentId:s.id,wishId:w.id,title:w.title,icon:w.icon,price:w.price,status:'pending',createdAt:new Date().toISOString(),decidedAt:null});LS.set(K.req,r);return true}
// возвращает null при успехе или понятное сообщение; при нехватке кристаллов запрос остаётся в ожидании
function decide(reqId,ok){const r=requests();const q=r.find(x=>x.id===reqId);if(!q||q.status!=='pending')return 'Запрос уже обработан';
 if(ok){const s=loadStudent(q.studentId);if(!s)return 'Ученик этого запроса не найден на устройстве. Запрос остаётся в ожидании.';
  if(s.crystals.balance<q.price||!addCrystals(s,-q.price,'wish:'+q.title))return `Не хватает кристаллов: у ученика ${s.name} ${s.crystals.balance}, желание «${q.title}» стоит ${q.price}. Запрос остаётся в ожидании.`;
  saveStudent(s)}
 q.status=ok?'approved':'declined';q.decidedAt=new Date().toISOString();LS.set(K.req,r);return null}
function buy(s,itemId){const it=X.SHOP.find(i=>i.id===itemId);if(!it||available(s)<it.price||!addCrystals(s,-it.price,'shop:'+it.id))return false;s.inventory.bag[it.id]=(s.inventory.bag[it.id]||0)+1;saveStudent(s);return true}
function canBuyEquip(s,it){if(!it||it.price==null||it.trophy)return 'Этот предмет не продаётся';if(s.inventory.owned.includes(it.id))return 'Уже есть';if(it.needLands&&landsDoneCount(s)<it.needLands)return `Откроется после ${it.needLands}-й пройденной земли`;if(available(s)<it.price)return 'Не хватает кристаллов';return null}
function buyEquip(s,id){const it=X.ITEMS.find(i=>i.id===id);const e=canBuyEquip(s,it);if(e)return e;if(!addCrystals(s,-it.price,'equip:'+id))return 'Не хватает кристаллов';s.inventory.owned.push(id);saveStudent(s);return null}
function equip(s,id){const it=X.ITEMS.find(i=>i.id===id);if(!it||!s.inventory.owned.includes(id))return;s.inventory.equipped[it.slot]=id;saveStudent(s)}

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
 if(s.grade!==3&&s.grade!==4)return 'класс должен быть 3 или 4';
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
  for(const g in s.boss){const b=s.boss[g];if(g!=='3'&&g!=='4')return 'неверный класс босса';if(!isObj(b))return 'неверные данные босса';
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
 const old=loadStudent(s.id);if(old&&old.boss)for(const g of ['3','4']){const a=old.boss[g],b=s.boss[g]||(s.boss[g]={});if(a&&!b.defeated){const t=Math.max(a.lastLoss||0,(a.inFight&&a.inFight.at)||0,b.lastLoss||0);if(t)b.lastLoss=t}}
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
function report(s){const g=s.grade,tot=reqTopicsOf(g).length,p=passedCount(s,g),bp=bonusPassed(s,g),st=stageOf(s),L=levelOf(s).level;const hn=hero(s).name;
 const last=[...s.log].reverse().find(e=>e.type==='test');let lt='';if(last){const t=topic(last.topic);lt=`\nПоследнее испытание: «${t?t.topic:last.topic}», ${last.correct} из ${last.total}`}
 return `🏆 ${s.name} · Школа знаний\nМатематика, ${g} класс: пройдено ${p} из ${tot} обязательных тем (${Math.round(100*p/tot)}%)${bp?`, бонусных: ${bp}`:''}\n${hn}: ${st.name}, уровень ${L}\n💎 Кристаллов: ${s.crystals.balance}\n🔥 Дней подряд: ${s.streak.days}${lt}`}
function shareUrl(s){const url=/^https?:/.test(location.protocol)?location.href.split('#')[0]:'';return 'https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(report(s))}

window.SZ={D,K,LS,init,game:()=>G,hero,heroStage,monsterFor,itemStats,xpNeed,topicsOf,reqTopicsOf,topic,landTopics,srcList,app,saveApp,students,wishes,requests,newStudent,loadStudent,saveStudent,deleteStudent,normalize,
 isPassed,passedCount,bonusPassed,stageOf,levelOf,stats,skillMods,landDone,gradeDone,landsDoneCount,spellsOf,reserved,available,topicAvailable,nextTopic,bossState,miniState,miniFor,
 stonesOf,stonesUsed,wornAbilities,activeAbilities,toggleAbility,addSparks,nodeState,buyRank,
 finishLesson,finishTest,finishBoss,startBoss,finishMini,markManual,requestWish,decide,buy,canBuyEquip,buyEquip,equip,
 sha256,setPin,checkPin,exportAll,importAll,importStudent,checkStudent,validStudent,makeCode,readCode,report,shareUrl,uid,today};
})();
