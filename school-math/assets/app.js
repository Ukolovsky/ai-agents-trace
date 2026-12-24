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
function clampPlaques(){
  const map=$('#map');if(!map)return;
  const mr=map.getBoundingClientRect();const pad=8;const maxW=Math.max(80,mr.width-pad*2);
  $$('#map .plaque').forEach(el=>{
    if(!el.dataset.ox){el.dataset.ox=el.style.left||'';el.dataset.oy=el.style.top||''}
    el.style.left=el.dataset.ox;el.style.top=el.dataset.oy;
    el.style.maxWidth=maxW+'px';el.style.whiteSpace='nowrap';el.style.transform='translateX(-50%)';
    let r=el.getBoundingClientRect();
    if(r.width>maxW){el.style.whiteSpace='normal';el.style.textAlign='center';r=el.getBoundingClientRect()}
    let dx=0,dy=0;
    if(r.left<mr.left+pad)dx=(mr.left+pad)-r.left;
    if(r.right+dx>mr.right-pad)dx=(mr.right-pad)-r.right;
    if(r.top<mr.top+pad)dy=(mr.top+pad)-r.top;
    if(r.bottom+dy>mr.bottom-pad)dy=(mr.bottom-pad)-r.bottom;
    if(dx||dy)el.style.transform=`translate(calc(-50% + ${dx}px), ${dy}px)`;
  });
}
UI.clampPlaques=clampPlaques;
window.addEventListener('resize',()=>requestAnimationFrame(clampPlaques));
window.addEventListener('hashchange',()=>{setTimeout(clampPlaques,250);setTimeout(clampPlaques,900)});
window.addEventListener('load',()=>{setTimeout(clampPlaques,250)});

function modal(html){closeModal();const m=document.createElement('div');m.className='modal';m.id='modal';m.innerHTML=`<div class="win">${html}</div>`;m.addEventListener('click',e=>{if(e.target===m)closeModal()});document.body.appendChild(m);return m}
function closeModal(){const m=$('#modal');if(m)m.remove()}UI.modal=modal;UI.closeModal=closeModal;
function setBg(c){document.body.classList.remove('bg-battle','bg-boss');if(c)document.body.classList.add(c)}UI.setBg=setBg;
function stars(){const sky=document.createElement('div');sky.className='sky';for(let i=0;i<70;i++){const x=document.createElement('i');x.style.left=Math.random()*100+'%';x.style.top=Math.random()*60+'%';x.style.animationDelay=Math.random()*3+'s';sky.appendChild(x)}document.body.prepend(sky)}
UI.go=h=>{if(location.hash===h)render();else location.hash=h};

// куда ведёт «Назад» с каждого экрана
const BACK={map:'#/menu',hero:'#/menu',items:'#/menu',spells:'#/menu',bestiary:'#/menu',profile:'#/menu',home:'#/menu',workshop:'#/menu'};
const TITLES={menu:'Главное меню',map:'Карта мира',hero:'Путь мага',items:'Сумка и лавка',spells:'Магия',bestiary:'Бестиарий',profile:'Профиль',home:'Класс и предмет',lesson:'Урок',olymp:'Башня Мудрецов',boss:'Босс класса',mini:'Мини-босс',battle:'Бой',workshop:'Мастерская Люмика'};
function top(active,o={}){const s=cur,L=S.levelOf(s).level,st=S.stageOf(s);
 const nav=[['menu','Меню','#/menu'],['map','Карта',S.playMapHref(s)],['hero','Путь мага','#/hero'],['items','Сумка и лавка','#/items'],['spells','Магия','#/spells'],['bestiary','Бестиарий','#/bestiary'],['workshop','Мастерская','#/workshop'],['wishes','Желания','#/wishes'],['rating','Рейтинг','#/rating'],['profile','Профиль','#/profile'],['home','Класс и предмет','#/home'],['who','Сменить ученика','#/who'],['parent','Кабинет родителя','#/parent']];
 const back=o.back||BACK[active]||'#/menu';const title=o.title||TITLES[active]||'';
 return `<header class="topbar ${o.flee?'fighting':''}">${o.flee?`<button class="btn back flee" id="flee" data-to="${o.fleeTo||S.playMapHref(s)}" data-warn="${esc(o.warn||'')}">Сбежать</button>`:active==='menu'?`<a class="btn swap" id="swap" href="#/who">Сменить ученика</a>`:`<a class="btn back" id="back" href="${back}">Назад</a>`}
 <a class="logo" href="#/menu">Школа знаний</a><span class="ttl">${esc(title)}</span><span class="tag subj">${esc(o.subjLabel||(o.subj?(S.subjectName(o.subj)+' · '+s.grade+' класс'):(s.grade+' класс')))}</span><span class="sp"></span>
 <span class="tag gold lvl" id="lvl">Ур. ${L} · ${st.name}</span><span class="balance" title="Кристаллы знаний">${crystal()}<b id="bal">${s.crystals.balance}</b></span>
 <a class="me" href="#/profile"><span class="ava"><img src="${heroImg(s)}" alt=""><span class="crest">${esc(s.crest)}</span></span><span class="nm">${esc(s.name)}</span></a>
 ${o.flee?'':'<button class="burger" id="burger" aria-label="Открыть меню" aria-expanded="false"><i></i><i></i><i></i></button>'}</header>
 ${o.flee?'':`<nav class="nav" id="nav">${nav.map(([k,t,h])=>`<a href="${h}" class="${k===active?'on':''}">${t}</a>`).join('')}</nav>`}`}
// бургер и «Сбежать» с подтверждением
document.addEventListener('click',e=>{const b=e.target.closest('#burger');if(b){const on=document.body.classList.toggle('navopen');b.setAttribute('aria-expanded',on);return}
 if(e.target.closest('#nav a'))document.body.classList.remove('navopen');
 const f=e.target.closest('#flee');if(f)fleeAsk(f.dataset.to,f.dataset.warn)});
function fleeAsk(to,w){
  if(UI.battleEnded||document.querySelector('.overlay.victory')){UI.fleeing=true;UI.go(to||'#/menu');return}
  modal(`<div class="title-plate">Сбежать из боя?</div><div style="font-size:18px;margin:8px 0">Бой закончится, результат не засчитается.${w?' '+esc(w):''}</div><div class="row" style="gap:10px;margin-top:12px"><button class="btn red" id="fleeyes">Сбежать</button><button class="btn gold" id="fleeno">Остаться</button></div>`);
  const fy=$('#fleeyes'),fn=$('#fleeno');if(fy)fy.onclick=()=>{closeModal();UI.fleeing=true;UI.go(to)};if(fn)fn.onclick=closeModal}
// «назад» браузера и любые ссылки во время боя: тот же вопрос, что и «Сбежать» (бой при этом продолжается)
let shownHash=location.hash;
window.addEventListener('hashchange',e=>{document.body.classList.remove('navopen');
 // после завершения боя защиту «уход из боя» не включать
 if(UI.battleEnded||UI.fleeing||window.__noGuard)return;
 const f=$('#flee');
 if(!f||f.hidden||f.disabled||$('.overlay')||location.hash===shownHash)return;
 const to=location.hash;history.replaceState(null,'',shownHash);e.stopImmediatePropagation();fleeAsk(to,f.dataset.warn)});
UI.top=top;

