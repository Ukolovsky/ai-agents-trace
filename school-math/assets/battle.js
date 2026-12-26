/* Движок боя: испытание темы, мини-босс и босс класса.
   Главное правило: победа по HP. Сначала выбор приёма, затем задание этого типа (закрепляется на ход).
   После ответа игрока, если враг ещё жив, он бьёт каждый ход. Ошибка не даёт урона игрока и усиливает удар врага.
   Пол «оставить 1 HP до конца серии» снят: смерть при HP<=0, в том числе от транса и двойной атаки.
   Зелье лечения тратит ход вместо атаки, затем бьёт враг. На боссе без зелий обычная комплектация не выдерживает бой.
   Расширение без переписывания: SZB.on(hook, fn). Хуки: damage(ctx) меняет ctx.dmg; crit(ctx) решает ctx.tier;
   heroHit(ctx) меняет ctx.hit; ultimateReady(ctx) меняет ctx.ready; battleStart(B) и battleEnd(B,result). */
(function(){
const S=window.SZ,GEN=window.SZ_GEN,UI=window.SZUI,{esc,$,$$}=UI;
const hooks={damage:[],crit:[],heroHit:[],ultimateReady:[],battleStart:[],battleEnd:[]};
const SZB=window.SZB={hooks,on(n,f){(hooks[n]||(hooks[n]=[])).push(f)},run(n,...a){for(const f of hooks[n]||[])f(...a)}};
const P=()=>S.game().progression;
// крит за серию: 3 подряд ×1.5, 5 подряд ×2 (Суперкрит); «Таблица в голове» снижает порог на 1 в землях умножения
SZB.on('crit',ctx=>{const tiers=P().battle.crit.tiers;const B=ctx.B;const low=B.abil.has('tableMind')&&B.land>=0&&(P().multiplicationLands[B.grade]||[]).includes(B.land)?1:0;
 for(const t of tiers){if(ctx.streak>=t.streak-low){ctx.tier=t;break}}if(ctx.forceSuper)ctx.tier=tiers[0]});
SZB.on('damage',ctx=>{const m=ctx.skill;if(ctx.tier){const sup=ctx.tier===P().battle.crit.tiers[0];ctx.dmg*=ctx.tier.mult+(sup?(m.superCritMult||0):(m.critMult||0))}
 if(ctx.B.tranceLeft>0){const hid=fightHeroOf(ctx.B);if(hid==='aglaya'){/* у Беатрикс транса нет */}else if(hid==='bronek'&&ctx.action&&ctx.action.type==='attack')ctx.dmg*=3;else ctx.dmg*=(P().battle.trance&&P().battle.trance.mult)||2}});
SZB.on('ultimateReady',ctx=>{const u=P().battle.ultimate;ctx.ready=(ctx.B.kind==='boss'||ctx.B.kind==='class')&&ctx.B.charge>=u.charge&&(!u.needAllLands||S.gradeDone(ctx.B.s,ctx.B.grade))&&(!S.riteDone||S.riteDone(ctx.B.s,ctx.B.grade))});
SZB.skillMods=s=>S.skillMods(s);

let B=null,timers=[];
// Б-26: герой, который сейчас ходит. У босса класса это выбранный герой отряда, иначе герой предмета.
function fightHeroOf(b){if(!b)return 'lumik';if(b.kind==='class'||b.kind==='fast')return b.actor||'lumik';return (b.hi&&b.hi.id)||'lumik'}
function fightHero(){return fightHeroOf(B)}
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
UI.stopBattle=()=>{timers.forEach(clearTimeout);timers=[];if(B&&B.tick)clearInterval(B.tick);B=null};
const mk=(t,avoid)=>{
  if(t&&t.fixedQ){const f=t.fixedQ;const nb=!!(t.noBattle||f.noBattle);return Object.assign({q:f.q,a:f.a,opts:f.opts&&GEN.shuffle(f.opts.slice()),why:f.why||'',input:!!f.input,gen:'_bank',bank:t.bank||'tower',noBattle:nb}, {topic:t,fixed:true})}
  const s=UI.cur&&UI.cur();const it=(S.takeQuestion&&S.takeQuestion(s,t,avoid))||(t&&t.gen&&GEN.make(t.gen));return it?Object.assign(it,{topic:t,gen:it.gen||t.gen,noBattle:!!(it.noBattle||t&&t.noBattle)}):Object.assign(GEN.make(t.gen),{topic:t,gen:t.gen})};
const qTextOf=it=>{const f=it&&(it.fixedQ||it);return String((f&&(f.q||f.text))||(it&&(it.q||it.text))||'')};
const isNoBattle=it=>!!(it&&(it.noBattle||(it.fixedQ&&it.fixedQ.noBattle)));
// Страховка: отсылка к рассказу/разделу/тексту урока, которого нет на экране боя.
// Намеренно уже, чем аудит: «пейзаж в рассказе это» и «если в тексте нет чуда» в бой остаются (самодостаточный термин).
const STORY_CTX_RE=/по этому рассказу|по этому тексту|по этому разделу|по этому уроку|в этом рассказе|в этом тексте|в этом разделе|в этом уроке|из этого рассказа|из этого текста|этого рассказа|этот рассказ|рассказ сообщает|рассказ годится|рассказ даёт|по смыслу рассказа|по смыслу раздела|по идее этого рассказа|по рассказу[,.?!:;]|по рассказу о |по тексту[,.?!:;]|по тексту$|в рассказе это сказано|в рассказе указан|из рассказа:|в рассказе нет|в этом разделе применяется/i;
// Шире фильтра: для аудита. Жанровые «в тексте / в рассказе» без «этот/этому» смотрим глазами, в бой не режем автоматом.
const STORY_WIDE_RE=/эт(?:от|ого|ому|ом|им)\s+рассказ|эт(?:от|ого|ому|ом|им|а|ой|у)\s+текст|эт(?:от|ого|ому|ом|им)\s+раздел|по этому (?:рассказу|тексту|разделу|уроку)|в этом (?:рассказе|тексте|разделе|уроке)|из этого (?:рассказа|текста|раздела)|по смыслу (?:рассказа|текста|раздела)|рассказ (?:сообщает|годится|даёт)|по рассказу|по тексту|по разделу|в этом разделе/i;
const GENRE_OK_RE=/пейзаж в рассказе это|повествование в тексте|предложения в тексте помогают|если в тексте нет|если в тексте почти нет|если в тексте лиса/i;
const needsAbsentStory=it=>!isNoBattle(it)&&STORY_CTX_RE.test(qTextOf(it));
const needsContextWide=it=>{const t=qTextOf(it);if(!t||GENRE_OK_RE.test(t))return false;return STORY_WIDE_RE.test(t)};
const livePlayable=q=>!!(q&&(q.q||q.text)&&(q.input||(Array.isArray(q.opts)&&q.opts.length)))&&!isNoBattle(q)&&!needsAbsentStory(q);
const bankPlayable=it=>{const f=it&&(it.fixedQ||it);return !!(f&&(f.q||f.text)&&(f.input||(Array.isArray(f.opts)&&f.opts.length)))&&!isNoBattle(it)&&!needsAbsentStory(it)};
function approvedExtra20(){
  const out=[];
  const packs=(window.SZ_OLYMP&&(SZ_OLYMP.packs||SZ_OLYMP.items||SZ_OLYMP))||{};
  const collect=arr=>{
    (arr||[]).forEach(it=>{
      if(!it)return;
      if(it.q&&(it.a!=null||it.ans!=null)){
        const hasOpts=Array.isArray(it.opts)&&it.opts.length>0;
        const hasInput=!!it.input;
        // в бой не берём факты «Запомни этот пример» и числовые карточки без поля ввода
        if(hasOpts||hasInput){const nb=!!(it.noBattle||(it.fixedQ&&it.fixedQ.noBattle));out.push({fixedQ:{q:it.q,a:it.a||it.ans,opts:hasOpts?it.opts:undefined,why:it.why||it.explain||'',input:hasInput,noBattle:nb},bank:'olymp',gen:'_bank',noBattle:nb});}
      }
      if(it.items)collect(it.items);
      if(it.qs)collect(it.qs);
      if(it.questions)collect(it.questions);
    });
  };
  if(Array.isArray(packs))collect(packs);
  else Object.keys(packs).forEach(k=>{const v=packs[k];if(v&&typeof v==='object')collect(Array.isArray(v)?v:[v])});
  const halls=window.SZ_TOWER_HALLS||window.SZ_TOWER_PACKS||[];
  collect(Array.isArray(halls)?halls:[]);
  const lessons=window.SZ_TOWER_LESSONS||[];
  lessons.forEach(L=>{if(L.examples)collect(L.examples);if(L.tasks)collect(L.tasks);if(L.pack)collect(L.pack)});
  return out;
}
function mixBossPool(main,shareExtra=0.2){
  const extra=approvedExtra20().filter(bankPlayable);
  const a=(main||[]).filter(t=>t&&(t.gen||t.fixedQ));
  if(!extra.length)return a;
  // список-смесь: при выборе вопроса доля 20% из утверждённых банков (только карточки с вариантами или вводом)
  return {main:a,extra,share:shareExtra};
}

function pickQuestions(pool,n){const out=[];const avoid=new Set();const sh=GEN.shuffle(pool);for(let i=0;i<n;i++){const q=mk(sh[i%sh.length],avoid);if(q&&S.qKey)avoid.add(S.qKey(q));out.push(q)}return out}
function start(cfg){UI.battleEnded=false;UI.battleHash=null;const s=UI.cur();try{if(cfg&&cfg.subj&&cfg.kind!=='class'&&cfg.kind!=='fast'&&cfg.kind!=='boss')S.setLastSubj(s,cfg.subj)}catch(e){}let st=S.stats(s);const sk=S.skillMods(s);const abil=S.activeAbilities(s);
 const subj0=(cfg.kind==='boss'||cfg.kind==='class'||cfg.kind==='fast')?'math':(cfg.subj||(cfg.topic&&(cfg.topic.subject||cfg.topic.subj))||(cfg.mb&&(cfg.mb.subject||cfg.mb.subj))||'math');
 const hid0=(cfg.kind==='class'||cfg.kind==='fast')?'lumik':((S.subjectHero&&S.subjectHero(subj0))||'lumik');
 if(hid0!=='lumik'&&S.stats)st=S.stats(s,hid0);
 let hp=st.hp;if(cfg.kind==='boss'||cfg.kind==='class'||cfg.kind==='fast'){hp+=sk.bossHpBonus||0;if(abil.has('fortitude'))hp=Math.round(hp*1.1)}
 B=Object.assign({s,stats:st,skill:sk,abil,idx:0,correct:0,streak:0,bestStreak:0,charge:0,trance:0,tranceLeft:0,critXP:0,learned:[],
  heroHP:hp,heroMax:hp,heroMP:st.mp,mpMax:st.mp,action:{type:'attack'},menu:'main',shield:abil.has('shield'),errShield:abil.has('errorShield'),scFree:abil.has('secondChance'),ruleFree:abil.has('attention'),
  answered:false,t0:Date.now(),log:[],pre:0,prevMiss:false,lastSay:null,toldResist:false,toldMiss:false,saidHello:false,actor:'lumik',
  phase:'choose',turnQs:{},turnErred:false,enemyDidHit:false,asked:0,turns:0,pool:cfg.pool||null},cfg);
 B.subj=(B.kind==='boss'||B.kind==='class'||B.kind==='fast')?'math':(cfg.subj||(cfg.topic&&(cfg.topic.subject||cfg.topic.subj))||(cfg.mb&&(cfg.mb.subject||cfg.mb.subj))||'math');
 B.hi=S.subjectHeroInfo(s,B.subj);
 B.action=null;B.menu='main';B.statuses={};B.silence=null;B.hasStatus=hasStatus;B.applyStatus=applyStatus;B.timeLimit=timeLimit;B.statusLine=statusLine;
 const wm=window.SZ_WORLD&&SZ_WORLD.monsters&&B.mon&&SZ_WORLD.monsters[B.mon.id];
 if(wm){if(!B.mon.guard&&wm.guard)B.mon.guard=wm.guard;if(!B.mon.tells&&wm.tells)B.mon.tells=wm.tells}
 if(B.mon&&!B.mon.guard)B.mon.guard={weakTo:['spell'],resist:['attack'],immune:[]};
 B.monHP=Math.round(B.monMax*(1-B.pre));B.qs=B.qs||[];B.idx=0;
 B.unit=S.playerUnit(B.monHP,B.kind,st.power);
 if(B.kind==='test'&&s.streak.days>=P().battle.streakUltimateDays&&s.streak.ultDay!==S.today())B.dayUlt=true;
 const eq=(S.gearOf?S.gearOf(s,hid0):(s.inventory&&s.inventory.equipped))||{};
 const wpn=(S.game()&&S.game().items&&(S.game().items.equipment||S.game().items)||[]).find?null:null;
 const all=((S.game()&&S.game().items&&S.game().items.equipment)||(window.SZ&&SZ.ITEMS)||[]);
 const wid=eq.weapon;const wit=(Array.isArray(all)?all:[]).find(it=>it&&it.id===wid)||(S.itemOf&&S.itemOf(wid));
 B.weaponElem=(wit&&(wit.element||wit.elem))||'phys';
 const fid=(B.mon&&(B.mon.id||B.mon.key))||(B.mb&&(B.mb.key||B.mb.id))||(B.kind==='class'||B.kind==='fast'?('class-'+B.grade):(B.kind==='sboss'?('sboss-'+(B.subj||'math')+'-'+B.grade):null));
 if(fid&&S.markFought)S.markFought(s,fid);
 B.skillUsed={};B.miraPick=null;B.nyamkaPick=null;B.heroHid=hid0;B.focus=0;B.steals=0;B.stolen=false;B.detect=false;B.aura=false;B.regen=0;B.cover=false;B.stance=0;B.reflect=false;B.jumpAir=false;B.cmdUses={};B.heroGearNote=hid0;
 SZB.run('battleStart',B);return B}
const remaining=()=>Math.max(0,(combatCfg().maxTurns||40)-B.asked);
const combatCfg=()=>S.combatCfg?S.combatCfg():((P().combat)||{});
const canStillWin=()=>B.heroHP>0&&B.monHP>0;
const needLeft=()=>0;

function heroTitle(id){if(!id||id==='lumik')return ((B.hi&&B.hi.id==='lumik')?B.hi.name:UI.heroName(B.s))+' · математика';const c=(S.COMPANIONS||[]).find(x=>x.id===id);return c?(c.name+' · '+(c.subject||'')):id}
function partyLines(){const s=B.s,ids=s.party||['lumik'];return ids.map(id=>`<li class="${B.actor===id?'sel':''}" data-actor="${id}">${esc(heroTitle(id))}</li>`).join('')}
function arenaHtml(){const s=B.s,boss=B.kind==='boss'||B.kind==='class'||B.kind==='fast';const m=B.mon;const showPh=boss||(B.kind==='sboss'&&m&&m.phases);
 const ph=showPh?`<div class="win phases"><b style="font-size:14px">Фазы босса</b>${m.phases.map((p,i)=>`<div id="ph${i}">${i+1}. ${esc(p.name)}: ${esc(p.text)}</div>`).join('')}</div>`:'';
 return UI.top('battle',{flee:true,subj:(B.kind==='boss'||B.kind==='class'||B.kind==='fast')?null:B.subj,title:B.kind==='boss'||B.kind==='class'?'Бой с боссом класса':B.kind==='fast'?'Ускоренный бой':(B.kind==='sboss'||(B.mb&&String(B.mb.key||'').indexOf('sboss-')===0))?'Босс предмета':B.kind==='mini'?'Мини-босс':'Испытание',fleeTo:B.mapBack||(S.mapHref&&S.mapHref(B.grade))||('#/map/'+B.grade),warn:boss?'Попытка с боссом уже засчитана: следующая будет через 24 часа.':''})+`<div class="arenawrap"><div class="arena ${boss?'bossarena':''} ${B.kind==='mini'?'miniarena':''}" id="arena">
 <div class="win enemywin"><b style="font-family:var(--font-title);font-size:18px">${esc(m.name)}</b><div class="sub" id="esub">${esc(B.sub)}</div><div class="bar boss" style="margin-top:6px"><b id="ehp" style="width:100%"></b></div><div class="sub" id="ehpt"></div><div class="sub need" id="need"></div>${showPh?'<div class="sub phn" id="phn"></div>':''}</div>
 <div class="monster ${boss?'boss':''}" id="mon">${boss?'<div class="aura"></div>':''}<img src="${m.img}" alt="${esc(m.name)}"></div>
 <div class="herosp" id="hero"><img src="${B.hi.img}" style="${B.hi.css}" alt="${esc(B.hi.name)}" data-hero="${esc(B.hi.id)}"></div><div class="herosay" id="herosay" hidden></div></div>${ph}</div>
 <div class="hud"><div class="win cmdwin"><ul class="menu cmd" id="cmd"></ul></div>
 <div class="win qwin"><div class="title-plate" id="qhead"></div><div id="vis"></div><div class="qtext" id="qtext"></div><div class="opts" id="opts"></div><div id="fb"></div></div>
 <div class="win statwin"><table class="stat"><tr><td><b id="heroname">${esc(B.hi.name)}</b></td><td style="text-align:right">ур. ${B.stats.level}</td></tr></table><div class="sub" id="herorole">${esc(B.hi.role)}</div>
  <div class="hcell hc-hp"><div class="sub">HP <span id="hpt"></span></div><div class="bar"><b id="hpb"></b></div></div>
  <div class="hcell hc-mp"><div class="sub">MP <span id="mpt"></span></div><div class="bar mp"><b id="mpb"></b></div></div>
  <div class="hcell hc-tr"><div class="sub" id="trt">Транс</div><div class="bar trance"><b id="trb"></b></div></div>
  <div class="hcell hc-atb"><div class="sub">Готовность</div><div class="bar atb"><b id="atb"></b></div></div>
  <div class="sub" id="stati">Статусы: нет</div>
  ${B.timer?'<div class="sub">Время <span id="tmt"></span></div><div class="bar time"><b id="tmb" style="width:100%"></b></div>':''}
  <div class="sub" id="chg"></div>
  <div class="sub styleshield" id="styleshield" hidden></div></div></div>`}

function fitArena(){try{const w=$('.arenawrap'),e=$('.enemywin');if(w&&e&&innerWidth<=700)w.style.setProperty('--ewh',Math.ceil(e.getBoundingClientRect().height)+'px')}catch(_){}}
window.addEventListener('resize',()=>fitArena());try{document.fonts&&document.fonts.ready.then(()=>fitArena())}catch(_){}
function stat(){if(!B)return;fitArena();clearTimeout(window.__fitT);window.__fitT=setTimeout(fitArena,200);const hpt=$('#hpt'),hpb=$('#hpb'),mpt=$('#mpt'),mpb=$('#mpb');if(!hpt||!hpb)return;hpt.textContent=`${B.heroHP} / ${B.heroMax}`;hpb.style.width=100*B.heroHP/B.heroMax+'%';if(mpt)mpt.textContent=`${B.heroMP} / ${B.mpMax}`;if(mpb)mpb.style.width=100*B.heroMP/B.mpMax+'%';
 const ehp=$('#ehp'),ehpt=$('#ehpt');if(ehp)ehp.style.width=100*B.monHP/B.monMax+'%';if(ehpt)ehpt.textContent=`HP ${Math.max(0,Math.round(B.monHP))} / ${B.monMax}`;
 $('#need').textContent='Победа по HP: кто первый доведёт соперника до нуля. Враг отвечает каждый ход.'+(B.kind==='boss'||B.kind==='fast'||B.kind==='class'?' На боссе без зелий лечения обычная комплектация не выдерживает бой.':'')+(styleShieldOn()?' После удара враг закрывается от того же приёма. Чередуй оружие и магию.':'')+(styleShieldOn()&&B.styleShield?(' Сейчас щит от '+styleName(B.styleShield,'ot')+'. Смени тип.'):'');
 const T=P().battle.trance;const tr=B.tranceLeft>0;$('#trt').textContent=tr?`Транс! Урон ×${T.mult}, осталось ответов: ${B.tranceLeft}`:`Транс ${Math.min(B.trance,T.max)} / ${T.max}`;$('#trb').style.width=(tr?100:100*Math.min(B.trance,T.max)/T.max)+'%';
 $('#hero').classList.toggle('trance',tr);
 const u=P().battle.ultimate;$('#chg').innerHTML=`Серия: ${B.streak}${(B.kind==='boss'||B.kind==='class')?` · Сила знаний: ${Math.min(B.charge,u.charge)} из ${u.charge}<div class="bar power"><b style="width:${100*Math.min(B.charge,u.charge)/u.charge}%"></b></div>`:''}${B.dayUlt?'<div class="tag gold" style="margin-top:4px">Серия дней: первый верный ответ будет суперкритом</div>':''}`;
 if(fightHasPhases()){const ph=phase();const pn=$('#phn');if(pn)pn.textContent=`Фаза ${ph+1}: ${B.mon.phases[ph].name}`;B.mon.phases.forEach((p,i)=>{const e=$('#ph'+i);if(e)e.className=i<ph?'past':i===ph?'now':''});$('#arena').classList.toggle('phase3',ph===B.mon.phases.length-1)}const stl=$('#stati');if(stl){const st=statusLine();stl.textContent=st||'Статусы: нет'}
 const ssh=$('#styleshield');
 if(ssh){if(styleShieldOn()&&B.styleShield){ssh.hidden=false;ssh.textContent='Этот приём закрыт щитом. Выбери другой.';}else{ssh.hidden=true;ssh.textContent=''}}
}
function phase(){const f=B.monHP/B.monMax;let k=0;B.mon.phases.forEach((p,i)=>{if(f<=p.below)k=i});return k}
const STATUS_NAMES={confuse:'Путаница',yawn:'Зев',silence:'Тишина',slow:'Медлительность'};
function monInflict(){const m=B.mon||{};if(m.inflict)return m.inflict;const id=m.id||(B.mb&&B.mb.id)||'';if(id==='tihonya')return 'slow';if(id==='zvon'||id==='grom')return 'silence';if(id==='vikhr')return 'confuse';return null}
function protectedStatus(st){return !!(S.statusProtected&&S.statusProtected(B.s,st))}
function hasStatus(st){if(protectedStatus(st))return false;if(st==='confuse'){if(B.statuses&&B.statuses.confuse)return true;if(fightHasPhases()){const p=B.mon.phases[phase()];if(p&&p.effect==='shuffle')return true}return false}if(st==='yawn'){if(B.statuses&&B.statuses.yawn)return true;if(fightHasPhases()){const p=B.mon.phases[phase()];if(p&&p.effect==='time_minus')return true}return false}if(st==='slow')return !!(B.statuses&&B.statuses.slow);if(st==='silence')return !!(B.silence&&B.silence.left>0);return false}
function statusLine(){const arr=[];for(const st of ['confuse','yawn','silence','slow']){if(hasStatus(st)){let t=STATUS_NAMES[st];if(st==='silence'&&B.silence){const sp=(S.spellsOf(B.s,B.grade)||[]).find(x=>x.id===B.silence.id);t+=' ('+(sp&&sp.name||'магия')+', осталось вопросов: '+B.silence.left+')'}arr.push(t)}}return arr.join(' · ')}
function applyStatus(st,opts){if(!B||!st)return false;if(protectedStatus(st)){try{UI.toast((S.statusProtectName&&S.statusProtectName(B.s,st)||'Снаряжение')+' защитило от '+(STATUS_NAMES[st]||st))}catch(e){}return false}B.statuses=B.statuses||{};if(st==='silence'){if(B.silence&&B.silence.left>0)return false;const open=(S.spellsOf(B.s,B.grade)||[]).filter(x=>x.open);let id=(opts&&opts.spellId)||(B.action&&B.action.type==='spell'&&B.action.spell&&B.action.spell.id)||(open[0]&&open[0].id);if(!id)return false;B.silence={id,left:2,armed:false}}else{if(B.statuses[st])return false;B.statuses[st]=true}try{UI.toast('Наложено: '+(STATUS_NAMES[st]||st))}catch(e){}return true}
function tickSilence(){if(!B||!B.silence)return;if(B.silence.armed){B.silence.left=Math.max(0,(B.silence.left||0)-1);if(B.silence.left<=0)B.silence=null}else B.silence.armed=true}
function ultReady(){const c={B,ready:false};SZB.run('ultimateReady',c);return c.ready}
function actionKey(act){if(!act)return 'attack';if(act.type==='ultimate')return 'ultimate';
 if(act.hcmd){let k='cmd:'+act.hcmd;if(act.wht)k+=':'+act.wht;if(act.summon)k+=':'+act.summon;if(act.dyne)k+=':'+act.dyne;if(act.spell&&act.spell.id)k+=':'+act.spell.id;if(act.dbl2)k+='+'+actionKey(act.dbl2).replace(/^cmd:/,'');return k}
 if(act.type==='spell')return 'spell:'+((act.spell&&act.spell.id)||'x')+(act.spell2?('+'+act.spell2.id):'');return 'attack'}
function makeLiveQ(){
 const avoid=B&&(B._askedKeys||(B._askedKeys=new Set()));
 const pick=()=>{
  if(B.kind==='test')return mk(B.topic,avoid);
  const raw=B.pool;
  const mixed=raw&&raw.main?raw:null;
  const extra=(mixed&&mixed.extra||[]).filter(bankPlayable);
  const pool=mixed?mixed.main:(raw&&raw.length?raw:(B.topic?[B.topic]:[]));
  if(!pool.length&&!extra.length)return mk(B.topic,avoid);
  let p=pool;
  if(B.kind==='class'||B.kind==='fast'||B.kind==='sboss'){
    const hid=(B.actor)||((B.hi&&B.hi.id)||'lumik');
    const subj=hid==='lumik'?'math':((S.COMPANIONS||[]).find(x=>x.id===hid)||{}).subject;
    const sid=typeof subj==='string'?subj:subj;
    const match=t=>{
      const ts=t.subject||t.subj||'math';
      if(!sid||hid==='lumik')return ts==='math'||!t.subject&&!t.subj;
      return ts===sid||ts===hid||(S.subjectName&&(S.subjectName(ts)===sid||S.subjectName(ts)===((S.COMPANIONS||[]).find(x=>x.id===hid)||{}).subject));
    };
    const f=pool.filter(match); if(f.length)p=f;
  }
  if(extra.length&&Math.random()<(mixed.share||0.2))
    return mk(extra[Math.floor(Math.random()*extra.length)],avoid);
  return mk(p[Math.floor(Math.random()*p.length)],avoid);
 };
 let q=pick();
 for(let i=0;i<16&&!livePlayable(q);i++) q=pick();
 if(q&&avoid&&S.qKey)avoid.add(S.qKey(q));
 return q;
}
function sampleMakeLiveQ(n){
 n=Math.max(1,+n||600);
 if(!B||!B.pool)return {ok:false,reason:'no-battle',n:0,extra:0,main:0,bankPct:0,extraAvail:0,kind:B&&B.kind};
 const raw=B.pool, mixed=raw&&raw.main?raw:null;
 const extraList=(mixed&&mixed.extra)||[];
 const extraText=new Set();
 extraList.forEach(it=>{const fq=it&&(it.fixedQ||it);const q=fq&&(fq.q||fq.text);if(q)extraText.add(String(q))});
 let extra=0,main=0,empty=0;
 for(let i=0;i<n;i++){
  const q=makeLiveQ();
  const text=q&&(q.q||q.text||(q.fixedQ&&q.fixedQ.q));
  if(!text){empty++;continue}
  if(extraText.has(String(text)))extra++;else main++;
 }
 return {ok:true,n,extra,main,empty,bankPct:n?Math.round(1000*extra/n)/10:0,extraAvail:extraList.length,kind:B.kind,share:(mixed&&mixed.share)||0};
}
function topicHead(q){
  if(!q||(B&&B.kind==='test'))return '';
  const t=q.topic||{};
  const name=t.topic||t.name||t.section||t.title||t.nameRu||'';
  if(!name||String(name)==='undefined')return '';
  return ' · '+String(name);
}
function qHeadText(q){
  const n=(B&&B.asked!=null)?(B.asked+1):1;
  return ((B&&B.kind==='test')?'Испытание · ход':'Ход')+' '+n+topicHead(q);
}
function auditLiveQ(n){
  n=Math.max(1,+n||2000);
  let undefinedHead=0,story=0,storyWide=0,empty=0,unplayable=0,noBattleHit=0;
  const storyEx=[],wideEx=[],headEx=[],sample=[];
  for(let i=0;i<n;i++){
    const q=makeLiveQ();
    const text=qTextOf(q);
    if(!text)empty++;
    if(!livePlayable(q))unplayable++;
    if(isNoBattle(q))noBattleHit++;
    if(needsAbsentStory(q)||isNoBattle(q)){story++;if(storyEx.length<8)storyEx.push(text.slice(0,160))}
    if(needsContextWide(q)){storyWide++;if(wideEx.length<12)wideEx.push(text.slice(0,200))}
    const head=qHeadText(q);
    if(/undefined/i.test(head)){undefinedHead++;if(headEx.length<8)headEx.push(head)}
    if(sample.length<100)sample.push(text);
  }
  return {ok:true,n,undefinedHead,story,storyWide,empty,unplayable,noBattleHit,storyEx,wideEx,headEx,sample};
}
if(window.SZB){SZB.makeLiveQ=makeLiveQ;SZB.sampleMakeLiveQ=sampleMakeLiveQ;SZB.auditLiveQ=auditLiveQ;SZB.qHeadText=qHeadText;SZB.needsAbsentStory=needsAbsentStory;SZB.needsContextWide=needsContextWide;SZB.qTextOf=qTextOf;SZB.isNoBattle=isNoBattle;SZB.approvedExtra20=approvedExtra20;SZB.bankPlayable=bankPlayable;SZB.STORY_CTX_RE=STORY_CTX_RE;SZB.STORY_WIDE_RE=STORY_WIDE_RE}
function ensureQ(key){if(!B.turnQs[key]){const q=makeLiveQ();if(S.markInput)S.markInput([q],B.kind==='fast'||B.kind==='class'?'boss':B.kind,B.grade);B.turnQs[key]=q}if(!B.qs)B.qs=[];B.qs[B.idx]=B.turnQs[key];return B.qs[B.idx]}
function lockAction(act){if(!B||B.answered)return;B.action=act;B.menu='main';B.phase='answer';ensureQ(actionKey(act));showQ()}
function beginTurn(){if(!B)return;B.phase='choose';B.action=null;B.menu='main';B.answered=false;B.turnQs={};B.turnErred=false;B.enemyDidHit=false;B.ruleShown=false;B.retry=false;B.dbl=null;clearInterval(B.tick);
 try{heroTurnStart()}catch(e){try{console.error('heroTurnStart',e)}catch(x){}}
 const cap=combatCfg().maxTurns||40;if((B.turns||0)>=cap){return end(B.monHP<=0)}
 if($('#qhead'))$('#qhead').textContent='Сначала выбери приём';
 $('#vis').innerHTML='';$('#qtext').textContent='Задание появится после выбора атаки, магии или ульты. Если отменить и снова выбрать тот же приём, задание останется тем же.';
 $('#opts').innerHTML='';$('#fb').innerHTML='';
 if(!B.saidHello){B.saidHello=true;openingSay()}
 const atb=$('#atb');if(atb){atb.style.transition='none';atb.style.width='0'}
 cmd();stat()}

function mathBattle(){return B&&(B.subj==='math'||B.kind==='test'||B.kind==='mini'||B.kind==='sboss'||B.kind==='boss')}
function partyIds(){return (B.s&&B.s.party)||['lumik']}
function subjectOpenFor(id){const c=(S.COMPANIONS||[]).find(x=>x.id===id);if(!c||!c.subject)return false;try{return !!(S.subjectOpen&&S.subjectOpen(B.s,c.subject))}catch(e){return false}}
function companionSkillDefs(){
  return [
    {id:'mira',name:'Мира',picks:[{k:'mira-cure',label:'Исцеляющий стих',hint:'+25 HP'},{k:'mira-rule',label:'Призыв правила',hint:'показать правило'}]},
    {id:'shustrik',name:'Шустрик',picks:[{k:'steal',label:'Кража',hint:'один раз за бой'}]},
    {id:'elya',name:'Эля',picks:[{k:'elya-cure',label:'Песня лечения',hint:'+20 HP'}]},
    {id:'bronek',name:'Сэр Бронек',picks:[{k:'swdmag',label:'Swd Mag',hint:'удар выученным заклинанием'}]},
    {id:'kira',name:'Кира',picks:[{k:'jump',label:'Прыжок',hint:'сильный удар'}]},
    {id:'nyamka',name:'Нямка',picks:[{k:'nyam-probe',label:'Проба',hint:'узнать слабость'},{k:'nyam-snack',label:'Перекус',hint:'немного HP'}]},
    {id:'amarant',name:'Амарант',picks:[{k:'chakra',label:'Chakra',hint:'восстанавливает HP и MP'}]},
    {id:'aglaya',name:'Аглая',picks:[{k:'holy',label:'Holy',hint:'удар светом'}]}
  ];
}
function companionSkillOpen(){
  if(!B||!mathBattle()||B.kind==='class'||B.kind==='fast')return false;
  return companionSkillDefs().some(d=>partyIds().includes(d.id)&&!subjectOpenFor(d.id)&&!(B.skillUsed&&B.skillUsed[d.id]));
}
function companionSkillList(){
  let h='';
  companionSkillDefs().forEach(d=>{
    if(!partyIds().includes(d.id)||subjectOpenFor(d.id)||(B.skillUsed&&B.skillUsed[d.id]))return;
    d.picks.forEach(p=>{h+=`<li data-sk="${d.id}|${p.k}"><span class="nm">${esc(d.name)}: ${esc(p.label)}</span> <span class="r">${esc(p.hint)}</span></li>`});
  });
  return h||'<li class="off">Нет доступных умений</li>';
}
function applyCompanionSkill(id,k){
  if(!B||(B.skillUsed&&B.skillUsed[id]))return;
  if(id==='mira'&&(B.miraPick|| (k!=='mira-cure'&&k!=='mira-rule'))){/* only one of two */}
  const say=t=>{const el=$('#chg')||$('#fb');const d=document.createElement('div');d.className='fb';d.textContent=t;if($('#fb'))$('#fb').prepend(d);else if(B)B.lastSay=t};
  if(k==='mira-cure'||k==='elya-cure'||k==='nyam-snack'){
    const add=k==='mira-cure'?25:k==='elya-cure'?20:15;
    B.heroHP=Math.min(B.heroMax,(B.heroHP||0)+add);B.skillUsed[id]=k;
    say((k==='mira-cure'?'Исцеляющий стих':k==='elya-cure'?'Песня лечения':'Перекус')+': +'+add+' HP');
  }else if(k==='mira-rule'){
    B.skillUsed[id]=k;B.ruleFree=true;if(typeof showRule==='function')showRule();
    say('Призыв правила: подсказка открыта.');
  }else if(k==='steal'){
    B.skillUsed[id]=k;if(S.addCrystals)S.addCrystals(B.s,1,'Кража');
    say('Кража: +1 кристалл.');
  }else if(k==='swdmag'){
    const sp=(S.spellsOf&&S.spellsOf(B.s,B.grade)||[]).filter(x=>x.open)[0];
    B.skillUsed[id]=k;B.action={type:'attack',swdMag:true,spell:sp||null};B.menu='main';
    say('Swd Mag: следующий удар зачарован '+(sp?sp.name:'известным заклинанием')+'.');
    cmd();stat&&stat();return;
  }else if(k==='jump'){
    B.skillUsed[id]=k;B.action={type:'attack',jump:true};B.menu='main';
    say('Прыжок: готов сильный удар.');
    cmd();stat&&stat();return;
  }else if(k==='nyam-probe'){
    B.skillUsed[id]=k;
    const w=B.mon&&((B.mon.weak)||(B.mon.guard&&B.mon.guard.weakTo&&B.mon.guard.weakTo.join(', ')))||'?';
    say('Проба: слабость: '+w);
  }else if(k==='chakra'){
    const hp=Math.max(1,Math.round((B.heroMax||0)*0.2));
    const mp=Math.max(1,Math.round((B.mpMax||0)*0.2));
    B.heroHP=Math.min(B.heroMax,(B.heroHP||0)+hp);B.heroMP=Math.min(B.mpMax,(B.heroMP||0)+mp);B.skillUsed[id]=k;
    say('Chakra: +'+hp+' HP, +'+mp+' MP.');
  }else if(k==='holy'){
    B.skillUsed[id]=k;B.action={type:'attack',holy:true};B.menu='main';
    say('Holy: готов удар светом.');
    cmd();stat&&stat();return;
  }
  B.menu='main';cmd();if(typeof stat==='function')stat();
}

// ---------- Б-26: личные боевые команды героев ----------
// Меню боя у каждого героя своё (Б-26). Команда выбирается до задания, эффект срабатывает после верного ответа.
// Числа, помеченные в Б-26 как черновые: Focus +25% к магии за применение, Thunder Slash 19% макс. HP цели,
// Chakra 20% HP и MP за 4 MP, Jump ×2 (И-9.3), Eat при HP стража не выше 1/4 (Cook в трансе не выше 1/2), Кража 25% (50% в своём предмете).
const HCMD={
 lumik:{atk:'Attack',menus:[['magic','Blk Mag','Dbl Blk']],cmds:[['focus','Focus']]},
 mira:{atk:'Attack',menus:[['wht','Wht Mag',''],['summon','Summon','Eidolon']]},
 elya:{atk:'Attack',menus:[['wht','Wht Mag','Dbl Wht'],['summon','Summon','']]},
 shustrik:{atk:'Attack',menus:[['skill','Skill','Dyne']],cmds:[['steal','Steal']]},
 bronek:{atk:'Attack',menus:[['swdart','Swd Art',''],['swdmag','Swd Mag','']]},
 kira:{atk:'Attack',menus:[['dragon','Dragon','']],cmds:[['jump','Jump']]},
 nyamka:{atk:'Attack',menus:[['blu','Blu Mag','']],cmds:[['eat','Eat']]},
 amarant:{atk:'Attack',menus:[['flair','Flair','Elan'],['throw','Throw','']]},
 aglaya:{atk:'Attack',menus:[['seiken','Seiken',''],['wht','Wht Mag','']]}
};
const THROW_IDS=['scroll'];
const HERO_MENUS=['wht','summon','skill','swdart','swdmag','dragon','blu','flair','throw','seiken'];
function menuHero(){return fightHero()}
function heroSet(){return HCMD[menuHero()]||HCMD.lumik}
function inTrance(){return B.tranceLeft>0&&menuHero()!=='aglaya'}
function lumikInParty(){return partyIds().includes('lumik')}
function learnedBlack(){return (S.spellsOf(B.s,B.grade)||[]).filter(x=>x.open)}
function isBossFight(){return B.kind==='boss'||B.kind==='class'||B.kind==='fast'||B.kind==='sboss'}
function defeatedBosses(s){let n=0;try{const m=s.mini||{};for(const k in m){const v=m[k];if(v&&(v.won||v.defeated||v.passed||v.done))n++}const b=s.boss||{};for(const k in b){const v=b[k];if(v&&(v.defeated||v.won))n++}}catch(e){}return n}
function heroSpell(id,name,o){return Object.assign({id:'h-'+id,name,mp:0,land:-1,circle:1,hero:true},o||{})}
function lockHero(cmd,o){lockAction(Object.assign({type:'attack',hcmd:cmd},o||{}))}
function healHero(n){n=Math.max(0,Math.round(n));const before=B.heroHP;B.heroHP=Math.min(B.heroMax,B.heroHP+n);const add=B.heroHP-before;pop($('#hero'),'+'+add,'heal');try{SZFX&&SZFX.play({id:'cure',elem:'heal',hit:'heal',kind:'heal',target:'hero'})}catch(x){}return add}
function revealWeak(label){const g=phaseGuard();const w=(g.weakTo||[]).map(k=>styleName(k)||k).join(', ')||'неизвестна';say(label+': слабость врага: '+w+'.')}
function hli(attr,label,right,off,sel){return `<li class="${off?'off ':''}${sel?'sel':''}" ${attr}><span class="nm">${esc(label)}</span>${right?` <span class="r">${esc(right)}</span>`:''}</li>`}
function whtList(hid){
 if(hid==='aglaya')return [['cura','Cura',8,'heal'],['reflect','Reflect',6,'buff'],['holy','Holy',18,'light']];
 const L=[['cure','Cure',4,'heal'],['cura','Cura',8,'heal'],['curaga','Curaga',14,'heal']];
 if(hid==='mira')L.push(['life','Life',10,'heal'],['protect','Protect',6,'buff'],['shell','Shell',6,'buff'],['scan','Scan',2,'scan']);
 if(hid==='elya')L.push(['song','Песня лечения',4,'heal'],['regen','Regen',6,'buff'],['esuna','Esuna',6,'buff'],['haste','Haste',6,'buff'],['protect','Protect',6,'buff'],['shell','Shell',6,'buff'],['holy','Holy',18,'light']);
 return L}
function summonList(hid){return hid==='elya'?[['fenrir','Fenrir',16,'earth'],['carbuncle','Carbuncle',12,'shield'],['phoenix','Phoenix',20,'fire']]:[['rule','Призыв правила',0,''],['shiva','Shiva',16,'ice'],['ifrit','Ifrit',16,'fire'],['ramuh','Ramuh',16,'lightning']]}
function dblActive(menu){const hid=menuHero();return menu==='wht'&&hid==='elya'&&inTrance()}
function submenuHtml(menu){
 const hid=menuHero(),tr=inTrance();let h='';const mp=B.heroMP;const bag=B.s.inventory.bag||{};const uses=B.cmdUses||(B.cmdUses={});
 const spl=(id,name,cost,extra)=>hli(`data-hs="${menu}|${id}"`,name+(extra||''),cost?cost+' MP':'',cost>mp);
 if(menu==='wht'){
  if(B.dbl&&B.dbl.first)h+=`<li class="off"><span class="nm">Dbl Wht: выбрано ${esc(B.dbl.first.name)}. Выбери второе</span></li>`;
  whtList(hid).forEach(x=>{h+=spl(x[0],x[1],x[2],x[3]==='heal'?' · лечение':x[3]==='buff'?' · защита':'')});
  if(B.dbl&&B.dbl.first)h+=hli('data-hc="dblone"','Только '+B.dbl.first.name);
 }
 else if(menu==='summon'){summonList(hid).forEach(x=>{h+=spl(x[0],x[1],x[2])})}
 else if(menu==='skill'){
  if(tr){
   h+=hli('data-hc="dyne-free"','Free Energy','×1.5');h+=hli('data-hc="dyne-grand"','Grand Lethal','×2',(B.steals||0)<1);
   h+=hli('data-hc="double"','Двойной удар','второй удар',!!uses.double);
  }else{
   h+=hli('data-hc="detect"','Detect','показать слабость');
   h+=hli('data-hc="thievery"','Thievery','надбавка за кражи: '+(B.steals||0));
   h+=hli('data-hc="double"','Двойной удар','второй удар',!!uses.double);
  }
 }
 else if(menu==='swdart'){
  h+=hli('data-hc="minus"','Minus Strike','от недостающих HP');
  h+=hli('data-hc="armorbreak"','Armor Break','враг слабее к оружию');
  h+=hli('data-hc="magicbreak"','Magic Break','враг слабее к магии');
  h+=hli('data-hc="thunder"','Thunder Slash','19% HP врага, молния');
  h+=hli('data-hc="shock"','Shock','×1.5');
  h+=hli('data-hc="cover"','Прикрытие','закрыть один удар',!!uses.cover);
  h+=hli('data-hc="stance"','Стойка','защита до конца боя',!!uses.stance);
 }
 else if(menu==='swdmag'){
  if(!lumikInParty())h+='<li class="off"><span class="nm">Swd Mag доступна, когда Люмик в отряде</span></li>';
  else{const L=learnedBlack();if(!L.length)h+='<li class="off"><span class="nm">Люмик ещё не выучил чёрную магию</span></li>';
   L.forEach(x=>{h+=hli(`data-swdm="${esc(x.id)}"`,x.name+' Sword')})}
 }
 else if(menu==='dragon'){
  h+=hli('data-hc="reis"',"Reis's Wind",'лечение несколько ходов');
  h+=hli('data-hc="crest"',"Dragon's Crest",'надбавка за побеждённых боссов');
  h+=hli('data-hc="lancer"','Lancer','×1.5');
  h+=hli('data-hc="spear"','Копьё сюжета','+1 к серии крита',!!uses.spear);
 }
 else if(menu==='blu'){
  h+=hli('data-hc="frog"','Frog Drop','зависит от уровня');
  h+=hli('data-hc="probe"','Проба','узнать слабость');
  const pots=(bag.potion||0)+(bag.potion_big||0);
  h+=hli('data-hc="snack"','Перекус','съесть зелье, +30 HP',!pots||!!uses.snack);
 }
 else if(menu==='flair'){
  h+=hli('data-hc="chakra"','Chakra','20% HP и MP, 4 MP',mp<4);
  h+=hli('data-hc="nomercy"','No Mercy','×1.5');
  h+=hli('data-hc="aura"','Aura','регенерация и страховка',!!uses.aura);
 }
 else if(menu==='throw'){
  const have=THROW_IDS.filter(id=>bag[id]>0);
  if(!have.length)h+='<li class="off"><span class="nm">Нет метательных предметов. Зелья бросать нельзя</span></li>';
  have.forEach(id=>{const it=S.SHOP.find(x=>x.id===id);h+=hli('data-hc="throw"',((it&&(it.nameRu||it.name))||id)+' · бросок','×'+bag[id])});
 }
 else if(menu==='seiken'){
  h+=hli('data-hc="thunder"','Thunder Slash','19% HP врага, молния');
  h+=hli('data-hc="shock"','Shock','×1.5');
 }
 return h+'<li data-c="back">Назад</li>'}
function heroMainHtml(){
 const hid=menuHero(),set=heroSet(),tr=inTrance(),a=B.action||{};let h='';
 h+=`<li class="${a.type==='attack'&&!a.hcmd?'sel':''}" data-c="attack">${esc(set.atk)}${styleShieldMark('weapon')}</li>`;
 set.menus.forEach(m=>{
  if(m[0]==='swdmag'&&!lumikInParty())return;
  const label=(tr&&m[2])?m[2]:m[1];
  // первый личный пункт-меню героя (кроме Люмика) получает и data-c="magic": прежние проверки ищут пункт магии по нему; обработчик data-hm ставится позже и открывает своё подменю
  const dc=m[0]==='magic'?'data-c="magic"':`data-hm="${m[0]}"${m===set.menus[0]?' data-c="magic"':''}`;
  const sel=(a.menu===m[0]&&a.hcmd)||(m[0]==='magic'&&a.type==='spell'&&!a.hcmd);
  h+=`<li ${dc} class="${sel?'sel':''}">${esc(label)}${m[0]==='magic'&&a.type==='spell'&&!a.hcmd?` <span class="r">${esc(a.spell.name)}</span>`:''}</li>`;
 });
 (set.cmds||[]).forEach(c=>{
  let label=c[1];if(c[0]==='eat'&&tr)label='Cook';
  const off=(c[0]==='steal'&&B.stealTried);
  h+=`<li class="${off?'off ':''}${a.hcmd===c[0]?'sel':''}" data-hc="${c[0]}">${esc(label)}</li>`;
 });
 if(B.kind==='class')h+=`<li data-c="party">Герой: ${esc(heroTitle(B.actor))}</li>`;
 if(companionSkillOpen())h+='<li data-c="cskill">Умение спутника</li>';
 h+='<li data-c="item">Предмет</li>';
 if(B.ruleFree&&!B.answered&&B.phase==='answer')h+='<li data-c="rule">👁 Подсказка</li>';
 if(hid==='lumik'&&ultReady())h+=`<li class="${a.type==='ultimate'?'sel':''}" data-c="ult" style="color:var(--gold)">☄ ${esc(P().battle.ultimate.name)}</li>`;
 return h}
function bindHeroMenu(){
 $$('#cmd [data-hm]').forEach(x=>x.onclick=()=>{if(B.answered)return;B.menu=x.dataset.hm;B.dbl=null;cmd()});
 $$('#cmd [data-hc]').forEach(x=>x.onclick=()=>{if(B.answered||x.classList.contains('off'))return;heroCmd(x.dataset.hc)});
 $$('#cmd [data-hs]').forEach(x=>x.onclick=()=>{if(B.answered||x.classList.contains('off'))return;const p=x.dataset.hs.split('|');heroSub(p[0],p[1])});
 $$('#cmd [data-swdm]').forEach(x=>x.onclick=()=>{if(B.answered)return;const sp=learnedBlack().find(y=>y.id===x.dataset.swdm);if(!sp)return;lockHero('swdmag',{swdMag:true,spell:sp,menu:'swdmag'})});
}
function heroCmd(k){
 const uses=B.cmdUses||(B.cmdUses={});
 if(k==='focus')return lockHero('focus',{support:true});
 if(k==='steal'){if(B.stealTried)return;return lockHero('steal',{support:true})}
 if(k==='jump')return lockHero('jump',{jump:true});
 if(k==='eat'){
  const lim=inTrance()?0.5:0.25;
  if(isBossFight()){UI.toast('Боссов съесть нельзя');return}
  if(B.monHP>B.monMax*lim+1e-9){UI.toast((inTrance()?'Cook':'Eat')+': страж ещё слишком силён, нужно не больше '+Math.round(lim*100)+'% HP');return}
  return lockHero('eat',{support:true})}
 if(k==='detect')return lockHero('detect',{support:true});
 if(k==='thievery')return lockHero('thievery');
 if(k==='double'){if(uses.double)return;return lockHero('double')}
 if(k==='dyne-free')return lockHero('dyne',{dym:1.5,dyne:'Free Energy'});
 if(k==='dyne-grand'){if(!(B.steals>0))return;return lockHero('dyne',{dym:2,dyne:'Grand Lethal'})}
 if(k==='minus')return lockHero('minus');
 if(k==='armorbreak')return lockHero('armorbreak');
 if(k==='magicbreak')return lockHero('magicbreak');
 if(k==='thunder')return lockHero('thunder',{elem:'lightning'});
 if(k==='shock')return lockHero('shock',{mult:1.5});
 if(k==='cover'){if(uses.cover)return;return lockHero('cover',{support:true})}
 if(k==='stance'){if(uses.stance)return;return lockHero('stance',{support:true})}
 if(k==='reis')return lockHero('reis',{support:true});
 if(k==='crest')return lockHero('crest');
 if(k==='lancer')return lockHero('lancer',{mult:1.5});
 if(k==='spear')return lockHero('spear');
 if(k==='frog')return lockHero('frog');
 if(k==='probe')return lockHero('probe',{support:true});
 if(k==='snack')return lockHero('snack',{support:true});
 if(k==='chakra'){if(B.heroMP<4){UI.toast('Не хватает MP');return}return lockHero('chakra',{support:true,mpCost:4})}
 if(k==='nomercy')return lockHero('nomercy',{mult:1.5});
 if(k==='aura'){if(uses.aura)return;return lockHero('aura',{support:true})}
 if(k==='throw')return lockHero('throw');
 if(k==='dblone'){if(B.dbl&&B.dbl.first){const f=B.dbl.first;B.dbl=null;lockAction(f.act)}return}
}
function heroSub(menu,id){
 const hid=menuHero();
 if(menu==='wht'){
  const row=whtList(hid).find(x=>x[0]===id);if(!row)return;
  if(B.heroMP<row[2]){UI.toast('Не хватает MP');return}
  let act;
  if(row[3]==='light')act={type:'spell',hcmd:'wht',menu,holy:true,spell:heroSpell('holy','Holy',{mp:row[2],element:'light'})};
  else act={type:'attack',hcmd:'wht',menu,support:true,wht:id,mpCost:row[2],label:row[1]};
  if(!dblActive(menu)){B.dbl=null;return lockAction(act)}
  if(!B.dbl||!B.dbl.first){B.dbl={first:{name:row[1],act,mp:row[2]}};cmd();return}
  const first=B.dbl.first;B.dbl=null;
  lockAction(Object.assign({},first.act,{dbl2:act}));return}
 if(menu==='summon'){
  const row=summonList(hid).find(x=>x[0]===id);if(!row)return;
  if(B.heroMP<row[2]){UI.toast('Не хватает MP');return}
  if(id==='rule')return lockAction({type:'attack',hcmd:'summon',menu,support:true,summon:'rule'});
  if(id==='carbuncle')return lockAction({type:'attack',hcmd:'summon',menu,support:true,summon:'carbuncle',mpCost:row[2]});
  return lockAction({type:'spell',hcmd:'summon',menu,summon:id,spell:heroSpell(id,row[1],{mp:row[2],element:row[3]}),eidolon:hid==='mira'&&inTrance()})}
}
function whtEffect(id,hid){
 const nm={cure:'Cure',cura:'Cura',curaga:'Curaga',life:'Life',song:'Песня лечения'}[id]||id;
 if(id==='cure')healHero(hid==='elya'?20:25);
 else if(id==='song')healHero(20);
 else if(id==='cura')healHero(B.heroMax*0.4);
 else if(id==='curaga')healHero(B.heroMax*0.7);
 else if(id==='life')healHero(B.heroMax*0.5);
 else if(id==='protect'||id==='shell'){B.shield=true;try{SZFX&&SZFX.play({id:'guard',elem:'shield',hit:'shield',kind:'buff',target:'hero'})}catch(x){}}
 else if(id==='reflect'){B.shield=true;try{SZFX&&SZFX.play({id:'guard',elem:'shield',hit:'shield',kind:'buff',target:'hero'})}catch(x){}}
 else if(id==='scan'){revealWeak('Scan');return}
 else if(id==='regen'){B.regen=3}
 else if(id==='esuna'){B.statuses={};B.silence=null}
 else if(id==='haste'){B.haste=3}
 say(nm+': сработало.')}
// эффект команды после верного ответа; dmg==null значит урон считается обычным путём
function heroResolve(act){
 const hid=menuHero(),uses=B.cmdUses||(B.cmdUses={});const k=act.hcmd;const out={done:false,dmg:null,label:''};
 if(k==='wht'&&act.support){whtEffect(act.wht,hid);out.done=true}
 else if(k==='summon'&&act.support){if(act.summon==='rule'){B.ruleFree=true;showRule();say('Призыв правила: правило темы открыто.')}else{B.shield=true;say('Carbuncle: Reflect, следующий удар врага закрыт.')}out.done=true}
 else if(k==='focus'){B.focus=Math.min(3,(B.focus||0)+1);say('Focus: магия сильнее на '+25*B.focus+'% до конца боя.');out.done=true}
 else if(k==='steal'){B.stealTried=true;const own=hid==='shustrik'&&B.subj==='world';const fast=(Date.now()-(B.qShownAt||0))<=10000;const p=own?0.5:0.25;if(fast&&Math.random()<p){B.steals=(B.steals||0)+1;if(S.addCrystals)S.addCrystals(B.s,1,'Steal');say('Steal: трофей твой, +1 кристалл.')}else say(fast?'Steal: не получилось.':'Steal: слишком медленно, трофей ускользнул.');out.done=true}
 else if(k==='detect'){revealWeak('Detect');out.done=true}
 else if(k==='probe'){revealWeak('Проба');out.done=true}
 else if(k==='eat'){B.monHP=0;say((inTrance()?'Cook':'Eat')+': страж съеден!');out.done=true}
 else if(k==='snack'){const bag=B.s.inventory.bag||{};const id=(bag.potion>0)?'potion':((bag.potion_big>0)?'potion_big':null);if(id){bag[id]--;S.saveStudent(B.s);uses.snack=1;healHero(30);say('Перекус: зелье съедено, +30 HP.')}else say('Перекус: зелий в сумке нет.');out.done=true}
 else if(k==='chakra'){const hp=Math.max(1,Math.round(B.heroMax*0.2)),mp=Math.max(1,Math.round(B.mpMax*0.2));healHero(hp);B.heroMP=Math.min(B.mpMax,B.heroMP+mp);say('Chakra: +'+hp+' HP, +'+mp+' MP.');out.done=true}
 else if(k==='aura'){uses.aura=1;B.aura=true;B.regen=Math.max(B.regen||0,3);say('Aura: регенерация и страховка от одного поражения.');out.done=true}
 else if(k==='cover'){uses.cover=1;B.cover=true;say('Прикрытие: следующий удар по герою закрыт.');out.done=true}
 else if(k==='stance'){uses.stance=1;B.stance=8;say('Стойка: защита +8 до конца боя.');out.done=true}
 else if(k==='reis'){B.regen=3;healHero(B.heroMax*0.08);say("Reis's Wind: лечение несколько ходов.");out.done=true}
 if(act.dbl2&&act.dbl2.support&&act.dbl2.hcmd==='wht'){whtEffect(act.dbl2.wht,hid)}
 return out}
function heroDamageMod(act,d){
 const k=act.hcmd;
 if(act.mult)d*=act.mult;
 if(k==='jump')d*=2;
 else if(menuHero()==='kira'&&inTrance()&&!act.jump)d*=2;
 if(k==='dyne')d*=act.dym||1.5;
 if(k==='thievery')d*=1+0.1*Math.min(5,B.steals||0);
 if(k==='crest')d*=1+0.1*Math.min(5,defeatedBosses(B.s));
 if(k==='frog')d*=1+((B.stats&&B.stats.level)||1)/20;
 if(k==='minus'){const miss=Math.max(0,B.heroMax-B.heroHP);d=Math.max(B.unit*0.5,miss)}
 if(k==='thunder'){d=Math.max(1,B.monMax*0.19)}
 if(k==='throw')d*=1.5;
 if(act.eidolon)d*=1.5;
 if(act.type==='spell'&&!act.hcmd&&B.focus)d*=1+0.25*B.focus;
 if(B.armorBreak&&act.type==='attack')d*=1.25;
 if(B.magicBreak&&act.type==='spell')d*=1.25;
 if(k==='armorbreak')B.armorBreak=true;
 if(k==='magicbreak')B.magicBreak=true;
 return d}
function heroAfterHit(act,missed){
 if(missed)return;const uses=B.cmdUses||(B.cmdUses={});
 if(act.hcmd==='double'&&!uses.double){uses.double=1;const d=Math.max(1,Math.round(B.unit));later(()=>{if(B&&B.monHP>0){hitMonster(d,'Двойной удар',false,{act:{type:'attack'},hit:'normal'});stat()}},500)}
 if(act.hcmd==='spear'&&!uses.spear){uses.spear=1;B.streak++;say('Копьё сюжета: +1 к серии крита.')}
 if(act.hcmd==='jump'||(menuHero()==='kira'&&inTrance()))B.noCounter=true;
 if(act.summon)B.lastSummon=act;
}
function heroTurnStart(){
 if(!B)return;
 if(B.regen>0){B.regen--;const add=healHero(B.heroMax*0.08);}
 if(B.haste>0)B.haste--;
}

function cmd(){const ul=$('#cmd');if(!ul)return;const s=B.s;let h='';const tr=B.tranceLeft>0;
 if(B.menu==='main'){h=heroMainHtml()}
 else if(B.menu==='cskill'){h=companionSkillList()+'<li data-c="back">Назад</li>'}
 else if(B.menu==='party'){h=partyLines()+'<li data-c="back">Назад</li>'}
 else if(HERO_MENUS.includes(B.menu)){h=submenuHtml(B.menu)}
 else if(B.menu==='magic'){const dblL=menuHero()==='lumik'&&inTrance();const sil=hasStatus('silence')&&B.silence?B.silence.id:null;h=(dblL&&B.dbl&&B.dbl.first?`<li class="off"><span class="nm">Dbl Blk: выбрано ${esc(B.dbl.first.name)}. Выбери второе</span></li>`:'')+'<li data-c="attack">Attack'+styleShieldMark('weapon')+'</li>'+S.spellsOf(s,B.grade).filter(x=>x.open).map(x=>{const blocked=sil&&x.id===sil;const sh=styleShieldMark(styleKey({type:'spell',spell:x}));return `<li class="${blocked||B.heroMP<x.mp?'off':''}" data-sp="${x.id}" ${blocked?'data-silent="1"':''}><span class="nm">${esc(x.name)}${x.circle===2?' · II':x.circle===3?' · III':''}${blocked?' · тишина':''}${sh}</span> <span class="r">${x.mp} MP</span></li>`}).join('')+'<li data-c="back">Назад</li>'}
 else{const bag=s.inventory.bag;h=S.SHOP.map(x=>`<li class="${!(bag[x.id]>0)?'off':''}" data-it="${x.id}"><span class="nm">${x.ic} ${esc((S.itemName&&S.itemName(x))||x.nameRu||x.name)}</span> <span class="r">×${bag[x.id]||0}</span></li>`).join('')+(menuHero()==='lumik'&&inTrance()&&B.dbl&&B.dbl.first?'<li data-hc="dblone">Только '+esc(B.dbl.first.name)+'</li>':'')+'<li data-c="back">Назад</li>'}
 ul.innerHTML=h;ul.dataset.hero=menuHero();ul.dataset.menu=B.menu;
 $$('#cmd [data-sk]').forEach(li=>li.onclick=()=>{if(B.answered)return;const p=(li.dataset.sk||'').split('|');applyCompanionSkill(p[0],p[1])});
 $$('#cmd [data-c]').forEach(li=>li.onclick=()=>{const c=li.dataset.c;if(c==='attack')lockAction({type:'attack'});else if(c==='magic'){if(B.answered)return;B.menu='magic';cmd()}else if(c==='item'){if(B.answered)return;B.menu='item';cmd()}else if(c==='cskill'){if(B.answered)return;B.menu='cskill';cmd()}else if(c==='party'){if(B.answered)return;B.menu='party';cmd()}else if(c==='back'){B.menu='main';cmd()}else if(c==='ult')lockAction({type:'ultimate'});else if(c==='rule'){showRule();B.ruleFree=false;cmd()}});
 $$('#cmd [data-actor]').forEach(li=>li.onclick=()=>{B.actor=li.dataset.actor;B.menu='main';cmd()});
 $$('#cmd [data-sp]').forEach(li=>li.onclick=()=>{const sp=S.spellsOf(s,B.grade).find(x=>x.id===li.dataset.sp);
  if(menuHero()==='lumik'&&inTrance()){if(B.heroMP<sp.mp){UI.toast('Не хватает MP');return}if(!B.dbl||!B.dbl.first){B.dbl={first:{name:sp.name,act:{type:'spell',spell:sp},mp:sp.mp}};cmd();return}const f=B.dbl.first;if(B.heroMP<f.mp+sp.mp){UI.toast('Не хватает MP на второе заклинание');return}B.dbl=null;lockAction({type:'spell',spell:f.act.spell,spell2:sp});return}if(li.dataset.silent||(hasStatus('silence')&&B.silence&&B.silence.id===sp.id)){UI.toast('Тишина: это заклинание сейчас нельзя выбрать');return}if(B.heroMP<sp.mp){UI.toast('Не хватает MP');return}lockAction({type:'spell',spell:sp})});
 $$('#cmd [data-it]').forEach(li=>li.onclick=()=>useItem(li.dataset.it));
 bindHeroMenu();syncBackBar(ul)}
// r21: если в подменю героя список не помещается, «Назад» выносится отдельной строкой под список, чтобы липкая кнопка не закрывала пункты.
// Сам пункт li[data-c="back"] остаётся в #cmd и остаётся кликабельным: он ставится position:fixed под укороченный список внутри .cmdwin.
let backBarWatched=false;
function resetBackBar(ul,win,back){if(back){back.classList.remove('backout');back.style.position='';back.style.left='';back.style.top='';back.style.bottom='';back.style.width='';back.style.zIndex='';back.style.opacity='';back.style.height=''}
 if(ul)ul.style.maxHeight='';if(win){win.style.removeProperty('animation');win.style.removeProperty('transform')}}
function syncBackBar(ul){const win=ul&&ul.parentElement;if(!win)return;let bar=win.querySelector(':scope > .cmdback');if(bar)bar.hidden=true;
 const back=ul.querySelector(':scope > li[data-c="back"]');const heroSub=!!(ul.dataset.hero&&ul.dataset.menu&&ul.dataset.menu!=='main'&&HERO_MENUS.includes(ul.dataset.menu));
 resetBackBar(ul,win,back);
 if(!back||!heroSub)return;
 if(ul.scrollHeight<=ul.clientHeight+1)return;
 win.style.setProperty('animation','none','important');win.style.setProperty('transform','none','important');
 const h0=ul.clientHeight,bh=back.getBoundingClientRect().height||36;
 ul.style.maxHeight=Math.max(60,h0-bh-4)+'px';
 const ur=ul.getBoundingClientRect(),wr=win.getBoundingClientRect();
 let top=ur.bottom+4;const maxTop=Math.min(wr.bottom-4,innerHeight-2)-bh;if(top>maxTop)top=maxTop;
 back.classList.add('backout');back.style.position='fixed';back.style.left=ur.left+'px';back.style.width=ur.width+'px';back.style.top=top+'px';back.style.bottom='auto';back.style.zIndex='13';back.style.opacity='0';
 if(!bar){bar=document.createElement('div');bar.className='cmdback';bar.setAttribute('aria-hidden','true');win.appendChild(bar)}
 bar.textContent=back.textContent;bar.hidden=false;const bq=bar.getBoundingClientRect();back.style.top=bq.top+'px';back.style.left=bq.left+'px';back.style.width=bq.width+'px';back.style.height=bq.height+'px';
 if(!backBarWatched){backBarWatched=true;const again=()=>{const u=$('#cmd');if(u&&u.querySelector(':scope > li.backout'))syncBackBar(u)};
  window.addEventListener('resize',again);window.addEventListener('scroll',again,true)}}
function showRule(){const q=B.qs[B.idx];const p=GEN.hintParts?GEN.hintParts(q.gen,q):{why:GEN.L[q.gen]||'',typ:'',ex:''};
 const d=document.createElement('div');d.className='fb rule';d.innerHTML=`<b>Подсказка</b><div>${esc(p.why)}</div>${p.typ?`<div style="margin-top:6px">${esc(p.typ)}</div>`:''}${p.ex?`<div style="margin-top:6px">${esc(p.ex)}</div>`:''}<div class="sub">Подсказка не повторяет урок и не называет ответ этого вопроса.</div>`;$('#fb').prepend(d)}
function actType(act){if(!act||act.type==='attack')return 'attack';if(act.type==='ultimate')return 'ultimate';if(act.type==='spell')return (act.spell&&act.spell.land>=0)?'land':'spell';return 'attack'}
function actElem(act){if(!act||act.type==='ultimate')return 'ultimate';if(act.type==='attack'){if(act.holy)return 'light';if(act.swdMag&&act.spell)return actElem({type:'spell',spell:act.spell});return B.weaponElem||'phys'}if(act.type==='spell'&&act.spell){if(act.spell.element)return act.spell.element;const names=(P().spells&&P().spells.elements)||{};if(act.spell.name&&names[act.spell.name])return names[act.spell.name];return act.spell.land>=0?'earth':'spark'}return 'phys'}
function styleKey(act){if(!act||act.type==='attack')return 'weapon';if(act.type==='ultimate')return 'ultimate';if(act.type==='spell'){const el=actElem(act);return el||'spark'}return 'weapon'}
function styleShieldOn(){return !!(B&&(B.kind==='class'||B.kind==='mini'||B.kind==='sboss'||B.kind==='boss'||B.kind==='fast'))}
function styleName(k,cas){if(!k)return '';const dat={weapon:'оружию',spark:'Искре',ultimate:'ульте',earth:'магии земли',fire:'огню',ice:'льду',lightning:'молнии',light:'свету',wind:'ветру',water:'воде',phys:'удару'};const gen={weapon:'оружия',spark:'Искры',ultimate:'ульты',earth:'магии земли',fire:'огня',ice:'льда',lightning:'молнии',light:'света',wind:'ветра',water:'воды',phys:'удара'};const m=cas==='ot'?gen:dat;return m[k]||((cas==='ot'?'приёма «':'приёму «')+k+'»')}
function styleShieldMark(key){return (styleShieldOn()&&B.styleShield&&B.styleShield===key)?' · щит, слабо':''}
function fightHasPhases(){return !!(B&&B.mon&&B.mon.phases&&(B.kind==='boss'||B.kind==='class'||B.kind==='fast'||B.kind==='sboss'))}
function phaseGuard(){const g=(B.mon&&B.mon.guard)||{weakTo:[],resist:[],immune:[]};if(B&&(B.kind==='class'||B.kind==='fast')&&B.mon&&B.mon.phases){const p=B.mon.phases[phase()];if(p&&(p.weakTo||p.resist||p.immune))return {weakTo:p.weakTo||[],resist:p.resist||[],immune:p.immune||[],text:p.text||''}}return g}

function isFireAct(act){const eq=(B.s.inventory.equipped||{}).weapon;return eq==='staff_heat'&&act&&act.type==='attack'}
function fillVoice(tpl,v){return String(tpl||'').replace(/\$\{hint\}/g,v.hint||'').replace(/\$\{alt\}/g,v.alt||'').replace(/\$\{what\}/g,v.what||'').replace(/\$\{reason\}/g,v.reason||'')}
function pickVoice(kind,vars){
  const hid=(B.actor&&B.actor!=='lumik')?B.actor:((B.hi&&B.hi.id)||S.hero(B.s).id||'lumik');
  const pack=(S.VOICES||(S.game().heroes&&S.game().heroes.voices)||{})[hid]||(S.VOICES||{}).lumik||{};
  const arr=pack[kind]||[];if(!arr.length)return '';
  let i=Math.floor(Math.random()*arr.length);if(arr[i]===B.lastSay&&arr.length>1)i=(i+1)%arr.length;
  const text=fillVoice(arr[i],vars||{});B.lastSay=arr[i];return text}
/* r17: реплика сама прячется через 4 с и по тапу */
let sayTimer=0;
function hideSay(){const el=$('#herosay');if(el){el.hidden=true}clearTimeout(sayTimer)}
function say(text){const el=$('#herosay');if(!el||!text)return;el.hidden=false;el.textContent=text;if(!el.__tapHide){el.__tapHide=1;el.addEventListener('click',hideSay)}clearTimeout(sayTimer);sayTimer=setTimeout(hideSay,window.__sayMs||4000)}
function openingSay(){
  const t=(B.mon&&B.mon.tells)||{};const g=(B.mon&&B.mon.guard)||{};
  const best=t.guessBest||(g.weakTo&&g.weakTo[0])||'spell';
  const hint={spell:'магией',attack:'оружием',land:'заклинанием этой земли',fire:'магией огня'}[best]||'магией';
  const line=pickVoice('guess',{hint})||('Кажется, '+hint+' будет эффективней!');
  say(styleShieldOn()?(line+' Но один и тот же приём подряд проходит слабо. Чередуй оружие и магию.'):line)}
function bindKeypad(){
  const inp=$('#ansin');if(!inp)return;inp.focus();
  $$('#kpad [data-k]').forEach(btn=>btn.onclick=()=>{const k=btn.dataset.k;if(k==='ok'){answer(inp.value);return}if(k==='bs'){inp.value=inp.value.slice(0,-1);return}if(k==='−'){inp.value=inp.value.startsWith('-')?inp.value.slice(1):('-'+inp.value);return}inp.value+=k});
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();answer(inp.value)}}}
function useItem(id){const s=B.s,bag=s.inventory.bag;if(!(bag[id]>0)||B.answered)return;const it=S.SHOP.find(x=>x.id===id);const e=it.effect;
 const hs=$('#herosay');if(hs){hs.hidden=true;hs.textContent=''}
 if(e.type==='hint'){if(B.phase!=='answer'||B.ruleShown){UI.toast(B.phase!=='answer'?'Сначала выбери приём, затем читай свиток':'Свиток можно прочитать до ответа, один раз за вопрос');return}showRule();B.ruleShown=true;B.hinted=true;bag[id]--;S.saveStudent(s);B.menu='main';cmd();stat();return}
 if(e.type==='second'){UI.toast('Перо срабатывает само: после ошибки появится кнопка «Второй шанс»');B.menu='main';cmd();return}
 if(e.type==='heal'||e.type==='mana'){
  bag[id]--;S.saveStudent(s);
  if(e.type==='heal'){const add=S.healAmount?S.healAmount(it,B.heroMax):(e.pct?Math.max(1,Math.round(B.heroMax*e.pct)):(+e.value||0));B.heroHP=Math.min(B.heroMax,B.heroHP+add);pop($('#hero'),'+'+add,'heal');try{SZFX&&SZFX.play({id:'potion',elem:'heal',hit:'heal',kind:'heal',target:'hero'})}catch(x){}}
  else{B.heroMP=Math.min(B.mpMax,B.heroMP+e.value);pop($('#hero'),'+'+e.value+' MP','heal');try{SZFX&&SZFX.play({id:'ether',elem:'heal',hit:'heal',kind:'heal',target:'hero'})}catch(x){}}
  B.answered=true;B.menu='main';cmd();stat();
  later(()=>{try{enemyStrike(false);stat()}catch(x){try{console.error('potion turn',x)}catch(_){}}/* r17: ход после зелья запускается, даже если удар врага бросил исключение */later(()=>{if(!B)return;if(B.heroHP<=0)return end(false);B.turns=(B.turns||0)+1;beginTurn()},700)},400);
  return}
 bag[id]--;S.saveStudent(s);B.menu='main';cmd();stat()}

