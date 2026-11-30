/* Экраны приложения «Школа знаний» */
(function(){
const S=window.SZ,GEN=window.SZ_GEN,fmt=GEN.fmt;
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UI=window.SZUI={esc,$,$$};
let cur=null;
UI.cur=()=>cur;
UI.reload=()=>{if(cur)cur=S.loadStudent(cur.id)};
const heroName=s=>S.hero(s).name;
function heroImg(s,stage){return S.heroStage(s,stage||S.stageOf(s).n).img}
function heroCss(s,stage){const c=S.heroStage(s,stage||S.stageOf(s).n).css;return c?`filter:${c};`:''}
UI.heroCss=heroCss;
UI.heroImg=heroImg;UI.heroName=heroName;
const crystal=(cls='')=>`<span class="cwrap"><span class="crystal ${cls}"></span></span>`;UI.crystal=crystal;
function toast(t,ms=2600){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms)}UI.toast=toast;
function modal(html){closeModal();const m=document.createElement('div');m.className='modal';m.id='modal';m.innerHTML=`<div class="win">${html}</div>`;m.addEventListener('click',e=>{if(e.target===m)closeModal()});document.body.appendChild(m);return m}
function closeModal(){const m=$('#modal');if(m)m.remove()}UI.modal=modal;UI.closeModal=closeModal;
function setBg(c){document.body.classList.remove('bg-battle','bg-boss');if(c)document.body.classList.add(c)}UI.setBg=setBg;
function stars(){const sky=document.createElement('div');sky.className='sky';for(let i=0;i<70;i++){const x=document.createElement('i');x.style.left=Math.random()*100+'%';x.style.top=Math.random()*60+'%';x.style.animationDelay=Math.random()*3+'s';sky.appendChild(x)}document.body.prepend(sky)}
UI.go=h=>{if(location.hash===h)render();else location.hash=h};

// куда ведёт «Назад» с каждого экрана
const BACK={map:'#/menu',hero:'#/menu',items:'#/menu',spells:'#/menu',bestiary:'#/menu',profile:'#/menu',home:'#/menu'};
const TITLES={menu:'Главное меню',map:'Карта мира',hero:'Путь мага',items:'Сумка и лавка',spells:'Магия',bestiary:'Бестиарий',profile:'Профиль',home:'Класс и предмет',lesson:'Урок',olymp:'Башня Мудрецов',boss:'Босс класса',mini:'Мини-босс',battle:'Бой'};
function top(active,o={}){const s=cur,L=S.levelOf(s).level,st=S.stageOf(s);
 const nav=[['menu','Меню','#/menu'],['map','Карта',`#/map/${s.grade}`],['hero','Путь мага','#/hero'],['items','Сумка и лавка','#/items'],['spells','Магия','#/spells'],['bestiary','Бестиарий','#/bestiary'],['profile','Профиль','#/profile'],['home','Класс и предмет','#/home'],['who','Сменить ученика','#/who'],['parent','Кабинет родителя','#/parent']];
 const back=o.back||BACK[active]||'#/menu';const title=o.title||TITLES[active]||'';
 return `<header class="topbar ${o.flee?'fighting':''}">${o.flee?`<button class="btn back flee" id="flee" data-to="${o.fleeTo||'#/map/'+s.grade}" data-warn="${esc(o.warn||'')}">Сбежать</button>`:active==='menu'?`<a class="btn swap" id="swap" href="#/who">Сменить ученика</a>`:`<a class="btn back" id="back" href="${back}">Назад</a>`}
 <a class="logo" href="#/menu">Школа знаний</a><span class="ttl">${esc(title)}</span><span class="tag subj">Математика · ${s.grade} класс</span><span class="sp"></span>
 <span class="tag gold lvl" id="lvl">Ур. ${L} · ${st.name}</span><span class="balance" title="Кристаллы знаний">${crystal()}<b id="bal">${s.crystals.balance}</b></span>
 <a class="me" href="#/profile"><span class="ava"><img src="${heroImg(s)}" alt=""><span class="crest">${esc(s.crest)}</span></span><span class="nm">${esc(s.name)}</span></a>
 ${o.flee?'':'<button class="burger" id="burger" aria-label="Открыть меню" aria-expanded="false"><i></i><i></i><i></i></button>'}</header>
 ${o.flee?'':`<nav class="nav" id="nav">${nav.map(([k,t,h])=>`<a href="${h}" class="${k===active?'on':''}">${t}</a>`).join('')}</nav>`}`}
// бургер и «Сбежать» с подтверждением
document.addEventListener('click',e=>{const b=e.target.closest('#burger');if(b){const on=document.body.classList.toggle('navopen');b.setAttribute('aria-expanded',on);return}
 if(e.target.closest('#nav a'))document.body.classList.remove('navopen');
 const f=e.target.closest('#flee');if(f)fleeAsk(f.dataset.to,f.dataset.warn)});
function fleeAsk(to,w){modal(`<div class="title-plate">Сбежать из боя?</div><div style="font-size:18px;margin:8px 0">Бой закончится, результат не засчитается.${w?' '+esc(w):''}</div><div class="row" style="gap:10px;margin-top:12px"><button class="btn red" id="fleeyes">Сбежать</button><button class="btn gold" id="fleeno">Остаться</button></div>`);
  $('#fleeyes').onclick=()=>{closeModal();UI.fleeing=true;UI.go(to)};$('#fleeno').onclick=closeModal}
// «назад» браузера и любые ссылки во время боя: тот же вопрос, что и «Сбежать» (бой при этом продолжается)
let shownHash=location.hash;
window.addEventListener('hashchange',e=>{document.body.classList.remove('navopen');
 const f=$('#flee');if(f&&!$('.overlay')&&!UI.fleeing&&!window.__noGuard&&location.hash!==shownHash){const to=location.hash;history.replaceState(null,'',shownHash);e.stopImmediatePropagation();fleeAsk(to,f.dataset.warn)}});
UI.top=top;

// ---------- маршрутизация ----------
const routes={};
function render(){UI.fleeing=false;shownHash=location.hash;closeModal();$$('.overlay,.meteor,.whiteflash,.fly').forEach(x=>x.remove());if(UI.stopBattle)UI.stopBattle();
 const h=location.hash.replace(/^#\/?/,'').split('/');const name=h[0]||'';
 const a=S.app();const list=S.students();
 if(!cur&&a.activeStudentId)cur=S.loadStudent(a.activeStudentId);
 if(cur&&!S.loadStudent(cur.id))cur=null;
 let r=routes[name];
 if(!list.length&&!['new','parent'].includes(name)){location.hash='#/new';return}
 if(!r||(r.needStudent&&!cur)){location.hash=list.length?'#/who':'#/new';return}
 setBg(null);
 if(cur)cur=S.loadStudent(cur.id);
 const html=r.html(...h.slice(1));
 if(html!=null){document.body.dataset.route=name;$('#app').innerHTML=html+`<div class="foot">Школа знаний · прогресс хранится только в этом браузере</div>`}
 document.body.classList.toggle('infight',!!$('#app .hud'));
 window.scrollTo(0,0);
 if(r.mount)r.mount(...h.slice(1));
}
UI.render=render;
// кнопка «Дальше» после ответа: если окно всё же ниже экрана, докручиваем к ней
UI.reveal=el=>{if(!el)return;requestAnimationFrame(()=>{const r=el.getBoundingClientRect();if(r.bottom>innerHeight||r.top<0)el.scrollIntoView({block:'nearest',behavior:'smooth'})})};
function route(name,needStudent,html,mount){routes[name]={needStudent,html,mount}}
UI.route=route;
function select(id){cur=S.loadStudent(id);const a=S.app();a.activeStudentId=id;S.saveApp(a)}
UI.select=select;

// ---------- выбор ученика ----------
route('who',false,()=>{const list=S.students();
 return `${cur?'<div class="topbar plain"><a class="btn back" id="back" href="#/menu">Назад</a></div>':''}<div class="center" style="margin-top:20px"><div class="logo" style="font-size:40px">Школа знаний</div><div class="sub">Математика 3 и 4 класс</div></div>
 <div class="win" style="max-width:1000px;margin:34px auto 0"><div class="title-plate">Кто сегодня учится?</div><div class="cards">
 ${list.map(x=>{const s=S.loadStudent(x.id);if(!s)return'';const L=S.levelOf(s).level;return `<a class="card" data-pick="${x.id}"><img src="${heroImg(s)}" alt=""><b style="font-size:18px">${esc(s.crest)} ${esc(s.name)}</b><div class="sub">${s.grade} класс · ур. ${L} · ${S.stageOf(s).name}</div></a>`}).join('')}
 <a class="card new" href="#/new"><span class="plus">+</span><b>Новый герой</b><div class="sub">имя, герб, персонаж</div></a></div></div>
 <div class="center" style="margin-top:18px"><a class="btn ghost" href="#/parent">🔒 Кабинет родителя</a></div>`},
 ()=>{$$('[data-pick]').forEach(c=>c.onclick=()=>{select(c.dataset.pick);UI.go('#/menu')})});

// ---------- первый запуск / новый герой ----------
const nf={name:'',crest:null,character:null,grade:3};
route('new',false,()=>{const first=!S.students().length;nf.crest=nf.crest||S.CRESTS[0];nf.character=nf.character||S.HEROES[0].id;
 return `${first?'':'<div class="topbar plain"><a class="btn back" id="back" href="#/who">Назад</a></div>'}<div class="center" style="margin-top:14px"><div class="logo" style="font-size:40px">Школа знаний</div><div class="sub">${first?'Добро пожаловать! Создадим героя.':'Новый герой на этом устройстве'}</div></div>
 <div class="row" style="max-width:1100px;margin:20px auto 0;align-items:flex-start">
 <div class="win grow" style="min-width:290px"><div class="title-plate">Новый герой</div>
  <label for="nm">Имя ученика</label><input id="nm" maxlength="20" placeholder="Например, Миша" value="${esc(nf.name)}" autocomplete="off">
  <label>Герб</label><div class="crests">${S.CRESTS.map(c=>`<button type="button" data-crest="${c}" class="${c===nf.crest?'sel':''}" aria-label="герб ${c}">${c}</button>`).join('')}</div>
  <label>Класс</label><div class="row" style="gap:10px">${[3,4].map(g=>`<button type="button" class="btn ${nf.grade===g?'gold':''}" data-grade="${g}">${g} класс</button>`).join('')}</div>
  <div class="sub" style="margin-top:8px">1 и 2 класс появятся позже.</div></div>
 <div class="win grow" style="min-width:290px"><div class="title-plate">Твой герой</div><div class="cards" style="justify-content:center">
  ${S.HEROES.map(h=>`<a class="card sel" data-char="${h.id}"><img class="idle" src="${h.stages[0].img}" alt="${esc(h.name)}"><b>${esc(h.name)}</b><div class="sub">${esc(h.desc)} · ведёт ${esc(h.subject.toLowerCase())}</div></a>`).join('')}</div>
  <div class="sub center" style="margin-top:10px">Спутники присоединятся вместе с другими предметами:</div>
  <div class="party">${S.COMPANIONS.map(c=>`<div class="sil" data-comp="${c.id}" title="${esc(c.name)}: скоро"><img src="${esc(c.img)}" alt=""><b>?</b><div class="sub">скоро · ${esc(c.subject)}</div></div>`).join('')}</div>
  <div class="center" style="margin-top:14px"><button class="btn gold pulse" id="create">Создать героя</button></div></div></div>
 <div class="win dark" style="max-width:1100px;margin:22px auto 0"><div class="title-plate">Есть сохранение?</div>
  <div class="row" style="align-items:center"><label class="btn sm" style="margin:0;color:var(--txt)">Загрузить файл<input type="file" id="impfile" accept=".json,application/json" hidden></label>
  <input id="impcode" placeholder="Код переноса SZ1-..." style="flex:1;min-width:200px"><button class="btn sm" id="impgo">Ввести код</button></div>
  <div class="sub" style="margin-top:6px">Файл или код создаются в кабинете родителя на другом устройстве.</div></div>
 ${first?'':'<div class="center" style="margin-top:14px"><a class="btn ghost" href="#/who">Назад к героям</a></div>'}`},
 ()=>{const nm=$('#nm');nm.oninput=()=>nf.name=nm.value;
  $$('[data-crest]').forEach(b=>b.onclick=()=>{nf.crest=b.dataset.crest;$$('[data-crest]').forEach(x=>x.classList.toggle('sel',x===b))});
  $$('[data-grade]').forEach(b=>b.onclick=()=>{nf.grade=+b.dataset.grade;$$('[data-grade]').forEach(x=>x.classList.toggle('gold',x===b))});
  $$('[data-comp]').forEach(b=>b.onclick=()=>toast('Этот спутник откроется вместе с новым предметом'));
  $('#create').onclick=()=>{const name=nf.name.trim();if(!name){toast('Напиши имя героя');nm.focus();return}
   const s=S.newStudent({name,crest:nf.crest,character:nf.character,grade:nf.grade});nf.name='';select(s.id);toast(`Герой ${name} готов к приключениям!`);UI.go('#/menu')};
  $('#impfile').onchange=e=>UI.importFile(e.target.files[0],()=>UI.go('#/who'));
  $('#impgo').onclick=()=>UI.importCode($('#impcode').value,()=>UI.go('#/who'))});
UI.importFile=(f,done)=>{if(!f)return;const r=new FileReader();r.onload=()=>{try{const n=S.importAll(JSON.parse(r.result));toast(`Загружено учеников: ${n}`);done&&done()}catch(e){toast('Не удалось загрузить: '+e.message,4000)}};r.readAsText(f)};
UI.importCode=async(code,done)=>{try{const s=await S.readCode(code);toast(`Загружен прогресс: ${s.name}`);done&&done()}catch(e){toast('Код не подошёл: '+e.message,4000)}};

// ---------- главное меню ----------
// «Начать»: только обязательные темы с заданиями; потом босс (если открыт и ждать не надо), иначе карта
function startTarget(s){const g=s.grade;const nt=S.topicsOf(g).find(t=>!t.bonus&&t.gen&&!S.isPassed(s,t.id)&&S.topicAvailable(s,t));
 if(nt)return{nt,href:'#/lesson/'+nt.id};const bs=S.bossState(s,g);
 if(bs.open&&!bs.defeated&&!bs.wait)return{boss:true,href:'#/boss/'+g};
 const nomat=S.reqTopicsOf(g).filter(t=>!t.gen&&!S.isPassed(s,t.id)).length;return{nomat,href:'#/map/'+g}}
route('menu',true,()=>{const s=cur;const T=startTarget(s),nt=T.nt;const p=S.passedCount(s,s.grade),tot=S.reqTopicsOf(s.grade).length;
 const tiles=[['🗺','Карта мира',`#/map/${s.grade}`],['✨','Путь мага и дерево','#/hero'],['🎒','Сумка и лавка','#/items'],['🔮','Магия','#/spells'],['📖','Бестиарий','#/bestiary'],['🛡','Профиль','#/profile'],['🏫','Класс и предмет','#/home'],['👥','Сменить ученика','#/who'],['🔒','Кабинет родителя','#/parent']];
 return top('menu')+`<div class="win menuhero"><img class="sprite idle" src="${heroImg(s)}" style="${heroCss(s)}" alt="">
  <div class="grow"><div class="title-plate">${esc(s.crest)} ${esc(s.name)} · ${s.grade} класс</div>
  <div class="say"><b>${heroName(s)}:</b> ${nt?`следующий урок: <i>${esc(nt.topic)}</i> (${esc(S.D.lands[s.grade][nt.land].name)}).`:T.boss?'все обязательные темы пройдены! Пора к боссу класса.':T.nomat?'все темы с заданиями пройдены. Остальные темы проходятся в классе: родитель отмечает их в кабинете.':'все обязательные темы пройдены! Загляни на карту.'}</div>
  <a class="btn gold big pulse" id="startbtn" href="${T.href}">Начать</a>
  <div class="bar xp" style="margin-top:10px"><b style="width:${Math.round(100*p/tot)}%"></b></div><div class="sub">пройдено ${p} из ${tot} обязательных тем</div></div></div>
 <div class="tiles">${tiles.map(([i,t,h])=>`<a class="tile" href="${h}"><span class="ti">${i}</span><b>${t}</b></a>`).join('')}</div>`});

// ---------- класс и предмет ----------
route('home',true,()=>{const s=cur;const nt=S.nextTopic(s,s.grade);
 const gl=[1,2,3,4].map(g=>{if(g<3)return `<li class="off">${g} класс <span class="r">скоро</span></li>`;return `<li class="${s.grade===g?'sel':''}" data-g="${g}">${g} класс <span class="r">${S.passedCount(s,g)} из ${S.reqTopicsOf(g).length}</span></li>`}).join('');
 const p=S.passedCount(s,s.grade),tot=S.reqTopicsOf(s.grade).length,bp=S.bonusPassed(s,s.grade);
 return top('home')+`<div class="row" style="align-items:flex-start">
 <div class="win" style="width:300px;max-width:100%"><div class="title-plate">Выбери класс</div><ul class="menu">${gl}</ul></div>
 <div class="win grow" style="min-width:280px"><div class="title-plate">Выбери предмет</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))">
   <a href="#/map/${s.grade}" class="win gold center" style="text-decoration:none;color:inherit;margin:0"><div style="font-size:46px">➗</div><h3>Математика</h3><div class="bar xp"><b style="width:${Math.round(100*p/tot)}%"></b></div><div class="sub" style="margin-top:6px">пройдено ${p} из ${tot} обязательных${bp?` · бонусных ${bp}`:''}</div></a>
   <div class="win dark center" style="opacity:.6;margin:0"><div style="font-size:46px">📜</div><h3>Русский язык</h3><span class="lock"></span> скоро</div>
   <div class="win dark center" style="opacity:.6;margin:0"><div style="font-size:46px">🌿</div><h3>Окружающий мир</h3><span class="lock"></span> скоро</div></div>
  <div class="win dark" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img class="sprite idle" src="${heroImg(s)}" style="height:140px" alt=""><div class="grow" style="font-size:18px;min-width:200px"><b>${heroName(s)}:</b> «${esc(s.name)}, ${nt?`сегодня по плану ${S.D.lands[s.grade][nt.land].name}: тема <i>${esc(nt.topic)}</i>. Выучим урок и сразимся со стражем?`:'все обязательные темы с материалом пройдены! Пора к боссу класса.'}»
  <div style="margin-top:10px"><a class="btn gold" href="${nt?'#/lesson/'+nt.id:'#/map/'+s.grade}">${nt?'Начать урок':'К карте'}</a></div></div></div></div></div>`},
 ()=>{$$('[data-g]').forEach(li=>li.onclick=()=>{cur.grade=+li.dataset.g;S.saveStudent(cur);render()})});

// ---------- карта мира ----------
const POS=[[292,232],[232,150],[420,165],[565,238],[500,452],[880,380],[690,262],[745,345],[735,58],[752,462],[345,62]];
const BOSSPOS=[150,400],TOWER=[762,128];
const MINIOFF={3:[[-70,40],[62,-44],[-74,40]],4:[[66,40],[60,-48],[-74,40]]};
let mapSel=null,ZOOM=null;
const mapZoom=()=>ZOOM!=null?ZOOM:(innerWidth<=700?2:1);
// карточка земли: темы и кнопка «Начать урок»
function landModal(g,l){const s=cur;const L=S.D.lands[g][l];const lt=S.landTopics(g,l);const req=lt.filter(t=>!t.bonus);const done=req.filter(t=>S.isPassed(s,t.id)).length;
 const nx=lt.find(t=>t.gen&&!S.isPassed(s,t.id)&&S.topicAvailable(s,t)&&!t.bonus)||lt.find(t=>t.gen&&!S.isPassed(s,t.id)&&S.topicAvailable(s,t));
 const first=lt.find(t=>t.gen&&S.topicAvailable(s,t));
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!t.gen?'📖':av?'✦':'🔒';return `<li class="${!av&&!ok?'off':''}" data-mtopic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 modal(`<div class="title-plate">${l+1}. ${esc(L.name)}</div><div class="sub">Обязательных тем ${done} из ${req.length} · страж: ${esc(S.monsterFor(g,l).name)}</div>
 ${nx?`<div style="margin:10px 0 4px;font-size:17px">Следующая тема: <b>${esc(nx.topic)}</b></div><a class="btn gold big" id="startlesson" href="#/lesson/${nx.id}">Начать урок</a>`:
  first?`<div style="margin:10px 0 4px">Все темы этой земли пройдены. Можно повторить.</div><a class="btn gold big" id="startlesson" href="#/lesson/${first.id}">Начать урок</a>`:
  `<div class="fb no">Эта земля откроется после предыдущих тем.</div>`}
 <ul class="menu topics" style="margin-top:10px">${items}</ul><div style="margin-top:10px"><button class="btn" id="mclose">Назад к карте</button></div>`);
 $('#mclose').onclick=closeModal;$$('[data-mtopic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.mtopic))}
UI.landModal=landModal;
route('map',true,(g)=>{const s=cur;g=+g||s.grade;if(g!==s.grade){s.grade=g;S.saveStudent(s)}
 const lands=S.D.lands[g];const nt=S.nextTopic(s,g);
 const st=lands.map((L,i)=>{const req=S.landTopics(g,i).filter(t=>!t.bonus);const done=req.filter(t=>S.isPassed(s,t.id)).length;return{...L,count:req.length,done,state:S.landDone(s,g,i)?'done':(nt&&nt.land===i)||done>0?'cur':'todo'}});
 if(mapSel==null||mapSel.g!==g)mapSel={g,l:nt?nt.land:0};
 const sel=mapSel.l;const P=([x,y])=>`left:${x/10.24}%;top:${y/5.76}%`;
 const path='M'+POS.map(p=>p.join(',')).join(' L');
 const bs=S.bossState(s,g),allDone=bs.open;
 const nodes=st.map((L,i)=>`<button class="mnode ${L.state} ${i===sel?'sel':''}" style="${P(POS[i])}" data-land="${i}" aria-label="${esc(L.name)}">${L.state==='done'?'✓':i+1}</button><div class="plaque ${L.state}" style="left:${POS[i][0]/10.24}%;top:calc(${POS[i][1]/5.76}% + ${i===8?-48:20}px)">${esc(L.name)} · ${L.done}/${L.count}</div>`).join('');
 const p=S.passedCount(s,g),tot=S.reqTopicsOf(g).length;
 const minis=S.MINI[g].map((mb,k)=>{const ms=S.miniState(s,mb);const last=POS[mb.lands[mb.lands.length-1]];const pos=[last[0]+MINIOFF[g][k][0],last[1]+MINIOFF[g][k][1]];return `<button class="mnode mini ${ms.defeated?'done':ms.open?'open':'locked'}" style="${P(pos)}" data-mini="${mb.key}" aria-label="${esc(mb.name)}" title="${esc(mb.name)}"><img src="${mb.img}" alt=""></button>`}).join('');
 const L=st[sel];const lt=S.landTopics(g,sel);
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!t.gen?'📖':av?'✦':'🔒';return `<li class="${t.id===(nt&&nt.id)?'sel':''} ${!av&&!ok?'off':''} ${t.bonus?'bonus':''}" data-topic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 const mons=[...new Set(S.LAND_MON[g])];
 return top('map')+`<div class="mapwrap"><div class="a-map">
 <div class="zoom"><button class="btn sm" id="zout" aria-label="Уменьшить карту">−</button><button class="btn sm" id="zin" aria-label="Увеличить карту">+</button></div>
 <div class="mapscroll" id="mapscroll"><div class="map" id="map" style="--z:${mapZoom()}"><svg class="route" viewBox="0 0 1024 576" preserveAspectRatio="none"><path d="${path} L${BOSSPOS.join(',')}" stroke="#7a4b0c" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round" fill="none"/></svg>
  <div class="fog f1"></div><div class="fog f2"></div><div class="fog f3"></div><img class="airship" src="img/airship.png" style="left:53%;top:7%" alt="">
  ${nodes}${minis}
  <button class="mnode boss" style="${P(BOSSPOS)}" data-boss="1" aria-label="Босс">☠</button><div class="plaque bossp" style="left:${BOSSPOS[0]/10.24}%;top:calc(${BOSSPOS[1]/5.76}% + 30px)">${esc(S.BOSS[g].home)} · босс класса</div>
  <button class="mnode tower ${allDone?'open':'locked'}" style="${P(TOWER)}" data-tower="1" aria-label="Башня Мудрецов">${allDone?'★':'<span class="lock" style="width:16px;height:20px"></span>'}</button><div class="plaque" style="left:${TOWER[0]/10.24}%;top:calc(${TOWER[1]/5.76}% + 22px)">Башня Мудрецов · олимпиада</div>
 </div></div></div>
 <div class="win a-guards"><div class="title-plate">Стражи земель</div><div class="row" style="gap:14px;align-items:flex-end">${mons.map(m=>`<div style="display:flex;align-items:flex-end;gap:6px;font-size:13px"><img src="${S.MON[m].img}" style="height:64px" alt="">${S.MON[m].name}</div>`).join('')}
 <a class="btn sm" href="#/bestiary" style="margin-left:auto">Бестиарий</a></div></div>
 <div class="a-side">
 <div class="win" style="padding:10px 16px"><div class="sub">Пройдено обязательных тем ${p} из ${tot}${S.bonusPassed(s,g)?` · бонусных ${S.bonusPassed(s,g)}`:''}</div><div class="bar xp" style="margin-top:4px"><b style="width:${100*p/tot}%"></b></div></div>
 <div class="win"><div class="title-plate">${sel+1}. ${esc(L.name)}</div><div class="sub">Обязательных тем ${L.done} из ${L.count} · страж: ${S.monsterFor(g,sel).name}</div>
  <div class="sub">Раздел: ${esc(lt[0].section)}</div>
  <ul class="menu topics" style="margin-top:6px">${items}</ul>
  <div class="sub" style="margin-top:6px">✦ доступна · ✓ пройдена · 📖 нет материала, проходится в классе · 🔒 сначала предыдущие темы · ★ бонус: дополнительная тема, необязательная</div></div>
 <div class="win dark" style="font-size:14px"><div><span class="lg" style="background:#1f8a4b"></span> земля пройдена</div><div><span class="lg" style="background:#e0961e"></span> идём сейчас</div><div><span class="lg" style="background:#4a5170"></span> впереди</div><div><span class="lg" style="background:#7b2fbf"></span> мини-босс: в конце раздела</div><div><span class="lg" style="background:#5a1fa8"></span> босс класса: после всех обязательных тем</div><div><span class="lock" style="width:14px;height:16px"></span> олимпиада: после всех обязательных тем</div></div>
 </div></div>`},
 (g)=>{g=+g||cur.grade;$$('[data-land]').forEach(b=>b.onclick=()=>{const l=+b.dataset.land;mapSel={g,l};const sc=$('#mapscroll'),x=sc&&[sc.scrollLeft,sc.scrollTop];render();const sc2=$('#mapscroll');if(sc2&&x){sc2.scrollLeft=x[0];sc2.scrollTop=x[1]}landModal(g,l)});
  const sc=$('#mapscroll'),mp=$('#map');const zoom=d=>{const z=Math.min(3,Math.max(1,mapZoom()+d));ZOOM=z;mp.style.setProperty('--z',z)};$('#zin').onclick=()=>zoom(.5);$('#zout').onclick=()=>zoom(-.5);
  if(sc){const n=$('.mnode.sel')||$('.mnode.cur');if(n){const r=n.getBoundingClientRect(),q=sc.getBoundingClientRect();sc.scrollLeft+=r.left-q.left-q.width/2;sc.scrollTop+=r.top-q.top-q.height/2}}
  $$('[data-topic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.topic));
  $('[data-boss]').onclick=()=>UI.go('#/boss/'+g);$$('[data-mini]').forEach(b=>b.onclick=()=>UI.go('#/mini/'+b.dataset.mini));$('[data-tower]').onclick=()=>UI.go('#/olymp/'+g)});
function srcHtml(){return ''} // источники хранятся в данных, в интерфейсе не показываются
UI.srcHtml=srcHtml;
function topicModal(id){const s=cur,t=S.topic(id);const rec=s.topics[id]||{};const av=S.topicAvailable(s,t);
 const bonus=t.bonus?`<div class="fb bonusfb">★ Бонусная тема: она дополнительная, поэтому необязательная. Следующие темы, мини-боссы, босс и олимпиада открываются без неё; опыт и кристаллы за неё даются как обычно.</div>`:'';
 const body=bonus+(!t.gen?`<div class="fb no">Для этой темы в игре пока нет проверенного материала. Пройди её в классе, а родитель отметит тему в своём кабинете.</div>`:
  !av?`<div class="fb no">Сначала пройди предыдущие темы: в игре темы идут по порядку.</div>`:
  `<div class="row" style="margin-top:12px;gap:10px"><a class="btn gold big" id="startlesson" href="#/lesson/${id}">Начать урок</a><a class="btn" href="#/battle/${id}">Испытание</a></div>`);
 modal(`<div class="title-plate">Тема ${t.n} · ${t.grade} класс</div><h3>${esc(t.topic)}</h3><div class="sub">${esc(t.section)}</div>
 <div style="margin:8px 0">${rec.passed?`<span class="tag ok">пройдена${rec.manual?' в классе':''}</span> `:''}${rec.stars?'★'.repeat(rec.stars)+'☆'.repeat(3-rec.stars):''}${rec.attempts?` <span class="sub">попыток: ${rec.attempts}</span>`:''}</div>
 ${body}<div style="margin-top:12px"><button class="btn" onclick="SZUI.closeModal()">Назад</button></div>`)}

// ---------- урок ----------
let LS_={};
window.addEventListener('hashchange',()=>{if(LS_.id&&location.hash!=='#/lesson/'+LS_.id)LS_={}});
route('lesson',true,(id)=>{const t=S.topic(id);if(!t)return '<div class="win">Тема не найдена</div>';
 const s=cur;
 if(!t.gen)return top('lesson',{back:'#/map/'+t.grade})+`<div class="win"><div class="title-plate">Урок · ${esc(t.topic)}</div>${t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':''}<div class="fb no">Материал для этой темы пока не подготовлен, поэтому урока и испытания в игре нет. Пройди тему в классе, родитель отметит её в кабинете.</div>${srcHtml(t)}<div style="margin-top:12px"><a class="btn" href="#/map/${t.grade}">К карте</a></div></div>`;
 if(!S.topicAvailable(s,t))return top('lesson',{back:'#/map/'+t.grade})+`<div class="win">${t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':''}<div class="fb no">Эта тема откроется после предыдущих тем.</div><a class="btn" href="#/map/${t.grade}" style="margin-top:10px">К карте</a></div>`;
 if(LS_.id!==id)LS_={id,step:0,ex:GEN.make(t.gen),pr:GEN.make(t.gen),ans:null};
 const st=LS_.step;const steps=`<div class="steps">${[0,1,2,3].map(i=>`<span class="${i<=st?'on':''}"></span>`).join('')}</div>`;
 const vis=it=>it.vis?`<div class="figs">${it.vis.grids.map(([a,b,n])=>`<div><div class="cells" style="grid-template-columns:repeat(${a},24px)">${'<i></i>'.repeat(a*b)}</div>${n?`<b>Фигура ${n}</b>`:''}</div>`).join('')}</div>`:'';
 let body='';
 if(st===0)body=`${t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':''}<h3>Правило <span class="sub" style="font-size:14px">(коротко)</span></h3><div style="font-size:19px;line-height:1.5" id="tw">${esc(GEN.L[t.gen])}</div>`;
 if(st===1)body=`<h3>Разберём пример</h3>${vis(LS_.ex)}<div class="qtext">${esc(LS_.ex.q)}</div><div class="fb ok">Ответ: <b>${esc(LS_.ex.a)}</b><br>${esc(LS_.ex.why)}</div>`;
 if(st===2){const p=LS_.pr;body=`<h3>Попробуй сам</h3>${vis(p)}<div class="qtext">${esc(p.q)}</div><div class="opts">${p.opts.map((o,i)=>`<button class="opt ${LS_.ans!=null?(o===p.a?'right':(i===LS_.ans?'wrong':'')):''}" data-o="${i}" ${LS_.ans!=null?'disabled':''}>${esc(o)}</button>`).join('')}</div>${LS_.ans!=null?`<div class="fb ${p.opts[LS_.ans]===p.a?'ok':'no'}">${p.opts[LS_.ans]===p.a?'Верно!':'Не совсем. Правильный ответ: <b>'+esc(p.a)+'</b>'}<br>${esc(p.why)}</div>`:''}`}
 if(st===3)body=`<h3>Урок пройден!</h3><div style="font-size:18px">${heroName(s)} готов к испытанию: ${S.RULES.testQ} вопросов, для победы нужно ${S.RULES.testNeed} верных. Страж земли: ${S.monsterFor(t.grade,t.land).name}.</div>`;
 const nav=st===0?`<a class="btn" href="#/map/${t.grade}">Назад</a><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`:
  st===1?`<button class="btn" data-prev>Назад</button><button class="btn" data-more>Ещё пример</button><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`:
  st===2?`<button class="btn" data-prev>Назад</button><button class="btn" data-again>Другое задание</button><span class="grow"></span><button class="btn gold" data-next ${LS_.ans==null?'disabled':''}>Дальше</button>`:
  `<button class="btn" data-prev>Назад</button><span class="grow"></span><a class="btn gold pulse" href="#/battle/${t.id}">Понятно! К испытанию</a>`;
 return top('lesson',{back:'#/map/'+t.grade})+`<div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:290px"><div class="title-plate">Урок · ${esc(t.topic)}</div>
 <div class="sub">Шаг ${st+1} из 4 · ${esc(S.D.lands[t.grade][t.land].name)}</div>${steps}${body}
 <div class="row" style="margin-top:16px;align-items:center;gap:10px">${nav}</div><div style="margin-top:14px">${srcHtml(t)}</div></div>
 <div class="win center" style="width:280px;max-width:100%"><img class="sprite idle" src="${heroImg(s)}" style="height:230px;margin:0 auto" alt=""><div class="say">«${st===0?'Запомни правило, оно станет заклинанием!':st===1?'Смотри, как это работает.':st===2?'Твоя очередь!':'Вперёд, к стражу!'}»</div><div class="sub" style="margin-top:8px">За урок +10 опыта (повтор: 10%, не чаще раза в день)</div></div></div>`},
 (id)=>{const t=S.topic(id);if(!t||!t.gen)return;
  const nx=$('[data-next]');if(nx)nx.onclick=()=>{LS_.step++;if(LS_.step===3&&!LS_.done){LS_.done=true;const r=S.finishLesson(cur,t);toast(r.xp?`Урок пройден: +${r.xp} опыта`:'Урок повторён')}render()};
  const pv=$('[data-prev]');if(pv)pv.onclick=()=>{LS_.step--;render()};
  const mo=$('[data-more]');if(mo)mo.onclick=()=>{LS_.ex=GEN.make(t.gen);render()};
  const ag=$('[data-again]');if(ag)ag.onclick=()=>{LS_.pr=GEN.make(t.gen);LS_.ans=null;render()};
  $$('[data-o]').forEach(b=>b.onclick=()=>{LS_.ans=+b.dataset.o;render()})});

// ---------- олимпиада ----------
route('olymp',true,(g)=>{g=+g||cur.grade;const open=S.gradeDone(cur,g);
 return top('olymp',{back:'#/map/'+g})+`<div class="win" style="max-width:900px;margin:20px auto"><div class="title-plate">Башня Мудрецов · Готовимся к олимпиаде · ${g} класс</div>
 ${open?`<h3>Башня открыта!</h3><div style="font-size:18px">Ты прошёл все обязательные темы ${g} класса. Здесь будет курс «Готовимся к олимпиаде».</div>
 <div class="fb no" style="margin-top:12px">Материал олимпиадного курса ещё не подобран. Мы не выдумываем задания: сюда войдут задачи из проверенных сборников после согласования с родителем.</div>`:
 `<div style="font-size:18px"><span class="lock"></span> Башня откроется, когда будут пройдены все обязательные темы ${g} класса: сейчас ${S.passedCount(cur,g)} из ${S.reqTopicsOf(g).length}. Бонусные темы не нужны.</div>`}
 <div style="margin-top:14px"><a class="btn" href="#/map/${g}">Назад к карте</a></div></div>`});

async function loadGame(){const names=['heroes','monsters','items','progression'];
 try{if(!/^https?:/.test(location.protocol))throw 0;const r=await Promise.all(names.map(n=>fetch('data/'+n+'.json',{cache:'no-cache'}).then(x=>{if(!x.ok)throw 0;return x.json()})));const o={};names.forEach((n,i)=>o[n]=r[i]);return o}
 catch(e){return window.SZ_GAME_FALLBACK}}
document.addEventListener('DOMContentLoaded',async()=>{stars();S.init(await loadGame());window.addEventListener('hashchange',render);render()});
})();