// ---------- маршрутизация ----------
const routes={};
function clearFightChrome(){
 try{$$('#flee,.topbar.fighting').forEach(x=>{x.hidden=true;if(x.id==='flee'){x.disabled=true;x.remove()}})}catch(e){}
 try{document.body.classList.remove('infight')}catch(e){}
}
function render(){
 const hash=location.hash||'';
 if(UI.battleEnded&&UI.battleHash&&hash===UI.battleHash)return;
 const fightRoute=/^#\/(battle|w?mini|boss|wboss)\//.test(hash);
 const liveFight=fightRoute&&document.body.classList.contains('infight')&&document.querySelector('#arena')&&!UI.battleEnded;
 // Повторный render с тем же хешем не должен сбрасывать бой (стоп+новый beginTurn во время «Готовности» оставляет варианты disabled).
 if(liveFight&&hash===shownHash)return;
 const leftFight=!!(UI.battleEnded&&UI.battleHash&&hash!==UI.battleHash);
 closeModal();$$('.overlay,.meteor,.whiteflash,.fly').forEach(x=>x.remove());if(UI.stopBattle)UI.stopBattle();
 clearFightChrome();
 if(leftFight)UI.fleeing=true;else UI.fleeing=false;
 shownHash=hash;
 if(window.__skipStory&&S.storyFlush&&cur)S.storyFlush(cur);
 const h0=hash.replace(/^#\/?/,'').split('/');const nm0=h0[0]||'';
 if(cur&&S.storyPending&&!['story','new','who','parent'].includes(nm0)&&!liveFight){const sid=S.storyPending(cur);if(sid){
  S._storyRet=hash||'#/menu';
  UI.fleeing=true;
  try{if($('#app'))$('#app').innerHTML='';clearFightChrome()}catch(e){}
  const next='#/story/'+sid;shownHash=next;location.hash=next;return}}
 UI.battleEnded=false;UI.battleHash=null;
 const h=location.hash.replace(/^#\/?/,'').split('/');const name=h[0]||'';
 const a=S.app();const list=S.students();
 if(!cur&&a.activeStudentId)cur=S.loadStudent(a.activeStudentId);
 if(cur&&!S.loadStudent(cur.id))cur=null;
 let r=routes[name];
 if(!list.length&&!['new','parent','enter','rating','who'].includes(name)){location.hash='#/new';return}
 if(!r||(r.needStudent&&!cur)){location.hash=list.length?'#/who':'#/new';return}
 setBg(null);
 if(cur)cur=S.loadStudent(cur.id);
 const html=r.html(...h.slice(1));
 if(html!=null){document.body.dataset.route=name;const foot=window.SZ_CLOUD_OFF?'Школа знаний · прогресс хранится только в этом браузере':'Школа знаний · прогресс можно сохранить входом и открыть на другом устройстве';$('#app').innerHTML=html+`<div class="foot">${foot}</div>`}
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
 return `${cur?'<div class="topbar plain"><a class="btn back" id="back" href="#/menu">Назад</a></div>':''}<div class="center" style="margin-top:20px"><div class="logo" style="font-size:40px">Школа знаний</div><div class="sub">3, 4 и 5 класс</div></div>
 <div class="win" style="max-width:1000px;margin:34px auto 0"><div class="title-plate">Кто сегодня учится?</div><div class="cards">
 ${list.map(x=>{const s=S.loadStudent(x.id);if(!s)return'';const L=S.levelOf(s).level;return `<a class="card" data-pick="${x.id}"><img src="${heroImg(s)}" alt=""><b style="font-size:18px">${esc(s.crest)} ${esc(s.name)}</b><div class="sub">${s.grade} класс · ур. ${L} · ${S.stageOf(s).name}</div></a>`}).join('')}
 <a class="card new" href="#/new"><span class="plus">+</span><b>Новый герой</b><div class="sub">имя, герб, персонаж</div></a>
 ${window.SZ_CLOUD_OFF?`<div class="win dark" style="max-width:260px;padding:12px 14px"><div class="sub">Вход и рейтинг пока недоступны.</div></div>`:`<a class="card new" href="#/enter"><b>Войти с другого устройства</b><div class="sub">логин и пароль, подтянуть прогресс</div></a>`}</div></div>
 <div class="win" style="max-width:1000px;margin:24px auto 0"><div class="title-plate">Рейтинг игроков</div>
  <div class="sub">Таблица видна без входа и без пароля. Ник ученик выбирает сам.</div>
  <div id="ratingbox" class="sub" style="margin-top:10px"></div>
  <div style="margin-top:10px"><a class="btn sm" href="#/rating">Открыть рейтинг</a></div>
 </div>
 <div class="center" style="margin-top:18px"><a class="btn ghost" href="#/parent">🔒 Кабинет родителя</a></div>`},
 ()=>{$$('[data-pick]').forEach(c=>c.onclick=()=>{select(c.dataset.pick);UI.go('#/menu')});
  const box=$('#ratingbox');
  if(box){
    const fmt=d=>{if(!d)return '';const x=new Date(d);if(isNaN(x.getTime()))return '';const p=n=>String(n).padStart(2,'0');return p(x.getDate())+'.'+p(x.getMonth()+1)+'.'+x.getFullYear()};
    const paint=rows=>{if(rows&&rows.length){box.innerHTML='<table class="t"><tr><th></th><th>Ник</th><th>Класс</th><th>Очки</th><th>Дата</th></tr>'+rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.nick)}</td><td>${r.grade} класс</td><td>${r.score}</td><td>${esc(fmt(r.updated_at))}</td></tr>`).join('')+'</table>'}else box.textContent='В таблице пока никого нет.'};
    const local=(S.localRatingRows&&S.localRatingRows())||[];
    paint(local);
    if(window.SZ_CLOUD&&SZ_CLOUD.ready()&&!(typeof navigator!=='undefined'&&navigator.onLine===false)){
      SZ_CLOUD.top10().then(rows=>{
        const map={};(rows||[]).concat(local).forEach(r=>{if(!r||!r.nick)return;const k=r.public_key||r.nick;if(!map[k]||(r.score||0)>=(map[k].score||0))map[k]=r});
        paint(Object.values(map).sort((a,b)=>(b.score||0)-(a.score||0)));
      }).catch(()=>{});
    }
  }
});

// ---------- первый запуск / новый герой ----------
const nf={name:'',crest:null,character:null,grade:3,ratingNick:''};
route('new',false,()=>{const first=!S.students().length;nf.crest=nf.crest||S.CRESTS[0];nf.character=nf.character||S.HEROES[0].id;
 return `${first?'':'<div class="topbar plain"><a class="btn back" id="back" href="#/who">Назад</a></div>'}<div class="center" style="margin-top:14px"><div class="logo" style="font-size:40px">Школа знаний</div><div class="sub">${first?'Добро пожаловать! Создадим героя.':'Новый герой на этом устройстве'}</div>
  <div style="margin-top:8px"><a class="btn sm" href="#/rating">Рейтинг игроков</a></div></div>
 <div class="row" style="max-width:1100px;margin:20px auto 0;align-items:flex-start">
 <div class="win grow" style="min-width:290px"><div class="title-plate">Новый герой</div>
  <label for="nm">Имя ученика</label><input id="nm" maxlength="20" placeholder="Например, Миша" value="${esc(nf.name)}" autocomplete="off">
  <label for="rnick">Публичный ник для рейтинга</label><input id="rnick" maxlength="20" placeholder="Его увидят другие игроки, не имя и не логин" value="${esc(nf.ratingNick||'')}" autocomplete="off"><div class="sub">Ник выбираешь сам. Без ника в таблицу не попадёшь. Вход и пароль не обязательны.</div>
  <label>Герб</label><div class="crests">${S.CRESTS.map(c=>`<button type="button" data-crest="${c}" class="${c===nf.crest?'sel':''}" aria-label="герб ${c}">${c}</button>`).join('')}</div>
  <label>Класс</label><div class="row" style="gap:10px"><button type="button" class="btn gold" data-grade="3">3 класс</button>${[4,5].map(g=>`<button type="button" class="btn ghost locked-grade" data-glock="${g}" aria-disabled="true" title="${esc(S.gradeLockHint(g))}" style="opacity:.65">🔒 ${g} класс</button>`).join('')}</div>
  <div class="sub" id="glockhint" style="margin-top:8px">Все герои начинают с 3 класса. 4 класс откроется, когда ты пройдёшь все обязательные темы 3 класса, а 5 класс после 4 класса.</div></div>
 <div class="win grow" style="min-width:290px"><div class="title-plate">Твой герой</div><div class="cards" style="justify-content:center">
  ${S.HEROES.map(h=>`<a class="card sel" data-char="${h.id}"><img class="idle" src="${h.stages[0].img}" alt="${esc(h.name)}"><b>${esc(h.name)}</b><div class="sub">${esc(h.desc)} · ведёт ${esc(h.subject.toLowerCase())}</div></a>`).join('')}</div>
  <div class="sub center" style="margin-top:10px">Спутники присоединятся вместе с другими предметами:</div>
  <div class="party">${S.COMPANIONS.filter(c=>!S.companionShown||S.companionShown(c,nf.grade)).map(c=>`<div class="sil" data-comp="${c.id}" title="${esc(c.name)}: ещё не встречен"><img src="${esc(c.img)}" alt=""><b>?</b><div class="sub">ещё не встречен · ${esc((S.companionSubject&&S.companionSubject(c,nf.grade))||c.subject)}</div></div>`).join('')}</div>
  <div class="center" style="margin-top:14px"><button class="btn gold pulse" id="create">Создать героя</button></div></div></div>
 <div class="win dark" style="max-width:1100px;margin:22px auto 0"><div class="title-plate">Есть сохранение?</div>
  <div class="row" style="align-items:center;flex-wrap:wrap;gap:8px">${window.SZ_CLOUD_OFF?`<span class="sub">Вход и рейтинг пока недоступны.</span>`:`<a class="btn" href="#/enter">Войти с другого устройства</a>`}
  <label class="btn sm" style="margin:0;color:var(--txt)">Загрузить файл<input type="file" id="impfile" accept=".json,application/json" hidden></label>
  <input id="impcode" placeholder="Код переноса SZ1-..." style="flex:1;min-width:200px"><button class="btn sm" id="impgo">Ввести код</button></div>
  <div class="sub" style="margin-top:6px">Вход по логину и паролю подтягивает прогресс. Файл или код создаются в кабинете родителя на другом устройстве.</div></div>
 ${first?'':'<div class="center" style="margin-top:14px"><a class="btn ghost" href="#/who">Назад к героям</a></div>'}`},
 ()=>{const nm=$('#nm');nm.oninput=()=>nf.name=nm.value;
  const rn=$('#rnick');if(rn)rn.oninput=()=>nf.ratingNick=rn.value;
  $$('[data-crest]').forEach(b=>b.onclick=()=>{nf.crest=b.dataset.crest;$$('[data-crest]').forEach(x=>x.classList.toggle('sel',x===b))});
  nf.grade=3;$$('[data-grade]').forEach(b=>b.onclick=()=>{nf.grade=3;render()});
  $$('[data-glock]').forEach(b=>b.onclick=()=>toast(S.gradeLockHint(+b.dataset.glock)));
  $$('[data-comp]').forEach(b=>b.onclick=()=>toast('Спутник присоединится после встречи по сюжету предмета'));
  $('#create').onclick=()=>{const name=nf.name.trim();if(!name){toast('Напиши имя героя');nm.focus();return}
   const nick=(nf.ratingNick||'').trim();
   if(nick){const chk=S.setRatingNick?null:null;if(window.SZ_AUTH&&SZ_AUTH.nickReason){const why=SZ_AUTH.nickReason(nick);if(why){toast(why);return}}else if(nick.toLowerCase()===name.toLowerCase()){toast('Ник для рейтинга не должен совпадать с именем');return}}
   const s=S.newStudent({name,crest:nf.crest,character:nf.character,grade:nf.grade,ratingNick:nick});
   if(nick&&S.setRatingNick){const r=S.setRatingNick(s,nick);if(!r.ok){toast(r.msg||'Ник не принят');}}nf.name='';select(s.id);toast(`Герой ${name} готов к приключениям!`);UI.go('#/menu')};
  $('#impfile').onchange=e=>UI.importFile(e.target.files[0],()=>UI.go('#/who'));
  $('#impgo').onclick=()=>UI.importCode($('#impcode').value,()=>UI.go('#/who'))});
UI.importFile=(f,done)=>{if(!f)return;const r=new FileReader();r.onload=()=>{try{const n=S.importAll(JSON.parse(r.result));toast(`Загружено учеников: ${n}`);done&&done()}catch(e){toast('Не удалось загрузить: '+e.message,4000)}};r.readAsText(f)};
UI.importCode=async(code,done)=>{try{const s=await S.readCode(code);toast(`Загружен прогресс: ${s.name}`);done&&done()}catch(e){toast('Код не подошёл: '+e.message,4000)}};

// ---------- главное меню ----------
// «Начать»: только обязательные темы с заданиями; потом босс (если открыт и ждать не надо), иначе карта
function startTarget(s){const g=s.grade;const cores=(S.coreSubjects&&S.coreSubjects(g))||['math'];
 const openSub=sub=>!S.subjectOpen||S.subjectOpen(s,sub,g);
 for(const sub of cores){if(!openSub(sub))continue;const list=S.topicsOf(g,sub)||[];if(!list.length)continue;
  const nt=list.find(t=>!t.bonus&&S.topicReady(t)&&!S.isPassed(s,t.id)&&S.topicAvailable(s,t));
  if(nt)return{nt,sub,href:'#/lesson/'+nt.id}}
 const bs=S.bossState(s,g);
 if(bs.open&&!bs.defeated&&!bs.wait)return{boss:true,href:'#/boss/'+g};
 for(const sub of cores){if(!openSub(sub))continue;if(!S.subjectDone(s,g,sub))return{href:S.mapHref(g,sub),sub}}
 return{href:S.mapHref(g,'math')}}
route('menu',true,()=>{const s=cur;const T=startTarget(s),nt=T.nt;const p=S.passedCount(s,s.grade),tot=S.reqTopicsOf(s.grade).length||0;
 const tiles=[['🗺','Карта мира',S.playMapHref(s)],['✨','Путь мага и дерево','#/hero'],['🎒','Сумка и лавка','#/items'],['🔮','Магия','#/spells'],['📖','Бестиарий','#/bestiary'],['🔧','Мастерская Люмика','#/workshop'],['🎁','Желания','#/wishes'],['🏆','Рейтинг','#/rating'],['🛡','Профиль','#/profile'],['🏫','Класс и предмет','#/home'],['👥','Сменить ученика','#/who'],['🔒','Кабинет родителя','#/parent']];
 return top('menu')+`<div class="win menuhero"><img class="sprite idle" src="${heroImg(s)}" style="${heroCss(s)}" alt="">
  <div class="grow"><div class="title-plate">${esc(s.crest)} ${esc(s.name)} · ${s.grade} класс</div>
  <div class="say"><b>${heroName(s)}:</b> ${nt?`следующий урок: <i>${esc(nt.topic)}</i> (${esc(S.landName(nt))}${T.sub&&T.sub!=='math'?', следующий основной предмет':''}).`:T.boss?'четыре основных предмета пройдены. Пора к боссу класса.':'загляни на карту следующего предмета или к боссу класса.'}</div>
  <div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><a class="btn gold big pulse" id="startbtn" href="${T.href}">Начать</a>
  <a class="btn" id="shareprog" href="${S.shareUrl(s)}" target="_blank" rel="noopener">Поделиться прогрессом</a></div>
  <div class="bar xp" style="margin-top:10px"><b style="width:${tot?Math.round(100*p/tot):0}%"></b></div><div class="sub">${tot?`пройдено ${p} из ${tot} обязательных тем`:""}</div></div></div>
 <div class="tiles">${tiles.map(([i,t,h])=>`<a class="tile" href="${h}"><span class="ti">${i}</span><b>${t}</b></a>`).join('')}</div>`});


function worldSubjects(grade){const W=window.SZ_WORLD;if(!W||!W.subjects)return[{id:'math',name:'Математика',hero:'lumik',kind:'full'}];
 return W.subjects.filter(x=>x.grades.includes(grade)&&!((grade===3||grade===4)&&x.id==='tech')&&!((grade===4||grade===5)&&x.id==='music'))}
function subjectCards(s){const g=s.grade,list=worldSubjects(g);const p=S.passedCount(s,g),tot=S.reqTopicsOf(g).length,bp=S.bonusPassed(s,g);
 const ic={math:'➗',russian:'📜',reading:'📖',literature:'📚',world:'🌿',english:'🔤',art:'🎨',music:'🎵',tech:'🔧',inf:'💻',finance:'💰',history:'🏛',geo:'🌍',bio:'🌱'};
 return list.map(sub=>{
  const open=!S.subjectOpen||S.subjectOpen(s,sub.id,g);
  if(sub.id==='math'){
    const href=g===5?`#/wmap/math/5`:`#/map/${g}`;
    const tot5=g===5?S.reqTopicsOf(5,'math').length:tot;
    const p5=g===5?S.topicsOf(5,'math').filter(tt=>S.isPassed(s,tt.id)&&!tt.bonus).length:p;
    const bar=tot5?`<div class="bar xp"><b style="width:${Math.round(100*(tot5?p5/tot5:0))}%"></b></div><div class="sub" style="margin-top:6px">пройдено ${p5} из ${tot5} обязательных${g!==5&&bp?` · бонусных ${bp}`:''}</div>`:``;
    return `<a href="${href}" class="win gold center" style="text-decoration:none;color:inherit;margin:0" data-sub="math"><div style="font-size:46px">${ic.math}</div><h3>Математика</h3>${bar}</a>`;
  }
  const hint=S.subjectOpenHint?S.subjectOpenHint(s,sub.id,g):'Этот предмет откроется по сюжету.';
  if(!open){
    return `<div class="win center locked-sub" data-sub="${esc(sub.id)}" data-locked="1" style="margin:0;opacity:.72"><div style="font-size:46px">🔒</div><h3>${esc(sub.name)}</h3><div class="sub" style="margin-top:6px">${esc(hint)}</div></div>`;
  }
  const map=`#/wmap/${sub.id}/${g}`;
  const totS=S.reqTopicsOf(g,sub.id).length,pS=S.topicsOf(g,sub.id).filter(tt=>S.isPassed(s,tt.id)&&!tt.bonus).length;
  const bar=totS?`<div class="bar xp"><b style="width:${Math.round(100*pS/totS)}%"></b></div><div class="sub" style="margin-top:6px">пройдено ${pS} из ${totS} обязательных</div>`: '';
  return `<a href="${map}" class="win center" style="text-decoration:none;color:inherit;margin:0" data-sub="${esc(sub.id)}"><div style="font-size:46px">${ic[sub.id]||'📘'}</div><h3>${esc(sub.name)}</h3>${bar}</a>`;
 }).join('')}