const SZFX=window.SZFX={
  reduced(){try{return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}catch(e){return false}},
  layer(){const a=$('#arena');if(!a)return null;let l=$('#fxlayer');if(!l){l=document.createElement('div');l.id='fxlayer';l.setAttribute('aria-hidden','true');a.appendChild(l)}return l},
  markup(spec){
    const el=spec.elem||'spark',id=spec.id||'spark';
    let h=0;for(let i=0;i<id.length;i++)h=(h*33+id.charCodeAt(i))&255;
    const n=4+(h%3);
    if(el==='lightning')return `<svg class="szfx-svg szfx-bolt" viewBox="0 0 80 130"><polyline points="${18+(h%12)},4 42,36 16,48 58,92 28,128" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/></svg>`+Array.from({length:4},(_,i)=>`<i class="szfx-spark" style="--i:${i};--s:${(h+i*40)%80}"></i>`).join('');
    if(el==='light')return `<div class="szfx-burst"></div><div class="szfx-ray" style="--r:${h%20}"></div>`+Array.from({length:5},(_,i)=>`<i class="szfx-spark szfx-glint" style="--i:${i}"></i>`).join('');
    if(el==='wind')return Array.from({length:3},(_,i)=>`<i class="szfx-swoosh" style="--i:${i};--s:${(h+i*50)%70}"></i>`).join('');
    if(el==='nature')return Array.from({length:5},(_,i)=>`<i class="szfx-leaf" style="--i:${i};--s:${(h+i*37)%90}"></i>`).join('');
    if(el==='earth')return `<div class="szfx-ring"></div>`+Array.from({length:4},(_,i)=>`<i class="szfx-rock" style="--i:${i}"></i>`).join('');
    if(el==='fire')return `<div class="szfx-meteor"></div>`+Array.from({length:4},(_,i)=>`<i class="szfx-flame" style="--i:${i}"></i>`).join('');
    if(el==='water')return `<div class="szfx-ripple"></div><div class="szfx-ripple d2"></div>`+Array.from({length:4},(_,i)=>`<i class="szfx-drop" style="--i:${i}"></i>`).join('');
    if(el==='ice')return Array.from({length:5},(_,i)=>`<i class="szfx-crystal" style="--i:${i};--s:${(h+i*28)%80}"></i>`).join('');
    if(el==='steel')return `<div class="szfx-slash"></div><div class="szfx-slash alt"></div>`;
    if(el==='shield')return `<div class="szfx-bubble"></div><div class="szfx-ring"></div>`;
    if(el==='heal')return Array.from({length:6},(_,i)=>`<i class="szfx-mote" style="--i:${i}"></i>`).join('');
    if(el==='typeless')return `<div class="szfx-glyph"></div><div class="szfx-ring"></div>`;
    if(el==='ultimate')return Array.from({length:6},(_,i)=>`<i class="szfx-star" style="--i:${i};--s:${(h+i*41)%90}"></i>`).join('')+`<div class="szfx-burst ult"></div>`;
    if(el==='weapon')return `<div class="szfx-slash"></div><div class="szfx-impact"></div>`;
    /* spark default */
    return Array.from({length:n},(_,i)=>`<i class="szfx-spark" style="--i:${i};--s:${(h+i*29)%90}"></i>`).join('')+`<div class="szfx-burst sm"></div>`;
  },
  play(spec){
    spec=spec||{};
    const lay=this.layer();if(!lay)return null;
    if(!window.__keepFx){while(lay.firstChild)lay.removeChild(lay.firstChild)}
    const el=spec.elem||spec.element||'spark';
    const hit=spec.hit||'normal';
    const circle=Math.max(1,+(spec.circle)||1);
    const kind=spec.kind||'spell';
    const id=spec.id||spec.spellId||(kind==='ultimate'?'ultimate':(kind==='attack'?'attack':'spark'));
    const node=document.createElement('div');
    const fxid=id+'|c'+circle+'|'+hit;
    node.className=['szfx','szfx-'+el,'szfx-hit-'+hit,'szfx-c'+circle,'szfx-id-'+id,this.reduced()?'szfx-reduced':''].filter(Boolean).join(' ');
    node.setAttribute('data-fx',fxid);
    node.setAttribute('data-elem',el);
    node.setAttribute('data-hit',hit);
    node.setAttribute('data-spell',id);
    node.setAttribute('data-circle',String(circle));
    node.setAttribute('data-kind',kind);
    if(spec.target==='hero')node.classList.add('szfx-onhero');
    node.innerHTML=this.markup({elem:el,id,hit,circle});
    lay.appendChild(node);
    try{window.SZSFX&&SZSFX.cast({elem:el,hit,circle,kind})}catch(e){}
    const ms=this.reduced()?300:(kind==='ultimate'?1100:850);
    if(!window.__keepFx)later(()=>{if(node.parentNode)node.parentNode.removeChild(node)},ms);
    return node;
  }
};
function strikeKind(missed,ctx,act){
  if(missed)return 'miss';
  if(B&&B._resist==='immune')return 'immune';
  if(B&&B._resist==='resist')return 'resist';
  if(B&&B._styleShielded)return 'shield';
  if(B&&B._weak)return 'weak';
  if(ctx&&ctx.tier)return 'crit';
  if(act&&act.spell&&act.spell.effect==='shield')return 'buff';
  return 'normal';
}

