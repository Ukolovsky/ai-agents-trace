/* Профиль, путь мага, сумка и лавка, магия, бестиарий, кабинет родителя */
(function(){
const S=window.SZ,UI=window.SZUI,{esc,$,$$}=UI;
const route=UI.route;


function cloudOff(){return !!window.SZ_CLOUD_OFF}
function nickPickHtml(current){
  const A=window.SZ_AUTH;
  let val=String(current||'').trim();
  if(!val||!(A&&A.nickOk&&A.nickOk(val))) val=(A&&A.generateNick&&A.generateNick())||'Герой-1000';
  return `<label style="display:block;margin-top:8px">Публичный ник</label>
    <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
      <input id="pnick" maxlength="20" value="${esc(val)}" autocomplete="off" style="min-width:140px">
      <button type="button" class="btn sm" id="nickroll">Другой ник</button>
    </div>
    <div class="sub" style="margin-top:6px">Не вводи настоящее имя и фамилию.</div>`;
}
function bindNickPick(){
  const A=window.SZ_AUTH;if(!A)return;
  const roll=$('#nickroll');
  if(roll)roll.onclick=()=>{if($('#pnick')&&A.generateNick)$('#pnick').value=A.generateNick()};
}

function accountBox(s){
  const A=window.SZ_AUTH;const sess=A&&A.session();
  const nick=sess&&sess.nick||s.nick||'';
  if(cloudOff()){
    return `<div class="win" id="accountbox" style="margin-top:12px"><div class="title-plate">Вход и рейтинг</div>
      <div>Вход и рейтинг пока недоступны.</div>
      <div class="sub" style="margin-top:6px">Облако выключено: логин, пароль и прогресс никуда не отправляются. Играть можно на этом устройстве, прогресс хранится в браузере.</div>
      ${sess?`<div class="sub" style="margin-top:8px">На этом устройстве осталась старая сессия. Её можно сбросить: <button class="btn sm" id="logoutbtn">Выйти</button></div>`:''}
      <div id="acctmsg" class="sub" style="margin-top:6px"></div></div>`;
  }
  if(sess){
    return `<div class="win" id="accountbox" style="margin-top:12px"><div class="title-plate">Вход и публичный ник</div>
      <div>Вход на этом устройстве сохранён. Пароль вводить снова не нужно.</div>
      <div class="sub" style="margin-top:6px">Логин для входа скрыт и нигде не показывается. Ник виден в рейтинге, его можно менять, он должен быть уникальным и для входа не нужен.</div>
      ${nickPickHtml(nick)}
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn gold" id="savenick">Сменить ник</button><button class="btn" id="logoutbtn">Выйти</button></div>
      <div class="row" style="margin-top:10px"><button class="btn sm" id="delaccbtn">Удалить мой аккаунт</button></div>
      <div id="acctmsg" class="sub" style="margin-top:6px"></div></div>`;
  }
  const hintNick=(A&&A.generateNick&&A.generateNick())||'Герой-1000';
  return `<div class="win" id="accountbox" style="margin-top:12px"><div class="title-plate">Вход на других устройствах</div>
    <div class="sub">Логин и пароль нужны только для входа. Логин приватный: его никто не увидит, в том числе в рейтинге. Ник публичный, его можно потом сменить.</div>
    <div class="sub" style="margin-top:6px">Не используйте настоящее имя для логина. Публичный ник можно написать свой; не вводи настоящее имя и фамилию.</div>
    <label for="alogin" style="display:block;margin-top:8px">Логин (его не показывают)</label>
    <input id="alogin" maxlength="24" autocomplete="username" placeholder="Придумайте логин">
    <label for="apass" style="display:block;margin-top:8px">Пароль</label>
    <input id="apass" type="password" maxlength="72" autocomplete="new-password" placeholder="Не короче 8 знаков">
    ${nickPickHtml(hintNick)}
    <div class="sub" style="margin-top:10px">Ник виден всем в рейтинге, не вводи настоящее имя и фамилию</div>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn gold" id="regbtn">Сохранить вход</button>
    <a class="btn" href="#/enter">У меня уже есть вход</a></div>
    <div id="acctmsg" class="sub" style="margin-top:6px"></div></div>`;
}
function bindAccount(){
  const A=window.SZ_AUTH;if(!A)return;
  if(window.SZ_CLOUD_OFF){
    const out=$('#logoutbtn');
    if(out)out.onclick=async()=>{try{await A.logout()}catch(e){}UI.toast('Локальная сессия сброшена.');UI.render();};
    return;
  }
  bindNickPick();
  const msg=t=>{const e=$('#acctmsg');if(e)e.textContent=t||''};
  const snap=()=>A.localProgress();
  const reg=$('#regbtn');
  if(reg)reg.onclick=async()=>{
    const login=$('#alogin')&&$('#alogin').value,password=$('#apass')&&$('#apass').value,nick=$('#pnick')&&$('#pnick').value;
    reg.disabled=true;msg('Сохраняем вход…');
    try{
      const r=await A.register({login,password,nick,grade:UI.cur()&&UI.cur().grade,progress:snap()});
      if(!r.ok){msg(r.msg||'Не получилось');return}
      if($('#apass'))$('#apass').value='';
      UI.toast('Вход сохранён. Пароль на этом устройстве больше не нужен.');UI.render();
    }catch(e){msg('нет сети, попробуем позже')}
    finally{reg.disabled=false}
  };
  const save=$('#savenick');
  if(save)save.onclick=async()=>{
    const nick=$('#pnick')&&$('#pnick').value;
    save.disabled=true;
    try{
      const r=await A.setNick(nick);
      if(!r.ok){msg(r.msg||'Не получилось сменить ник');return}
      const s=UI.cur();if(s){s.nick=nick;S.saveStudent(s)}
      UI.toast('Ник обновлён');UI.render();
    }catch(e){msg('нет сети, попробуем позже')}
    finally{save.disabled=false}
  };
  const out=$('#logoutbtn');
  if(out)out.onclick=async()=>{
    out.disabled=true;
    try{await A.logout()}catch(e){}
    out.disabled=false;
    UI.toast('Вы вышли. Чтобы войти с другого устройства, нужен логин и пароль.');UI.go('#/who')
  };
  const del=$('#delaccbtn');
  if(del)del.onclick=async()=>{
    if(!confirm('Удалить аккаунт на сервере? Ник, рейтинг и сохранённый в облаке прогресс исчезнут. Прогресс в этом браузере останется.'))return;
    del.disabled=true;msg('Удаляем аккаунт…');
    try{
      const r=await A.deleteAccount();
      if(!r.ok){msg(r.msg||'Не получилось удалить аккаунт');return}
      UI.toast('Аккаунт удалён на сервере.');UI.render();
    }catch(e){msg('нет сети, попробуем позже')}
    finally{del.disabled=false}
  };
}

// ---------- профиль ----------
route('profile',true,()=>{const s=UI.cur(),L=S.levelOf(s),st=S.stageOf(s),res=S.reserved(s);const reqs=S.requests().filter(r=>r.studentId===s.id).slice(-8).reverse();
 const W=S.wishes().filter(w=>w.active);
 return UI.top('profile')+`<div class="row" style="align-items:stretch">
 <div class="win center" style="width:300px;max-width:100%"><div class="title-plate">Герой</div><img class="sprite idle" src="${UI.heroImg(s)}" style="height:230px;margin:0 auto;${UI.heroCss(s)}" alt="">
  <h3 style="margin-top:8px">${esc(s.crest)} ${esc(s.name)} и ${esc(UI.heroName(s))}</h3><div class="sub">${st.name} · ур. ${L.level} · пройдено ${S.passedCount(s)} обязательных тем${S.bonusPassed(s)?`, бонусных ${S.bonusPassed(s)}`:''}</div>
  ${s.hero.titles.map(t=>`<div class="tag gold" style="margin-top:4px">${esc(t)}</div>`).join('')}
  <div class="sub" style="text-align:left;margin-top:8px">Опыт</div><div class="bar xp"><b style="width:${100*L.into/L.need}%"></b></div><div class="sub">до ${L.level+1} уровня ${L.need-L.into} опыта</div>
  <div class="row" style="justify-content:center;gap:8px;margin-top:10px"><a class="btn sm" href="#/hero">Облики</a><a class="btn sm" href="#/items">Снаряжение</a><a class="btn sm" href="#/spells">Магия</a></div></div>
 <div class="grow" style="min-width:280px"><div class="row" style="align-items:stretch">
  <div class="win gold center grow" style="min-width:230px"><div class="title-plate">Сокровищница</div>${UI.crystal('big')}<div style="font-family:var(--font-title);font-size:44px">${s.crystals.balance}</div><div class="sub">кристаллов знаний${res?` · ${res} ждут одобрения`:''}</div></div>
  <div class="win grow" style="min-width:230px"><div class="title-plate">Мои успехи</div><table class="t">
   <tr><td>Обязательные темы ${s.grade} класса</td><td>${S.passedCount(s,s.grade)} из ${S.reqTopicsOf(s.grade).length}</td></tr><tr><td>Бонусные темы</td><td>${S.bonusPassed(s,s.grade)}</td></tr><tr><td>Очки навыков</td><td>${s.skills.points} ОН</td></tr><tr><td>Испытаний</td><td>${s.stats.tests}</td></tr><tr><td>Дней подряд</td><td>${s.streak.days}</td></tr>
   <tr><td>Босс ${s.grade} класса</td><td>${S.bossState(s,s.grade).defeated?'повержен':'впереди'}</td></tr></table>
   <a class="btn sm" style="margin-top:10px" href="${S.shareUrl(s)}" target="_blank" rel="noopener">Поделиться прогрессом в Telegram</a></div></div>
 <div class="win"><div class="title-plate">Лавка желаний: потратить кристаллы</div><div class="items">
  ${W.map(w=>`<div class="item"><div class="ic">${esc(w.icon)}</div><b>${esc(w.title)}</b><div>${UI.crystal()} ${w.price}</div><button class="btn sm" data-wish="${w.id}" ${S.available(s)<w.price?'disabled':''} style="margin-top:6px">Попросить</button></div>`).join('')||'<div class="sub">Родитель ещё не добавил желания.</div>'}</div>
    <div class="win dark" style="margin-top:12px"><div class="title-plate">Своё желание</div>
  <div class="sub">Напиши название и предложи цену в кристаллах. Родитель может одобрить, поправить название и цену или отказать. Пока запрос ждёт, эти кристаллы отложены.</div>
  <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><input id="pwtitle" placeholder="Название желания" style="flex:1;min-width:160px"><input id="pwprice" type="number" min="1" max="9999" value="30" style="width:110px" aria-label="Предлагаемая цена"><button class="btn gold" id="pwadd">Отправить родителю</button></div>
  <div style="margin-top:10px">${reqs.length?`<table class="t">${reqs.map(r=>`<tr><td>${esc(r.icon||'🎁')} ${esc(r.title)}</td><td>${r.price}</td><td>${r.status==='pending'?'ждёт решения':r.status==='approved'?'одобрено':'отклонено'}</td></tr>`).join('')}</table>`:'<div class="sub">Своих запросов пока нет.</div>'}</div></div>
  <div class="sub" style="margin-top:8px">Желание одобряет родитель в своём кабинете на этом устройстве. Пока запрос ждёт, кристаллы отложены. Кристаллы общие: на желания и на снаряжение в лавке.</div>
  ${reqs.length?`<table class="t" style="margin-top:8px">${reqs.map(r=>`<tr><td>${esc(r.icon)} ${esc(r.title)}</td><td>${r.price}</td><td>${r.status==='pending'?'<span class="tag wait">ждёт одобрения</span>':r.status==='approved'?'<span class="tag ok">одобрено</span>':'<span class="tag bad">отклонено</span>'}</td></tr>`).join('')}</table>`:''}</div>
  ${accountBox(s)}
  </div></div></div>`},
 ()=>{$$('[data-wish]').forEach(b=>b.onclick=()=>{const w=S.wishes().find(x=>x.id===b.dataset.wish);if(S.requestWish(UI.cur(),w)){UI.toast('Запрос отправлен родителю');UI.render()}else UI.toast('Не хватает кристаллов')});
 const add=$('#pwadd');if(add)add.onclick=()=>{const err=S.proposeWish(UI.cur(),($('#pwtitle').value||'').trim(),$('#pwprice').value,'🎁');if(err)UI.toast(err);else{UI.toast('Запрос отправлен родителю');UI.render()}};
 bindAccount()});


route('enter',false,()=>{
  const back=S.students().length?'#/who':'#/new';
  const top=`${true?'<div class="topbar plain"><a class="btn back" id="back" href="'+back+'">Назад</a></div>':''}<div class="center" style="margin-top:20px"><div class="logo" style="font-size:40px">Школа знаний</div><div class="sub">Вход с другого устройства</div></div>`;
  if(window.SZ_CLOUD_OFF){
    return top+`<div class="win" style="max-width:560px;margin:24px auto 0" id="enterbox"><div class="title-plate">Вход и рейтинг</div>
     <div>Вход и рейтинг пока недоступны.</div>
     <div class="sub" style="margin-top:6px">Облако выключено: логин, пароль и прогресс никуда не отправляются. Играть можно на этом устройстве.</div></div>`;
  }
  return top+`<div class="win" style="max-width:560px;margin:24px auto 0"><div class="title-plate">Логин и пароль</div>
   <div>Для входа нужен логин и пароль, не ник. Логин приватный и нигде не показывается. Ник публичный, его видно в рейтинге, для входа он не нужен.</div>
   <div class="sub" style="margin-top:6px">Не используйте настоящее имя для логина.</div>
   <label for="elogin" style="display:block;margin-top:10px">Логин</label>
   <input id="elogin" maxlength="24" autocomplete="username" placeholder="Ваш логин">
   <label for="epass" style="display:block;margin-top:8px">Пароль</label>
   <input id="epass" type="password" maxlength="72" autocomplete="current-password" placeholder="Пароль">
   <div class="row" style="gap:8px;margin-top:12px"><button class="btn gold big" id="enterbtn">Войти и подтянуть прогресс</button></div>
   <div id="entermsg" class="sub" style="margin-top:8px"></div></div>`},
 ()=>{const A=window.SZ_AUTH,btn=$('#enterbtn');if(!btn||!A)return;
  btn.onclick=async()=>{
    const login=$('#elogin').value,password=$('#epass').value;
    const box=$('#entermsg');btn.disabled=true;if(box)box.textContent='Входим…';
    try{
      const r=await A.login({login,password});
      if($('#epass'))$('#epass').value='';
      if(!r.ok){if(box)box.textContent=r.msg||'Не удалось войти';return}
      const ap=A.applyProgress(r.data||{});
      if(ap&&ap.ok===false){if(box)box.textContent=ap.msg||'Вход есть, но прогресс не принят';return}
      UI.toast('Прогресс подтянут. Вход на этом устройстве сохранён.');
      UI.go('#/menu');
    }catch(e){if(box)box.textContent='нет сети, попробуем позже'}
    finally{btn.disabled=false}
  };
 });

// ---------- путь мага ----------
route('hero',true,()=>{const s=UI.cur(),st=S.stageOf(s),n=S.passedCount(s),L=S.levelOf(s),X=S.stats(s);const stages=(S.visibleStages&&S.visibleStages())||S.STAGES.filter(x=>x.wave!==2);const nx=stages.find(x=>x.n>st.n);const aura=Object.keys(s.hero.aura||{}).filter(k=>s.hero.aura[k]);const T=S.TREE;
 const node=nd=>{const ns=S.nodeState(s,nd);return `<div class="jnode ${ns.rank?'on':''} ${ns.can?'can':''}" data-node="${nd.id}"><div class="jic">${nd.icon}</div><b>${esc(nd.name)}</b><div class="ranks">${nd.ranks.map((r,i)=>`<span class="${i<ns.rank?'got':''}" title="${esc(r.text)}">${i<ns.rank?'★':'☆'}</span>`).join('')}</div>
  <div class="sub">${nd.ranks.map((r,i)=>`<div class="${i<ns.rank?'okline':''}">${i+1}. ${esc(r.text)} <span class="r">${r.cost} ОН</span></div>`).join('')}</div>
  ${ns.next?(ns.can?`<button class="btn sm gold" data-rank="${nd.id}">Изучить ранг ${ns.rank+1} за ${ns.next.cost} ОН</button>`:`<div class="sub need">${!ns.levelOk?`нужен ${nd.minLevel} уровень`:!ns.reqOk?'сначала: '+nd.requires.map(([id,k])=>esc(T.nodes.find(x=>x.id===id).name)+' ранг '+k).join(', '):'не хватает ОН'}</div>`):'<span class="tag ok">изучено</span>'}</div>`};
 const N=id=>T.nodes.find(x=>x.id===id);
 return UI.top('hero')+`<div class="win"><div class="title-plate">Путь мага · ${esc(UI.heroName(s))}</div><div class="path">
 ${((S.visibleStages&&S.visibleStages())||S.STAGES.filter(x=>x.wave!==2)).map((x,i)=>{const state=x.n<st.n?'past':x.n===st.n?'cur':'lockd';const locked=state==='lockd';const title=locked?'???':x.name;return `<div class="stage ${state}" data-look="${esc(String(x.id||x.n))}" data-look-locked="${locked?'1':'0'}" data-look-n="${x.n}">${i?'<span class="star">✦</span>':''}<div class="pic"><img src="${UI.heroImg(s,x.n)}" style="${locked?'filter:brightness(0);':UI.heroCss(s,x.n)}" alt="${esc(title)}"></div>
  <div class="title-plate look-name" style="margin:8px auto 4px">${esc(title)}</div><div class="sub look-cond">${(S.stageUnlockLabel&&S.stageUnlockLabel(x))||''}</div>
  ${state==='past'?'<span class="tag ok">пройден</span>':state==='cur'?'<span class="tag gold">сейчас</span>':'<span class="lock"></span>'}</div>`}).join('')}</div></div>
 <div class="win"><div class="title-plate">Дерево профессий · очки навыков: <span id="sp">${s.skills.points}</span> ОН</div>
  <div class="sub" style="margin-bottom:8px">ОН дают за новую тему (1), первые три звезды (1), пройденную землю (2), мини-босса (2), босса (5) и каждые 7 дней подряд (1). Навыки меняют урон, HP, MP и скорость транса, но победу дают только верные ответы.</div>
  <div class="jtree"><div class="jrow">${node(N('novice'))}</div><div class="jrow">${node(N('black'))}${node(N('star'))}</div><div class="jrow">${node(N('arch'))}</div><div class="jrow">${node(N('master'))}</div></div></div>
 <div class="row" style="align-items:stretch"><div class="win grow" style="min-width:280px"><div class="title-plate">Как растёт ${esc(UI.heroName(s))}</div><div style="font-size:16px;line-height:1.5">Облик открывается за победу над мини-боссом или боссом, не за число тем. Открыто: ${stages.filter(x=>x.n<=st.n).map(x=>`<b>${esc(x.name)}</b>`).join(', ')||'пока нет'}.${nx?` Следующий: <b>???</b> (${esc((S.stageUnlockLabel&&S.stageUnlockLabel(nx))||'')}).`:' Все облики этой волны открыты.'} После победы над боссом класса герой получает звёздную ауру, титул и трофей.</div>
  ${aura.length?`<div class="tag gold" style="margin-top:8px">Звёздная аура: ${aura.map(g=>g+' класс').join(', ')}</div>`:''}${s.hero.titles.map(t=>`<div class="tag gold" style="margin-top:4px">${esc(t)}</div>`).join('')}</div>
 <div class="win grow" style="min-width:280px"><div class="title-plate">Следующий облик</div>${nx?`<div data-next-look="locked">Следующий облик: <b>???</b>. ${esc((S.stageUnlockLabel&&S.stageUnlockLabel(nx))||'')}</div>`:'<div data-next-look="open">Все облики этой волны открыты.</div>'}
 <table class="t"><tr><td>Уровень</td><td>${L.level}</td><td>Сила магии</td><td>${X.power}</td></tr><tr><td>HP</td><td>${X.hp}</td><td>MP</td><td>${X.mp}</td></tr></table></div></div>
 <div class="win"><div class="title-plate">Отряд</div><div class="party big"><div class="sil open"><img src="${UI.heroImg(s)}" alt=""><b>${esc(UI.heroName(s))}</b><div class="sub">Математика</div></div>
  ${S.COMPANIONS.filter(c=>!S.companionShown||S.companionShown(c,s.grade)).map(c=>{const open=S.heroOpen(s,c.id);const sub=(S.companionSubject&&S.companionSubject(c,s.grade))||c.subject;return open?`<div class="sil open" title="${esc(c.name)}"><img src="${esc((S.companionLook&&S.companionLook(s,c).img)||c.img)}" alt="${esc(c.name)}"><b>${esc(c.name)}</b><div class="sub">${esc(sub)}</div></div>`:`<div class="sil" title="${esc(c.name)}"><img src="${esc(c.img)}" alt=""><b>?</b><div class="sub">${c.id==='elya'?'':'скоро · '}${esc(sub)}</div></div>`}).join('')}</div>
  <div class="sub">Спутники присоединяются по цепочке предметов. Открытый спутник виден в отряде по имени.</div></div>`},
 ()=>{$$('[data-rank]').forEach(b=>b.onclick=()=>{const e=S.buyRank(UI.cur(),b.dataset.rank);UI.toast(e||'Ранг изучен!');UI.render()})});

// ---------- сумка, снаряжение, лавка ----------
const statTxt=it=>Object.entries(it.stats).map(([k,v])=>({power:'сила +'+v,mp:'MP +'+v,hp:'HP +'+v,acc:'точность +'+v,speed:'скорость +'+v,time:'+'+v+' с на ответ босса'}[k])).filter(Boolean).join(', ');
let itemsHero='lumik';
route('items',true,()=>{const s=UI.cur(),own=new Set(s.inventory.owned);const A=s.abilities;const stones=S.stonesOf(s),used=S.stonesUsed(s);
 const heroes=S.partyHeroes?S.partyHeroes(s):['lumik'];if(!heroes.includes(itemsHero))itemsHero='lumik';const hid=itemsHero;const eq=S.gearOf?S.gearOf(s,hid):s.inventory.equipped;
 const X=S.stats(s,hid);const worn=new Set(S.wornAbilities(s,hid));
 const abil=id=>{const a=S.ABIL[id];const learned=A.learned.includes(id);const sp=Math.min(A.sparks[id]||0,a.sparks);return {a,learned,sp}};
 const nm=it=>esc((S.itemName&&S.itemName(it))||it.nameRu||it.name);
 const who=it=>{const hs=S.itemHeroes?S.itemHeroes(it):null;return hs?hs.map(h=>S.heroNameOf(h)).join(', '):''};
 const card=it=>{const has=own.has(it.id),on=eq[it.slot]===it.id;const ab=it.ability?abil(it.ability):null;const why=has?null:S.canBuyEquip(s,it);const other=has&&!on&&S.gearHeroes?S.gearHeroes().find(h=>h!==hid&&Object.values(S.gearOf(s,h)).includes(it.id)):null;const pr=S.shopPrice?S.shopPrice(s,it):it.price;
  return `<div class="item ${has?'':'off'} ${on?'eq':''}" data-item="${it.id}"><div class="ic">${it.ic}</div><b>${nm(it)}</b><div class="sub">${statTxt(it)||'&nbsp;'}${it.element?` · стихия: ${esc({fire:'огонь',ice:'лёд',lightning:'молния',light:'свет'}[it.element]||it.element)}`:''}</div>
  ${who(it)?`<div class="sub who">носит: ${esc(who(it))}</div>`:''}
  ${ab?`<div class="sub abl">учит «${esc(ab.a.name)}»: ${esc(ab.a.text)}<div class="bar spark"><b style="width:${100*ab.sp/ab.a.sparks}%"></b></div>${ab.learned?'<span class="tag ok">выучено</span>':`искры ${ab.sp} из ${ab.a.sparks}`}</div>`:''}
  ${it.cond?`<div class="sub" style="color:#ffd98a">${esc(it.cond)}</div>`:''}
  ${other?`<div class="sub">сейчас надето у героя ${esc(S.heroNameOf(other))}</div>`:''}
  ${has?(on?`<span class="tag gold">надето</span>`:`<button class="btn sm" data-eq="${it.id}" style="margin-top:6px">Надеть</button>`):it.price!=null&&!it.trophy&&it.wave!==2&&!it.startFor?`<button class="btn sm gold" data-buyeq="${it.id}" ${why?'disabled':''} style="margin-top:6px">${UI.crystal()} ${pr}</button>${why&&why!=='Не хватает кристаллов'?`<div class="sub">${esc(why)}</div>`:''}`:'<span class="lock"></span>'}</div>`};
 const mine=it=>!S.heroCanWear||S.heroCanWear(it,hid);
 const hname=S.heroNameOf?S.heroNameOf(hid):'Люмик';
 const SUBJH={mira:'russian',kira:'reading',shustrik:'world',bronek:'english',nyamka:'tech',elya:'music',amarant:'finance',aglaya:'art'};
 const hc=hid==='lumik'?null:(S.COMPANIONS||[]).find(c=>c.id===hid);const himg=hid==='lumik'?UI.heroImg(s):(((hc&&S.companionLook&&(S.companionLook(s,hc)||{}).img)||(hc&&hc.img))||UI.heroImg(s));
 const sw=`<div class="hero-switch" id="heroswitch" role="tablist" aria-label="Герой отряда">${heroes.map(h=>`<button type="button" class="btn sm hsw ${h===hid?'gold':''}" data-hero="${h}" role="tab" aria-selected="${h===hid}">${esc(S.heroNameOf(h))}</button>`).join('')}</div>`;
 return UI.top('items')+`<div class="win hero-switch-win"><div class="title-plate">Герой отряда</div>${sw}<div class="sub" style="margin-top:6px">Выбери героя: ниже его слоты и снаряжение, которое он может носить. Сумка и кристаллы общие.</div></div><div class="row" style="align-items:flex-start"><div class="win" style="width:300px;max-width:100%"><div class="title-plate">Снаряжение: ${esc(hname)}</div><img class="sprite idle" src="${himg}" style="height:200px;margin:0 auto;${hid==='lumik'?UI.heroCss(s):''}" alt="">
  <table class="t" id="slottable">${Object.entries(S.SLOTS).map(([k,n])=>{const it=S.ITEMS.find(i=>i.id===eq[k]);return `<tr data-slot="${k}"><td>${n}</td><td>${it?it.ic+' '+nm(it):'<span class="sub">пусто</span>'}</td></tr>`}).join('')}</table>
  <div class="sub" style="margin-top:6px">Сила ${X.power} · HP ${X.hp} · MP ${X.mp}${X.time?` · +${X.time} с на ответ босса`:''}</div>
  <div class="title-plate" style="margin-top:12px">Способности</div><div class="sub">Камни силы: ${used} из ${stones} (1 на старте, ещё по одному за босса класса и редко за босса предмета)</div>
  <ul class="menu abls">${Object.keys(S.ABIL).filter(id=>A.learned.includes(id)||worn.has(id)).map(id=>{const {a,learned}=abil(id);const act=A.active.includes(id);return `<li>${learned?(act?'◆':'◇'):'✧'} ${esc(a.name)} <span class="r">${learned?`<button class="btn sm ${act?'gold':''}" data-ab="${id}">${act?'включена':'включить'} · ${a.stones}◆</button>`:'пока надет предмет'}</span><div class="sub">${esc(a.text)}</div></li>`}).join('')||'<li class="sub">Надень предмет со способностью и отвечай верно: каждая искра приближает обучение.</li>'}</ul></div>
 <div class="grow" style="min-width:280px"><div class="win"><div class="title-plate">Лавка снаряжения: ${esc(hname)}</div>
  <div class="sub" style="margin-bottom:6px">Кристаллы общие: их можно тратить на желания и на снаряжение. Предмет усиливает урон, HP, MP или время, а его способность выучивается искрами: 1 за верный ответ, 2 за суперкрит. Победу всегда решают верные ответы.</div>
  ${Object.entries(S.SLOTS).map(([k,n])=>{const list=S.ITEMS.filter(it=>it.slot===k&&mine(it));return list.length?`<h3 class="slot">${n}</h3><div class="items">${list.map(card).join('')}</div>`:''}).join('')}</div>
 <div class="win"><div class="title-plate">Лавка зелий и свитков</div><div class="items">
  ${S.SHOP.map(x=>`<div class="item"><div class="ic">${x.ic}</div><b>${esc(x.name)}</b><div class="sub">${esc(x.desc)}</div><div>В сумке: ${s.inventory.bag[x.id]||0}</div><button class="btn sm gold" data-buy="${x.id}" ${S.available(s)<x.price?'disabled':''} style="margin-top:6px">Купить за ${x.price}</button></div>`).join('')}</div>
  <div class="sub" style="margin-top:8px">Расходники для боя покупаются сразу, без одобрения. Реальные желания одобряет родитель.</div></div>
 <div class="win"><div class="title-plate">Лавка синтеза</div>
  ${S.synthOpen(s)?`<div class="sub">Из двух материалов или вещей и кристаллов собирается более сильная вещь. Рецепты из данных игры.</div>
  ${(S.game().items.synth||[]).map(rec=>{
    const need=Object.entries(rec.need||{}).map(([id,n])=>{
      const mat=(S.game().items.materials||[]).find(m=>m.id===id);
      const it=(S.ITEMS||[]).find(x=>x.id===id)||(S.SHOP||[]).find(x=>x.id===id);
      const have=mat?S.matCount(s,id):(S.isShopItem&&S.isShopItem(id)?(s.inventory.bag[id]||0):((s.inventory.owned||[]).includes(id)?1:0));
      const nm=mat?(mat.nameRu||mat.name):((S.itemName&&it&&S.itemName(it))||(it&&(it.nameRu||it.name))||id);
      return `${n} × ${nm} (есть ${have})`;
    }).join(', ');
    const ok=S.canCraft(s,rec);
    return `<div class="item" style="min-width:220px"><b>${esc(rec.name)}</b><div class="sub">${esc(rec.desc||'')}</div><div class="sub">Нужно: ${esc(need)}</div><div>${UI.crystal()} ${rec.cost}</div><button class="btn sm gold" data-craft="${rec.id}" ${ok?'':'disabled'}>Собрать</button></div>`;
  }).join('')}`:`<div class="fb">Лавка синтеза откроется после первой победы над мини-боссом или боссом, когда появится первый трофейный материал.</div>`}
 </div></div></div>`},
 ()=>{$$('[data-hero]').forEach(b=>b.onclick=()=>{itemsHero=b.dataset.hero;UI.render()});
  $$('[data-eq]').forEach(b=>b.onclick=()=>{const e=S.equip(UI.cur(),b.dataset.eq,itemsHero);if(e)UI.toast(e);UI.render()});
  $$('[data-buyeq]').forEach(b=>b.onclick=()=>{const e=S.buyEquip(UI.cur(),b.dataset.buyeq);if(e)UI.toast(e);else{const e2=S.equip(UI.cur(),b.dataset.buyeq,itemsHero);UI.toast(e2?('Куплено. '+e2):'Куплено и надето!')}UI.render()});
  $$('[data-ab]').forEach(b=>b.onclick=()=>{const e=S.toggleAbility(UI.cur(),b.dataset.ab);if(e)UI.toast(e);UI.render()});
  $$('[data-buy]').forEach(b=>b.onclick=()=>{if(S.buy(UI.cur(),b.dataset.buy)){UI.toast('Куплено!');UI.render()}else UI.toast('Не хватает кристаллов')});
  $$('[data-craft]').forEach(b=>b.onclick=()=>{const e=S.craft(UI.cur(),b.dataset.craft);if(e)UI.toast(e);else UI.toast('Собрано!');UI.render()})});

// ---------- магия ----------
route('spells',true,()=>{const s=UI.cur(),g=s.grade,sp=S.spellsOf(s,g);const PB=S.game().progression.battle;const u=PB.ultimate;const landList=(S.D.lands&&S.D.lands[g])||(((window.SZ_WORLD||{}).maps||{})['math-'+g]||{}).lands||[];const landTotal=landList.length||((S.mathLandCount&&S.mathLandCount(g))||sp.filter(x=>x.land>=0).length||1);const lands=typeof S.landsDoneCount==='function'?S.landsDoneCount(s,g):landList.filter((_,i)=>S.landDone(s,g,i)).length;const landName=i=>(landList[i]&&(landList[i].name||landList[i].title))||('земля '+(i+1));const ct=PB.crit.tiers,tr=PB.trance;
 return UI.top('spells')+`<div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:280px"><div class="title-plate">Книга заклинаний · ${g} класс</div><ul class="menu">
 ${sp.map(x=>{const sub=x.circle===3?(x.open?'архимагия класса · открыто после посвящения':'архимагия класса · откроется после посвящения к боссу этого класса'):x.circle===2?(esc(landName(x.land))+' · круг II, множитель 2.0 (2.5 по слабости)'):(x.land<0?'базовое заклинание · открыто':esc(landName(x.land))+(x.open?' · открыто, круг I':' · откроется, когда земля будет пройдена'));const extra=x.effect==='shield'?' · защищает от одной ошибки':x.effect==='breakShield'?' · один раз за бой снимает щит приёма':x.effect==='magDefMinus'?' · в этом ударе снимает 10 единиц магзащиты':'';const c2btn=(x.land>=0&&S.circle2Ready&&S.circle2Ready(s,g,x.land))?`<button class="btn sm gold" data-c2="${g}:${x.land}" style="margin-top:6px">Усилить до круга II за 1 ОН</button>`:(x.land>=0&&x.open&&S.circle2Done&&!S.circle2Done(s,g,x.land)?`<div class="sub">${(S.firstMiniDefeated&&S.firstMiniDefeated(s,g,'math'))?'не хватает 1 ОН для круга II':'круг II откроется после победы над первым мини-боссом математики этого класса'}</div>`:'');return `<li class="${x.open?'':'off'}">${x.open?'✦':'🔒'} <b>${esc(x.name)}</b> <span class="r">${x.mp} MP</span><div class="sub">${sub}${extra}</div>${c2btn}</li>`}).join('')}</ul></div>
 <div style="width:360px;max-width:100%"><div class="win purple"><div class="title-plate">Суперудар</div><h3>☄ ${esc(u.name)}</h3><div>Открывается, когда пройдены все обязательные земли класса и пройдено посвящение к боссу. В бою с боссом заряжается шкалой «Сила знаний»: ${u.charge} верных ответов. Урон ${u.damage}. За серию ${S.FAST.streakDays} дней подряд можно выбрать ускоренный бой: ульта сразу снимает ${Math.round(S.FAST.ultimateShare*100)}% HP, затем ${S.FAST.questions} вопросов, победа по оставшимся HP.</div>
 <div class="bar power" style="margin:10px 0"><b style="width:${100*lands/landTotal}%"></b></div><div>земель пройдено ${lands} из ${landTotal}</div></div>
 <div class="win"><div class="title-plate">Приёмы боя</div><ul class="menu">
  <li><b>${esc(ct[1].label)}</b> за ${ct[1].streak} верных подряд: урон ×${ct[1].mult}</li><li><b>${esc(ct[0].label)}</b> за ${ct[0].streak} подряд: урон ×${ct[0].mult} и лишняя искра</li>
  <li><b>Транс</b> копится только за верные ответы: +${tr.perCorrect}, за крит ещё +${tr.critBonus}. На ${tr.max} герой входит в транс на ${tr.answers} верных ответа: урон ×${tr.mult}, магия становится Двойной.</li>
  <li><b>Заклинание земли</b> бьёт ×${S.game().progression.spells.landMult}, по слабости стража своей земли ×${S.game().progression.spells.weakMult}.</li>
  <li><b>Архимагия класса</b> открывается после посвящения: в 3 и 4 классах по три сильных заклинания. </li>
  <li class="sub">Ошибка сбрасывает серию. Пока верных меньше нужного, у монстра остаётся хотя бы 1 HP.</li></ul></div></div></div>`},()=>{$$('[data-c2]').forEach(b=>b.onclick=()=>{const p=b.dataset.c2.split(':');const e=S.upgradeCircle2(UI.cur(),+p[0],+p[1]);UI.toast(e||'Круг II изучен');UI.render()})});

// ---------- бестиарий ----------
route('bestiary',true,()=>{const s=UI.cur(),g=s.grade;const ids=[...new Set((S.mathLandMons?S.mathLandMons(g):(S.LAND_MON[g]||[])))];const rg=(S.game().monsters.rareGuest||{})[g];if(rg&&rg.id&&!ids.includes(rg.id))ids.push(rg.id);
 const lands=(S.D.lands&&S.D.lands[g])||(((window.SZ_WORLD||{}).maps||{})['math-'+g]||{}).lands||[];
 const guards=S.mathLandMons?S.mathLandMons(g):(S.LAND_MON[g]||[]);
 const where=id=>{const w=guards.map((m,i)=>m===id&&lands[i]?(lands[i].name||''):null).filter(Boolean);if(rg&&rg.id===id)w.push(`редкий гость любой земли (${Math.round((rg.chance||0)*100)}%)`);return w.join(', ')};
 const info=id=>(S.monInfo?S.monInfo(id):null)||(S.MON&&S.MON[id])||{};
 const hpOf=m=>{const h=m.hp;return typeof h==='object'?(h[g]||h[3]||h[5]||'-'):(h||'-')};
 const atk=m=>m.attacks?m.attacks.map(esc).join('; '):(m.attack?('удар '+m.attack) :'-');
 const weak=m=>m.weak||((m.guard&&m.guard.weakTo||[]).length?('слабость: '+(m.guard.weakTo.join(', '))) :'-');
 const minis=(S.mathMinis?S.mathMinis(g):(S.MINI[g]||[]));
 const bd=S.subjectBoss? (S.subjectBoss('math',g)||S.BOSS[g]):S.BOSS[g];const cb=S.classBoss?S.classBoss(g):null;
 return UI.top('bestiary')+`<div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:280px"><div class="title-plate">Бестиарий · стражи ${g} класса</div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))">
 ${ids.map(id=>{const m=info(id);if(!m||!m.name)return '';const seen=S.hasFought?S.hasFought(s,id):false;const q='?';return `<div class="mcard"><div class="mimg"><img src="${esc(m.img||'')}" alt=""></div><div><h3 style="margin:0">${esc(m.name)}</h3><div class="tag">${esc(where(id))}</div><div class="sub" style="margin:4px 0">Ур. ${seen?(m.level||'-'):q} · HP ${seen?hpOf(m):q}</div><div class="sub">Атаки: ${seen?atk(m):q}</div><div class="sub">Слабость: ${seen?esc(weak(m)):q}${seen?` (заклинание этой земли бьёт ×${((S.game().progression.spells)||{}).weakMult||2})`:''}</div></div></div>`}).join('')}</div>
 <div class="title-plate" style="margin-top:14px">Мини-боссы</div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))">
 ${minis.map(mb=>{const ms=S.miniState(s,mb);const rew=mb.reward||{};const seen=S.hasFought?S.hasFought(s,mb.key||mb.id||mb.name):false;const q='?';return `<div class="mcard"><div class="mimg"><img src="${esc(mb.img||'')}" alt=""></div><div><h3 style="margin:0">${esc(mb.name)}</h3><div class="tag">в конце раздела: ${esc(mb.section||'')}</div><div class="sub" style="margin:4px 0">${seen?esc(mb.desc||''):q}</div><div class="sub">HP ${seen?(mb.hp||'-'):q} · награда ${seen?((rew.crystals||0)+' кристаллов и '+(rew.skillPoints||0)+' ОН'):q}</div>${ms.defeated?'<span class="tag ok">повержен</span>':ms.open?`<a class="btn sm gold" href="#/mini/${mb.key}">В бой</a>`:'<span class="lock"></span>'}</div></div>`}).join('')}</div></div>
 <div class="win" style="width:360px;max-width:100%">${bd?(function(){const seen=S.hasFought&&S.hasFought(s,bd.id||bd.key||('sboss-math-'+g));const q='?';return `<div class="title-plate">Босс предмета · математика</div><img class="sprite" src="${bd.img}" style="width:100%;max-width:300px;margin:0 auto" alt=""><h3>${esc(bd.name)}</h3>
 <div class="sub">Живёт: ${esc(bd.home||'')}. Это босс карты математики, не босс класса. HP ${seen?(bd.hp):q}, на ответ ${seen?(bd.timeSec||0):q} секунд.</div>
 ${seen?(bd.phases||[]).map((p,i)=>`<div class="win dark" style="padding:8px 12px;margin-top:10px"><b>Фаза ${i+1}. ${esc(p.name)}</b>${i?` (${Math.round(p.below*100)}% HP и меньше)`:''}: ${esc(p.text)}</div>`).join(''):`<div class="sub" style="margin-top:8px">Боевые данные: ${q}</div>`}`})():''}
 ${cb?(function(){const seen=S.hasFought&&S.hasFought(s,cb.id||cb.key||('class-'+g));const q='?';return `<div class="title-plate" style="margin-top:14px">Босс класса</div><img class="sprite" src="${cb.img}" style="width:100%;max-width:300px;margin:0 auto" alt=""><h3>${esc(cb.name)}</h3>
 <div class="sub">Живёт: ${esc(cb.home||'')}. Бой с ним это итоговое испытание по четырём основным предметам ${g} класса. HP ${seen?cb.hp:q}, на ответ ${seen?cb.timeSec:q} секунд, после поражения новая попытка через ${cb.retryHours} часа.</div>
 ${seen?(cb.phases||[]).map((p,i)=>`<div class="win dark" style="padding:8px 12px;margin-top:10px"><b>Фаза ${i+1}. ${esc(p.name)}</b>${i?` (${Math.round(p.below*100)}% HP и меньше)`:''}: ${esc(p.text)}</div>`).join(''):`<div class="sub" style="margin-top:8px">Боевые данные: ${q}</div>`}`})():''}</div></div>`});

// ---------- кабинет родителя ----------
let open=false,pin='',pin1=null,pinMsg=false,editReqId=null;
// кабинет закрывается при любом уходе со страницы родителя
window.addEventListener('hashchange',()=>{if(!/^#\/parent/.test(location.hash)){open=false;pin='';pin1=null}});
function pinpad(title,hint){return `<div class="win" style="max-width:380px;margin:30px auto"><div class="title-plate">${title}</div><div class="sub center">${hint}</div><div class="pindots">${[0,1,2,3].map(i=>`<span class="${i<pin.length?'on':''}"></span>`).join('')}</div>
 <div class="pinpad">${[1,2,3,4,5,6,7,8,9].map(k=>`<button class="btn" data-k="${k}">${k}</button>`).join('')}<span></span><button class="btn" data-k="0">0</button><button class="btn red" data-k="del" aria-label="стереть">⌫</button></div>
 <div class="center" style="margin-top:14px"><a class="btn back" id="back" href="${UI.cur()?'#/menu':'#/who'}">Назад</a></div></div>`}
route('parent',false,()=>{const a=S.app();UI.setBg(null);
 if(!a.parentPinHash)return `<div class="center logo" style="margin-top:20px">Кабинет родителя</div>`+pinpad(pin1?'Повторите PIN':'Придумайте PIN родителя',pin1?'Введите тот же PIN ещё раз':'4 цифры. Ребёнок не должен его знать.');
 if(!open)return `<div class="center logo" style="margin-top:20px">Кабинет родителя</div>`+pinpad('Введите PIN родителя','Кабинет открывается только по родительскому PIN');
 return parentHtml()},()=>{$$('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='del')pin=pin.slice(0,-1);else if(pin.length<4)pin+=k;
  const done=pin.length===4;
  if(done){const a=S.app();if(!a.parentPinHash){if(!pin1){pin1=pin;pin=''}else if(pin1===pin){S.setPin(pin);open=true;pin='';pin1=null;pinMsg=true}else{pin='';pin1=null;UI.toast('PIN не совпал, попробуйте снова')}}
   else{if(S.checkPin(pin)){open=true}else UI.toast('Неверный PIN');pin=''}}
  if(done)UI.render();
  else $$('.pindots span').forEach((el,i)=>el.classList.toggle('on',i<pin.length));
  });if(open){if(pinMsg){pinMsg=false;setTimeout(()=>{const e=document.getElementById('pinsaved');if(e)e.remove()},4000)}mountParent()}});
function parentHtml(){const list=S.students().map(x=>S.loadStudent(x.id)).filter(Boolean);const reqs=S.requests();const pend=reqs.filter(r=>r.status==='pending');const a=S.app();
 const name=id=>{const s=list.find(x=>x.id===id);return s?s.name:'?'};
 const nomat=S.D.topics.filter(t=>!t.gen&&!S.lessonSpec(t));
 return `<div class="topbar"><a class="btn back" id="back" href="${UI.cur()?'#/menu':'#/who'}">Назад</a><span class="logo">Кабинет родителя</span><span class="tag ok">открыт по родительскому PIN</span><span class="sp"></span><a class="btn sm" href="#/who" id="pclose">Закрыть кабинет</a></div>
 ${pinMsg?'<div class="fb ok" id="pinsaved" role="status">PIN сохранён</div>':''}
 <div class="win"><div class="title-plate">Дети</div><div style="overflow-x:auto"><table class="t"><tr><th>Ученик</th><th>3 класс</th><th>4 класс</th><th>5 класс</th><th>Уровень</th><th>Кристаллы</th><th></th></tr>
 ${list.map(s=>`<tr><td>${esc(s.crest)} <b>${esc(s.name)}</b><div class="sub">${esc(S.hero(s).name)} · ${S.stageOf(s).name}</div></td><td>${S.passedCount(s,3)} из ${S.reqTopicsOf(3).length}${S.bonusPassed(s,3)?`<div class="sub">+ бонусных ${S.bonusPassed(s,3)}</div>`:''}</td><td>${S.passedCount(s,4)} из ${S.reqTopicsOf(4).length}${S.bonusPassed(s,4)?`<div class="sub">+ бонусных ${S.bonusPassed(s,4)}</div>`:''}</td><td>${S.passedCount(s,5)} из ${S.reqTopicsOf(5).length}${S.bonusPassed(s,5)?`<div class="sub">+ бонусных ${S.bonusPassed(s,5)}</div>`:''}</td><td>${S.levelOf(s).level}</td><td>${s.crystals.balance}</td>
  <td><a class="btn sm" href="${S.shareUrl(s)}" target="_blank" rel="noopener">Поделиться прогрессом в Telegram</a> <button class="btn sm" data-code="${s.id}">Код переноса</button> <button class="btn sm" data-boss="${s.id}">Сбросить ожидание босса</button> <button class="btn sm red" data-del="${s.id}">Удалить</button></td></tr>`).join('')||'<tr><td colspan="7" class="sub">Пока нет учеников</td></tr>'}</table></div></div>
 <div class="win"><div class="title-plate">Рейтинг и журнал</div>
  <div class="sub">Ник для публичного рейтинга ученик выбирает сам, это не имя и не логин. Таблица видна без входа. Журнал ответов в облако не уходит без согласия.</div>
  ${list.map(s=>`<div class="row" style="align-items:center;gap:10px;margin:6px 0;flex-wrap:wrap"><span class="grow">${esc(s.crest)} ${esc(s.name)} · ник: ${esc((S.ratingNickOf&&S.ratingNickOf(s))||'не выбран')}${s.ratingWithdrawn?' · убран из рейтинга':''}</span><button class="btn sm red" data-unrate="${s.id}">Убрать из рейтинга</button></div>`).join('')||'<div class="sub">Пока нет учеников</div>'}
  <label class="row" style="gap:8px;margin-top:10px;align-items:center"><input type="checkbox" id="journalon" ${S.journalConsentOf&&S.journalConsentOf()?'checked':''}> <span>Отправлять анонимный журнал событий (без имени и логина, только с согласия родителя)</span></label>
 </div>
 <div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:280px"><div class="title-plate">Запросы на траты</div><div class="fb no" id="decmsg" hidden></div>
  ${pend.map(r=>{const su=list.find(x=>x.id===r.studentId);const short=su&&su.crystals.balance<r.price;const otherRes=su?Math.max(0,S.reserved(su)-r.price):0;const maxPr=su?Math.max(0,su.crystals.balance-otherRes):9999;const isEd=editReqId===r.id;return `<div class="req-item" data-req-id="${r.id}"><div class="req-top"><span class="grow"><b>${esc(name(r.studentId))}</b>: ${esc(r.icon)} ${esc(r.title)} · <b>${r.price}</b> кр.${short?` <span class="tag bad">не хватает: на счёте ${su.crystals.balance}</span>`:''}</span><div class="req-btns"><button class="btn sm" type="button" data-req-edit="${r.id}">${isEd?'Скрыть':'Изменить'}</button><button class="btn sm green" type="button" data-ok="${r.id}">Одобрить</button><button class="btn sm red" type="button" data-no="${r.id}">Отклонить</button></div></div>${isEd?`<div class="req-edit" data-req-form="${r.id}"><input class="req-title-in" type="text" maxlength="60" value="${esc(r.title)}" data-req-title="${r.id}" aria-label="Название желания" placeholder="Название желания"><input class="req-price-in" type="number" min="1" max="9999" step="1" value="${r.price}" data-req-price="${r.id}" aria-label="Цена в кристаллах" placeholder="Цена"><button class="btn sm gold" type="button" data-req-save="${r.id}">Сохранить</button><button class="btn sm" type="button" data-req-cancel="${r.id}">Отмена</button><div class="sub req-hint">Максимум по балансу с учётом резерва: ${maxPr} кр.</div></div>`:''}</div>`}).join('')||'<div class="sub">Новых запросов нет</div>'}
  ${reqs.filter(r=>r.status!=='pending').slice(-5).reverse().map(r=>`<div class="sub">${esc(name(r.studentId))}: ${esc(r.title)} · ${r.status==='approved'?'одобрено':'отклонено'}</div>`).join('')}</div>
 <div class="win grow" style="min-width:280px"><div class="title-plate">Лавка желаний</div><table class="t">${S.wishes().map(w=>`<tr><td>${esc(w.icon)} ${esc(w.title)}</td><td><input type="number" min="1" max="9999" value="${w.price}" data-price="${w.id}" style="width:90px"></td><td><button class="btn sm red" data-wdel="${w.id}">Убрать</button></td></tr>`).join('')}</table>
  <div class="row" style="gap:8px;margin-top:8px"><input id="wicon" value="🎁" style="width:60px"><input id="wtitle" placeholder="Желание" style="flex:1;min-width:120px"><input id="wprice" type="number" value="30" style="width:90px"><button class="btn sm" id="wadd">Добавить</button></div></div></div>
 <div class="win"><div class="title-plate">Бонусные темы</div><div class="sub">Это дополнительные темы. В игре они необязательные: босс, мини-боссы, следующие темы и олимпиада открываются без них, счётчики считают только обязательные темы. За бонусную тему ребёнок получает опыт и кристаллы как обычно.</div><ul class="menu">${S.D.topics.filter(t=>t.bonus).map(t=>`<li>★ ${t.grade} класс, тема ${t.n}: ${esc(t.topic)}<span class="r">${list.map(s=>esc(s.name)+(S.isPassed(s,t.id)?' ✓':' ·')).join(' ')}</span></li>`).join('')}</ul></div>

 <div class="win"><div class="title-plate">Стихи наизусть</div><div class="sub">Если ребёнок прочитал строфу вслух, отметьте её. За первую отметку каждой строфы в копилку добавляются 2 кристалла. Снять награду потом нельзя, только снять галочку для себя.</div>
  <div style="overflow-x:auto"><table class="t"><tr><th>Строфа</th>${list.map(s=>`<th>${esc(s.name)}</th>`).join('')}</tr>${((window.SZ_POEMS_G3)||[]).map(p=>`<tr><td><b>${esc(p.author)}, «${esc(p.title)}»</b><div class="sub">${esc((p.lines||[]).join(' / '))}</div></td>${list.map(s=>{const rec=(s.recitations||{})[p.id];const on=!!(rec&&(rec.rewarded||rec.on));const done=!!(rec&&rec.rewarded);return `<td><input type="checkbox" data-recite="${s.id}|${p.id}" ${on?'checked':''} ${done?'data-locked="1"':''} aria-label="наизусть"></td>`}).join('')}</tr>`).join('')}</table></div></div>
 ${nomat.length?`<div class="win"><div class="title-plate">Темы без материала в игре</div><div class="sub">Для этих тем в игре нет урока и испытания: мы не выдумываем материал. Если ребёнок прошёл тему в классе, отметьте её, иначе босс класса не откроется. Темы с меткой ★ бонус необязательны.</div>
  <div style="overflow-x:auto"><table class="t"><tr><th>Тема</th>${list.map(s=>`<th>${esc(s.name)}</th>`).join('')}</tr>${nomat.map(t=>`<tr><td>${t.grade} класс, тема ${t.n}: ${esc(t.topic)}${t.bonus?' <span class="tag bonus">★ бонус</span>':''}</td>${list.map(s=>`<td><input type="checkbox" data-man="${s.id}|${t.id}" ${S.isPassed(s,t.id)?'checked':''} aria-label="отметить"></td>`).join('')}</tr>`).join('')}</table></div></div>`:''}
 <div class="win"><div class="title-plate">Мастерская Люмика</div>
  <div class="sub">Короткие игры про примеры, дело и кристаллы. Родитель может выключить любую игру. Игра «Копилка цели» трогает живой счёт только как временный резерв. Списания и резервы с пометкой «мастерская» видны в истории кристаллов ученика.</div>
  ${list.map(s=>{const hist=(s.crystals.history||[]).filter(h=>String(h.reason||'').indexOf('мастерская')>=0).slice(-8).reverse();const pig=s.workshop&&s.workshop.piggy;const games=(window.SZW&&SZW.GAMES)||[];
    return `<div style="margin-top:10px"><b>${esc(s.crest)} ${esc(s.name)}</b> · баланс ${s.crystals.balance}${s.crystals.peak!=null?`, максимум был ${s.crystals.peak}`:''}${pig&&pig.held?` · копилка ${pig.amount} кр. до ${esc(pig.until)}`:''}
    <div class="sub">Игры:</div>
    ${games.map(g=>`<label class="ws-opt"><input type="checkbox" data-wsoff="${s.id}|${g.id}" ${((window.SZW&&SZW.parentOff(g.id))?'checked':'')}> выключить игру «${esc(g.name)}»</label>`).join('')}
    <div class="sub" style="margin-top:6px">История «мастерская»:</div>
    ${hist.map(h=>`<div class="sub">${esc((h.at||'').slice(0,10))} · ${h.delta>0?'+':''}${h.delta} · ${esc(h.reason)}</div>`).join('')||'<div class="sub">Пока записей нет</div>'}</div>`}).join('')||'<div class="sub">Пока нет учеников</div>'}</div>
 <div class="win"><div class="title-plate">Башня Мудрецов</div>
  <div class="sub">Три зала: Олимпиада, Кругозор и Энциклопедия. В пачке 8 задач, для зачёта нужно 6 верных. Официальные тексты олимпиад в игру не копировались.</div></div>
 <div class="row" style="align-items:flex-start"><div class="win grow" style="min-width:280px"><div class="title-plate">Сохранение и перенос прогресса</div>
  <div class="row" style="gap:10px"><button class="btn" id="expf">Скачать файл</button><label class="btn" style="margin:0;color:var(--txt)">Загрузить файл<input type="file" id="impf" accept=".json,application/json" hidden></label></div>
  <label for="codein">Код переноса (на другом устройстве)</label><textarea id="codein" placeholder="SZ1-..."></textarea><div class="row" style="gap:10px;margin-top:6px"><button class="btn sm" id="codego">Ввести код</button><button class="btn sm" id="codecopy">Копировать</button></div>
  <div class="sub" style="margin-top:6px">Если очистить историю браузера, локальный прогресс на этом устройстве пропадёт: скачивайте файл раз в неделю. При сохранённом входе прогресс можно открыть на другом устройстве.</div></div>
 <div class="win grow" style="min-width:280px"><div class="title-plate">Настройки</div>
  <label><input type="checkbox" id="free" ${a.settings.freeOrder?'checked':''}> Свободный порядок тем (иначе темы открываются по порядку)</label>
  <label><input type="checkbox" id="snd" ${a.settings.sound!==false?'checked':''}> Звуки боя и меню</label>
  <label for="ptg" style="display:block;margin-top:10px">Telegram родителя</label>
  <input id="ptg" value="${esc((a.settings&&a.settings.parentTelegram)||'')}" placeholder="username без @" maxlength="32" autocomplete="off" aria-label="Telegram родителя">
  <div class="sub">Латиница, цифры и подчёркивание, от 5 до 32 знаков, с @ или без. Если поле заполнено, кнопка «Поделиться прогрессом» откроет чат с вами и готовый текст. Игра сама ничего не отправляет.</div>
  <div style="margin-top:10px"><button class="btn sm" id="chpin">Сменить PIN</button></div>
  <div class="sub" style="margin-top:10px">Кнопка откроет сообщение в Telegram, отправку подтверждаете вы.</div></div></div>`}
function dl(name,text){const b=new Blob([text],{type:'application/json'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function mountParent(){const R=()=>UI.render();

 if($('#journalon'))$('#journalon').onchange=()=>{if(S.setJournalConsent)S.setJournalConsent($('#journalon').checked);UI.toast($('#journalon').checked?'Журнал разрешён':'Журнал выключен')};
 $$('[data-unrate]').forEach(b=>b.onclick=()=>{const s=S.loadStudent(b.dataset.unrate);if(S.withdrawRating)S.withdrawRating(s);UI.toast('Ученик убран из рейтинга');R()});
 $('#pclose').onclick=()=>{open=false;editReqId=null};
 $$('[data-ok]').forEach(b=>b.onclick=()=>{const e=S.decide(b.dataset.ok,true);if(e){const box=$('#decmsg');if(box){box.textContent=e;box.hidden=false}UI.toast(e)}else{if(editReqId===b.dataset.ok)editReqId=null;UI.toast('Одобрено');R()}});
 $$('[data-no]').forEach(b=>b.onclick=()=>{const e=S.decide(b.dataset.no,false);if(e)UI.toast(e);if(editReqId===b.dataset.no)editReqId=null;R()});
 $$('[data-req-edit]').forEach(b=>b.onclick=()=>{editReqId=(editReqId===b.dataset.reqEdit)?null:b.dataset.reqEdit;R()});
 $$('[data-req-cancel]').forEach(b=>b.onclick=()=>{editReqId=null;R()});
 $$('[data-req-save]').forEach(b=>b.onclick=()=>{const id=b.dataset.reqSave;const ti=document.querySelector('[data-req-title="'+id+'"]');const pi=document.querySelector('[data-req-price="'+id+'"]');const e=S.editRequest(id,ti?ti.value:'',pi?pi.value:'');if(e){const box=$('#decmsg');if(box){box.textContent=e;box.hidden=false}UI.toast(e)}else{editReqId=null;UI.toast('Запрос обновлён');R()}});
 $$('[data-price]').forEach(i=>i.onchange=()=>{const w=S.wishes();const x=w.find(y=>y.id===i.dataset.price);x.price=Math.max(1,Math.round(+i.value||1));S.LS.set(S.K.wishes,w);UI.toast('Цена сохранена')});
 $$('[data-wdel]').forEach(b=>b.onclick=()=>{S.LS.set(S.K.wishes,S.wishes().filter(w=>w.id!==b.dataset.wdel));R()});
 $('#wadd').onclick=()=>{const t=$('#wtitle').value.trim();if(!t){UI.toast('Напишите желание');return}const w=S.wishes();w.push({id:S.uid('w'),title:t,icon:$('#wicon').value||'🎁',price:Math.max(1,Math.round(+$('#wprice').value||1)),active:true});S.LS.set(S.K.wishes,w);R()};
 $$('[data-recite]').forEach(c=>c.onchange=()=>{const[sid,pid]=c.dataset.recite.split('|');const s=S.loadStudent(sid);if(S.markRecitation)S.markRecitation(s,pid,c.checked);if(!c.checked){const rec=(S.loadStudent(sid).recitations||{})[pid];if(rec&&rec.rewarded){UI.toast('Награда уже начислена, повторно не забираем');}}R()});
 $$('[data-man]').forEach(c=>c.onchange=()=>{const[sid,tid]=c.dataset.man.split('|');const s=S.loadStudent(sid);S.markManual(s,S.topic(tid),c.checked);if(!c.checked&&S.isPassed(S.loadStudent(sid),tid)){UI.toast('Тема пройдена в игре, отметку снять нельзя');}R()});
 $$('[data-del]').forEach(b=>b.onclick=()=>{const s=S.loadStudent(b.dataset.del);UI.modal(`<div class="title-plate">Удалить ученика?</div><div>Прогресс ${esc(s.name)} будет удалён с этого устройства. Сначала можно скачать файл сохранения.</div><div class="row" style="margin-top:12px"><button class="btn red" id="yes">Удалить</button><button class="btn" onclick="SZUI.closeModal()">Отмена</button></div>`);$('#yes').onclick=()=>{S.deleteStudent(s.id);UI.closeModal();R()}});
 $$('[data-boss]').forEach(b=>b.onclick=()=>{const s=S.loadStudent(b.dataset.boss);for(const g in s.boss)s.boss[g].lastLoss=null;S.saveStudent(s);UI.toast('Можно снова сразиться с боссом')});
 $$('[data-code]').forEach(b=>b.onclick=async()=>{const s=S.loadStudent(b.dataset.code);const c=await S.makeCode(s);$('#codein').value=c;UI.toast('Код переноса готов: скопируйте его');});
 $('#codecopy').onclick=async()=>{const v=$('#codein').value;if(!v){UI.toast('Сначала нажмите «Код переноса» у ученика');return}try{await navigator.clipboard.writeText(v);UI.toast('Скопировано')}catch(e){$('#codein').select();UI.toast('Выделено: нажмите Ctrl+C')}};
 $('#codego').onclick=()=>UI.importCode($('#codein').value,R);
 $('#expf').onclick=()=>{dl(`shkola-znaniy-${S.today()}.json`,JSON.stringify(S.exportAll(),null,1));UI.toast('Файл сохранён')};
 $('#impf').onchange=e=>UI.importFile(e.target.files[0],R);
 $$('[data-wsoff]').forEach(c=>c.onchange=()=>{const id=c.dataset.wsoff.split('|')[1];if(window.SZW&&SZW.setParentOff)SZW.setParentOff(id,c.checked);UI.toast(c.checked?'Игра выключена':'Игра снова доступна')});
 $('#free').onchange=e=>{const a=S.app();a.settings.freeOrder=e.target.checked;S.saveApp(a)};
 $('#snd').onchange=e=>{const a=S.app();a.settings.sound=e.target.checked;S.saveApp(a)};
 const ptg=$('#ptg');if(ptg){const saveTg=()=>{const a=S.app();a.settings=a.settings||{};let u=String(ptg.value||'').replace(/^@/,'').trim();if(u&&!/^[A-Za-z0-9_]{5,32}$/.test(u)){UI.toast('Username Telegram: латиница, цифры и подчёркивание, от 5 до 32 знаков');return}a.settings.parentTelegram=u;S.saveApp(a);ptg.value=u};ptg.addEventListener('change',saveTg);ptg.addEventListener('blur',saveTg)}

 $('#chpin').onclick=()=>{const a=S.app();a.parentPinHash=null;S.saveApp(a);open=false;pin='';pin1=null;R()};
}
})();

/* r21: в полях цены желания с клавиатуры и вставкой принимаются только цифры (fill в тестах не затрагивается) */
(function(){
 const SEL='#pwprice,#wprice,[data-price],[data-req-price]';
 const hit=t=>t&&t.matches&&t.matches(SEL);
 document.addEventListener('keydown',e=>{if(!hit(e.target))return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(['e','E','+','-','.',','].includes(e.key))e.preventDefault()});
 document.addEventListener('paste',e=>{if(!hit(e.target))return;const txt=((e.clipboardData||window.clipboardData)&&((e.clipboardData||window.clipboardData).getData('text')))||'';if(/[eE+\-.,]/.test(txt)){e.preventDefault();const clean=txt.replace(/[^0-9]/g,'');if(clean){try{document.execCommand('insertText',false,clean)}catch(x){}}}});
})();