// ---------- класс и предмет ----------
route('home',true,()=>{const s=cur;const T=startTarget(s),nt=T.nt;
 const gl=[3,4,5].map(g=>{if(!S.gradeOpen(s,g))return `<li class="off" data-glock="${g}" title="${esc(S.gradeLockHint(g))}">🔒 ${g} класс <span class="r">закрыт</span><div class="sub" style="font-size:13px;margin-top:4px">${esc(S.gradeLockHint(g))}</div></li>`;const tot=S.reqTopicsOf(g).length;const p=S.passedCount(s,g);const more=tot?` <span class="r">${p} из ${tot}</span>`:'';return `<li class="${s.grade===g?'sel':''}" data-g="${g}">${g} класс${more}</li>`}).join('');
 const p=S.passedCount(s,s.grade),tot=S.reqTopicsOf(s.grade).length,bp=S.bonusPassed(s,s.grade);
 return top('home')+`<div class="row" style="align-items:flex-start">
 <div class="win" style="width:300px;max-width:100%"><div class="title-plate">Выбери класс</div><ul class="menu">${gl}</ul></div>
 <div class="win grow" style="min-width:280px"><div class="title-plate">Выбери предмет</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))">
   ${subjectCards(s)}</div>
  <div class="win dark" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img class="sprite idle" src="${heroImg(s)}" style="height:140px" alt=""><div class="grow" style="font-size:18px;min-width:200px"><b>${heroName(s)}:</b> «${esc(s.name)}, ${nt?`сегодня по плану ${S.landName(nt)}: тема <i>${esc(nt.topic)}</i>. Выучим урок и сразимся со стражем?`:T.boss?'четыре основных предмета пройдены. Пора к боссу класса.':'есть ещё основной предмет или босс класса. Загляни в «Начать».'}»
  <div style="margin-top:10px"><a class="btn gold" href="${T.href}">${nt?'Начать урок':(T.boss?'К боссу класса':'К карте')}</a></div></div></div></div></div>`},
 ()=>{$$('[data-glock]').forEach(li=>li.onclick=()=>toast(S.gradeLockHint(+li.dataset.glock)));$$('[data-g]').forEach(li=>li.onclick=()=>{if(!S.gradeOpen(cur,+li.dataset.g))return;cur.grade=+li.dataset.g;S.saveStudent(cur);render()})});

// ---------- карта мира ----------
const POS=[[292,232],[232,150],[420,165],[565,238],[500,452],[880,380],[690,262],[745,345],[735,58],[752,462],[345,62]];
const BOSSPOS=[150,400],SUBBOSSPOS=[150,400],CLASSPOS=[48,300],TOWER=[762,128],WORKSHOP=[48,80];
const MINIOFF={3:[[-70,40],[62,-44],[-74,40]],4:[[66,40],[60,-48],[-74,40]]};
let mapSel=null,ZOOM=null;
const mapZoom=()=>ZOOM!=null?ZOOM:(innerWidth<=700?2:1);
// карточка земли: темы и кнопка «Начать урок»
function landModal(g,l){const s=cur;if(S.openLandStory&&S.openLandStory(s,'math',g,l)){const sid=S.storyPending&&S.storyPending(s);if(sid){closeModal();S._storyRet=(S.mapHref&&S.mapHref(g))||('#/map/'+g);UI.go('#/story/'+sid);return}}const L=S.D.lands[g][l];const lp=S.landProgress?S.landProgress(s,g,l):null;const lt=S.landTopics(g,l);const req=lt.filter(t=>!t.bonus);const done=(lp?lp.done:req.filter(t=>S.isPassed(s,t.id)).length);
 const nx=(lp&&lp.nx)||null;const first=(lp&&lp.first)||lt.find(t=>S.topicReady(t)&&S.topicAvailable(s,t));
 const allDone=lp?lp.allDone:(req.length>0&&req.every(t=>S.isPassed(s,t.id)));
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!S.topicReady(t)?'📖':av?'✦':'🔒';return `<li class="${!av&&!ok?'off':''}" data-mtopic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 modal(`<div class="title-plate">${l+1}. ${esc(L.name)}</div><div class="sub">Обязательных тем ${done} из ${req.length} · страж: ${esc(S.monsterFor(g,l).name)}</div>
 ${nx?`<div style="margin:10px 0 4px;font-size:17px">Следующая тема: <b>${esc(nx.topic)}</b></div><a class="btn gold big" id="startlesson" href="#/lesson/${nx.id}">Начать урок</a>`:
  allDone&&first?`<div style="margin:10px 0 4px">Все темы этой земли пройдены. Можно повторить.</div><a class="btn gold big" id="startlesson" href="#/lesson/${first.id}">Начать урок</a>`:
  first?`<div style="margin:10px 0 4px;font-size:17px">Следующая тема: <b>${esc(first.topic)}</b></div><a class="btn gold big" id="startlesson" href="#/lesson/${first.id}">Начать урок</a>`:
  `<div class="fb no">${(lp&&lp.reason)||'Эта земля откроется после предыдущих тем.'}</div>`}
 <ul class="menu topics" style="margin-top:10px">${items}</ul><div style="margin-top:10px"><button class="btn" id="mclose">Назад к карте</button></div>`);
 $('#mclose').onclick=closeModal;$$('[data-mtopic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.mtopic))}
UI.landModal=landModal;
route('map',true,(g)=>{const s=cur;const want=+g;if(want&&want!==s.grade&&[3,4,5].includes(want)){location.hash=S.mapHref(s.grade);return ''}try{S.setLastSubj(s,'math')}catch(e){}
 g=s.grade;
 if(!S.hasIllustratedMap(g)){location.hash=S.mapHref(g,'math');return null}
 const lands=S.D.lands[g];const nt=S.nextTopic(s,g);
 const st=lands.map((L,i)=>{const req=S.landTopics(g,i).filter(t=>!t.bonus);const done=req.filter(t=>S.isPassed(s,t.id)).length;return{...L,count:req.length,done,state:S.landDone(s,g,i)?'done':(nt&&nt.land===i)||done>0?'cur':'todo'}});
 if(mapSel==null||mapSel.g!==g)mapSel={g,l:nt?nt.land:0};
 const sel=mapSel.l;const P=([x,y])=>`left:${x/10.24}%;top:${y/5.76}%`;
 const bs=S.bossState(s,g),mathDone=S.gradeDone(s,g),allDone=mathDone;
 const graph=S.mapGraph(s,g,'math');
 const coords={};POS.forEach((pt,i)=>{if(pt)coords['land:'+i]=pt});
 coords.cboss=CLASSPOS;coords.sboss=SUBBOSSPOS;coords.tower=TOWER;
 const miniPos={};
 const minis=(S.MINI[g]||[]).map((mb,k)=>{const ms=S.miniState(s,mb);const last=POS[mb.lands[mb.lands.length-1]]||POS[0];const off=((MINIOFF[g]||MINIOFF[3]||[])[k]||[70,40]);const pos=[last[0]+off[0],last[1]+off[1]];miniPos['mini:'+mb.key]=pos;coords['mini:'+mb.key]=pos;return `<button class="mnode mini ${ms.defeated?'done':ms.open?'open':'locked'}" style="${P(pos)}" data-mini="${mb.key}" aria-label="${esc(mb.name)}" title="${esc(mb.name)}"><img src="${mb.img}" alt=""></button>`}).join('');
 const ptOf=id=>coords[id];
 const dJoin=(a,b)=>{const A=ptOf(a),B=ptOf(b);if(!A||!B)return '';return 'M'+A.join(',')+' L'+B.join(',')};
 const drawn=new Set();
 const mainParts=[];
 graph.edges.filter(e=>e.kind==='main').forEach(e=>{const d=dJoin(e.from,e.to);if(d)mainParts.push(d)});
 const sideParts=[];
 graph.edges.filter(e=>e.kind==='side').forEach(e=>{
   const key=[e.from,e.to].sort().join('|');
   if(drawn.has(key))return;drawn.add(key);
   const d=dJoin(e.from,e.to);if(d)sideParts.push(d);
 });
 const mid=(a,b)=>{const A=ptOf(a),B=ptOf(b);if(!A||!B)return null;return [(A[0]+B[0])/2,(A[1]+B[1])/2]};
 const gates=graph.edges.filter(e=>e.kind==='main'&&e.gate&&!e.gate.open).map(e=>{
   const m=mid(e.from,e.to);if(!m)return '';
   return `<div class="map-gate" style="${P(m)}" title="${esc(e.gate.label||'ещё закрыто')}" aria-label="${esc(e.gate.label||'шлюз закрыт')}"><span class="lock" style="width:14px;height:16px"></span></div>`;
 }).join('');
 const routeSvg=`<svg class="route" viewBox="0 0 1024 576" preserveAspectRatio="none">${sideParts.map(d=>`<path class="route-side" d="${d}" fill="none"></path>`).join('')}${mainParts.map(d=>`<path class="route-main" d="${d}" fill="none"></path>`).join('')}</svg>`;
 const nodes=st.map((L,i)=>`<button class="mnode ${L.state} ${i===sel?'sel':''}" style="${P(POS[i])}" data-land="${i}" aria-label="${esc(L.name)}">${L.state==='done'?'✓':i+1}</button><div class="plaque ${L.state}" style="left:${POS[i][0]/10.24}%;top:calc(${POS[i][1]/5.76}% + ${i===8?-48:20}px)">${esc(L.name)} · ${L.done}/${L.count}</div>`).join('');
 const p=S.passedCount(s,g),tot=S.reqTopicsOf(g).length;
 const L=st[sel];const lt=S.landTopics(g,sel);
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!S.topicReady(t)?'📖':av?'✦':'🔒';return `<li class="${t.id===(nt&&nt.id)?'sel':''} ${!av&&!ok?'off':''} ${t.bonus?'bonus':''}" data-topic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 const mons=[...new Set(S.LAND_MON[g])];
 return top('map',{subj:'math'})+`<div class="mapwrap"><div class="a-map">
 <div class="zoom"><button class="btn sm" id="zout" aria-label="Уменьшить карту">−</button><button class="btn sm" id="zin" aria-label="Увеличить карту">+</button></div>
 <div class="mapscroll" id="mapscroll"><div class="map" id="map" style="--z:${mapZoom()}">${routeSvg}${gates}
  <div class="fog f1"></div><div class="fog f2"></div><div class="fog f3"></div><img class="airship" src="img/airship.png" style="left:53%;top:7%" alt="">
  ${nodes}${minis}
  <button class="mnode boss" style="${P(SUBBOSSPOS)}" data-sboss="1" aria-label="Босс предмета">☠</button><div class="plaque bossp" style="left:${SUBBOSSPOS[0]/10.24}%;top:calc(${SUBBOSSPOS[1]/5.76}% + 30px)">${esc((S.subjectBoss("math",g)||S.BOSS[g]||{}).home||"Босс предмета")} · босс предмета</div>
  <button class="mnode boss classboss ${bs.open?'open':'locked'}" style="${P(CLASSPOS)}" data-boss="1" aria-label="Босс класса">♛</button><div class="plaque bossp" style="left:${CLASSPOS[0]/10.24}%;top:calc(${CLASSPOS[1]/5.76}% + 30px)">${esc(S.classBoss(g).home)} · босс класса</div>
  <button class="mnode tower ${allDone?'open':'locked'}" style="${P(TOWER)}" data-tower="1" aria-label="Башня Мудрецов">${allDone?'★':'<span class="lock" style="width:16px;height:20px"></span>'}</button><div class="plaque" style="left:${TOWER[0]/10.24}%;top:calc(${TOWER[1]/5.76}% + 22px)">Башня Мудрецов · олимпиада</div>
  <button class="mnode workshop ${(window.SZW&&SZW.workshopOpen(s))?'open':'locked'}" style="${P(WORKSHOP)}" data-workshop="1" aria-label="Мастерская Люмика">⚒</button><div class="plaque" style="left:${WORKSHOP[0]/10.24}%;top:calc(${WORKSHOP[1]/5.76}% + 22px)">Мастерская Люмика</div>
 </div></div></div>
 <div class="win a-guards"><div class="title-plate">Стражи земель</div><div class="row" style="gap:14px;align-items:flex-end">${mons.map(m=>`<div style="display:flex;align-items:flex-end;gap:6px;font-size:13px"><img src="${S.MON[m].img}" style="height:64px" alt="">${S.MON[m].name}</div>`).join('')}
 <a class="btn sm" href="#/bestiary" style="margin-left:auto">Бестиарий</a></div></div>
 <div class="a-side">
 <div class="win" style="padding:10px 16px"><div class="sub">Пройдено обязательных тем ${p} из ${tot}${S.bonusPassed(s,g)?` · бонусных ${S.bonusPassed(s,g)}`:''}</div><div class="bar xp" style="margin-top:4px"><b style="width:${100*p/tot}%"></b></div></div>
 <div class="win"><div class="title-plate">${sel+1}. ${esc(L.name)}</div><div class="sub">Обязательных тем ${L.done} из ${L.count} · страж: ${S.monsterFor(g,sel).name}</div>
  <div class="sub">Раздел: ${esc(lt[0].section)}</div>
  <ul class="menu topics" style="margin-top:6px">${items}</ul></div>
 </div></div>`},
 (g)=>{g=+g||cur.grade;if(!S.hasIllustratedMap(g))return;$$('[data-land]').forEach(b=>b.onclick=()=>{const l=+b.dataset.land;mapSel={g,l};const sc=$('#mapscroll'),x=sc&&[sc.scrollLeft,sc.scrollTop];render();const sc2=$('#mapscroll');if(sc2&&x){sc2.scrollLeft=x[0];sc2.scrollTop=x[1]}landModal(g,l)});
  const sc=$('#mapscroll'),mp=$('#map');const zoom=d=>{if(!mp)return;const z=Math.min(3,Math.max(1,mapZoom()+d));ZOOM=z;mp.style.setProperty('--z',z);requestAnimationFrame(clampPlaques)};const zin=$('#zin'),zout=$('#zout');if(zin)zin.onclick=()=>zoom(.5);if(zout)zout.onclick=()=>zoom(-.5);
  if(sc){const n=$('.mnode.sel')||$('.mnode.cur');if(n){const r=n.getBoundingClientRect(),q=sc.getBoundingClientRect();sc.scrollLeft+=r.left-q.left-q.width/2;sc.scrollTop+=r.top-q.top-q.height/2}}requestAnimationFrame(clampPlaques);
  $$('[data-topic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.topic));
  const db=$('[data-boss]');if(db)db.onclick=()=>UI.go('#/boss/'+g);const sb=$('[data-sboss]');if(sb)sb.onclick=()=>UI.go('#/wboss/math/'+g);$$('[data-mini]').forEach(b=>b.onclick=()=>UI.go('#/mini/'+b.dataset.mini));const tw=$('[data-tower]');if(tw)tw.onclick=()=>UI.go('#/olymp/'+g);const ws=$('[data-workshop]');if(ws)ws.onclick=()=>{const st=cur;if(window.SZW&&SZW.workshopOpen(st))UI.go('#/workshop');else toast((window.SZW&&SZW.packHint(st,'ai'))||'Мастерская откроется после 5 обязательных тем математики.')};});