function pop(el,text,cls=''){const a=$('#arena'),r=el.getBoundingClientRect(),ar=a.getBoundingClientRect();const d=document.createElement('div');d.className='dmgw '+cls;d.textContent=text;d.style.left=(r.left-ar.left+r.width*.35)+'px';d.style.top=(r.top-ar.top+r.height*.15)+'px';a.appendChild(d);later(()=>d.remove(),1500)}
function bolt(magic){const a=$('#arena'),ar=a.getBoundingClientRect(),h=$('#hero').getBoundingClientRect(),m=$('#mon').getBoundingClientRect();const b=document.createElement('div');b.className='bolt'+(magic?' magic':'');a.appendChild(b);
 const x0=h.left-ar.left+h.width*.2,y0=h.top-ar.top+h.height*.35,x1=m.left-ar.left+m.width*.5,y1=m.top-ar.top+m.height*.4;
 b.animate([{transform:`translate(${x0}px,${y0}px) scale(.6)`,opacity:1},{transform:`translate(${x1}px,${y1}px) scale(1.4)`,opacity:1},{transform:`translate(${x1}px,${y1}px) scale(2.4)`,opacity:0}],{duration:520,easing:'ease-in'});b.style.left=0;b.style.top=0;later(()=>b.remove(),540)}
