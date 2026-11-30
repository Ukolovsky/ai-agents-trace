/* Движок боя: испытание темы, мини-босс и босс класса.
   Главное правило: победа только по числу верных первых ответов (B.need). Крит, транс, ульта, снаряжение и навыки
   меняют лишь числа урона: пока верных меньше нужного, у монстра остаётся минимум 1 HP.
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
SZB.on('damage',ctx=>{const m=ctx.skill;if(ctx.tier){const sup=ctx.tier===P().battle.crit.tiers[0];ctx.dmg*=ctx.tier.mult+(sup?(m.superCritMult||0):(m.critMult||0))}if(ctx.B.tranceLeft>0)ctx.dmg*=P().battle.trance.mult});
SZB.on('ultimateReady',ctx=>{const u=P().battle.ultimate;ctx.ready=ctx.B.kind==='boss'&&ctx.B.charge>=u.charge&&(!u.needAllLands||S.gradeDone(ctx.B.s,ctx.B.grade))});
SZB.skillMods=s=>S.skillMods(s);

let B=null,timers=[];
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
UI.stopBattle=()=>{timers.forEach(clearTimeout);timers=[];if(B&&B.tick)clearInterval(B.tick);B=null};
const mk=t=>Object.assign(GEN.make(t.gen),{topic:t,gen:t.gen});
function pickQuestions(pool,n){const out=[];const sh=GEN.shuffle(pool);for(let i=0;i<n;i++)out.push(mk(sh[i%sh.length]));return out}
function start(cfg){const s=UI.cur();const st=S.stats(s);const sk=S.skillMods(s);const abil=S.activeAbilities(s);
 let hp=st.hp;if(cfg.kind==='boss'){hp+=sk.bossHpBonus||0;if(abil.has('fortitude'))hp=Math.round(hp*1.1)}
 B=Object.assign({s,stats:st,skill:sk,abil,idx:0,correct:0,streak:0,bestStreak:0,charge:0,trance:0,tranceLeft:0,critXP:0,learned:[],
  heroHP:hp,heroMax:hp,heroMP:st.mp,mpMax:st.mp,action:{type:'attack'},menu:'main',shield:abil.has('shield'),errShield:abil.has('errorShield'),scFree:abil.has('secondChance'),ruleFree:abil.has('attention'),
  answered:false,t0:Date.now(),log:[],pre:0},cfg);
 B.monHP=Math.round(B.monMax*(1-B.pre));B.unit=(B.monMax*(1-B.pre))/B.need;
 if(B.kind==='test'&&s.streak.days>=P().battle.streakUltimateDays&&s.streak.ultDay!==S.today())B.dayUlt=true;
 SZB.run('battleStart',B);return B}
const remaining=()=>B.qs.length-B.idx-1;
const canStillWin=()=>B.correct+remaining()>=B.need;
const needLeft=()=>Math.max(0,B.need-B.correct);

function arenaHtml(){const s=B.s,boss=B.kind==='boss';const m=B.mon;
 const ph=boss?`<div class="win phases"><b style="font-size:14px">Фазы босса</b>${m.phases.map((p,i)=>`<div id="ph${i}">${i+1}. ${esc(p.name)}: ${esc(p.text)}</div>`).join('')}</div>`:'';
 return UI.top('battle',{flee:true,title:B.kind==='boss'?'Бой с боссом':B.kind==='mini'?'Мини-босс':'Испытание',fleeTo:'#/map/'+B.grade,warn:boss?'Попытка с боссом уже засчитана: следующая будет через 24 часа.':''})+`<div class="arenawrap"><div class="arena ${boss?'bossarena':''} ${B.kind==='mini'?'miniarena':''}" id="arena">
 <div class="win enemywin"><b style="font-family:var(--font-title);font-size:18px">${esc(m.name)}</b><div class="sub" id="esub">${esc(B.sub)}</div><div class="bar boss" style="margin-top:6px"><b id="ehp" style="width:100%"></b></div><div class="sub" id="ehpt"></div><div class="sub need" id="need"></div>${boss?'<div class="sub phn" id="phn"></div>':''}</div>
 <div class="monster ${boss?'boss':''}" id="mon">${boss?'<div class="aura"></div>':''}<img src="${m.img}" alt="${esc(m.name)}"></div>
 <div class="herosp" id="hero"><img src="${UI.heroImg(s)}" style="${UI.heroCss(s)}" alt=""></div></div>${ph}</div>
 <div class="hud"><div class="win cmdwin"><ul class="menu cmd" id="cmd"></ul></div>
 <div class="win qwin"><div class="title-plate" id="qhead"></div><div id="vis"></div><div class="qtext" id="qtext"></div><div class="opts" id="opts"></div><div id="fb"></div></div>
 <div class="win statwin"><table class="stat"><tr><td><b>${esc(UI.heroName(s))}</b></td><td style="text-align:right">ур. ${B.stats.level}</td></tr></table>
  <div class="sub">HP <span id="hpt"></span></div><div class="bar"><b id="hpb"></b></div>
  <div class="sub">MP <span id="mpt"></span></div><div class="bar mp"><b id="mpb"></b></div>
  <div class="sub" id="trt">Транс</div><div class="bar trance"><b id="trb"></b></div>
  <div class="sub">Готовность</div><div class="bar atb"><b id="atb"></b></div>
  ${B.timer?'<div class="sub">Время <span id="tmt"></span></div><div class="bar time"><b id="tmb" style="width:100%"></b></div>':''}
  <div class="sub" id="chg"></div></div></div>`}

function stat(){if(!B)return;$('#hpt').textContent=`${B.heroHP} / ${B.heroMax}`;$('#hpb').style.width=100*B.heroHP/B.heroMax+'%';$('#mpt').textContent=`${B.heroMP} / ${B.mpMax}`;$('#mpb').style.width=100*B.heroMP/B.mpMax+'%';
 $('#ehp').style.width=100*B.monHP/B.monMax+'%';$('#ehpt').textContent=`HP ${Math.max(0,Math.round(B.monHP))} / ${B.monMax}`;
 const nl=needLeft();$('#need').textContent=nl?`Для победы нужно ещё ${nl} ${nl===1?'верный ответ':nl<5?'верных ответа':'верных ответов'} (всего ${B.need} из ${B.qs.length})`:`Верных достаточно: следующий удар решающий`;
 const T=P().battle.trance;const tr=B.tranceLeft>0;$('#trt').textContent=tr?`Транс! Урон ×${T.mult}, осталось ответов: ${B.tranceLeft}`:`Транс ${Math.min(B.trance,T.max)} / ${T.max}`;$('#trb').style.width=(tr?100:100*Math.min(B.trance,T.max)/T.max)+'%';
 $('#hero').classList.toggle('trance',tr);
 const u=P().battle.ultimate;$('#chg').innerHTML=`Серия: ${B.streak}${B.kind==='boss'?` · Сила знаний: ${Math.min(B.charge,u.charge)} из ${u.charge}<div class="bar power"><b style="width:${100*Math.min(B.charge,u.charge)/u.charge}%"></b></div>`:''}${B.dayUlt?'<div class="tag gold" style="margin-top:4px">Серия дней: первый верный ответ будет суперкритом</div>':''}`;
 if(B.kind==='boss'){const ph=phase();const pn=$('#phn');if(pn)pn.textContent=`Фаза ${ph+1}: ${B.mon.phases[ph].name}`;B.mon.phases.forEach((p,i)=>{const e=$('#ph'+i);if(e)e.className=i<ph?'past':i===ph?'now':''});$('#arena').classList.toggle('phase3',ph===B.mon.phases.length-1)}}
function phase(){const f=B.monHP/B.monMax;let k=0;B.mon.phases.forEach((p,i)=>{if(f<=p.below)k=i});return k}
function ultReady(){const c={B,ready:false};SZB.run('ultimateReady',c);return c.ready}
function cmd(){const ul=$('#cmd');if(!ul)return;const s=B.s;let h='';const tr=B.tranceLeft>0;
 if(B.menu==='main'){const a=B.action;h=`<li class="${a.type==='attack'?'sel':''}" data-c="attack">Атака</li><li class="${a.type==='spell'?'sel':''}" data-c="magic">${tr?'Двойная магия':'Магия'}${a.type==='spell'?` <span class="r">${esc(a.spell.name)}</span>`:''}</li><li data-c="item">Предмет</li>${B.ruleFree&&!B.answered?'<li data-c="rule">👁 Правило темы</li>':''}${ultReady()?`<li class="${a.type==='ultimate'?'sel':''}" data-c="ult" style="color:var(--gold)">☄ ${esc(P().battle.ultimate.name)}</li>`:''}`}
 else if(B.menu==='magic'){h=S.spellsOf(s,B.grade).filter(x=>x.open).map(x=>`<li class="${B.heroMP<x.mp?'off':''}" data-sp="${x.id}">${esc(x.name)} <span class="r">${x.mp} MP</span></li>`).join('')+'<li data-c="back">Назад</li>'}
 else{const bag=s.inventory.bag;h=S.SHOP.map(x=>`<li class="${!(bag[x.id]>0)?'off':''}" data-it="${x.id}">${x.ic} ${esc(x.name)} <span class="r">×${bag[x.id]||0}</span></li>`).join('')+'<li data-c="back">Назад</li>'}
 ul.innerHTML=h;
 $$('#cmd [data-c]').forEach(li=>li.onclick=()=>{const c=li.dataset.c;if(c==='attack'){B.action={type:'attack'};B.menu='main'}else if(c==='magic')B.menu='magic';else if(c==='item')B.menu='item';else if(c==='back')B.menu='main';else if(c==='ult')B.action={type:'ultimate'};else if(c==='rule'){showRule();B.ruleFree=false}cmd()});
 $$('#cmd [data-sp]').forEach(li=>li.onclick=()=>{const sp=S.spellsOf(s,B.grade).find(x=>x.id===li.dataset.sp);if(B.heroMP<sp.mp){UI.toast('Не хватает MP');return}B.action={type:'spell',spell:sp};B.menu='main';cmd()});
 $$('#cmd [data-it]').forEach(li=>li.onclick=()=>useItem(li.dataset.it))}
function showRule(){const q=B.qs[B.idx];const r=GEN.L[q.gen]||'';const d=document.createElement('div');d.className='fb rule';d.innerHTML=`<b>Правило:</b> ${esc(r)}<div class="sub">Подсказка показывает правило, а не ответ.</div>`;$('#fb').prepend(d)}
function useItem(id){const s=B.s,bag=s.inventory.bag;if(!(bag[id]>0))return;const it=S.SHOP.find(x=>x.id===id);const e=it.effect;
 if(e.type==='hint'){if(B.answered||B.ruleShown){UI.toast('Свиток можно прочитать до ответа, один раз за вопрос');return}showRule();B.ruleShown=true;B.hinted=true}
 else if(e.type==='heal'){B.heroHP=Math.min(B.heroMax,B.heroHP+e.value);pop($('#hero'),'+'+e.value,'heal')}
 else if(e.type==='mana'){B.heroMP=Math.min(B.mpMax,B.heroMP+e.value);pop($('#hero'),'+'+e.value+' MP','heal')}
 else if(e.type==='second'){UI.toast('Перо срабатывает само: после ошибки появится кнопка «Второй шанс»');B.menu='main';cmd();return}
 bag[id]--;S.saveStudent(s);B.menu='main';cmd();stat()}
function pop(el,text,cls=''){const a=$('#arena'),r=el.getBoundingClientRect(),ar=a.getBoundingClientRect();const d=document.createElement('div');d.className='dmgw '+cls;d.textContent=text;d.style.left=(r.left-ar.left+r.width*.35)+'px';d.style.top=(r.top-ar.top+r.height*.15)+'px';a.appendChild(d);later(()=>d.remove(),1500)}
function bolt(magic){const a=$('#arena'),ar=a.getBoundingClientRect(),h=$('#hero').getBoundingClientRect(),m=$('#mon').getBoundingClientRect();const b=document.createElement('div');b.className='bolt'+(magic?' magic':'');a.appendChild(b);
 const x0=h.left-ar.left+h.width*.2,y0=h.top-ar.top+h.height*.35,x1=m.left-ar.left+m.width*.5,y1=m.top-ar.top+m.height*.4;
 b.animate([{transform:`translate(${x0}px,${y0}px) scale(.6)`,opacity:1},{transform:`translate(${x1}px,${y1}px) scale(1.4)`,opacity:1},{transform:`translate(${x1}px,${y1}px) scale(2.4)`,opacity:0}],{duration:520,easing:'ease-in'});b.style.left=0;b.style.top=0;later(()=>b.remove(),540)}
function flash(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function ultFx(){for(let i=0;i<14;i++)later(()=>{const m=document.createElement('div');m.className='meteor';m.style.left=(20+Math.random()*50)+'vw';m.style.top='-130px';document.body.appendChild(m);m.animate([{transform:'rotate(35deg) translate(0,0)'},{transform:'rotate(35deg) translate(0,140vh)'}],{duration:900,easing:'ease-in'});later(()=>m.remove(),950)},i*70)}

function showQ(){const q=B.qs[B.idx];B.answered=false;B.ruleShown=false;B.retry=false;
 $('#qhead').textContent=`${B.kind==='test'?'Испытание · вопрос':'Вопрос'} ${B.idx+1} из ${B.qs.length}${q.topic&&B.kind!=='test'?' · '+q.topic.topic:''}`;
 $('#vis').innerHTML=q.vis?`<div class="figs">${q.vis.grids.map(([a,b,n])=>`<div><div class="cells" style="grid-template-columns:repeat(${a},20px)">${'<i style="width:20px;height:20px"></i>'.repeat(a*b)}</div>${n?`<b>Фигура ${n}</b>`:''}</div>`).join('')}</div>`:'';
 $('#qtext').textContent=q.q;$('#fb').innerHTML='';
 $('#opts').innerHTML=q.opts.map((o,i)=>`<button class="opt" data-o="${i}" disabled>${esc(o)}</button>`).join('');
 const atb=$('#atb');atb.style.transition='none';atb.style.width='0';void atb.offsetWidth;const ms=P().battle.atbMs;atb.style.transition=`width ${ms}ms linear`;atb.style.width='100%';
 later(()=>{if(!B)return;$$('#opts .opt').forEach(b=>{b.disabled=false;b.onclick=()=>answer(b.textContent)});
  if(B.kind==='boss'&&B.mon.phases[phase()].effect==='shuffle')later(()=>{if(!B||B.answered)return;const box=$('#opts');const bs=GEN.shuffle([...box.children]);bs.forEach(b=>{box.appendChild(b);b.animate([{transform:'scale(.85)',opacity:.3},{transform:'none',opacity:1}],{duration:350})})},900);
  if(B.timer)startTimer()},ms);cmd();stat()}
function timeLimit(){let t=B.timer;if(B.kind==='boss'){const p=B.mon.phases[phase()];if(p.effect==='time_minus')t-=p.value||0}return t}
function startTimer(){const lim=timeLimit();let left=lim;const tm=$('#tmb'),tt=$('#tmt');const upd=()=>{tt.textContent=left+' с';tm.style.width=100*left/lim+'%'};upd();clearInterval(B.tick);
 B.tick=setInterval(()=>{if(!B)return;left--;upd();if(left<=0){clearInterval(B.tick);answer(null)}},1000)}
function dmgFor(act,ctx){const SP=P().spells,m=B.skill;let d=B.unit*(0.85+B.stats.power/P().battle.powerDamageShare);
 if(act.type==='spell'){const sp=act.spell;let k=sp.land<0?SP.base.mult:sp.land===B.land?SP.weakMult:SP.landMult;k+=m.spellMult||0;if(sp.land>=0)k+=m.landSpellMult||0;if(B.abil.has('doubleBeam'))k+=0.2;d*=k}
 if(act.type==='ultimate')d=P().battle.ultimate.damage*(1+(m.ultMult||0)+(B.abil.has('starfallPlus')?0.5:0));return d}
function hitMonster(d,label,magic){d=Math.round(d);if(B.correct<B.need)d=Math.min(d,B.monHP-1);d=Math.max(d,0);B.monHP-=d;
 flash($('#hero'),'lunge');later(()=>bolt(magic),180);if(B.tranceLeft>0&&magic)later(()=>bolt(true),360);later(()=>{flash($('#mon'),'flash');pop($('#mon'),(label?label+' ':'')+'−'+d)},650)}
function answer(text){if(!B||B.answered)return;B.answered=true;clearInterval(B.tick);const q=B.qs[B.idx];const ok=text===q.a;
 $$('#opts .opt').forEach(b=>{b.disabled=true;if(ok&&b.textContent===q.a)b.classList.add('right');else if(b.textContent===text)b.classList.add('wrong')});
 const act=B.action;const cost=act.type==='spell'?act.spell.mp:0;B.heroMP=Math.max(0,B.heroMP-cost);
 if(act.type==='spell'&&act.spell.effect==='shield')B.shield=true;
 if(ok){B.correct++;B.streak++;B.bestStreak=Math.max(B.bestStreak,B.streak);B.charge++;
  const ctx={B,s:B.s,stats:B.stats,skill:B.skill,streak:B.streak,action:act,tier:null,dmg:dmgFor(act),forceSuper:!!B.dayUlt};
  if(act.type==='ultimate')B.charge=0;
  SZB.run('crit',ctx);SZB.run('damage',ctx);if(B.dayUlt)B.dayUlt='used';
  const T=P().battle.trance;const wasTrance=B.tranceLeft>0;if(wasTrance)B.tranceLeft--;
  const sup=ctx.tier&&ctx.tier===P().battle.crit.tiers[0];if(ctx.tier)B.critXP+=sup?P().xp.superCritBonus:P().xp.critBonus;
  hitMonster(ctx.dmg,ctx.tier?ctx.tier.label:'',act.type!=='attack');
  if(!wasTrance){B.trance+=T.perCorrect+(ctx.tier?T.critBonus:0)+(B.skill.tranceBonus||0)+(B.abil.has('clearMind')?10:0);if(B.trance>=T.max){B.trance=0;B.tranceLeft=T.answers;later(()=>pop($('#hero'),'Транс!','heal'),700)}}
  const L=S.addSparks(B.s,1+(sup?(P().battle.crit.tiers[0].sparks||0):0));for(const id of L){B.learned.push(id);UI.toast('Выучена способность: '+S.ABIL[id].name)}
  if(act.type==='ultimate')ultFx();
  $('#fb').innerHTML=`<div class="fb ok">Верно! ${esc(q.why)}</div>`;B.action={type:'attack'};B.menu='main';
  later(next,1500)}
 else{B.streak=0;const ctx={B,hit:B.mon.attack||10};if(B.shield){ctx.hit=0;B.shield=false}else if(B.errShield){ctx.hit=0;B.errShield=false}SZB.run('heroHit',ctx);
  // пока победа ещё возможна по числу верных, HP героя не падает до нуля
  let nh=B.heroHP-ctx.hit;if(nh<=0&&canStillWin())nh=1;B.heroHP=Math.max(0,nh);
  flash($('#mon'),'lunge');later(()=>{flash($('#hero'),'hurt');pop($('#hero'),ctx.hit?'−'+ctx.hit:'Щит!','miss')},250);
  const sc=text!=null&&(B.scFree||(B.s.inventory.bag.feather>0));
  $('#fb').innerHTML=`<div class="fb no">${text==null?'Время вышло.':'Не совсем.'}${sc?' Можно попробовать ещё раз, но в счёт верных пойдёт только первая попытка.':` Правильный ответ: <b>${esc(q.a)}</b><br>${esc(q.why)}`}</div><div style="margin-top:8px;text-align:right">${sc?`<button class="btn sm" id="retry">🪶 Второй шанс${B.scFree?'':' (перо)'}</button> `:''}<button class="btn sm gold" id="nextq">Дальше</button></div>`;B.action={type:'attack'};B.menu='main';
  $('#nextq').onclick=next;UI.reveal&&UI.reveal($('#nextq'));const rb=$('#retry');if(rb)rb.onclick=()=>secondTry(text)}
 B.log.push({q:q.q,ok});cmd();stat()}
function secondTry(wrong){const q=B.qs[B.idx];if(B.scFree)B.scFree=false;else{B.s.inventory.bag.feather--;S.saveStudent(B.s)}B.retry=true;
 $('#fb').innerHTML='<div class="fb">Второй шанс: выбери другой ответ.</div>';
 $$('#opts .opt').forEach(b=>{if(b.textContent!==wrong){b.disabled=false;b.onclick=()=>{$$('#opts .opt').forEach(x=>{x.disabled=true;if(x.textContent===q.a)x.classList.add('right')});const ok=b.textContent===q.a;if(!ok)b.classList.add('wrong');
  if(ok)hitMonster(B.unit*0.5,'',false);
  $('#fb').innerHTML=`<div class="fb ${ok?'ok':'no'}">${ok?'Теперь верно! Урон есть, но в счёт верных идёт только первая попытка.':'Снова мимо.'} Правильный ответ: <b>${esc(q.a)}</b><br>${esc(q.why)}</div><div style="margin-top:8px;text-align:right"><button class="btn sm gold" id="nextq">Дальше</button></div>`;$('#nextq').onclick=next;UI.reveal&&UI.reveal($('#nextq'));stat()}}})}
function ultFxStart(){ultFx();const d=Math.round(B.monMax*B.pre);later(()=>{pop($('#mon'),'☄ −'+d);flash($('#mon'),'flash')},700)}
function next(){if(!B)return;const fight=B.kind!=='test';
 if(B.monHP<=0)return end(true);
 if(fight&&!canStillWin())return end(false);
 if(B.heroHP<=0)return end(false);
 B.idx++;if(B.idx>=B.qs.length)return end(B.correct>=B.need);showQ()}
function end(won){const b=B;b.seconds=Math.round((Date.now()-b.t0)/1000);
 if(won&&b.monHP>0){flash($('#hero'),'lunge');bolt(true);later(()=>{pop($('#mon'),'−'+Math.round(b.monHP));b.monHP=0;stat()},500)}
 if(b.dayUlt==='used')b.s.streak.ultDay=S.today();
 const res=b.kind==='test'?S.finishTest(b.s,b.topic,b.correct,Math.min(b.qs.length,b.idx+1),b.seconds,{critXP:b.critXP,hinted:b.hinted}):b.kind==='boss'?S.finishBoss(b.s,b.grade,won,b.correct,b.fast):S.finishMini(b.s,b.mb,won,b.correct);
 SZB.run('battleEnd',b,res);UI.reload();
 later(()=>{if(won)$('#mon').classList.add('gone-mon');later(()=>(b.kind==='test'?testOverlay:bossOverlay)(b,won,res),won?900:300)},700)}

// ---------- экраны победы и поражения ----------
function fanfare(){try{if(!S.app().settings.sound)return;const A=new (window.AudioContext||window.webkitAudioContext)();const n=[523,659,784,1047,988,1047];n.forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.value=f;o.connect(g);g.connect(A.destination);const t=A.currentTime+i*.13+(i>3?.12:0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+(i===5?.9:.25));o.start(t);o.stop(t+1)})}catch(e){}}
function countUp(el,from,to){const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1200);el.textContent=Math.round(from+(to-from)*k);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function flyCrystals(n,fromEl,toEl){const r=fromEl.getBoundingClientRect(),t=toEl.getBoundingClientRect();for(let i=0;i<Math.min(n,15);i++){const c=document.createElement('span');c.className='crystal fly';document.body.appendChild(c);
 const x0=r.left+r.width/2+(Math.random()-.5)*60,y0=r.top+r.height/2+(Math.random()-.5)*40;c.animate([{transform:`translate(${x0}px,${y0}px) scale(.4)`,opacity:0},{transform:`translate(${x0+(Math.random()-.5)*120}px,${y0-80}px) scale(1.2)`,opacity:1,offset:.35},{transform:`translate(${t.left+10}px,${t.top+4}px) scale(.6)`,opacity:0}],{duration:1300+i*60,easing:'ease-in-out',fill:'forwards'});c.style.left=0;c.style.top=0;later(()=>c.remove(),1500+i*60)}}
function evHtml(res,b){const out=res.ev.map(e=>e.type==='item'?`<div class="win dark newcard" style="padding:8px 12px">${e.item.ic} Трофей: <b>${esc(e.item.name)}</b></div>`:e.type==='sp'?`<div class="win dark newcard" style="padding:8px 12px">✦ Очки навыков +${e.n} <span class="sub">(${esc(e.why)})</span></div>`:e.type==='title'?`<div class="win dark newcard" style="padding:8px 12px">🏅 Титул «${esc(e.title)}»</div>`:e.type==='streakSaved'?`<div class="win dark newcard" style="padding:8px 12px">⏳ Песочные часы сохранили серию дней</div>`:'');
 if(b&&b.learned.length)out.push(...b.learned.map(id=>`<div class="win gold newcard" style="padding:8px 12px">Выучена способность: <b>${esc(S.ABIL[id].name)}</b></div>`));return out.join('')}
function testOverlay(b,won,res){const s=UI.cur();const L=S.levelOf(s);const word=won?'ПОБЕДА!':'ОТСТУПЛЕНИЕ';
 const o=document.createElement('div');o.className='overlay victory';
 o.innerHTML=`<div class="inner">${won?'<div class="rays"></div>':''}<h1>${[...word].map((c,i)=>`<span style="animation-delay:${i*.06}s">${c}</span>`).join('')}</h1>
 <div class="center sub" style="font-size:16px">${esc(b.mon.name)} ${won?'повержен':'устоял'} · тема «${esc(b.topic.topic)}»</div>
 <div class="row" style="align-items:flex-start;margin-top:10px">
 <div class="win grow" style="min-width:260px"><div class="title-plate">Итоги испытания</div><table class="t"><tr><td>Верных ответов</td><td><b>${b.correct} из ${b.qs.length}</b></td></tr><tr><td>Лучшая серия</td><td>${b.bestStreak}</td></tr><tr><td>Время</td><td>${Math.floor(b.seconds/60)} мин ${b.seconds%60} с</td></tr></table>
  <div class="stars3 center">${[1,2,3].map(i=>`<span class="${i<=res.stars?'':'off'}" style="animation-delay:${.4+i*.2}s;color:var(--gold)">★</span>`).join('')}</div>
  <div>Опыт героя <b style="color:var(--gold)">+${res.xp+res.landXP}</b>${res.repeat?' <span class="sub">(повтор темы: 10%)</span>':''}${res.hinted?' <span class="sub">(со свитком подсказки: вдвое меньше)</span>':''}</div><div class="bar xp" style="margin:6px 0"><b style="width:${100*L.into/L.need}%"></b></div><div class="sub">Уровень ${L.level} · до ${L.level+1} уровня осталось ${L.need-L.into} опыта</div>
  ${res.levelUp?`<div class="tag gold" style="margin-top:6px">Новый уровень: ${L.level}!</div>`:''}</div>
 <div class="win gold grow" style="min-width:260px"><div class="title-plate">Добыча</div>
  ${res.crystals?`<div class="lootrow"><span id="cfrom">${UI.crystal('big')}</span><div><div style="font-family:var(--font-title);font-size:34px">+${res.crystals}</div><div class="sub">кристаллов знаний</div></div></div>`:`<div class="sub">${won?'Кристаллы даются за первое прохождение темы.':'Для кристаллов нужно не меньше 70% верных ответов.'}</div>`}
  <div class="lootrow" style="margin-top:10px"><span class="sub">Баланс:</span><span class="balance">${UI.crystal()}<b id="cbal">${s.crystals.balance-res.crystals}</b></span></div>
  ${evHtml(res,b)}
  ${res.newSpell?`<div class="win gold newcard" style="padding:10px 14px"><b>Новое заклинание!</b><br>◆ ${esc(res.newSpell)}</div>`:''}
  ${res.stageUp?`<div class="win gold newcard" style="padding:10px 14px"><b>Новый облик: ${esc(S.stageOf(s).name)}!</b></div>`:''}</div>
 <div class="center" style="width:220px"><img class="sprite idle" src="${UI.heroImg(s)}" style="height:220px;margin:0 auto;${UI.heroCss(s)}" alt=""></div></div>
 ${won?'':`<div class="win dark" style="font-size:17px">Нужно не меньше 70% верных ответов (${Math.ceil(S.RULES.passShare*b.qs.length)} из ${b.qs.length}). Повтори урок и попробуй снова!</div>`}
 <div class="center" style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${won?'':`<a class="btn" href="#/lesson/${b.topic.id}">Повторить урок</a><a class="btn" href="#/battle/${b.topic.id}" id="again">Ещё раз</a>`}<a class="btn gold" href="#/map/${b.grade}" id="tomap">Назад к карте</a><a class="btn" href="#/profile">В профиль</a></div></div>`;
 document.body.appendChild(o);if(won)fanfare();
 const ag=o.querySelector('#again');if(ag)ag.onclick=e=>{e.preventDefault();UI.render()};
 if(res.crystals){later(()=>{flyCrystals(res.crystals,o.querySelector('#cfrom'),o.querySelector('#cbal'));later(()=>{countUp(o.querySelector('#cbal'),s.crystals.balance-res.crystals,s.crystals.balance);const bl=$('#bal');if(bl)bl.textContent=s.crystals.balance},900)},1200)}
 const lv=$('#lvl');if(lv)lv.textContent=`Ур. ${L.level} · ${S.stageOf(s).name}`}
function bossOverlay(b,won,res){const s=UI.cur();const o=document.createElement('div');o.className='overlay victory';const mini=b.kind==='mini';
 if(won){fanfare();const f=document.createElement('div');f.className='whiteflash';document.body.appendChild(f);later(()=>f.remove(),1300);ultFx()}
 const nm=(b.mon.short||b.mon.name).toUpperCase();const title=won?`${nm} ПОВЕРЖЕН!`:`${nm} УСТОЯЛ`;
 o.innerHTML=`<div class="inner">${won?'<div class="rays"></div>':''}<h1 style="font-size:clamp(30px,6.5vw,60px)">${[...title].map((c,i)=>`<span style="animation-delay:${i*.05}s">${c===' '?'&nbsp;':c}</span>`).join('')}</h1>
 <div class="row" style="margin-top:14px;align-items:flex-start"><div class="win gold grow" style="min-width:260px"><div class="title-plate">${won?'Награды':'Итоги'}</div>
 <table class="t"><tr><td>Верных ответов</td><td><b>${b.correct}</b> из ${b.idx+1} (нужно ${b.need})</td></tr><tr><td>Опыт</td><td style="color:var(--gold)">+${res.xp}</td></tr>${res.crystals?`<tr><td>Кристаллы</td><td>+${res.crystals}</td></tr>`:''}</table>
 ${won&&!mini&&res.crystals?`<div class="win dark newcard">🌟 Звёздная аура и титул «${esc(b.mon.title)}»</div>`:''}
 ${won?'':`<div class="sub" style="margin-top:8px">${mini?'Повтори темы этого раздела и попробуй снова, когда будешь готов.':`Новая попытка через ${b.mon.retryHours} часа. Повтори темы, где были ошибки.`}</div>`}${evHtml(res,b)}</div>
 <div class="center" style="width:240px"><img class="sprite idle" src="${UI.heroImg(s)}" style="height:240px;margin:0 auto;${UI.heroCss(s)}${won?'filter:drop-shadow(0 0 18px #ffd66b);':''}" alt=""></div></div>
 <div class="center" style="margin-top:16px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn gold" href="#/map/${b.grade}" id="tomap">Назад к карте</a>${won&&!mini?`<a class="btn" href="#/olymp/${b.grade}">В Башню Мудрецов</a>`:''}<a class="btn" href="#/profile">В профиль</a></div></div>`;
 later(()=>document.body.appendChild(o),won?900:0)}

// ---------- маршруты ----------
const qmarks=()=>{const a=$('#arena');for(let i=0;i<8;i++){const q=document.createElement('span');q.className='qm';q.textContent='?';q.style.left=(5+Math.random()*35)+'%';q.style.top=(30+Math.random()*50)+'%';q.style.animationDelay=Math.random()*4+'s';a.appendChild(q)}};
UI.route('battle',true,id=>{const t=S.topic(id),s=UI.cur();if(!t||!t.gen||!S.topicAvailable(s,t)){location.hash='#/lesson/'+id;return null}
 UI.setBg('bg-battle');const m=S.monsterFor(t.grade,t.land,true);
 start({kind:'test',grade:t.grade,topic:t,land:t.land,mon:m,monMax:m.hp,need:S.RULES.testNeed,sub:`Страж земли ${S.D.lands[t.grade][t.land].name}${t.bonus?' · бонусная тема':''}`,timer:0,qs:Array.from({length:S.RULES.testQ},()=>mk(t))});
 return arenaHtml()},()=>{if(B)showQ()});
UI.route('boss',true,(g,mode)=>{g=+g;const s=UI.cur();const bs=S.bossState(s,g);const bd=S.BOSS[g];const F=S.FAST;UI.setBg('bg-boss');
 if(!bs.open||bs.wait>0||!mode){const h=Math.ceil(bs.wait/3600000);
  return UI.top('boss',{back:'#/map/'+g})+`<div class="row" style="align-items:center"><div class="win grow" style="min-width:280px"><div class="title-plate">${esc(bd.home)}</div><h3>${esc(bd.name)}</h3><div style="font-size:17px">${esc(bd.desc)}</div>
  ${!bs.open?`<div class="fb no">Босс ждёт, когда будут пройдены все обязательные темы ${g} класса: сейчас ${S.passedCount(s,g)} из ${S.reqTopicsOf(g).length}. Бонусные темы не нужны. Темы без материала отмечает родитель.</div>`:bs.wait>0?`<div class="fb no">Новая попытка будет доступна примерно через ${h} ч.</div>`:''}
  <div class="sub" style="margin-top:8px">Бой с ним это итоговое испытание по всем землям ${g} класса: ${bd.questions} вопросов, для победы нужно ${bd.needCorrect} верных, на ответ ${bd.timeSec} секунд. Снаряжение и магия добавляют урон и время, но победа только по верным ответам.</div>
  ${bs.open&&bs.wait<=0?`<div class="fb" style="margin-top:10px">Начатый бой засчитывается как попытка: если уйти с боя, следующая попытка будет через ${bd.retryHours} часа.</div>
  <div class="row" style="margin-top:12px;gap:10px"><a class="btn gold pulse" href="#/boss/${g}/go" id="bossgo">В бой: ${bd.questions} вопросов, нужно ${bd.needCorrect}</a>
  ${bs.fast?`<a class="btn" href="#/boss/${g}/fast" id="bossfast">⚡ Ускоренный бой: ${esc(S.ULTIMATE)} сразу снимает ${Math.round(F.ultimateShare*100)}% HP, ${F.questions} вопросов, нужно ${F.needCorrect}</a>`:`<span class="sub">⚡ Ускоренный бой откроется за серию ${F.streakDays} дней подряд (сейчас ${s.streak.days}).</span>`}</div>`:''}
  <a class="btn" href="#/map/${g}" style="margin-top:12px">Назад к карте</a></div><img class="sprite" src="${bd.img}" style="width:min(380px,90%);margin:0 auto" alt=""></div>`}
 const fast=mode==='fast'&&bs.fast;const st=S.stats(s);const abil=S.activeAbilities(s);
 S.startBoss(s,g,fast);
 const extra=Math.min(S.game().items.timeCap||15,st.time+(abil.has('hourglass')?5:0));
 start({kind:'boss',grade:g,land:-1,mon:bd,monMax:bd.hp,fast,pre:fast?F.ultimateShare:0,need:fast?F.needCorrect:bd.needCorrect,sub:`${bd.home} · ${fast?'ускоренный бой':'итоговое испытание'} ${g} класса`,timer:bd.timeSec+extra,qs:pickQuestions(S.reqTopicsOf(g).filter(t=>t.gen),fast?F.questions:bd.questions)});
 return arenaHtml()},()=>{if(B){qmarks();if(B.pre)ultFxStart();showQ()}});
UI.route('mini',true,key=>{const s=UI.cur();const mb=S.miniFor(key);if(!mb){location.hash='#/map/'+s.grade;return null}const ms=S.miniState(s,mb);UI.setBg('bg-boss');
 if(!ms.open){const names=mb.lands.map(l=>S.D.lands[mb.grade][l].name).join(', ');
  return UI.top('mini',{back:'#/map/'+mb.grade})+`<div class="row" style="align-items:center"><div class="win grow" style="min-width:280px"><div class="title-plate">Мини-босс · ${esc(mb.section)}</div><h3>${esc(mb.name)}</h3><div style="font-size:17px">${esc(mb.desc)}</div>
  <div class="fb no">Плясун ждёт в конце раздела. Сначала пройди обязательные темы земель: ${esc(names)}.</div><div class="sub">${mb.questions} вопросов по темам раздела, нужно ${mb.needCorrect} верных. Награда: ${mb.reward.crystals} кристаллов и ${mb.reward.skillPoints} очка навыков.</div>
  <a class="btn" href="#/map/${mb.grade}" style="margin-top:12px">Назад к карте</a></div><img class="sprite" src="${mb.img}" style="width:min(340px,90%);margin:0 auto" alt=""></div>`}
 const pool=S.topicsOf(mb.grade).filter(t=>t.gen&&!t.bonus&&mb.lands.includes(t.land));
 start({kind:'mini',mb,grade:mb.grade,land:-1,mon:Object.assign({short:mb.name},mb),monMax:mb.hp,need:mb.needCorrect,sub:`Мини-босс · ${mb.section}`,timer:0,qs:pickQuestions(pool,mb.questions)});
 return arenaHtml()},()=>{if(B)showQ()});
})();