function srcHtml(){return ''} // источники хранятся в данных, в интерфейсе не показываются
UI.srcHtml=srcHtml;
function topicModal(id){const s=cur,t=S.topic(id);const rec=s.topics[id]||{};const av=S.topicAvailable(s,t);
 const bonus=t.bonus?`<div class="fb bonusfb">★ Бонусная тема: она дополнительная, поэтому необязательная. Следующие темы, мини-боссы, босс и олимпиада открываются без неё; опыт и кристаллы за неё даются как обычно.</div>`:'';
 const hasL=!!S.lessonSpec(t)||!!t.gen;
 const body=bonus+(!hasL?`<div class="fb no">Эта тема скоро будет в игре. Пока выбери другую.</div>`:
  !av?`<div class="fb no">Сначала пройди предыдущие темы: в игре темы идут по порядку.</div>`:
  (function(){
    const rec=s.topics[id]||{};
    const start=`<a class="btn gold big" id="startlesson" href="#/lesson/${id}">${rec.lesson?'Повторить урок':'Начать урок'}</a>`;
    const bat=t.gen&&S.canEnterBattle(s,t)?`<a class="btn" href="#/battle/${id}" id="startbattle">Испытание</a>`:(t.gen?`<div class="sub">Сначала пройди урок до конца проверки. После этого откроется испытание со стражем.</div>`:'');
    return `<div class="row" style="margin-top:12px;gap:10px;flex-wrap:wrap;align-items:center">${start}${bat}</div>`;
  })());
 modal(`<div class="title-plate">Тема ${t.n} · ${t.grade} класс</div><h3>${esc(t.topic)}</h3><div class="sub">${esc(t.section)}</div>
 <div style="margin:8px 0">${rec.passed?`<span class="tag ok">пройдена${rec.manual?' в классе':''}</span> `:''}${rec.stars?'★'.repeat(rec.stars)+'☆'.repeat(3-rec.stars):''}${rec.attempts?` <span class="sub">попыток: ${rec.attempts}</span>`:''}</div>
 ${body}<div style="margin-top:12px"><button class="btn" onclick="SZUI.closeModal()">Назад</button></div>`)}


// ---------- урок ----------
let LS_={};
window.__LS=LS_;
window.addEventListener('hashchange',()=>{if(LS_.id&&location.hash!=='#/lesson/'+LS_.id){LS_={};window.__LS=LS_}});
function uniqMake(gen,n,avoid){const out=[],seen=new Set(avoid||[]);if(!gen||!window.SZ_GEN)return out;
 for(let i=0;i<100&&out.length<n;i++){const it=GEN.make(gen);if(!it)break;const k=(S.qKey&&S.qKey(it))||(String(it.q)+'|'+String(it.a));if(seen.has(k))continue;seen.add(k);out.push(it)}return out}

function poemMemorizeCard(){const poems=window.SZ_POEMS_G3||[];if(!poems.length)return '';
 const s=cur;const rec=(s&&s.recitations)||{};
 const p=poems.find(x=>!(rec[x.id]&&rec[x.id].rewarded))||poems[0];
 const body=(p.lines||[]).map(l=>'<div>'+esc(l)+'</div>').join('');
 return `<div class="poem-card" data-poem="${esc(p.id)}"><div class="title-plate">Учим наизусть</div>
  <div class="sub">${esc(p.author)} · «${esc(p.title)}»</div>
  <div class="poem-lines">${body}</div>
  <p>Прочитай строфу вслух. Когда чтение засчитают, ты получишь 2 кристалла.</p></div>`}

function lessonIsInput(p){return !!p&&(p.form==='input'||!Array.isArray(p.opts)||!p.opts.length)}
function lessonNumeric(p){return /^-?\d+([.,]\d+)?$/.test(String(p&&p.a!=null?p.a:'').replace(/\s|\u00a0/g,''))}
function lessonInputHtml(p){const num=lessonNumeric(p);return `<div class="lesson-answer" style="display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin-top:6px"><input id="lessonAns" class="ansin" type="text" inputmode="${num?'numeric':'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Твой ответ" placeholder="${num?'Напиши число':'Напиши ответ'}" value="${esc(LS_.typed||'')}" style="flex:1 1 160px;margin-bottom:0;min-width:0"><button class="btn gold" type="button" data-answer style="flex:0 0 auto">Ответить</button></div>`}
function startLessonState(t){const spec=S.lessonSpec(t)||{liveGen:t.gen,exampleCount:3,checkCount:3,examples:[],checks:[],explain:''};
 const s=cur;const avoid=[];
 const examples=(spec.examples&&spec.examples.length?spec.examples.slice(0,3):uniqMake(spec.liveGen||t.gen,spec.exampleCount||3,avoid)).map(x=>Object.assign({},x));
 examples.forEach(e=>avoid.push((S.qKey&&S.qKey(e))||(String(e.q)+'|'+String(e.a))));
 let checks;
 if(spec.checks&&spec.checks.length)checks=spec.checks.slice(0,spec.checkCount||3).map(x=>Object.assign({},x));
 else if(S.takeQuestion){checks=[];for(let i=0;i<(spec.checkCount||3);i++){const it=S.takeQuestion(s,t,avoid);if(!it)break;checks.push(it);avoid.push(S.qKey(it))}}
 else checks=uniqMake(spec.liveGen||t.gen,spec.checkCount||3,avoid);
 LS_={typed:'',id:t.id,phase:'explain',exI:0,chI:0,examples,checks,spec,miss:0,fb:null,done:false};window.__LS=LS_}
function nextCheckLive(t){const spec=LS_.spec||{};if(spec.checks&&spec.checks.length)return;const avoid=LS_.checks.map(e=>(S.qKey&&S.qKey(e))||(String(e.q)+'|'+String(e.a)));
 const n=(S.takeQuestion&&S.takeQuestion(cur,t,avoid))||uniqMake(spec.liveGen||t.gen,1,avoid)[0];if(n)LS_.checks[LS_.chI]=n}