function flash(el,cls){if(!el||!cls)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function ultFx(){if(window.SZFX){SZFX.play({id:'ultimate',elem:'ultimate',hit:'normal',circle:3,kind:'ultimate'});return}const a=$('#arena')||document.body;for(let i=0;i<8;i++)later(()=>{const m=document.createElement('div');m.className='meteor';m.style.left=(15+Math.random()*60)+'%';m.style.top='-20px';a.appendChild(m);m.animate([{transform:'rotate(35deg) translate(0,0)'},{transform:'rotate(35deg) translate(0,420px)'}],{duration:800,easing:'ease-in'});later(()=>m.remove(),850)},i*70)}

function showQ(){const q=B.qs[B.idx];if(!q)return;B.qT0=Date.now();B.answered=false;B.ruleShown=false;B.retry=false;
 if($('#qhead'))$('#qhead').textContent=qHeadText(q);
 $('#vis').innerHTML=q.vis?`<div class="figs">${q.vis.grids.map(([a,b,n])=>`<div><div class="cells" style="grid-template-columns:repeat(${a},20px)">${'<i style="width:20px;height:20px"></i>'.repeat(a*b)}</div>${n?`<b>Фигура ${n}</b>`:''}</div>`).join('')}</div>`:'';
 $('#qtext').textContent=q.q;$('#fb').innerHTML='';
 if(q.input){$('#opts').innerHTML=`<div class="keypadwrap"><input id="ansin" class="ansin" inputmode="decimal" autocomplete="off" aria-label="Ответ числом"><div class="keypad" id="kpad">${[1,2,3,4,5,6,7,8,9,'-',0,','].map(k=>`<button type="button" class="kbtn" data-k="${k}">${k}</button>`).join('')}<button type="button" class="kbtn" data-k="bs">Стереть</button><button type="button" class="kbtn gold" data-k="ok">ОК</button></div></div>`;}
 else {$('#opts').innerHTML=(Array.isArray(q.opts)?q.opts:[]).map((o,i)=>`<button class="opt" data-o="${i}" disabled>${esc(o)}</button>`).join('');}
 if(!B.saidHello){B.saidHello=true;openingSay()}
 const atb=$('#atb');atb.style.transition='none';atb.style.width='0';void atb.offsetWidth;const ms=hasStatus('slow')?1400:((P().battle&&P().battle.atbMs)||700);atb.style.transition=`width ${ms}ms linear`;atb.style.width='100%';
 later(()=>{if(!B)return;if(q.input)bindKeypad();$$('#opts .opt').forEach(b=>{b.disabled=false;b.onclick=()=>answer(b.textContent)});
  if(hasStatus('confuse'))later(()=>{if(!B||B.answered)return;const box=$('#opts');if(!box)return;const bs=GEN.shuffle([...box.children]);bs.forEach(b=>{box.appendChild(b);b.animate([{transform:'scale(.85)',opacity:.3},{transform:'none',opacity:1}],{duration:350})})},900);
  if(B.timer)startTimer()},ms);cmd();stat()}
function timeLimit(){let t=B.timer;const q=B.qs&&B.qs[B.idx];let mul=1;if(q&&q.steps===2)mul=1.3;if(q&&q.steps>=3)mul=1.6;if(q&&q.input&&P().input)mul*=(P().input.timeMul||1.25);t=t?Math.max(15,Math.round(t*mul)):0;
 if(hasStatus('yawn')){const p=fightHasPhases()?(B.mon.phases[phase()]||{}):{};const T=P().timer||{};const cut=(p.effect==='time_minus'&&T.phaseCutPct!=null)?Math.min(T.phaseCutMax||15,Math.round(t*(T.phaseCutPct||0.1))):(p.value||5);t=Math.max(8,t-cut)}
 return t}
function startTimer(){const lim=timeLimit();let left=lim;const tm=$('#tmb'),tt=$('#tmt');if(!tm||!tt)return;const upd=()=>{if(tt)tt.textContent=left+' с';if(tm)tm.style.width=100*left/lim+'%'};upd();clearInterval(B.tick);
 B.tick=setInterval(()=>{if(!B)return;left--;upd();if(left<=0){clearInterval(B.tick);answer(null)}},1000)}
function dmgFor(act,ctx){const SP=P().spells,m=B.skill;let d=B.unit; // сила уже в playerUnit, второй раз не умножаем (Б-4)
 if(act.type==='spell'){const sp=act.spell;let k;if(sp.circle===3&&sp.mult)k=sp.mult;else if(sp.circle===2)k=(sp.mult||2);else k=sp.land<0?(SP.baseMult||SP.base.mult||1.2):(SP.landMult||1.5);k+=m.spellMult||0;if(sp.land>=0)k+=m.landSpellMult||0;if(B.abil.has('doubleBeam'))k+=0.2;d*=k;if(sp.effect==='magDefMinus')d+= (sp.magDefMinus||10)}
 if(act.type==='ultimate')d=P().battle.ultimate.damage*(1+(m.ultMult||0)+(B.abil.has('starfallPlus')?0.5:0));
 const typ=actType(act);const elem=actElem(act);const g=phaseGuard();B._resist=null;B._weak=false;
 if(act.type!=='ultimate'){
  const ph=(B.kind==='class'||B.kind==='fast')&&B.mon&&B.mon.phases?B.mon.phases[phase()]:null;
  const em=S.elemMultFor?S.elemMultFor(B.mon,act.type==='attack'?'attack':'spell',elem,ph||g):1;
  d*=em;
  if(em===0){B._resist='immune'}else if(em>1){B._weak=true}else if(em>0&&em<1){B._resist='resist'}
  // поглощение (множитель 0 у огня Чешуйки трактуем как иммунитет, не лечим, в ТЗ «при желании можно заменить на поглощение»)
 }
 if(act.type==='spell'&&act.spell&&act.spell.effect==='breakShield'&&!B.sealUsed){B.styleShield=null;B.sealUsed=true}
 if(styleShieldOn()&&B.styleShield&&styleKey(act)===B.styleShield){d*=(B.kind==='mini'?0.5:0.25);B._styleShielded=true}else B._styleShielded=false;
 if(act.jump&&act.hcmd!=='jump')d*=1.5;
 if(act.holy)d*=1.2;
 if(act.swdMag&&act.spell){const SP=P().spells;let k=act.spell.land<0?(SP.baseMult||1.2):(SP.landMult||1.5);d*=k}
 return d}
function playStrike(act,hit,target){
  act=act||{type:'attack'};
  const sp=act.spell||{};
  const kind=act.type==='ultimate'?'ultimate':(act.type==='attack'?'attack':(sp.effect==='shield'&&hit==='buff'?'buff':'spell'));
  const elem=kind==='ultimate'?'ultimate':(kind==='attack'?'weapon':(kind==='buff'||sp.effect==='shield'?'shield':(sp.element||actElem(act)||'spark')));
  const id=kind==='ultimate'?'ultimate':(kind==='attack'?'attack':(sp.id||'spark'));
  const tgt=target||((kind==='buff'||elem==='shield'||elem==='heal'||hit==='heal'||hit==='buff')?'hero':'mon');
  if(window.SZFX)return SZFX.play({id,elem,hit:hit||'normal',circle:sp.circle||1,kind,target:tgt});
  try{window.SZSFX&&SZSFX[kind==='attack'?'hit':'magic']()}catch(e){}
  later(()=>bolt(kind!=='attack'),180);
}
function hitMonster(d,label,magic,info){d=Math.round(d);d=Math.max(d,0);B.monHP-=d;if(B.monHP<0)B.monHP=0;
 const act=(info&&info.act)||(B&&B.action)||{type:magic?'spell':'attack'};
 const hit=(info&&info.hit)||'normal';
 try{playStrike(act,hit)}catch(e){try{window.SZSFX&&SZSFX[magic?'magic':'hit']()}catch(x){}}
 flash($('#hero'),'lunge');if(B.tranceLeft>0&&magic)later(()=>{try{playStrike(act,hit)}catch(e){}},280);later(()=>{flash($('#mon'),'flash');pop($('#mon'),(label?label+' ':'')+'−'+d)},650)}


// второе заклинание: Dbl Blk (Люмик) хранит spell2 как само заклинание, Dbl Wht (Эля) хранит dbl2 как действие
function secondAct(x){if(!x)return null;if(x.type)return x;return {type:'spell',spell:x}}
function secondName(a){return (a&&a.spell&&a.spell.name)||(a&&(a.label||a.name))||'второе заклинание'}
function actCost(a){if(!a)return 0;let c=0;if(a.mpCost)c+=a.mpCost;else if(a.type==='spell'&&a.spell)c+=a.spell.mp||0;else if(!a.type&&a.mp)c+=a.mp||0;if(a.spell2){const s2=secondAct(a.spell2);c+=s2.mpCost||((s2.spell&&s2.spell.mp)||0)}if(a.dbl2)c+=actCost(a.dbl2);return c}
function heroSecondDmg(a2){let d=dmgFor(a2);try{d=heroDamageMod(a2,d)}catch(e){}return Math.max(1,Math.round(d))}
function answer(text){if(!B||B.answered)return;B.answered=true;clearInterval(B.tick);const q=B.qs[B.idx];
 const ok=q.input?(S.answersMatch?S.answersMatch(text,q.a,q):S.answersEqual(text,q.a)):text===q.a;
 try{if(window.SZ_CLOUD&&SZ_CLOUD.pushEvent)SZ_CLOUD.pushEvent({event_type:'answer',topic:(q.topic&&q.topic.id)||(B.topic&&B.topic.id)||'',question_key:(q.gen||'')+':'+(B.idx||0),correct:!!ok,duration_ms:Math.max(0,Date.now()-(B.qT0||B.t0||Date.now())),grade:(B.s&&B.s.grade)||B.grade||3,subject:B.subj||'math',input_mode:!!q.input,battle_kind:B.kind||'test'})}catch(e){}
 $$('#opts .opt').forEach(b=>{b.disabled=true;if(ok&&b.textContent===q.a)b.classList.add('right');else if(b.textContent===text)b.classList.add('wrong')});
 const inp=$('#ansin');if(inp)inp.disabled=true;
 const act=B.action||{type:'attack'};const cost=actCost(act);B.heroMP=Math.max(0,B.heroMP-cost);
 if(act.type==='spell'&&act.spell.effect==='shield')B.shield=true;
 if(ok){B.correct++;B.streak++;B.bestStreak=Math.max(B.bestStreak,B.streak);B.charge++;
  const ctx={B,s:B.s,stats:B.stats,skill:B.skill,streak:B.streak,action:act,tier:null,dmg:dmgFor(act),forceSuper:!!B.dayUlt};
  if(act.type==='ultimate')B.charge=0;
  SZB.run('crit',ctx);SZB.run('damage',ctx);if(B.dayUlt)B.dayUlt='used';
   let hres={done:false};try{hres=heroResolve(act)||hres}catch(e){try{console.error('heroResolve',e)}catch(x){}}
   if(hres.done){
    const T0=P().battle.trance;const wasT=B.tranceLeft>0;if(wasT)B.tranceLeft--;
    if(!wasT){B.trance+=T0.perCorrect+(B.skill.tranceBonus||0)+(B.abil.has('clearMind')?10:0);if(B.trance>=T0.max){const hid=fightHero();if(hid==='aglaya'){B.trance=Math.max(0,T0.max-1)}else{B.trance=0;B.tranceLeft=T0.answers;later(()=>{pop($('#hero'),'Транс!','heal')},700)}}}
    if(act.dbl2&&act.dbl2.type==='spell'&&!act.dbl2.support){const d2=heroSecondDmg(act.dbl2);hitMonster(d2,secondName(act.dbl2),true,{act:act.dbl2,hit:'normal'})}
    const L0=S.addSparks(B.s,1);for(const id of L0){B.learned.push(id);UI.toast('Выучена способность: '+S.ABIL[id].name)}
   $('#fb').innerHTML='<div class="fb ok">Верно! '+esc(q.why)+'</div>';B.menu='main';
    later(next,1500);B.log.push({q:q.q,ok});cmd();stat();return}
   try{ctx.dmg=heroDamageMod(act,ctx.dmg)}catch(e){try{console.error('heroDamageMod',e)}catch(x){}}
  let missed=false;
  if(act.type!=='ultimate'&&!B.prevMiss&&!window.__noMiss){const p=S.missChance(B.s,B.kind,q.topic,fightHero());if(Math.random()<p){missed=true;ctx.dmg=0;B.prevMiss=true}}
  else if(!missed)B.prevMiss=false;
  if(q.input&&!missed&&P().input)ctx.dmg=Math.round(ctx.dmg*(P().input.damageBonus||1.25));
  if(!missed&&B._resist&&!B.toldResist){B.toldResist=true;const typ=actType(act);const alt=typ==='attack'?'магией':'оружием';const what=typ==='attack'?'обычному удару':typ==='land'?'заклинанию земли':'магии';const reason=((B.mon.tells||{}).resistLines||{})[typ]||((B.mon.tells||{}).immuneLines||{})[typ]||'удар прошёл слабо';say(pickVoice('resist',{alt,what,reason})||(B._resist==='immune'?('Он кажется неуязвим к '+what+'!'):('Надо бы попробовать ударить его '+alt+'.')))}
  if(missed&&!B.toldMiss){B.toldMiss=true;say(pickVoice('miss',{})||'Промах! Давай прицелимся иначе.')}
  const T=P().battle.trance;const wasTrance=B.tranceLeft>0;if(wasTrance)B.tranceLeft--;
  const sup=ctx.tier&&ctx.tier===P().battle.crit.tiers[0];if(ctx.tier)B.critXP+=sup?P().xp.superCritBonus:P().xp.critBonus;
  hitMonster(ctx.dmg,missed?'Промах!':(B._styleShielded?'Щит!':(B._resist==='immune'?'Не взяло':(B._resist==='resist'?'Слабо':(ctx.tier?ctx.tier.label:'')))),act.type!=='attack',{act,hit:strikeKind(missed,ctx,act)});
  if(B._styleShielded&&!missed){if(!B.toldStyleShield){B.toldStyleShield=true;say('Щит приёма! Этот удар прошёл слабо. Чередуй оружие и магию.')}}
  else if(!missed&&styleShieldOn()){
    if(!B.toldStyleSet){B.toldStyleSet=true;say('Он закрылся от этого приёма. В следующий раз выбери другой тип: оружие или магию.')}
    else {const el=$('#herosay');if(el){el.hidden=true;el.textContent=''}}
  }
  if(!missed&&styleShieldOn())B.styleShield=styleKey(act);
  if(!wasTrance){B.trance+=T.perCorrect+(ctx.tier?T.critBonus:0)+(B.skill.tranceBonus||0)+(B.abil.has('clearMind')?10:0);if(B.trance>=T.max){const hid=(B.hi&&B.hi.id)||'lumik';if(hid==='aglaya'){B.trance=Math.max(0,T.max-1)}else{B.trance=0;B.tranceLeft=T.answers;later(()=>{pop($('#hero'),'Транс!','heal');try{SZFX&&SZFX.play({id:'trance',elem:'heal',hit:'buff',kind:'buff',target:'hero'})}catch(x){}},700)}}}
  const L=S.addSparks(B.s,1+(sup?(P().battle.crit.tiers[0].sparks||0):0));for(const id of L){B.learned.push(id);UI.toast('Выучена способность: '+S.ABIL[id].name)}
  if(act.type==='ultimate')ultFx();
   try{heroAfterHit(act,missed)}catch(e){try{console.error('heroAfterHit',e)}catch(x){}}
   const second=act.spell2?secondAct(act.spell2):((act.dbl2&&act.dbl2.type==='spell'&&!act.dbl2.support)?act.dbl2:null);
   if(second&&!missed){later(()=>{if(!B||B.monHP<=0)return;const d2=heroSecondDmg(second);hitMonster(d2,secondName(second),true,{act:second,hit:'normal'});stat()},450)}
   if(act.hcmd==='throw'&&!missed){const bag=B.s.inventory.bag||{};const id=THROW_IDS.find(x=>bag[x]>0);if(id){bag[id]--;S.saveStudent(B.s)}}
  $('#fb').innerHTML=`<div class="fb ok">${missed?'Верно, но удар не прошёл: промах! ':'Верно! '}${esc(q.why)}</div>`;B.menu='main';
  later(next,1500)}
 else{B.streak=0;B.turnErred=true;
  const sc=text!=null&&(B.scFree||(B.s.inventory.bag.feather>0));
  if(!sc)enemyStrike(true);
  $('#fb').innerHTML=`<div class="fb no">${text==null?'Время вышло.':'Не совсем.'}${sc?' Можно попробовать ещё раз, но в счёт верных пойдёт только первая попытка.':` Правильный ответ: <b>${esc(q.a)}</b><br>${esc(q.why)}`}</div><div style="margin-top:8px;text-align:right">${sc?`<button class="btn sm" id="retry">🪶 Второй шанс${B.scFree?'':' (перо)'}</button> `:''}<button class="btn sm gold" id="nextq">Дальше</button></div>`;B.menu='main';
  const nq=$('#nextq');if(nq){nq.onclick=next;UI.reveal&&UI.reveal(nq)};const rb=$('#retry');if(rb)rb.onclick=()=>secondTry(text)}
B.log.push({q:q.q,ok});cmd();stat()}
function secondTry(wrong){const q=B.qs[B.idx];if(B.scFree)B.scFree=false;else{B.s.inventory.bag.feather--;S.saveStudent(B.s)}B.retry=true;
 $('#fb').innerHTML='<div class="fb">Второй шанс: выбери другой ответ.</div>';
 $$('#opts .opt').forEach(b=>{if(b.textContent!==wrong){b.disabled=false;b.onclick=()=>{$$('#opts .opt').forEach(x=>{x.disabled=true;if(x.textContent===q.a)x.classList.add('right')});const ok=b.textContent===q.a;if(!ok)b.classList.add('wrong');
  if(ok)hitMonster(B.unit*0.5,'',false);
  $('#fb').innerHTML=`<div class="fb ${ok?'ok':'no'}">${ok?'Теперь верно! Урон есть, но в счёт верных идёт только первая попытка.':'Снова мимо.'} Правильный ответ: <b>${esc(q.a)}</b><br>${esc(q.why)}</div><div style="margin-top:8px;text-align:right"><button class="btn sm gold" id="nextq">Дальше</button></div>`;const nq=$('#nextq');if(nq){nq.onclick=next;UI.reveal&&UI.reveal(nq)};stat()}}})}
function ultFxStart(){ultFx();const d=Math.round(B.monMax*B.pre);later(()=>{pop($('#mon'),'☄ −'+d);flash($('#mon'),'flash')},700)}
function enemyStrike(erred){if(!B||B.enemyDidHit||B.monHP<=0)return;B.enemyDidHit=true;
 const ctx={B,hit:S.enemyDamage(B.kind,B.grade,!!erred)};
 if(B.shield){ctx.hit=0;B.shield=false}else if(erred&&B.errShield){ctx.hit=0;B.errShield=false}
 if(B.noCounter){ctx.hit=0;B.noCounter=false}else if(B.cover){ctx.hit=0;B.cover=false}
 SZB.run('heroHit',ctx);
 if(ctx.hit&&B.stance)ctx.hit=Math.max(1,ctx.hit-B.stance);
 B.heroHP=Math.max(0,B.heroHP-ctx.hit);
 if(B.heroHP<=0&&B.aura){B.aura=false;B.heroHP=Math.max(1,Math.round(B.heroMax*0.25));later(()=>{if(B){pop($('#hero'),'Aura!','heal');say('Aura: герой поднялся с '+B.heroHP+' HP.')}},600)}
 if(ctx.hit){const inf=monInflict();if(inf)applyStatus(inf)}
 flash($('#mon'),'lunge');later(()=>{if(!B)return;flash($('#hero'),ctx.hit?'hurt':'');pop($('#hero'),ctx.hit?'−'+ctx.hit:'Щит!','miss');if(!ctx.hit){try{SZFX&&SZFX.play({id:'guard',elem:'shield',hit:'shield',kind:'buff',target:'hero'})}catch(x){}}},250)}
function next(){if(!B)return;
 if(B.monHP<=0)return end(true);
 if(!B.enemyDidHit)enemyStrike(!!B.turnErred);
 stat();
 later(()=>{if(!B)return;if(B.heroHP<=0)return end(false);tickSilence();B.asked++;B.turns=(B.turns||0)+1;B.idx=B.asked;beginTurn()},B.turnErred?200:700)}
function hideFlee(){try{const f=$('#flee');if(f){f.hidden=true;f.disabled=true;f.style.pointerEvents='none'}}catch(e){}}
function showEndOverlay(b,won,res){
 try{(b.kind==='test'?testOverlay:bossOverlay)(b,won,res||{xp:0,landXP:0,crystals:0,stars:0,ev:[]})}catch(e){try{console&&console.error&&console.error(e)}catch(x){}}
}
function end(won){if(!B||B.ended)return;const b=B;b.ended=true;b.seconds=Math.round((Date.now()-b.t0)/1000);
 UI.battleEnded=true;UI.battleHash=location.hash;hideFlee();
 if(b.monHP<0)b.monHP=0;if(b.heroHP<0)b.heroHP=0;try{stat()}catch(e){}
 try{window.SZSFX&&SZSFX[won?'win':'lose']()}catch(e){}
 try{if(b.dayUlt==='used')b.s.streak.ultDay=S.today()}catch(e){}
 const asked=Math.max(1,b.asked+(b.answered?1:0));
 if(won){try{const L=S.addSparks(b.s,1)||[];for(const id of L){if((b.learned||[]).indexOf(id)<0)b.learned.push(id)}}catch(e){}}
 const extra={critXP:b.critXP,hinted:b.hinted,won,hpShare:b.heroMax?b.heroHP/b.heroMax:0};
 let res={xp:0,landXP:0,crystals:0,stars:0,ev:[]};
 try{
  res=b.kind==='test'?S.finishTest(b.s,b.topic,b.correct,asked,b.seconds,extra):(b.kind==='mini'||b.kind==='sboss')?S.finishMini(b.s,Object.assign({},b.mb||{},{kind:b.kind,isSubjectBoss:b.kind==='sboss'}),won,b.correct):S.finishBoss(b.s,b.grade,won,b.correct,!!(b.fast||b.kind==='fast'));
 }catch(e){try{console&&console.error&&console.error(e)}catch(x){}}
 try{if(window.SZ_CLOUD&&SZ_CLOUD.pushEvent)SZ_CLOUD.pushEvent({event_type:'battle_end',topic:(b.topic&&b.topic.id)||'',correct:!!won,duration_ms:Math.max(0,(b.seconds||0)*1000),grade:(b.s&&b.s.grade)||b.grade||3,subject:b.subj||'math',battle_kind:b.kind||'test'})}catch(e){}
 try{SZB.run('battleEnd',b,res)}catch(e){}
 try{UI.reload()}catch(e){}
 // таймеры награды не в общем списке later(): stopBattle/render не должны срывать экран победы
 const after=won?700:0;
 setTimeout(()=>{try{if(won){const m=$('#mon');if(m)m.classList.add('gone-mon')}}catch(e){}
  setTimeout(()=>showEndOverlay(b,won,res),won?900:300)},after)}

// ---------- экраны победы и поражения ----------
function fanfare(){try{window.SZSFX&&SZSFX.win()}catch(e){}}
function countUp(el,from,to){const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1200);el.textContent=Math.round(from+(to-from)*k);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function flyCrystals(n,fromEl,toEl){const r=fromEl.getBoundingClientRect(),t=toEl.getBoundingClientRect();for(let i=0;i<Math.min(n,15);i++){const c=document.createElement('span');c.className='crystal fly';document.body.appendChild(c);
 const x0=r.left+r.width/2+(Math.random()-.5)*60,y0=r.top+r.height/2+(Math.random()-.5)*40;c.animate([{transform:`translate(${x0}px,${y0}px) scale(.4)`,opacity:0},{transform:`translate(${x0+(Math.random()-.5)*120}px,${y0-80}px) scale(1.2)`,opacity:1,offset:.35},{transform:`translate(${t.left+10}px,${t.top+4}px) scale(.6)`,opacity:0}],{duration:1300+i*60,easing:'ease-in-out',fill:'forwards'});c.style.left=0;c.style.top=0;later(()=>c.remove(),1500+i*60)}}
function evHtml(res,b,opts){const ev=(res&&Array.isArray(res.ev))?res.ev:[];const skipTitle=!!(opts&&opts.skipTitle);const out=ev.map(e=>e.type==='item'?`<div class="win dark newcard" style="padding:8px 12px">${(e.item&&e.item.ic)||''} Трофей: <b>${esc((e.item&&((S.itemName&&S.itemName(e.item))||e.item.nameRu||e.item.name))||'')}</b></div>`:e.type==='sp'?`<div class="win dark newcard" style="padding:8px 12px">✦ Очки навыков +${e.n} <span class="sub">(${esc(e.why||'')})</span></div>`:e.type==='title'?(skipTitle?'':`<div class="win dark newcard" style="padding:8px 12px">🏅 Титул «${esc(e.title)}»</div>`):e.type==='streakSaved'?`<div class="win dark newcard" style="padding:8px 12px">⏳ Песочные часы сохранили серию дней</div>`:'');
 if(b&&Array.isArray(b.learned))out.push(...b.learned.map(id=>{const ab=S.ABIL&&S.ABIL[id];return ab?`<div class="win gold newcard" style="padding:8px 12px">Выучена способность: <b>${esc(ab.name)}</b></div>`:''}).filter(Boolean));return out.join('')}
function testOverlay(b,won,res){res=res||{};const s=UI.cur()||b.s;if(!s)return;const L=S.levelOf(s);const word=won?'ПОБЕДА!':'ОТСТУПЛЕНИЕ';
 const o=document.createElement('div');o.className='overlay victory';
 o.innerHTML=`<div class="inner">${won?'<div class="rays"></div>':''}<h1 class="ovtitle">${overlayTitleHtml(word)}</h1>
 <div class="center sub" style="font-size:16px">${esc((b.mon&&b.mon.name)||'')} ${won?'повержен':'устоял'} · тема «${esc((b.topic&&b.topic.topic)||'')}»</div>
 <div class="row" style="align-items:flex-start;margin-top:10px">
 <div class="win grow" style="min-width:260px"><div class="title-plate">Итоги испытания</div><table class="t"><tr><td>Верных ответов</td><td><b>${b.correct} из ${Math.max(b.asked,b.correct)}</b></td></tr><tr><td>HP героя</td><td>${Math.max(0,b.heroHP)} / ${b.heroMax}</td></tr><tr><td>Лучшая серия</td><td>${b.bestStreak}</td></tr><tr><td>Время</td><td>${Math.floor(b.seconds/60)} мин ${b.seconds%60} с</td></tr></table>
  <div class="stars3 center">${[1,2,3].map(i=>`<span class="${i<=res.stars?'':'off'}" style="animation-delay:${.4+i*.2}s;color:var(--gold)">★</span>`).join('')}</div>
  <div>Опыт героя <b style="color:var(--gold)">+${(res.xp||0)+(res.landXP||0)}</b>${res.repeat?' <span class="sub">(повтор темы: 10%)</span>':''}${res.hinted?' <span class="sub">(со свитком подсказки: вдвое меньше)</span>':''}</div><div class="bar xp" style="margin:6px 0"><b style="width:${100*L.into/L.need}%"></b></div><div class="sub">Уровень ${L.level} · до ${L.level+1} уровня осталось ${L.need-L.into} опыта</div>
  ${res.levelUp?`<div class="tag gold" style="margin-top:6px">Новый уровень: ${L.level}!</div>`:''}</div>
 <div class="win gold grow" style="min-width:260px"><div class="title-plate">Добыча</div>
  ${res.crystals?`<div class="lootrow"><span id="cfrom">${UI.crystal('big')}</span><div><div style="font-family:var(--font-title);font-size:34px">+${res.crystals}</div><div class="sub">кристаллов знаний</div></div></div>`:`<div class="sub">${won?'Кристаллы даются за первое прохождение темы.':'Для кристаллов нужно победить, доведя HP врага до нуля.'}</div>`}
  <div class="lootrow" style="margin-top:10px"><span class="sub">Баланс:</span><span class="balance">${UI.crystal()}<b id="cbal">${(s.crystals&&s.crystals.balance||0)-(res.crystals||0)}</b></span></div>
  ${evHtml(res,b)}
  ${res.newSpell?`<div class="win gold newcard" style="padding:10px 14px"><b>Новое заклинание!</b><br>◆ ${esc(res.newSpell)}</div>`:''}
  ${res.stageUp?`<div class="win gold newcard" style="padding:10px 14px"><b>Новый облик: ${esc(S.stageOf(s).name)}!</b></div>`:''}</div>
 <div class="center" style="width:220px"><img class="sprite idle" src="${(b.hi||S.subjectHeroInfo(s,'math')).img}" style="height:220px;margin:0 auto;${(b.hi||S.subjectHeroInfo(s,'math')).css}" alt=""></div></div>
 ${won?'':`<div class="win dark" style="font-size:17px">Победа считается по HP: нужно обнулить здоровье стража раньше, чем он обнулит ваше. Ошибка усиливает его удар. Повтори урок и попробуй снова!</div>`}
 <div class="center" style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${won?'':`<a class="btn" href="#/lesson/${b.topic.id}">Повторить урок</a><a class="btn" href="#/battle/${b.topic.id}" id="again">Ещё раз</a>`}<a class="btn gold" href="${b.mapBack||(S.mapHref&&S.mapHref(b.grade))||('#/map/'+b.grade)}" id="tomap">Назад к карте</a>${won&&S.shareUrl?`<a class="btn" id="shareprog" href="${S.shareUrl(s,((b.topic&&b.topic.topic)||(b.mon&&b.mon.name)||'бой')+': верных '+b.correct+', кристаллов '+(res.crystals||0))}" target="_blank" rel="noopener">Поделиться прогрессом</a>`:''}<a class="btn" href="#/profile">В профиль</a></div></div>`;
 document.body.appendChild(o);if(won&&res.levelUp)later(()=>{try{window.SZSFX&&SZSFX.levelup()}catch(e){}},900);
 const ag=o.querySelector('#again');if(ag)ag.onclick=e=>{e.preventDefault();UI.render()};
 if(res.crystals){later(()=>{flyCrystals(res.crystals,o.querySelector('#cfrom'),o.querySelector('#cbal'));later(()=>{countUp(o.querySelector('#cbal'),s.crystals.balance-res.crystals,s.crystals.balance);const bl=$('#bal');if(bl)bl.textContent=s.crystals.balance},900)},1200)}
 const lv=$('#lvl');if(lv)lv.textContent=`Ур. ${L.level} · ${S.stageOf(s).name}`}
function overlayTitleHtml(title){
  // буквы анимируются по одной, но слово не рвётся посередине (СМОТРИТЕЛЬ УСТО/ЯЛ)
  let i=0;
  return String(title||'').split(/(\s+)/).map(part=>{
    if(!part) return '';
    if(/^\s+$/.test(part)) return ' ';
    const letters=[...part].map(c=>`<span style="animation-delay:${(i++)*.05}s">${c===' '?'&nbsp;':c}</span>`).join('');
    return `<span class="oword">${letters}</span>`;
  }).join('');
}
function defeatHint(b,mini){
  if(mini)return 'Повтори темы этого раздела и попробуй снова, когда будешь готов.';
  const asked=Math.max(b.asked||0,b.correct||0);
  const errors=Math.max(0,asked-(b.correct||0));
  const few=!asked||errors<=1||(asked>=5&&errors/asked<=0.2);
  const hours=(b.mon&&b.mon.retryHours)||24;
  if(few)return 'Новая попытка через '+hours+' часа. Ошибок почти не было: в следующий раз чередуй оружие и магию по очереди и возьми большие зелья (обычные в запас босса не входят).';
  return 'Новая попытка через '+hours+' часа. Повтори темы, где были ошибки.';
}
function bossOverlay(b,won,res){const s=UI.cur();const o=document.createElement('div');o.className='overlay victory';const mini=b.kind==='mini';
 if(won){const f=document.createElement('div');f.className='whiteflash';document.body.appendChild(f);later(()=>f.remove(),1300);ultFx()}
 const nm=(b.mon.short||b.mon.name).toUpperCase();const title=won?`${nm} ПОВЕРЖЕН!`:`${nm} УСТОЯЛ`;
 o.innerHTML=`<div class="inner">${won?'<div class="rays"></div>':''}<h1 class="ovtitle">${overlayTitleHtml(title)}</h1>
 <div class="row" style="margin-top:14px;align-items:flex-start"><div class="win gold grow" style="min-width:260px"><div class="title-plate">${won?'Награды':'Итоги'}</div>
 <table class="t"><tr><td>Верных ответов</td><td><b>${b.correct}</b> из ${Math.max(b.asked,b.correct)}</td></tr><tr><td>HP героя</td><td>${Math.max(0,b.heroHP)} / ${b.heroMax}</td></tr><tr><td>Опыт</td><td style="color:var(--gold)">+${res.xp}</td></tr>${res.crystals?`<tr><td>Кристаллы</td><td>+${res.crystals}</td></tr>`:''}</table>
 ${won&&!mini&&b.mon&&b.mon.title?`<div class="win dark newcard">🌟 Звёздная аура и титул «${esc(b.mon.title)}»</div>`:''}
 ${won?'':`<div class="sub" id="defeathint" style="margin-top:8px">${defeatHint(b,mini)}</div>`}${evHtml(res,b,{skipTitle:!!(won&&!mini&&b.mon&&b.mon.title)})}</div>
 <div class="center" style="width:240px"><img class="sprite idle" src="${(b.hi||S.subjectHeroInfo(s,'math')).img}" style="height:240px;margin:0 auto;${(b.hi||S.subjectHeroInfo(s,'math')).css}${won?'filter:drop-shadow(0 0 18px #ffd66b);':''}" alt=""></div></div>
 <div class="center" style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn gold" href="${b.mapBack||(S.mapHref&&S.mapHref(b.grade))||('#/map/'+b.grade)}" id="tomap">Назад к карте</a>${won&&!mini?`<a class="btn" href="#/olymp/${b.grade}">В Башню Мудрецов</a>`:''}${won&&S.shareUrl?`<a class="btn" id="shareprog" href="${S.shareUrl(s,((b.mon&&(b.mon.name||b.mon.short))||'бой')+': верных '+b.correct+', кристаллов '+(res.crystals||0))}" target="_blank" rel="noopener">Поделиться прогрессом</a>`:''}<a class="btn" href="#/profile">В профиль</a></div></div>`;
 later(()=>document.body.appendChild(o),won?900:0)}


function potionCount(s){const b=(s.inventory&&s.inventory.bag)||{};return (b.potion_big||0)}
function potionAdviceHtml(s,g,opts){const adv=(P().combat&&P().combat.potionAdvice)||{};const forSboss=!!(opts&&opts.subjectBoss);
 const by=adv.byGrade||{}; const needClass=by[g]||by[String(g)]||((g===(adv.grade||3))?adv.min:null);
 if(!forSboss&&needClass==null)return '';const need=forSboss?(adv.min||6):needClass;const have=potionCount(s);const ready=have>=need;
 const body=forSboss
  ?`Большие зелья помогут, если будут ошибки или кончится время. При всех верных ответах бой предмета можно выиграть и со стартовым запасом. Чередуй оружие и магию по очереди. У тебя <b id="potcount">${have}</b> больших зелий.`
  :`Перед этим боссом возьми минимум ${need} больших зелий (обычные в этот запас не входят). У тебя <b id="potcount">${have} из ${need}</b>. ${ready?'Такого запаса достаточно, если отвечать верно и чередовать приёмы: оружие и магию по очереди.':'Больших зелий мало: загляни в лавку и купи большие.'} В бою чередуй оружие и магию: один и тот же приём подряд проходит слабо.`;
 return `<div class="fb ${ready||(forSboss&&have>0)?'ok':''}" id="potadvice" style="margin-top:10px">${body}
  <div class="row" style="margin-top:8px;gap:10px"><a class="btn" href="#/items" id="bossshop">В лавку за зельями</a></div></div>`}

// ---------- маршруты ----------
const qmarks=()=>{const a=$('#arena');for(let i=0;i<8;i++){const q=document.createElement('span');q.className='qm';q.textContent='?';q.style.left=(5+Math.random()*35)+'%';q.style.top=(30+Math.random()*50)+'%';q.style.animationDelay=Math.random()*4+'s';a.appendChild(q)}};
UI.route('battle',true,id=>{const t=S.topic(id),s=UI.cur();if(!S.canEnterBattle(s,t)){location.hash='#/lesson/'+(id||'');return null}
 UI.setBg('bg-battle');const m=S.guardFor(t,true);
 start({kind:'test',subj:(t.subject||t.subj||'math'),grade:t.grade,topic:t,land:t.land,mon:m,monMax:m.hp,sub:`Страж земли ${S.landName(t)}${t.bonus?' · бонусная тема':''}`,timer:0,qs:[],pool:[t],mapBack:S.mapHref(t.grade,t.subject||t.subj||'math')});
 return arenaHtml()},()=>{if(B)beginTurn()});
UI.route('boss',true,(g,mode)=>{g=+g;const s=UI.cur();const bs=S.bossState(s,g);const bd=S.classBoss(g);const F=S.FAST;UI.setBg('bg-boss');
 const cores=S.coresProgress(s,g);const coreLine=cores.map(c=>`${c.name}: ${c.p} из ${c.tot}`).join('; ');
 if(!bs.open||bs.wait>0||!mode){const h=Math.ceil(bs.wait/3600000);
  return UI.top('boss',{back:(S.mapHref&&S.mapHref(g))||('#/map/'+g)})+`<div class="row" style="align-items:center"><div class="win grow" style="min-width:280px"><div class="title-plate">${esc(bd.home)}</div><h3>${esc(bd.name)}</h3><div style="font-size:17px">${esc(bd.desc)}</div>
  ${!bs.open?`<div class="fb no">Босс класса откроется, когда будут пройдены четыре основных предмета этого класса. Сейчас ${coreLine}. Бонусные темы не нужны.</div>`:bs.wait>0?`<div class="fb no">Новая попытка будет доступна примерно через ${h} ч.</div>`:''}
  <div class="sub" style="margin-top:8px">Это итоговое испытание по четырём основным предметам ${g} класса. Задания берутся только из этих предметов и зависят от героя, которым ходишь. Победа по HP: нужно обнулить здоровье босса раньше, чем он обнулит ваше. Враг бьёт каждый ход. Без зелий лечения обычная комплектация бой не выдерживает. На ответ ${bd.timeSec} секунд, снаряжение добавляет время. Неверный тип атаки и слабый герой тоже могут привести к поражению.</div>
  ${potionAdviceHtml(s,g)}
  ${bs.open?(S.riteDone&&S.riteDone(s,g)?`<div class="fb ok" id="ritedone" style="margin-top:10px">Посвящение пройдено. Есть метка «готов к испытанию класса». Слабости босса меняются по фазам: молния Люмика, затем свет Миры, затем ветер Киры; к прежней слабости он становится устойчив.</div>`:(S.riteReady&&S.riteReady(s,g)?`<div class="fb" style="margin-top:10px">Перед боем пройдите посвящение класса. Оно бесплатное и одно на этот класс.</div><div style="margin-top:8px"><button class="btn gold" id="ritego" type="button">Пройти посвящение</button></div>`:`<div class="fb no" id="ritewait" style="margin-top:10px">${esc((S.riteHint&&S.riteHint(s,g))||"Для посвящения нужен более высокий облик Люмика.")}</div>`)):''}
  ${bs.open&&bs.wait<=0?`<div class="fb" style="margin-top:10px">Начатый бой засчитывается как попытка: если уйти с боя, следующая попытка будет через ${bd.retryHours} часа.</div>
  <div class="row" style="margin-top:12px;gap:10px"><a class="btn gold pulse" href="#/boss/${g}/go" id="bossgo">В бой: победа по HP, возьми зелья</a>
  ${bs.fast?`<a class="btn" href="#/boss/${g}/fast" id="bossfast">⚡ Ускоренный бой: ${esc(S.ULTIMATE)} сразу снимает ${Math.round(F.ultimateShare*100)}% HP, дальше победа по оставшемуся здоровью</a>`:`<span class="sub">⚡ Ускоренный бой откроется за серию ${F.streakDays} дней подряд (сейчас ${s.streak.days}).</span>`}</div>`:''}
  <a class="btn" href="${(S.mapHref&&S.mapHref(g))||('#/map/'+g)}" style="margin-top:12px">Назад к карте</a></div><img class="sprite" src="${bd.img}" style="width:min(380px,90%);margin:0 auto" alt=""></div>`}
 const fast=mode==='fast'&&bs.fast;const st=S.stats(s);const abil=S.activeAbilities(s);
 S.startBoss(s,g,fast);
 const extra=Math.min((P().timer&&P().timer.cap&&P().timer.cap[String(g)])||S.game().items.timeCap||15,st.time+(abil.has('hourglass')?5:0)+Math.floor((st.speed||0)/2));
 const tmr=S.battleTime?S.battleTime(fast?'fast':'class',g,extra):(bd.timeSec+extra);
 start({kind:fast?'fast':'class',grade:g,land:-1,mon:bd,monMax:bd.hp,fast,pre:fast?F.ultimateShare:0,sub:`${bd.home} · ${fast?'ускоренный бой':'итоговое испытание класса'} ${g} класса`,timer:tmr,qs:[],pool:mixBossPool(S.classBossPool(g),0.2),mapBack:(S.mapHref&&S.mapHref(g))||('#/map/'+g)});
 return arenaHtml()},()=>{const rg=$('#ritego');if(rg)rg.onclick=()=>{const s=UI.cur();const gg=+(location.hash.split('/')[2]||s.grade);if(S.riteReady(s,gg)){S.applyRite(s,gg);UI.render()}};if(B){qmarks();if(B.pre)ultFxStart();beginTurn()}});
UI.route('mini',true,key=>{const s=UI.cur();const mb=S.miniFor(key);if(!mb){location.hash=(S.mapHref&&S.mapHref(s.grade))||('#/map/'+s.grade);return null}const subj=mb.subject||mb.subj||'math';if(subj&&subj!=='math'){location.hash='#/wmini/'+subj+'/'+(mb.grade||s.grade)+'/'+(mb.id||mb.key);return null}const ms=S.miniState(s,mb);UI.setBg('bg-boss');
 if(!ms.open){const names=mb.lands.map(l=>S.D.lands[mb.grade][l].name).join(', ');
  return UI.top('mini',{subj:'math',back:(S.mapHref&&S.mapHref(mb.grade))||('#/map/'+mb.grade)})+`<div class="row" style="align-items:center"><div class="win grow" style="min-width:280px"><div class="title-plate">Мини-босс · ${esc(mb.section)}</div><h3>${esc(mb.name)}</h3><div style="font-size:17px">${esc(mb.desc)}</div>
  <div class="fb no">Плясун ждёт в конце раздела. Сначала пройди обязательные темы земель: ${esc(names)}.</div><div class="sub">${mb.questions} вопросов по темам раздела, победа по HP, враг бьёт каждый ход. Награда: ${mb.reward.crystals} кристаллов и ${mb.reward.skillPoints} очка навыков.</div>
  <a class="btn" href="${(S.mapHref&&S.mapHref(mb.grade))||('#/map/'+mb.grade)}" style="margin-top:12px">Назад к карте</a></div><img class="sprite" src="${mb.img}" style="width:min(340px,90%);margin:0 auto" alt=""></div>`}
 const pool=S.topicsOf(mb.grade).filter(t=>t.gen&&!t.bonus&&mb.lands.includes(t.land));
 start({kind:'mini',mb,grade:mb.grade,land:-1,mon:Object.assign({short:mb.name},mb),monMax:mb.hp,sub:`Мини-босс · ${mb.section}`,timer:0,qs:[],pool});
 return arenaHtml()},()=>{if(B)beginTurn()});

UI.route('wmini',true,(subj,g,id)=>{g=+g;const s=UI.cur();const W=window.SZ_WORLD||{};const mp=W.maps&&W.maps[subj+'-'+g];
 const raw=(mp&&mp.minis||[]).find(m=>m&&(m.id===id||m.key===id));const back='#/wmap/'+subj+'/'+g;
 if(!raw){location.hash=back;return null}
 const mb=Object.assign({key:raw.id,grade:g,reward:raw.reward||{xp:60,crystals:30,skillPoints:2},section:raw.section||raw.desc||''},raw);
 const topics=S.topicsOf(g,subj).filter(tt=>tt.gen&&!tt.bonus&&(mb.lands||[]).includes(tt.land));
 const open=(mb.lands||[]).every(l=>{const req=S.topicsOf(g,subj).filter(tt=>tt.land===l&&!tt.bonus);return req.length&&req.every(tt=>S.isPassed(s,tt.id))});
 UI.setBg('bg-boss');
 if(!open||!topics.length){return UI.top('mini',{back,subj})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">${esc(mb.name)}</div><div class="fb no">Сначала пройди обязательные темы земель этого раздела, в банке должны быть задания.</div><a class="btn" href="${back}">К карте</a></div>`}
 start({kind:'mini',subj,mb,grade:g,land:-1,mon:Object.assign({short:mb.name,img:mb.img,name:mb.name,hp:mb.hp},mb),monMax:mb.hp,sub:'Мини-босс · '+(mb.section||mb.name),timer:0,qs:[],pool:topics,mapBack:back});
 return arenaHtml()},()=>{if(B)beginTurn()});
UI.route('wboss',true,(subj,g,mode)=>{g=+g;const s=UI.cur();const W=window.SZ_WORLD||{};const mp=W.maps&&W.maps[subj+'-'+g];const back='#/wmap/'+subj+'/'+g;
 const boss=S.subjectBoss? (S.subjectBoss(subj,g)||(mp&&mp.boss)): (mp&&mp.boss);if(!boss){location.hash=back;return null}
 const topics=S.topicsOf(g,subj).filter(tt=>tt.gen&&!tt.bonus);
 const all=(mp.lands||[]).every((L,i)=>{const req=S.topicsOf(g,subj).filter(tt=>tt.land===i&&!tt.bonus);return !req.length||req.every(tt=>S.isPassed(s,tt.id))});
 UI.setBg('bg-boss');
 if(!all||!topics.length){return UI.top('boss',{back,subj})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">${esc(boss.name||boss.short||'')}</div><div class="fb no">Босс откроется, когда будут пройдены обязательные темы всех земель этой карты.</div><a class="btn" href="${back}">К карте</a></div>`}
 if(!mode){
  const wait=((s.mini||{})['sboss-'+subj+'-'+g]||{}).nextAt;const left=wait?Math.max(0,new Date(wait)-Date.now()):0;
  return UI.top('boss',{back,subj})+`<div class="row" style="align-items:center"><div class="win grow" style="min-width:280px"><div class="title-plate">${esc(boss.home||boss.section||'')}</div><h3>${esc(boss.name||boss.short||'')}</h3><div style="font-size:17px">${esc(boss.desc||'')}</div>
  <div class="sub" style="margin-top:8px">Босс предмета. Победа по HP: нужно обнулить здоровье босса раньше, чем он обнулит ваше. Враг бьёт каждый ход. При всех верных ответах бой можно выиграть со стартовым запасом; ошибки и истечение времени усиливают удар врага. На ответ ${boss.timeSec||25} секунд.</div>
  ${potionAdviceHtml(s,g,{subjectBoss:true})}
  ${left>0?`<div class="fb no">Новая попытка будет доступна примерно через ${Math.ceil(left/3600000)} ч.</div>`:`<div class="row" style="margin-top:12px;gap:10px"><a class="btn gold pulse" href="#/wboss/${subj}/${g}/go" id="bossgo">В бой</a></div>`}
  <a class="btn" href="${back}" style="margin-top:12px">Назад к карте</a></div><img class="sprite" src="${boss.img||''}" style="width:min(380px,90%);margin:0 auto" alt=""></div>`}
 const mb=Object.assign({key:'sboss-'+subj+'-'+g,grade:g,name:boss.name||boss.short,img:boss.img,hp:boss.hp||1000,section:boss.home||'',reward:boss.reward||{xp:120,crystals:50,skillPoints:3},lands:[],desc:boss.desc||'',isSubjectBoss:true,kind:'sboss'},boss,{key:'sboss-'+subj+'-'+g,title:boss.title||boss.name}); start({kind:'sboss',subj,mb,grade:g,land:-1,mon:Object.assign({short:mb.name},boss,mb),monMax:mb.hp,sub:'Босс предмета · '+(mb.section||mb.name),timer:boss.timeSec||0,qs:[],pool:mixBossPool((topics||[]).filter(tt=>tt.gen),0.2),mapBack:back});
 return arenaHtml()},()=>{if(B)beginTurn()});
if(window.SZB){SZB.end=end;SZB.say=say;SZB.showEndOverlay=showEndOverlay;SZB.defeatHint=defeatHint}
})();