route('lesson',true,(id)=>{const t=S.topic(id);if(!t)return '<div class="win">Тема не найдена</div>';try{S.setLastSubj(cur,t.subject||t.subj||'math')}catch(e){}
 const s=cur,spec=S.lessonSpec(t),back=S.lessonBack(t),has=!!(spec||t.gen);
 const subj=t.subject||t.subj||'math';
 if(S.subjectOpen&&!S.subjectOpen(s,subj,t.grade)){const hint=S.subjectOpenHint?S.subjectOpenHint(s,subj,t.grade):'Этот предмет откроется по сюжету.';return top('lesson',{back:'#/home',subj})+`<div class="win"><div class="title-plate">Урок · ${esc(t.topic)}</div><div class="fb no" data-locked-sub="${esc(subj)}">${esc(hint)}</div><p><a class="btn" href="#/home">К предметам</a></p></div>`}
 if(!S.topicReady(t))return top('lesson',{back,subj})+`<div class="win"><div class="title-plate">Урок · ${esc(t.topic)}</div><div class="fb no">Этой темы на карте пока нет. Выбери другую.</div><p><a class="btn" href="${back}">На карту</a></p></div>`;
 if(!has)return top('lesson',{back,subj})+`<div class="win"><div class="title-plate">Урок · ${esc(t.topic)}</div>${t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':''}<div class="fb no">Урока по этой теме пока нет. Выбери другую.</div>${srcHtml(t)}<div style="margin-top:12px"><a class="btn" href="${back}">К карте</a></div></div>`;
 if(!S.topicAvailable(s,t))return top('lesson',{back,subj})+`<div class="win">${t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':''}<div class="fb no">Эта тема откроется после предыдущих тем.</div><a class="btn" href="${back}" style="margin-top:10px">К карте</a></div>`;
 if(LS_.id!==id)startLessonState(t);
 const vis=it=>it&&it.vis&&it.vis.grids?`<div class="figs">${it.vis.grids.map(([a,b,n])=>`<div><div class="cells" style="grid-template-columns:repeat(${a},24px)">${'<i></i>'.repeat(a*b)}</div>${n?`<b>Фигура ${n}</b>`:''}</div>`).join('')}</div>`:'';
 const phase=LS_.phase,phN=phase==='explain'?0:phase==='examples'?1:2;
 const steps=`<div class="steps">${[0,1,2].map(i=>`<span class="${i<=phN?'on':''}"></span>`).join('')}</div>`;
 const bonus=t.bonus?'<div class="tag bonus" style="margin-bottom:8px">★ Бонусная тема, необязательная</div>':'';
 let body='',nav='';
 if(phase==='explain'){
  body=`${bonus}<h3>Объяснение</h3><div class="lesson-explain" id="tw" style="font-size:18px;line-height:1.55">${spec&&spec.explain?spec.explain:esc((GEN.L&&t.gen&&GEN.L[t.gen])||'')}</div>${(t.gen==='read_poem'&&window.SZ_POEMS_G3)?poemMemorizeCard():''}`;
  nav=`<a class="btn" href="${back}">Назад</a><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`;
 }
 if(phase==='examples'){
  const e=LS_.examples[LS_.exI]||LS_.examples[0];const n=LS_.examples.length||1;
  body=`<h3>Разбор примера ${LS_.exI+1} из ${n}</h3>${vis(e)}<div class="qtext">${esc(e.q)}</div><div class="fb ok">Ответ: <b>${esc(String(e.a))}</b><br>${esc(e.why||'')}</div><div class="sub" style="margin-top:8px">Числа в каждом примере другие. Сначала прочитай условие, потом разбор.</div>`;
  nav=`<button class="btn" data-prev>Назад</button><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`;
 }
 if(phase==='check'){
  const p=LS_.checks[LS_.chI];const n=LS_.checks.length||1;
  if(LS_.done){
    const canB=t.gen&&S.canEnterBattle(s,t);
    body=`<h3>Урок пройден</h3><div style="font-size:18px">${canB?S.subjectHeroInfo(s,subj).name+' готов к испытанию. Сначала выбери приём, затем ответь на задание. Страж бьёт каждый ход, побеждает тот, чьё здоровье первым упадёт до нуля.':'Проверка сдана. У этой темы нет боя со стражем: тема засчитывается после урока.'}</div>`;
    nav=`<a class="btn" href="${back}">К карте</a><span class="grow"></span>${canB?`<a class="btn gold pulse" href="#/battle/${t.id}">К испытанию</a>`:''}`;
  }else{
    const isIn=lessonIsInput(p);
    const opts=isIn?lessonInputHtml(p):(p.opts||[]).map((o,i)=>`<button class="opt" data-o="${i}">${esc(String(o))}</button>`).join('');
    const fb=LS_.fb?`<div class="fb ${LS_.fb.ok?'ok':'no'}" style="margin-top:10px">${esc(LS_.fb.text)}</div>`:'';
    body=`<h3>Проверка ${LS_.chI+1} из ${n}</h3><div class="sub">Здесь нет сражения и нет потери здоровья. Нужно ответить верно на все вопросы. Если ошибёшься, вопрос можно пройти ещё раз.</div>${vis(p)}<div class="qtext">${esc(p.q)}</div><div class="opts">${opts}</div>${fb}`;
    nav=`<button class="btn" data-prev>Назад</button><span class="grow"></span>`;
  }
 }
 const place=S.landName(t);
 return top('lesson',{back,subj})+`<div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:290px"><div class="title-plate">Урок · ${esc(t.topic)}</div>
 <div class="sub">${phase==='explain'?'Шаг 1 из 3 · объяснение':phase==='examples'?'Шаг 2 из 3 · примеры':'Шаг 3 из 3 · проверка'}${place?' · '+esc(place):''}</div>${steps}${body}
 <div class="row" style="margin-top:16px;align-items:center;gap:10px">${nav}</div><div style="margin-top:14px">${srcHtml(t)}</div></div>
 <div class="win center" style="width:280px;max-width:100%"><img class="sprite idle" src="${S.subjectHeroInfo(s,subj).img}" style="height:230px;margin:0 auto;${S.subjectHeroInfo(s,subj).css}" alt=""><div class="sub" style="margin-top:8px">${esc(S.subjectHeroInfo(s,subj).name)} рядом, можно перечитать шаг и не спешить.</div></div></div>`},
 (id)=>{const t=S.topic(id);if(!t)return;
  const nx=$('[data-next]');if(nx)nx.onclick=()=>{
    if(LS_.phase==='explain'){LS_.phase='examples';LS_.exI=0;LS_.fb=null}
    else if(LS_.phase==='examples'){if(LS_.exI<LS_.examples.length-1)LS_.exI++;else{LS_.phase='check';LS_.chI=0;LS_.fb=null}}
    render()};
  const pv=$('[data-prev]');if(pv)pv.onclick=()=>{
    if(LS_.phase==='examples'){if(LS_.exI>0)LS_.exI--;else LS_.phase='explain'}
    else if(LS_.phase==='check'&&!LS_.done){if(LS_.chI>0)LS_.chI--;else{LS_.phase='examples';LS_.exI=Math.max(0,LS_.examples.length-1)}LS_.fb=null}
    render()};
  const judgeLesson=(choice)=>{
    if(LS_.done||LS_.phase!=='check')return;
    const p=LS_.checks[LS_.chI];
    let ok=S.answersEqual?S.answersEqual(choice,p.a):choice===String(p.a);
    if(!ok&&S.answersMatch)ok=S.answersMatch(choice,p.a,p);
    if(ok)LS_.typed='';
    if(ok){
      LS_.fb={ok:true,text:'Верно. '+(p.why||'')};
      LS_.chI++;
      if(LS_.chI>=LS_.checks.length){
        if(!LS_.done){LS_.done=true;const r=S.finishLesson(cur,t);toast(r.xp?`Урок пройден: +${r.xp} опыта`:'Урок повторён')}
      }else{LS_.fb={ok:true,text:'Верно. Переходи к следующему вопросу.'};}
    }else{
      LS_.miss=(LS_.miss||0)+1;
      LS_.fb={ok:false,text:LS_.miss>=2?('Пока неверно. '+((p.why||'Разбери ход решения ещё раз.')+' Сейчас будет похожий вопрос.')):('Пока неверно. Посмотри условие ещё раз и попробуй другой ответ.')};
      if(LS_.miss>=2){nextCheckLive(t);LS_.miss=0}
    }
    render()};
  $$('[data-o]').forEach(b=>b.onclick=()=>{const p=LS_.checks[LS_.chI];judgeLesson(String(p.opts[+b.dataset.o]))});
  const ansIn=$('#lessonAns'),ansBtn=$('[data-answer]');
  if(ansIn&&ansBtn){
    const submit=()=>{const v=String(ansIn.value||'').trim();LS_.typed=ansIn.value;if(!v){ansIn.focus();return}judgeLesson(v)};
    ansBtn.onclick=submit;
    ansIn.oninput=()=>{LS_.typed=ansIn.value};
    ansIn.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
    if(LS_.fb&&!LS_.fb.ok){try{ansIn.focus({preventScroll:true})}catch(e){}}
  }
 });



function subjectLandModal(subj,g,l){const s=cur;const W=window.SZ_WORLD||{};const mp=W.maps&&W.maps[subj+'-'+g];const lands=(mp&&mp.lands)||[];
 if(S.openLandStory&&S.openLandStory(s,subj,g,l)){const sid=S.storyPending&&S.storyPending(s);if(sid){closeModal();S._storyRet='#/wmap/'+subj+'/'+g;UI.go('#/story/'+sid);return}}
 const L=lands[l]||{name:'Земля'};const lp=S.landProgress?S.landProgress(s,g,l,subj):null;const lt=S.landTopics(g,l,subj);const req=lt.filter(t=>!t.bonus);const done=(lp?lp.done:req.filter(t=>S.isPassed(s,t.id)).length);
 const nx=(lp&&lp.nx)||null;const first=(lp&&lp.first)||lt.find(t=>S.topicReady(t)&&S.topicAvailable(s,t));
 const allDone=lp?lp.allDone:(req.length>0&&req.every(t=>S.isPassed(s,t.id)));
 const mon=(W.monsters&&W.monsters[L.mon])||{};
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!S.topicReady(t)?'📖':av?'✦':'🔒';return `<li class="${!av&&!ok?'off':''}" data-mtopic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 const hasReg=subj==='world'&&g===4&&lt.some(t=>window.SZ_TOPIC_BANKS_G4&&SZ_TOPIC_BANKS_G4.regionalMskMo&&SZ_TOPIC_BANKS_G4.regionalMskMo[t.id]);
 const regBox=hasReg?`<div class="win" id="regionbox" style="margin:10px 0;padding:10px"><div class="sub" style="margin-bottom:6px">Регион для раздела «Родной край»:</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ${s.region!=='msk-mo'?'gold':''}" data-region="general">Общий вариант</button><button class="btn ${s.region==='msk-mo'?'gold':''}" data-region="msk-mo">Москва и Московская область</button></div></div>`:'';
 modal(`<div class="title-plate">${l+1}. ${esc(L.name)}</div><div class="sub">Обязательных тем ${done} из ${req.length}${mon.name?' · страж: '+esc(mon.name):''}</div>${regBox}
 ${nx?`<div style="margin:10px 0 4px;font-size:17px">Следующая тема: <b>${esc(nx.topic)}</b></div><a class="btn gold big" id="startlesson" href="#/lesson/${nx.id}">Начать урок</a>`:
  allDone&&first?`<div style="margin:10px 0 4px">Все темы этой земли пройдены. Можно повторить.</div><a class="btn gold big" id="startlesson" href="#/lesson/${first.id}">Начать урок</a>`:
  first?`<div style="margin:10px 0 4px;font-size:17px">Следующая тема: <b>${esc(first.topic)}</b></div><a class="btn gold big" id="startlesson" href="#/lesson/${first.id}">Начать урок</a>`:
  `<div class="fb no">${(lp&&lp.reason)||'Эта земля откроется после предыдущих тем.'}</div>`}
 <ul class="menu topics" style="margin-top:10px">${items}</ul><div style="margin-top:10px"><button class="btn" id="mclose">Назад к карте</button></div>`);
 const mcl=$('#mclose');if(mcl)mcl.onclick=closeModal;
 $$('#modal [data-region]').forEach(b=>b.onclick=()=>{if(S.setRegion)S.setRegion(s,b.dataset.region);subjectLandModal(subj,g,l)});
 $$('#modal [data-mtopic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.mtopic));
}
function renderIllustratedWmap(subj,g){const s=cur;const W=window.SZ_WORLD||{};const mp=W.maps[subj+'-'+g];const subjRec=(W.subjects||[]).find(x=>x.id===subj)||{name:'Предмет'};
 const lands=mp.lands||[];const topics=S.topicsOf(g,subj).filter(tt=>S.topicReady(tt));
 const nt=S.nextTopic(s,g,subj);
 const POS=(mp.nodePos&&mp.nodePos.length>=lands.length)?mp.nodePos:(mp.positions&&mp.positions.length>=lands.length)?mp.positions:lands.map((_,i)=>[90+(844/Math.max(lands.length-1,1))*i,i%2?330:170]);
 const SUBBOSSPOS=mp.bossPos||[880,430];const CLASSPOS=mp.classPos||[80,430];
 const P=([x,y])=>`left:${x/10.24}%;top:${y/5.76}%`;
 const landDone=i=>{const req=topics.filter(tt=>tt.land===i&&!tt.bonus);return req.length&&req.every(tt=>S.isPassed(s,tt.id))};
 const st=lands.map((L,i)=>{const req=topics.filter(tt=>tt.land===i&&!tt.bonus);const done=req.filter(tt=>S.isPassed(s,tt.id)).length;const has=req.length>0;return{...L,count:req.length,done,state:!has?'todo':landDone(i)?'done':(nt&&nt.land===i)||done>0?'cur':'todo'}});
 if(mapSel==null||mapSel.g!==g||mapSel.subj!==subj)mapSel={g,l:(nt&&nt.land!=null)?nt.land:0,subj};
 if(!topics.some(tt=>tt.land===mapSel.l))mapSel.l=(nt&&nt.land!=null)?nt.land:Math.max(0,lands.findIndex((_,i)=>topics.some(tt=>tt.land===i)));
 const sel=mapSel.l;
 const graph=S.mapGraph(s,g,subj);
 const coords={};POS.forEach((pt,i)=>{if(pt)coords['land:'+i]=pt});
 coords.cboss=CLASSPOS;coords.sboss=SUBBOSSPOS;
 const miniPosList=mp.miniPos||[];
 const minis=(mp.minis||[]).map((mb,k)=>{const key=mb.key||mb.id;const ms=S.miniState?S.miniState(s,mb):{defeated:!!(s.mini[key]&&s.mini[key].defeated),open:false};
  const lastL=POS[((mb.lands||[])[(mb.lands||[]).length-1])]||POS[0]||[200,200];const pos=miniPosList[k]||[lastL[0],Math.min(lastL[1]+70,520)];
  coords['mini:'+key]=pos;
  return `<button class="mnode mini ${ms.defeated?'done':ms.open?'open':'locked'}" style="${P(pos)}" data-mini="${esc(key)}" aria-label="${esc(mb.name)}">${mb.img?`<img src="${mb.img}" alt="">`:'◆'}</button><div class="plaque ${ms.defeated?'done':''}" style="left:${pos[0]/10.24}%;top:calc(${pos[1]/5.76}% + 22px)">${esc(mb.name)}</div>`}).join('');
 const ptOf=id=>coords[id];
 const dJoin=(aa,bb)=>{const A=ptOf(aa),B=ptOf(bb);if(!A||!B)return '';return 'M'+A.join(',')+' L'+B.join(',')};
 const mainParts=[];(graph&&graph.edges||[]).filter(e=>e.kind==='main').forEach(e=>{const d=dJoin(e.from,e.to);if(d)mainParts.push(d)});
 const sideParts=[];const drawn=new Set();(graph&&graph.edges||[]).filter(e=>e.kind==='side').forEach(e=>{const key=[e.from,e.to].sort().join('|');if(drawn.has(key))return;drawn.add(key);const d=dJoin(e.from,e.to);if(d)sideParts.push(d)});
 const mid=(aa,bb)=>{const A=ptOf(aa),B=ptOf(bb);if(!A||!B)return null;return [(A[0]+B[0])/2,(A[1]+B[1])/2]};
 const gates=(graph&&graph.edges||[]).filter(e=>e.kind==='main'&&e.gate&&!e.gate.open).map(e=>{const m=mid(e.from,e.to);if(!m)return '';return `<div class="map-gate" style="${P(m)}" title="${esc(e.gate.label||'ещё закрыто')}" aria-label="${esc(e.gate.label||'шлюз закрыт')}"><span class="lock" style="width:14px;height:16px"></span></div>`}).join('');
 const routeSvg=`<svg class="route" viewBox="0 0 1024 576" preserveAspectRatio="none">${sideParts.map(d=>`<path class="route-side" d="${d}" fill="none"></path>`).join('')}${mainParts.map(d=>`<path class="route-main" d="${d}" fill="none"></path>`).join('')}</svg>`;
 const nodes=st.map((L,i)=>{if(!POS[i])return '';const off=20;return `<button class="mnode ${L.state} ${i===sel?'sel':''}" style="${P(POS[i])}" data-land="${i}" aria-label="${esc(L.name)}">${L.state==='done'?'✓':i+1}</button><div class="plaque ${L.state}" style="left:${POS[i][0]/10.24}%;top:calc(${POS[i][1]/5.76}% + ${off}px)">${esc(L.name)} · ${L.done}/${L.count}</div>`}).join('');
 const bs=S.bossState(s,g);
 const art=mp.art||mp.bg||'';
 const bossHome=((S.subjectBoss&&S.subjectBoss(subj,g))||mp.boss||{}).home||((mp.boss||{}).name)||'Босс предмета';
 const classHome=(S.classBoss(g)||{}).home||'Босс класса';
 const artStyle=art?`background-image:url('${art}');`:''
 const label=subjRec.name+' · '+g+' класс';
 const reqAll=topics.filter(tt=>!tt.bonus);const p=reqAll.filter(tt=>S.isPassed(s,tt.id)).length,tot=reqAll.length||1;const bp=topics.filter(tt=>tt.bonus&&S.isPassed(s,tt.id)).length;
 const mons=[];lands.forEach((L,i)=>{const m=(W.monsters&&W.monsters[L.mon])||null;if(m&&topics.some(tt=>tt.land===i)&&!mons.some(x=>x.id===L.mon))mons.push({id:L.mon,name:m.name||L.mon,img:m.img||('assets/characters/monsters/'+L.mon+'.png')})});
 const lt=S.landTopics(g,sel,subj);const Ls=st[sel]||{name:subjRec.name,count:0,done:0};
 const monSel=(W.monsters&&W.monsters[(lands[sel]||{}).mon])||{};
 const items=lt.map(t=>{const ok=S.isPassed(s,t.id),av=S.topicAvailable(s,t);const ic=ok?'✓':!S.topicReady(t)?'📖':av?'✦':'🔒';return `<li class="${t.id===(nt&&nt.id)?'sel':''} ${!av&&!ok?'off':''} ${t.bonus?'bonus':''}" data-topic="${t.id}"><span class="ic">${ic}</span>${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</li>`}).join('');
 return top('map',{back:'#/home',title:subjRec.name,subjLabel:label})+`<div class="mapwrap"><div class="a-map">
 <div class="zoom"><button class="btn sm" id="zout" aria-label="Уменьшить карту">−</button><button class="btn sm" id="zin" aria-label="Увеличить карту">+</button></div>
 <div class="mapscroll" id="mapscroll"><div class="map subjmap" id="map" style="--z:${mapZoom()};${artStyle}">${routeSvg}${gates}
  <div class="fog f1"></div><div class="fog f2"></div><div class="fog f3"></div>
  ${nodes}${minis}
  <button class="mnode boss" style="${P(SUBBOSSPOS)}" data-sboss="1" aria-label="Босс предмета">☠</button><div class="plaque bossp" style="left:${SUBBOSSPOS[0]/10.24}%;top:calc(${SUBBOSSPOS[1]/5.76}% + 30px)">${esc(bossHome)} · босс предмета</div>
  <button class="mnode boss classboss ${bs.open?'open':'locked'}" style="${P(CLASSPOS)}" data-boss="1" aria-label="Босс класса">♛</button><div class="plaque bossp" style="left:${CLASSPOS[0]/10.24}%;top:calc(${CLASSPOS[1]/5.76}% + 30px)">${esc(classHome)} · босс класса</div>
 </div></div></div>
 <div class="win a-guards"><div class="title-plate">Стражи земель</div><div class="row" style="gap:14px;align-items:flex-end">${mons.map(m=>`<div style="display:flex;align-items:flex-end;gap:6px;font-size:13px"><img src="${esc(m.img)}" style="height:64px" alt="">${esc(m.name)}</div>`).join('')}
 <a class="btn sm" href="#/bestiary" style="margin-left:auto">Бестиарий</a></div></div>
 <div class="a-side">
 <div class="win" style="padding:10px 16px"><div class="sub">Пройдено обязательных тем ${p} из ${reqAll.length}${bp?` · бонусных ${bp}`:''}</div><div class="bar xp" style="margin-top:4px"><b style="width:${100*p/tot}%"></b></div></div>
 <div class="win"><div class="title-plate">${sel+1}. ${esc(Ls.name)}</div><div class="sub">Обязательных тем ${Ls.done} из ${Ls.count}${monSel.name?' · страж: '+esc(monSel.name):''}</div>
  <div class="sub">Раздел: ${esc((lt[0]&&lt[0].section)||subjRec.name)}</div>
  <ul class="menu topics" style="margin-top:6px">${items}</ul></div>
 </div></div>`}
function bindIllustratedWmap(subj,g){g=+g||cur.grade;
 $$('[data-land]').forEach(b=>b.onclick=()=>{const l=+b.dataset.land;mapSel={g,l,subj};const sc=$('#mapscroll'),x=sc&&[sc.scrollLeft,sc.scrollTop];render();const sc2=$('#mapscroll');if(sc2&&x){sc2.scrollLeft=x[0];sc2.scrollTop=x[1]}subjectLandModal(subj,g,l)});
 const sc=$('#mapscroll'),mp=$('#map');const zoom=d=>{if(!mp)return;const z=Math.min(3,Math.max(1,mapZoom()+d));ZOOM=z;mp.style.setProperty('--z',z);requestAnimationFrame(clampPlaques)};const zin=$('#zin'),zout=$('#zout');if(zin)zin.onclick=()=>zoom(.5);if(zout)zout.onclick=()=>zoom(-.5);
 if(sc){const n=$('.mnode.sel')||$('.mnode.cur');if(n){const r=n.getBoundingClientRect(),q=sc.getBoundingClientRect();sc.scrollLeft+=r.left-q.left-q.width/2;sc.scrollTop+=r.top-q.top-q.height/2}}requestAnimationFrame(clampPlaques);
 $$('[data-topic]').forEach(li=>li.onclick=()=>topicModal(li.dataset.topic));
 const db=$('[data-boss]');if(db)db.onclick=()=>UI.go('#/boss/'+g);
 const sb=$('[data-sboss]');if(sb)sb.onclick=()=>UI.go('#/wboss/'+subj+'/'+g);
 $$('[data-mini]').forEach(b=>b.onclick=()=>UI.go('#/mini/'+b.dataset.mini));
}

route('wmap',true,(subj,g)=>{const s=cur;const want=+g;if(want&&want!==s.grade&&[3,4,5].includes(want)){location.hash='#/wmap/'+subj+'/'+s.grade;return ''}try{S.setLastSubj(s,subj)}catch(e){}
 g=s.grade;if(S.subjectOpen&&subj&&subj!=='math'&&!S.subjectOpen(s,subj,g)){const hint=S.subjectOpenHint?S.subjectOpenHint(s,subj,g):'Этот предмет откроется по сюжету.';const sub=(window.SZ_WORLD&&SZ_WORLD.subjects||[]).find(x=>x.id===subj);return top('map',{back:'#/home',title:(sub&&sub.name)||'Предмет',subj})+`<div class="win"><div class="fb no" data-locked-sub="${esc(subj||'')}">${esc(hint)}</div><p><a class="btn" href="#/home">К предметам</a></p></div>`}
 const W=window.SZ_WORLD||{};const mp=W.maps&&W.maps[subj+'-'+g];
 const sub=(W.subjects||[]).find(x=>x.id===subj);
 if(!mp)return top('map',{back:'#/home',title:(sub&&sub.name)||'Предмет',subj})+'<div class="win">Этой карты пока нет. Выбери другой предмет.</div>';
 if(mp.lands&&mp.lands.length){const html=renderIllustratedWmap(subj,g);window.__bindIllWmap=[subj,+g];return html}
 return top('map',{back:'#/home',title:(sub&&sub.name)||'Предмет',subj})+'<div class="win">Этой карты пока нет. Выбери другой предмет.</div>'},
 ()=>{if(window.__bindIllWmap){const p=window.__bindIllWmap;window.__bindIllWmap=null;bindIllustratedWmap(p[0],p[1]);return}});

route('rating',false,()=>{const s=cur;const ready=window.SZ_CLOUD&&SZ_CLOUD.ready();
 return (s?top('menu',{title:'Рейтинг'}):'<div class="topbar plain"><a class="btn back" id="back" href="#/who">Назад</a></div>')+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">Рейтинг игроков</div>
  <div style="font-size:18px">${ready?'Таблица лучших игроков загружается.':'Сейчас виден счёт этого устройства. Общую таблицу покажем, когда будет связь.'}</div>
  <div class="sub" style="margin-top:8px">Рейтинг публичный: таблица видна без входа и без пароля. Ник ученик выбирает сам, это не имя и не логин. Запись в таблицу тоже без пароля.</div>
  <div id="myplace" class="sub" style="margin-top:8px"></div>
  <div id="ratingbox" class="sub" style="margin-top:12px"></div>
  ${s?((S.ratingNickOf&&S.ratingNickOf(s)&&!s.ratingWithdrawn)?'<div class="sub" style="margin-top:10px">Ваш ник: '+esc(S.ratingNickOf(s))+'</div>':`<div class="win gold" id="ratejoin" style="margin-top:14px"><div class="title-plate">Ник для рейтинга</div><div>Придумай публичный ник. Имя ученика и логин в таблицу не попадают. Пароль не нужен.</div><div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><input id="setnick" maxlength="20" placeholder="Ник" style="flex:1;min-width:140px"><button class="btn gold" id="savenick">Сохранить ник</button></div></div>`):'<div class="sub" style="margin-top:10px">Чтобы попасть в таблицу, создай героя и выбери ник. Смотреть рейтинг можно и без этого.</div>'}
  <div style="margin-top:12px"><a class="btn" href="#/menu">В меню</a></div></div>`},
 ()=>{const s=cur;const box=$('#ratingbox');const placeEl=$('#myplace');
  const fmt=d=>{if(!d)return '';const x=new Date(d);if(isNaN(x.getTime()))return '';const p=n=>String(n).padStart(2,'0');return p(x.getDate())+'.'+p(x.getMonth()+1)+'.'+x.getFullYear()};
  const draw=(rows,me)=>{
    if(placeEl){
      if(me&&me.place)placeEl.textContent='Ваше место: '+me.place+(me.score!=null?' · '+me.score+' очков':'')+(me.updated_at?' · обновлено '+fmt(me.updated_at):'');
      else placeEl.textContent='';
    }
    if(!box)return;
    if(rows&&rows.length){
      box.innerHTML='<table class="t"><tr><th></th><th>Ник</th><th>Класс</th><th>Очки</th><th>Дата</th></tr>'+rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.nick)}</td><td>${r.grade} класс</td><td>${r.score}</td><td>${esc(fmt(r.updated_at))}</td></tr>`).join('')+'</table>';
    }else box.textContent='В таблице пока никого нет.';
  };
  const local=()=>(S.localRatingRows&&S.localRatingRows())||[];
  const merge=(cloud)=>{
    const a=local();
    const map={};
    (cloud||[]).concat(a).forEach(r=>{if(!r||!r.nick)return;const k=r.public_key||r.nick;if(!map[k]||(r.score||0)>=(map[k].score||0))map[k]=r});
    return Object.values(map).sort((x,y)=>(y.score||0)-(x.score||0));
  };
  draw(merge([]),null);
  const sn=$('#savenick');if(sn)sn.onclick=()=>{const v=($('#setnick')&&$('#setnick').value||'').trim();if(!s){toast('Сначала создай героя');return}const r=S.setRatingNick(s,v);if(!r.ok){toast(r.msg||'Ник не принят');return}toast('Ник сохранён');UI.render()};
  if(box&&window.SZ_CLOUD&&SZ_CLOUD.ready()&&!(typeof navigator!=='undefined'&&navigator.onLine===false)){
    const load=async()=>{
      try{
        let rows=await SZ_CLOUD.top10();
        let me=null;
        if(window.SZ_AUTH&&SZ_AUTH.loggedIn&&SZ_AUTH.loggedIn()&&SZ_AUTH.myRating){
          const r=await SZ_AUTH.myRating();
          if(r&&r.ok&&r.data){
            if(Array.isArray(r.data.rows)&&r.data.rows.length)rows=SZ_AUTH.sanitizeRating(r.data.rows);
            me=r.data.me||null;
          }
        }
        if((!rows||!rows.length)&&me&&me.nick)rows=[{nick:me.nick,grade:me.grade,score:me.score,updated_at:me.updated_at,place:me.place}];
        draw(merge(rows),me);
      }catch(e){draw(merge([]),null)}
    };
    load();
  }
 });

route('wishes',true,()=>{const s=cur;return top('profile',{title:'Желания',back:'#/menu'})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">Желания</div><div>Напиши название и предлагаемую цену в кристаллах в профиле. Решение принимает родитель: одобрить, поправить цену и название или отказать.</div><div style="margin-top:12px"><a class="btn gold" href="#/profile">К форме в профиле</a></div></div>`});

let OY={};window.resetOlympAttempt=()=>{OY={}};
window.addEventListener('hashchange',()=>{const parts=location.hash.replace(/^#\/?/,'').split('/');if(!OY.id||parts[0]!=='olymp'||parts[2]!==OY.id)OY={}});

let TL=null;
route('tlesson',true,(id)=>{
 const les=S.towerLessonOf&&S.towerLessonOf(id);
 if(!les)return top('olymp',{back:'#/olymp/'+(cur&&cur.grade||3)})+'<div class="win">Урок не найден.</div>';
 const g=les.grade||(cur&&cur.grade)||3;
 const back='#/olymp/'+g+'/'+les.hall;
 if(!S.gradeDone(cur,g)){location.hash='#/olymp/'+g;return null}
 if(!S.hallOpen(cur,g,les.hall)){
  return top('olymp',{back:'#/olymp/'+g})+`<div class="win"><div class="title-plate">${esc(les.title)}</div><div style="font-size:18px"><span class="lock"></span> ${esc(S.hallHint(cur,g,les.hall))}</div><div style="margin-top:12px"><a class="btn" href="#/olymp/${g}">К залам</a></div></div>`;
 }
 if(!TL||TL.id!==id)TL={id,phase:'explain',exI:0,chI:0,fb:null,done:false,miss:0,examples:(les.examples||[]).map(x=>Object.assign({},x)),checks:(les.checks||[]).map(x=>Object.assign({},x))};
 const phase=TL.phase,phN=phase==='explain'?0:phase==='examples'?1:2;
 const steps=`<div class="steps">${[0,1,2].map(i=>`<span class="${i<=phN?'on':''}"></span>`).join('')}</div>`;
 let body='',nav='';
 if(phase==='explain'){
  body=`<h3>Объяснение</h3><div class="lesson-explain" id="tw" style="font-size:18px;line-height:1.55">${les.explain||''}</div>`;
  nav=`<a class="btn" href="${back}">Назад</a><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`;
 }
 if(phase==='examples'){
  const e=TL.examples[TL.exI]||TL.examples[0];const n=TL.examples.length||1;
  body=`<h3>Пример ${TL.exI+1} из ${n}</h3><div class="qtext">${esc(e&&e.q||'')}</div>${e&&e.a?`<div class="fb ok" style="margin-top:8px">${esc(String(e.a))}${e.why?'<br>'+esc(e.why):''}</div>`:''}`;
  nav=`<button class="btn" data-prev>Назад</button><span class="grow"></span><button class="btn gold" data-next>Дальше</button>`;
 }
 if(phase==='check'){
  const p=TL.checks[TL.chI];const n=TL.checks.length||1;
  if(TL.done){
    const need=les.packIds||[];
    const ready=need.filter(pid=>{const pack=((window.SZ_OLYMP&&SZ_OLYMP.packs)||[]).find(pp=>pp.id===pid);return pack&&!S.canStartOlymp(cur,g,pack)});
    const first=ready[0];
    body=`<h3>Урок пройден</h3><div style="font-size:18px">${first?'Можно перейти к пачке вопросов. Это испытание у пюпитра, без боя с монстром.':'Урок прочитан. Если пачка ещё закрыта, сначала пройди остальные уроки к ней.'}</div>`;
    nav=`<a class="btn" href="${back}">К залу</a><span class="grow"></span>${first?`<a class="btn gold pulse" href="#/olymp/${g}/${first}">К пачке</a>`:''}`;
  }else if(!p){
    body=`<h3>Урок пройден</h3><div style="font-size:18px">Можно вернуться в зал.</div>`;
    nav=`<a class="btn" href="${back}">К залу</a>`;
    if(!TL.done){TL.done=true;const r=S.finishTowerLesson(cur,les);toast(r.xp?('Урок пройден: +'+r.xp+' опыта'):'Урок повторён')}
  }else{
    const opts=(p.opts||[]).map((o,i)=>`<button class="opt" data-o="${i}">${esc(String(o))}</button>`).join('');
    const fb=TL.fb?`<div class="fb ${TL.fb.ok?'ok':'no'}" style="margin-top:10px">${esc(TL.fb.text)}</div>`:'';
    body=`<h3>Проверка ${TL.chI+1} из ${n}</h3><div class="sub">Здесь нет сражения и нет потери здоровья. Нужно ответить верно. Если ошибёшься, можно попробовать ещё раз.</div><div class="qtext">${esc(p.q)}</div><div class="opts">${opts}</div>${fb}`;
    nav=`<button class="btn" data-prev>Назад</button><span class="grow"></span>`;
  }
 }
 return top('olymp',{back})+`<div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:290px"><div class="title-plate">Урок · ${esc(les.title)}</div>
 <div class="sub">${phase==='explain'?'Шаг 1 из 3 · объяснение':phase==='examples'?'Шаг 2 из 3 · примеры':'Шаг 3 из 3 · проверка'} · Башня Мудрецов</div>${steps}${body}
 <div class="row" style="margin-top:16px;align-items:center;gap:10px">${nav}</div></div>
 <div class="win center" style="width:280px;max-width:100%"><div class="sub" style="margin-top:8px">Можно перечитать шаг и не спешить.</div></div></div>`},
 (id)=>{const les=S.towerLessonOf&&S.towerLessonOf(id);if(!les||!TL||TL.id!==id)return;
  const nx=$('[data-next]');if(nx)nx.onclick=()=>{
    if(TL.phase==='explain'){TL.phase='examples';TL.exI=0;TL.fb=null}
    else if(TL.phase==='examples'){if(TL.exI<(TL.examples.length||1)-1)TL.exI++;else{TL.phase='check';TL.chI=0;TL.fb=null}}
    render()};
  const pv=$('[data-prev]');if(pv)pv.onclick=()=>{
    if(TL.phase==='examples'){if(TL.exI>0)TL.exI--;else TL.phase='explain'}
    else if(TL.phase==='check'&&!TL.done){if(TL.chI>0)TL.chI--;else{TL.phase='examples';TL.exI=Math.max(0,(TL.examples.length||1)-1)}TL.fb=null}
    render()};
  $$('[data-o]').forEach(b=>b.onclick=()=>{
    if(TL.done||TL.phase!=='check')return;
    const p=TL.checks[TL.chI],choice=String(p.opts[+b.dataset.o]),ok=S.answersEqual?S.answersEqual(choice,p.a):choice===String(p.a);
    if(ok){
      TL.fb={ok:true,text:'Верно. '+(p.why||'')};
      TL.chI++;
      if(TL.chI>=TL.checks.length){
        if(!TL.done){TL.done=true;const r=S.finishTowerLesson(cur,les);toast(r.xp?('Урок пройден: +'+r.xp+' опыта'):'Урок повторён')}
      }else{TL.fb={ok:true,text:'Верно. Переходи к следующему вопросу.'}}
    }else{
      TL.miss=(TL.miss||0)+1;
      TL.fb={ok:false,text:TL.miss>=2?('Пока неверно. '+((p.why||'Прочитай вопрос ещё раз.')+' Попробуй другой ответ.')):('Пока неверно. Посмотри условие ещё раз и попробуй другой ответ.')};
    }
    render()});
 });

route('olymp',true,(g,packId)=>{g=+g||cur.grade;const halls=S.olympHalls();const isHallId=halls.some(h=>h.id===packId);if(!packId||isHallId)OY={};const open=S.gradeDone(cur,g);const back='#/map/'+g;
 const isHall=isHallId;
 const allPacks=S.olympPacksOf?S.olympPacksOf(g):(window.SZ_OLYMP&&SZ_OLYMP.packs||[]).filter(pp=>pp.grade===g);
 const tw=S.towerState(cur);
 const weekLine=`На этой неделе использовано ${tw.weekEntries||0} из 2 пачек на все залы.`;
 if(!packId){
  const cards=halls.map(h=>{
    const ho=S.hallOpen(cur,g,h.id);
    const hint=S.hallHint(cur,g,h.id);
    const n=S.olympPacksOf(g,h.id).length;const nl=(S.towerLessonsOf?S.towerLessonsOf(g,h.id):[]).length;
    const hasContent=!!(n||nl);
    const packsLine=ho?(hasContent?(nl?`${nl} уроков`:'')+(nl&&n?', ':'')+(n?`${n} пачек`:''):'Для этого класса зал пока пуст.'):hint;
    return `<div class="win" data-hall="${h.id}"><div class="title-plate">${esc(h.name)}</div><div class="sub">${esc(h.why)}</div><div class="sub" style="margin-top:6px">${ho?'':'<span class="lock"></span> '}${esc(packsLine)}</div>${(ho&&hasContent)?`<a class="btn gold" href="#/olymp/${g}/${h.id}" style="margin-top:8px">В зал</a>`:''}</div>`;
  }).join('');
  return top('olymp',{back})+`<div class="win" style="max-width:900px;margin:20px auto"><div class="title-plate">Башня Мудрецов · ${g} класс</div>
  ${open?`<h3>Башня открыта</h3><div style="font-size:18px">Ты прошёл обязательные темы математики ${g} класса. В Башне три зала. В пачке 8 задач, для зачёта нужно 6 верных. Таймера нет, это испытание у пюпитра, без боя с монстром. Первая сданная пачка даёт 15 кристаллов, 80 опыта и 1 очко умения, повтор той же пачки: 2 кристалла. ${esc(weekLine)}</div>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));margin-top:14px">${cards}</div>`
  :`<div style="font-size:18px"><span class="lock"></span> Башня откроется, когда будут пройдены все обязательные темы математики ${g} класса: сейчас ${S.passedCount(cur,g)} из ${S.reqTopicsOf(g).length}.</div>`}
  <div style="margin-top:14px"><a class="btn" href="${back}">Назад к карте</a></div></div>`}
 if(isHall){
  const hall=halls.find(h=>h.id===packId);
  const ho=S.hallOpen(cur,g,hall.id);
  const packs=S.olympPacksOf(g,hall.id);
  const head=`<div class="win" style="max-width:900px;margin:20px auto"><div class="title-plate">${esc(hall.name)} · Башня Мудрецов · ${g} класс</div>`;
  if(!open){location.hash='#/olymp/'+g;return null}
  if(!ho){
    return top('olymp',{back:'#/olymp/'+g})+head+`<div style="font-size:18px"><span class="lock"></span> ${esc(S.hallHint(cur,g,hall.id))}</div><div style="margin-top:14px"><a class="btn" href="#/olymp/${g}">К залам</a></div></div>`;
  }
  const lessons=(S.towerLessonsOf?S.towerLessonsOf(g,hall.id):[])||[];
  const lessList=lessons.map(ls=>{const done=S.towerLessonDone&&S.towerLessonDone(cur,ls.id);const lab=done?'Повторить урок':'Начать урок';
    return `<div class="win" data-tlesson="${esc(ls.id)}"><div class="title-plate">Урок ${ls.n}. ${esc(ls.title)}</div><div class="sub">${done?'урок прочитан':'сначала пройди урок, потом пачку'}</div><a class="btn gold" href="#/tlesson/${ls.id}" style="margin-top:8px">${lab}</a></div>`;
  }).join('');
  const list=packs.map(pp=>{const rec=(cur.olymp||{})[pp.id]||{};const blocked=S.canStartOlymp(cur,g,pp);const label=rec.passed?'Повторить':'Начать пачку';
    return `<div class="win"><div class="title-plate">${esc(pp.title)}</div><div class="sub">${rec.passed?'пройдена · лучший результат '+(rec.best||0)+' из 8':'ещё не сдана'} · нужно ${pp.need} из 8</div>${blocked?`<div class="sub" style="margin-top:6px">${esc(blocked)}</div>`:`<a class="btn gold" href="#/olymp/${g}/${pp.id}" style="margin-top:8px">${label}</a>`}</div>`;
  }).join('');
  const empty='';
  return top('olymp',{back:'#/olymp/'+g})+head+`<div class="sub">${esc(hall.why)} ${esc(weekLine)}</div>${lessList?`<h3 style="margin-top:14px">Уроки</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));margin-top:8px">${lessList}</div>`:''}${list?`<h3 style="margin-top:14px">Пачки</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));margin-top:8px">${list}</div>`:''}${empty}<div style="margin-top:14px"><a class="btn" href="#/olymp/${g}">К залам</a></div></div>`;
 }
 const pack=allPacks.find(pp=>pp.id===packId)||((window.SZ_OLYMP&&SZ_OLYMP.packs)||[]).find(pp=>pp.id===packId);
 if(!pack)return top('olymp',{back:'#/olymp/'+g})+'<div class="win">Пачка не найдена.</div>';
 if(!open){location.hash='#/olymp/'+g;return null}
 const hallId=S.olympHallOf(pack);
 const blocked=(!OY.id||OY.id!==pack.id)?S.canStartOlymp(cur,g,pack):null;
 if(blocked&&!(OY.id===pack.id&&(OY.fb||OY.done||OY.lock))){
  return top('olymp',{back:'#/olymp/'+g+'/'+hallId})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">${esc(pack.title)}</div><div style="font-size:18px">${esc(blocked)}</div><div style="margin-top:12px"><a class="btn" href="#/olymp/${g}/${hallId}">К залу</a></div></div>`;
 }
 if(OY.id!==pack.id)OY={id:pack.id,i:0,ok:0,bad:0,fb:null,done:false};
 if(OY.done){const r=OY.res||{};const hallBack='#/olymp/'+g+'/'+hallId;
  return top('olymp',{back:hallBack})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">${esc(pack.title)}</div>
  <h3>${r.passed?'Пачка зачтена':'Пока не зачтена'}</h3><div>${(function(){const head='Верных ответов '+r.correct+' из 8, для зачёта нужно '+pack.need+'.';const bits=[];if(r.wrong)bits.push('Ошибок '+r.wrong);if(r.xp)bits.push('опыт +'+r.xp);if(r.crystals)bits.push('кристаллы +'+r.crystals);if(r.sp)bits.push('очки умения +'+r.sp);const mid=bits.length?(' '+bits[0].charAt(0).toUpperCase()+bits[0].slice(1)+(bits.length>1?(', '+bits.slice(1).join(', ')):'' )+'.'):'';return head+mid+(r.retryTomorrow?' Начать эту пачку снова можно завтра.':'')})()}</div>
  <div style="margin-top:12px"><a class="btn" href="${hallBack}">К залу</a> <a class="btn" href="${S.mapHref(g)}">К карте</a></div></div>`}
 const it=pack.items[OY.i];
 const opts=it.input?`<div class="keypadwrap"><input id="ansin" class="ansin" inputmode="decimal" autocomplete="off" aria-label="Ответ числом" ${(OY.lock||OY.fb)?'disabled':''}><div class="keypad" id="kpad">${[1,2,3,4,5,6,7,8,9,'-',0,','].map(k=>`<button type="button" class="kbtn" data-k="${k}" ${(OY.lock||OY.fb)?'disabled':''}>${k}</button>`).join('')}<button type="button" class="kbtn" data-k="bs" ${(OY.lock||OY.fb)?'disabled':''}>Стереть</button><button type="button" class="kbtn gold" data-k="ok" ${(OY.lock||OY.fb)?'disabled':''}>ОК</button></div></div>`
  :(it.opts||[]).map((o,i)=>`<button class="opt" data-o="${i}" ${(OY.lock||OY.fb)?'disabled':''}>${esc(String(o))}</button>`).join('');
 const fb=OY.fb?`<div class="fb ${OY.fb.ok?'ok':'no'}" style="margin-top:8px">${esc(OY.fb.text)}</div><div style="margin-top:8px;text-align:right"><button class="btn sm gold" id="olnext">Дальше</button></div>`:'';
 return top('olymp',{back:'#/olymp/'+g+'/'+hallId})+`<div class="win" style="max-width:800px;margin:20px auto"><div class="title-plate">${esc(pack.title)} · задача ${OY.i+1} из 8</div>
  <div class="qtext">${esc(it.q)}</div><div class="opts">${opts}</div>${fb}<div class="sub" style="margin-top:10px">Верных пока ${OY.ok}. Ошибок ${OY.bad||0}. Для зачёта нужно ${pack.need}. Таймера нет.</div></div>`},
 (g,packId)=>{if(!packId)return;const halls=(S.olympHalls()||[]).map(h=>h.id);if(halls.indexOf(packId)>=0)return;
  const all=(window.SZ_OLYMP&&SZ_OLYMP.packs)||[];const pack=all.find(pp=>pp.id===packId);if(!pack)return;
  const finish=()=>{OY.done=true;OY.res=S.finishOlymp(cur,pack,OY.ok,OY.bad||0);toast(OY.res.passed?'Пачка зачтена':(OY.res.wrong>=3?'После трёх ошибок пачка не зачтена':'Пока не хватило верных ответов'))};
  const goNext=()=>{if(OY._t){clearTimeout(OY._t);OY._t=null}if(!OY.fb&&!OY.lock)return;OY.lock=false;OY.fb=null;if((OY.bad||0)>=3){finish();render();return}OY.i++;if(OY.i>=pack.items.length){finish();render();return}render()};
  const nx=$('#olnext');if(nx)nx.onclick=goNext;
  const judge=choice=>{if(OY.done||OY.lock)return;const it=pack.items[OY.i];const ok=(S.answersMatch?S.answersMatch(choice,it.a,it):S.answersEqual(String(choice),it.a));
   OY.lock=true;if(ok)OY.ok++;else OY.bad=(OY.bad||0)+1;OY.fb={ok,text:ok?('Верно. '+(it.why||'')):('Пока неверно. '+(it.why||''))};render()};
  $$('[data-o]').forEach(b=>{if(OY.lock||OY.fb){b.disabled=true;return}b.onclick=()=>{const it=pack.items[OY.i];judge(it.opts[+b.dataset.o])}});
  const inp=$('#ansin');const pad=$('#kpad');
  if(inp&&pad&&!OY.lock&&!OY.fb){
    pad.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='bs')inp.value=inp.value.slice(0,-1);else if(k==='ok')judge(inp.value);else inp.value+=k;if(k!=='ok')inp.focus()});
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();judge(inp.value)}};
    try{inp.focus()}catch(e){}
  }
 });

async function loadGame(){const names=['heroes','monsters','items','progression'];
 try{if(!/^https?:/.test(location.protocol))throw 0;const r=await Promise.all(names.map(n=>fetch('data/'+n+'.json',{cache:'no-cache'}).then(x=>{if(!x.ok)throw 0;return x.json()})));const o={};names.forEach((n,i)=>o[n]=r[i]);return o}
 catch(e){return window.SZ_GAME_FALLBACK}}
document.addEventListener('DOMContentLoaded',async()=>{stars();S.init(await loadGame());window.addEventListener('hashchange',render);render()});
})();
