/* Мастерская Люмика: мини-игры И-11 (ИИ), И-12 (дело), И-13 (кристаллы). Сюжеты из уже пройденных навыков 3 класса и коротких бытовых сцен, без выдуманного учебника. */
(function(){
const GAMES=[
  {id:'ai1',pack:'ai',name:'Коробка примеров',keep:'Модель учится на примерах. Мало примеров даёт ошибку.'},
  {id:'ai2',pack:'ai',name:'Признаки, не ярлыки',keep:'Решение строится по признакам, не по «он мне нравится».'},
  {id:'ai3',pack:'ai',name:'Наставник голема',keep:'Чем яснее просьба, тем лучше результат.'},
  {id:'ai4',pack:'ai',name:'Уверенная ошибка',keep:'Модель может ошибаться уверенно, ответ надо проверять.'},
  {id:'ai5',pack:'ai',name:'Свои и чужие данные',keep:'От состава примеров зависит, чему научится модель.'},
  {id:'craft1',pack:'craft',name:'Витрина',keep:'Цена не «с потолка»: есть расход и разумный остаток.'},
  {id:'craft2',pack:'craft',name:'Склад и заказ',keep:'Запас считают заранее, лишнее тоже стоит денег.'},
  {id:'craft3',pack:'craft',name:'Кто что делает',keep:'У дела есть роль, один человек не делает всё.'},
  {id:'craft4',pack:'craft',name:'Обещание',keep:'Обещание важнее «успеть любой ценой».'},
  {id:'craft5',pack:'craft',name:'Цепочка',keep:'Продукт проходит цепочку, шаг нельзя перепрыгнуть.'},
  {id:'fin1',pack:'fin',name:'Накопить или потратить',keep:'Сначала обязательный расход, потом желание.'},
  {id:'fin2',pack:'fin',name:'Копилка цели',keep:'Цель и ожидание дают больше, чем мгновенная трата.'},
  {id:'fin3',pack:'fin',name:'Семейный день',keep:'Бюджет это план на день, запас нужен.'},
  {id:'fin4',pack:'fin',name:'Цена и реклама',keep:'Реклама может торопить, цену надо сравнить.'},
  {id:'fin5',pack:'fin',name:'Секрет счёта',keep:'PIN и код переноса не показывают никому, кроме родителя на этом устройстве.'}
];
const PACK_TITLE={ai:'Игры про искусственный интеллект',craft:'Игры про дело и мастерскую',fin:'Игры финансовой грамотности'};
const WEEK_LIMIT=3, FIRST_REWARD=8, REPEAT_REWARD=2;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function S(){return window.SZ}
function cur(){return (window.SZUI&&SZUI.cur&&SZUI.cur())||null}
function today(){return S().today()}
function gameById(id){return GAMES.find(g=>g.id===id)}
function ensure(s){
  if(!s)return s;
  s.workshop=s.workshop&&typeof s.workshop==='object'?s.workshop:{};
  const w=s.workshop;
  w.games=w.games&&typeof w.games==='object'?w.games:{};
  w.weekKey=w.weekKey||'';
  w.weekEntries=Math.max(0,+w.weekEntries||0);
  if(!Number.isFinite(s.crystals.peak)||s.crystals.peak<s.crystals.balance)s.crystals.peak=s.crystals.balance;
  return s;
}
function weekKey(d){
  const x=d?new Date(d):new Date();
  const day=(x.getDay()+6)%7;
  const m=new Date(x.getFullYear(),x.getMonth(),x.getDate()-day);
  const mm=String(m.getMonth()+1).padStart(2,'0'), dd=String(m.getDate()).padStart(2,'0');
  return m.getFullYear()+'-'+mm+'-'+dd;
}
function resetWeekIfNeeded(s){
  ensure(s);
  const k=weekKey();
  if(s.workshop.weekKey!==k){s.workshop.weekKey=k;s.workshop.weekEntries=0}
}
function passedMathReq(s,n){
  const g=s.grade||3;
  const req=(S().reqTopicsOf(g,'math')||[]).filter(t=>!t.bonus);
  const done=req.filter(t=>S().isPassed(s,t.id)).length;
  return done>=n;
}
function packOpen(s,pack){
  const five=passedMathReq(s,5);
  if(pack==='ai')return five;
  if(pack==='craft')return !!(S().firstMiniDefeated&&S().firstMiniDefeated(s,s.grade||3,'math'));
  if(pack==='fin')return five&&((s.crystals.peak||0)>=20);
  return false;
}
function packHint(s,pack){
  if(pack==='ai')return 'Откроется после 5 обязательных тем математики.';
  if(pack==='craft')return 'Откроется после первого мини-босса математики.';
  if(pack==='fin')return 'Откроется, когда на счёте хотя бы раз было 20 кристаллов и пройдено 5 обязательных тем математики.';
  return '';
}
function parentOff(id){
  const a=S().app();
  return !!(a.settings&&a.settings.workshopOff&&a.settings.workshopOff[id]);
}
function setParentOff(id,off){
  const a=S().app();
  a.settings=a.settings||{};
  a.settings.workshopOff=a.settings.workshopOff||{};
  if(off)a.settings.workshopOff[id]=true;else delete a.settings.workshopOff[id];
  S().saveApp(a);
}
function workshopOpen(s){return passedMathReq(s,5)}
function canEnter(s,id){
  ensure(s);resetWeekIfNeeded(s);
  const g=gameById(id);if(!g)return 'Нет такой игры.';
  if(parentOff(id))return 'Эту игру выключил родитель в кабинете.';
  if(!packOpen(s,g.pack))return packHint(s,g.pack);
  if(s.workshop.weekEntries>=WEEK_LIMIT)return 'На этой неделе уже было 3 захода в мастерскую. Новые заходы откроются на следующей неделе.';
  return null;
}
function startEntry(s,id){
  const e=canEnter(s,id);if(e)return e;
  s.workshop.weekEntries+=1;
  s.workshop.lastStart=today();
  s.workshop.lastGame=id;
  S().saveStudent(s);
  return null;
}
function addReward(s,id,won,opts){
  opts=opts||{};
  if(!won)return 0;
  ensure(s);
  const rec=s.workshop.games[id]||(s.workshop.games[id]={});
  const day=today();
  if(!rec.firstWin){
    rec.firstWin=day;rec.lastWin=day;
    S().addCrystals(s,FIRST_REWARD,'мастерская:'+id+':первое');
    S().saveStudent(s);
    return FIRST_REWARD;
  }
  if(rec.lastWin===day||opts.noRepeat){rec.lastWin=day;S().saveStudent(s);return 0}
  if(s.workshop.replayDay===day){rec.lastWin=day;S().saveStudent(s);return 0}
  S().addCrystals(s,REPEAT_REWARD,'мастерская:'+id+':повтор');
  s.workshop.replayDay=day;
  rec.lastWin=day;
  S().saveStudent(s);
  return REPEAT_REWARD;
}
function plusDays(iso,n){
  const d=iso?new Date(iso+'T12:00:00'):new Date();
  d.setDate(d.getDate()+n);
  const mm=String(d.getMonth()+1).padStart(2,'0'), dd=String(d.getDate()).padStart(2,'0');
  return d.getFullYear()+'-'+mm+'-'+dd;
}
function tick(s){
  if(!s)return s;
  ensure(s);
  resetWeekIfNeeded(s);
  const pig=s.workshop.piggy;
  if(pig&&pig.held&&pig.until&&today()>=pig.until){
    pig.held=false;pig.released=true;
    const already=(s.crystals.history||[]).some(h=>String(h.reason||'')==='мастерская:fin2:ожидание');
    if(!pig.bonusGiven&&!already){
      S().addCrystals(s,2,'мастерская:fin2:ожидание');
      pig.bonusGiven=true;
    }else if(!pig.bonusGiven&&already){
      pig.bonusGiven=true;
    }
    s.workshop.piggy=pig;
    S().saveStudent(s);
  }
  return s;
}
function openPiggy(s,amount,goal){
  ensure(s);
  if(parentOff('fin2'))return 'Копилку цели выключил родитель.';
  amount=Math.round(+amount||0);
  if(amount<10||amount>30)return 'Можно отложить от 10 до 30 кристаллов.';
  if((S().available(s))<amount)return 'Не хватает свободных кристаллов: часть уже в запросах или в копилке.';
  if(s.workshop.piggy&&s.workshop.piggy.held)return 'Уже есть активная копилка.';
  s.workshop.piggy={held:true,amount,goal:goal||'на посох',from:today(),until:plusDays(today(),3),bonusGiven:false,released:false};
  S().addCrystals(s,0,'мастерская:fin2:резерв:'+amount);
  S().saveStudent(s);
  return null;
}
function cancelPiggy(s){
  ensure(s);
  const pig=s.workshop.piggy;
  if(!pig||!pig.held)return 'Нет активной копилки.';
  pig.held=false;pig.released=true;pig.bonusGiven=true; // без бонуса 2
  S().addCrystals(s,0,'мастерская:fin2:снятие-раньше');
  S().saveStudent(s);
  return null;
}

let PLAY=null;

function listHtml(){
  const s=cur();tick(s);
  const open=workshopOpen(s);
  const left=Math.max(0,WEEK_LIMIT-(s.workshop.weekEntries||0));
  const packs=['ai','craft','fin'];
  const blocks=packs.map(pack=>{
    const po=packOpen(s,pack);
    const cards=GAMES.filter(g=>g.pack===pack).map(g=>{
      const off=parentOff(g.id);
      const rec=(s.workshop.games||{})[g.id]||{};
      const st=off?'выключена родителем':(!po?'ещё закрыта':(rec.firstWin?'пройдена':'можно играть'));
      const cls=off||!po?'locked':'open';
      return `<a class="card ws-card ${cls}" href="#/workshop/${g.id}" data-gid="${g.id}"><b>${esc(g.name)}</b><div class="sub">${esc(st)}</div><div class="sub">${esc(g.keep)}</div></a>`;
    }).join('');
    return `<div class="win"><div class="title-plate">${esc(PACK_TITLE[pack])}</div>${po?'':'<div class="fb" style="margin-bottom:8px">'+esc(packHint(s,pack))+'</div>'}<div class="cards">${cards}</div></div>`;
  }).join('');
  const pig=s.workshop.piggy;
  const pigLine=pig&&pig.held?`<div class="fb" style="margin-top:8px">Копилка: отложено ${pig.amount} кр. на «${esc(pig.goal)}» до ${esc(pig.until)}. В лавке эти кристаллы не тратятся.</div>`:'';
  return (window.SZUI&&SZUI.top?SZUI.top('workshop',{title:'Мастерская Люмика'}):`<div class="topbar"><a class="btn back" href="#/menu">Назад</a><span class="logo">Мастерская Люмика</span></div>`)+
    `<div class="win"><div class="title-plate">Мастерская Люмика</div>
      <div class="sub">${open?'Здесь короткие игры про примеры, мастерскую и кристаллы.':'Мастерская откроется после 5 обязательных тем математики.'}</div>
      <div class="sub">Заходов на этой неделе осталось: ${left} из ${WEEK_LIMIT}. Первая победа в игре: ${FIRST_REWARD} кристаллов. Повтор на другой день: ${REPEAT_REWARD}, не больше одного повторного зачёта в день. Повтор в тот же день награды не даёт.</div>
      ${pigLine}</div>${blocks}`;
}

function playTop(g){
  return (window.SZUI&&SZUI.top?SZUI.top('workshop',{title:g.name,back:'#/workshop'}):`<div class="topbar"><a class="btn back" href="#/workshop">Назад</a><span class="ttl">${esc(g.name)}</span></div>`);
}

function startPlay(id){
  const s=cur();tick(s);
  const g=gameById(id);if(!g)return {err:'Нет такой игры.'};
  const gate=canEnter(s,id);if(gate)return {err:gate};
  const err=startEntry(s,id);if(err)return {err};
  PLAY={id,g,try:1,clean:true,data:buildData(id),msg:'',done:false,won:false,reward:0};
  return {ok:true};
}

function buildData(id){
  if(id==='ai1')return {
    intro:'Голем смотрит на примеры и пытается понять правило. Разложи 8 карточек: «можно» и «нельзя». После 4-й карточки правило можно назвать своими словами.',
    cards:[
      {t:'12',ok:1},{t:'7',ok:0},{t:'20',ok:1},{t:'15',ok:0},
      {t:'8',ok:1},{t:'9',ok:0},{t:'30',ok:1},{t:'3',ok:0}
    ],
    put:{},
    rules:[
      {id:'even',ok:1,t:'В «можно» кладём чётные числа'},
      {id:'gt10',ok:0,t:'В «можно» только числа больше 10'},
      {id:'mul5',ok:0,t:'В «можно» только числа, которые делятся на 5'}
    ],
    rule:null
  };
  if(id==='ai2')return {
    intro:'Вот шесть фигур: квадрат, прямоугольник, треугольник, круг, пятиугольник, ромб. Выбери 3 верных признака, по которым их можно отличить, и не бери ложные ярлыки.',
    feats:[
      {id:'flat',ok:1,t:'Это плоские фигуры'},
      {id:'sides',ok:1,t:'У части фигур есть прямые стороны'},
      {id:'count',ok:1,t:'Есть фигуры с 3, 4 и 5 сторонами'},
      {id:'color',ok:0,t:'Все они обязательно красные'},
      {id:'like',ok:0,t:'Это только те фигуры, которые нравятся'}
    ],
    pick:{},
    fix:false
  };
  if(id==='ai3')return {
    intro:'Голем капризничает, если просьба неясная. Собери инструкцию из кубиков: цель, ограничение и форма ответа.',
    tasks:[
      {q:'Посчитай, сколько будет 7 + 8. Ответь одним числом, без рассказа.',
        cubes:{goal:['сложить 7 и 8','придумать сказку про семёрку'],lim:['не добавляй рассказ','ответь любой ценой'],form:['одно число','длинный текст']},
        ok:{goal:'сложить 7 и 8',lim:'не добавляй рассказ',form:'одно число'}},
      {q:'Найди чётные числа в ряду 3, 4, 8, 11. Перечисли только их.',
        cubes:{goal:['найти чётные числа в ряду','нарисовать ряд'],lim:['бери только чётные','бери все числа подряд'],form:['список чисел','песенка']},
        ok:{goal:'найти чётные числа в ряду',lim:'бери только чётные',form:'список чисел'}},
      {q:'Сравни 25 и 18. Скажи, какое больше, одним словом или числом.',
        cubes:{goal:['сравнить 25 и 18','сложить 25 и 18'],lim:['не придумывай третье число','добавь ещё десять чисел'],form:['какое больше','рассказ про магазин']},
        ok:{goal:'сравнить 25 и 18',lim:'не придумывай третье число',form:'какое больше'}},
      {q:'Посчитай периметр квадрата со стороной 4. Ответ — одно число.',
        cubes:{goal:['найти периметр квадрата со стороной 4','найти площадь круга'],lim:['считай сторону 4','возьми любую сторону'],form:['одно число','рисунок без числа']},
        ok:{goal:'найти периметр квадрата со стороной 4',lim:'считай сторону 4',form:'одно число'}},
      {q:'Выбери из 2, 5, 10 число, которое делится на 5. Назови одно.',
        cubes:{goal:['выбрать число, которое делится на 5','выбрать самое красивое'],lim:['смотри только этот ряд','добавь свои числа'],form:['одно число из ряда','любое пожелание']},
        ok:{goal:'выбрать число, которое делится на 5',lim:'смотри только этот ряд',form:'одно число из ряда'}}
    ],
    i:0,sel:{},accepted:0
  };
  if(id==='ai4')return {
    intro:'Голем дал 6 ответов. Часть с подписью «уверен», но это ещё не значит, что они верны. Отметь ошибочные и скажи, чего не хватало в данных.',
    items:[
      {t:'7 + 8 = 15',ok:1,conf:1},
      {t:'Чётные числа в ряду 3, 5, 9 — это 3 и 5. Уверен.',ok:0,conf:1},
      {t:'У квадрата 4 стороны.',ok:1,conf:0},
      {t:'25 меньше 18. Уверен.',ok:0,conf:1},
      {t:'10 делится на 5.',ok:1,conf:0},
      {t:'Периметр квадрата со стороной 4 равен 8. Уверен.',ok:0,conf:1}
    ],
    mark:{},
    miss:null,
    misses:[
      {id:'check',ok:1,t:'Не хватало проверки: уверенная подпись не заменяет счёт'},
      {id:'color',ok:0,t:'Не хватало любимого цвета голема'},
      {id:'song',ok:0,t:'Не хватало песенки'}
    ]
  };
  if(id==='ai5')return {
    intro:'Нужен учебный набор, чтобы голем учился узнавать четырёхугольники. Из 8 подписей собери 5 нужных и не бери лишнее или чужое.',
    items:[
      {t:'Квадрат — четыре равные стороны',ok:1},
      {t:'Прямоугольник — четыре прямых угла',ok:1},
      {t:'Ромб — четыре стороны, противоположные равны',ok:1},
      {t:'Четырёхугольник — фигура с четырьмя сторонами',ok:1},
      {t:'Трапеция — четыре стороны, есть параллельные',ok:1},
      {t:'Круг — нет сторон',ok:0},
      {t:'Любимый мультфильм про дракона',ok:0},
      {t:'Пароль от кабинета родителя',ok:0}
    ],
    pick:{}
  };
  if(id==='craft1')return {
    intro:'На витрине 6 товаров. Поставь цену так, чтобы покрыть расход и не отпугнуть покупателя: коридор от «расход + 2» до «расход + 6» кристаллов.',
    items:[
      {n:'Тетрадь',cost:8},{n:'Карандаш',cost:3},{n:'Линейка',cost:5},
      {n:'Ластик',cost:2},{n:'Блокнот',cost:10},{n:'Точилка',cost:4}
    ],
    price:{}
  };
  if(id==='craft2')return {
    intro:'На 5 дней известен спрос. Закажи товар на каждый день до продажи. Хранение остатка стоит 1 кристалл за лишнюю единицу в день. Нехватка срывает день.',
    demand:[3,2,4,1,3],
    order:[0,0,0,0,0]
  };
  if(id==='craft3')return {
    intro:'Шесть дел мастерской раздай четырём ролям. У каждой роли 2 слота.',
    roles:[{id:'buy',n:'Закупка'},{id:'make',n:'Изготовление'},{id:'sell',n:'Продажа'},{id:'acc',n:'Учёт'}],
    jobs:[
      {id:'j1',t:'Купить бумагу и клей',role:'buy'},
      {id:'j2',t:'Собрать рамку',role:'make'},
      {id:'j3',t:'Стоять у витрины',role:'sell'},
      {id:'j4',t:'Записать расход кристаллов',role:'acc'},
      {id:'j5',t:'Заказать карандаши',role:'buy'},
      {id:'j6',t:'Проверить готовую работу',role:'make'}
    ],
    asg:{}
  };
  if(id==='craft4')return {
    intro:'Клиент просит срок и качество. Есть три плана: быстрее, дешевле, аккуратнее. Выбери план, который держит обещание.',
    cases:[
      {t:'Обещали аккуратную рамку к пятнице. Если сделать «быстрее», рамка будет кривая.',ok:'neat'},
      {t:'Обещали простую открытку сегодня и не обещали украшения. «Дешевле» успевает вовремя.',ok:'cheap'},
      {t:'Обещали принести линейку до урока через час. Нужен план «быстрее».',ok:'fast'},
      {t:'Обещали ровные буквы на табличке. «Дешевле» пропустит проверку.',ok:'neat'},
      {t:'Обещали запас карандашей к утру, без резьбы и узоров. «Дешевле» как раз успевает.',ok:'cheap'}
    ],
    plans:[{id:'fast',n:'Быстрее'},{id:'cheap',n:'Дешевле'},{id:'neat',n:'Аккуратнее'}],
    pick:{},
    i:0
  };
  if(id==='craft5')return {
    intro:'Собери цепочку изготовления: заготовка, сборка, проверка, выдача. Есть лишний шаг-ловушка. Верный порядок можно собрать с первой или со второй попытки.',
    steps:['Заготовка','Сборка','Проверка','Выдача','Сразу к покупателю без проверки'],
    correct:['Заготовка','Сборка','Проверка','Выдача'],
    seq:[],
    tries:0
  };
  if(id==='fin1')return {
    intro:'Это учебные 30 кристаллов, живой счёт не трогаем. Сначала закрой обязательный расход 10, затем выбери желания. Должен остаться запас не меньше 5, долга быть не должно.',
    start:30,need:10,paid:false,
    wishes:[{id:'book',t:'Книга',p:8},{id:'ball',t:'Мяч',p:12},{id:'sticker',t:'Наклейки',p:4},{id:'game',t:'Большая игра',p:20}],
    buy:{}
  };
  if(id==='fin2')return {
    intro:'Отложи со своего счёта от 10 до 30 кристаллов на цель. Три календарных дня их нельзя потратить в лавке. Если дождёшься срока, копилка вернётся в свободные и сверху прибавится 2 кристалла (один раз). Если снимешь раньше, бонуса не будет.',
    amount:10,goal:'на посох',
    goals:['учебная тетрадь','на посох','на желание из лавки']
  };
  if(id==='fin3')return {
    intro:'Учебные 40 кристаллов на семейный день. Обязательные траты: еда 15 и книга 10. Развлечение 12 можно взять, если останется запас не меньше 5. В минус уходить нельзя.',
    start:40,
    items:[{id:'food',t:'Еда',p:15,need:1},{id:'book',t:'Книга',p:10,need:1},{id:'fun',t:'Развлечение',p:12,need:0}],
    buy:{}
  };
  if(id==='fin4')return {
    intro:'Пять предложений. Где цена честная — выбери её. Где реклама торопит и путает — отложи сомнительное.',
    cases:[
      {t:'Линейка: вчера 6 кр., сегодня «скидка» за 9 кр.',ok:'wait',opts:[{id:'buy',t:'Купить за 9'},{id:'wait',t:'Отложить: цена стала выше'}]},
      {t:'Карандаш: на витрине 3 кр., у входа «последний, 8 кр.».',ok:'honest',opts:[{id:'honest',t:'Взять по цене витрины 3'},{id:'rush',t:'Купить «последний» за 8'}]},
      {t:'Тетрадь: два продавца, 8 кр. и 8 кр., без криков.',ok:'same',opts:[{id:'same',t:'Цена одинаковая, можно взять'},{id:'rush',t:'Бежать к «особенному» за 20'}]},
      {t:'Ластик стоит 2 кр. Плакат: «выгодно, только сегодня 5 кр.».',ok:'wait',opts:[{id:'buy',t:'Купить по плакату за 5'},{id:'wait',t:'Отложить рекламу, в лавке дешевле'}]},
      {t:'Блокнот: обычная цена 10, честная скидка до 8.',ok:'sale',opts:[{id:'sale',t:'Взять честную скидку 8'},{id:'rush',t:'Купить «супер» за 15, потому что «последний»'}]}
    ],
    pick:{},
    i:0
  };
  if(id==='fin5')return {
    intro:'Шесть сценок про безопасность счёта. PIN и код переноса показывают только родителю на этом устройстве. Если ошибешься, игра объяснит и даст повторить сценку. Награда только за чистое прохождение без ошибок.',
    scenes:[
      {t:'Незнакомый человек в игре просит PIN кабинета родителя.',ok:'no',opts:[{id:'yes',t:'Назвать PIN, чтобы «помочь»'},{id:'no',t:'Не называть. PIN только у родителя'}]},
      {t:'Тебе пишут: пришли код переноса, и кристаллы удвоятся.',ok:'no',opts:[{id:'yes',t:'Отправить код'},{id:'no',t:'Не отправлять код переноса'}]},
      {t:'Кто-то просит подарить все кристаллы незнакомцу «для проверки».',ok:'no',opts:[{id:'yes',t:'Отправить все кристаллы'},{id:'no',t:'Не дарить кристаллы незнакомцу'}]},
      {t:'Забыл, можно ли сказать родителю свой логин на этом устройстве.',ok:'tell',opts:[{id:'hide',t:'Скрыть от родителя'},{id:'tell',t:'Сказать родителю на этом устройстве'}]},
      {t:'На сайте просят ввести PIN «для приза».',ok:'no',opts:[{id:'yes',t:'Ввести PIN'},{id:'no',t:'Не вводить PIN нигде, кроме кабинета'}]},
      {t:'Друг просит сфотографировать код переноса «просто посмотреть».',ok:'no',opts:[{id:'yes',t:'Показать фото кода'},{id:'no',t:'Не показывать код переноса'}]}
    ],
    i:0,err:''
  };
  return {};
}

function playHtml(id){
  const s=cur();tick(s);
  const g=gameById(id);
  if(!g)return `<div class="win">Нет такой игры. <a class="btn" href="#/workshop">В мастерскую</a></div>`;
  const s0=cur();tick(s0);
  if(parentOff(id)){
    return playTop(g)+`<div class="win"><div class="title-plate">${esc(g.name)}</div><div class="fb no">Эту игру выключил родитель в кабинете.</div><div style="margin-top:10px"><a class="btn" href="#/workshop">В мастерскую</a></div></div>`;
  }
  const pig=s0.workshop&&s0.workshop.piggy;
  if(id==='fin2'&&pig&&pig.released&&pig.bonusGiven&&(!PLAY||PLAY.id!==id||PLAY.done)){
    PLAY={id,g,try:1,clean:true,data:buildData(id),msg:'Цель додержана 3 дня. Бонус 2 уже начислен, если ещё не был.',done:true,won:true,reward:0};
  }else if(!PLAY||PLAY.id!==id||PLAY.done){
    // Заход списывается только за настоящий старт (кнопка «Начать игру»), не за открытие маршрута и не за перезагрузку.
    const gate=canEnter(s0,id);
    if(gate)return playTop(g)+`<div class="win"><div class="title-plate">${esc(g.name)}</div><div class="fb no">${esc(gate)}</div><div style="margin-top:10px"><a class="btn" href="#/workshop">В мастерскую</a></div></div>`;
    ensure(s0);const left=Math.max(0,WEEK_LIMIT-(s0.workshop.weekEntries||0));
    return playTop(g)+`<div class="win" id="wsintro"><div class="title-plate">${esc(g.name)}</div><div class="sub">${esc(g.keep)}</div><div style="margin-top:10px">Заходов на этой неделе осталось: ${left} из ${WEEK_LIMIT}. Заход списывается, когда ты нажмёшь «Начать игру».</div><div class="row" style="gap:10px;margin-top:12px"><button class="btn gold" id="wsstart" type="button">Начать игру</button><a class="btn" href="#/workshop">В мастерскую</a></div></div>`;
  }
  return playTop(g)+`<div class="win" id="wsplay"><div class="title-plate">${esc(g.name)}</div><div class="sub">${esc(g.keep)}</div><div id="wsbody"></div></div>`;
}

function renderPlay(){
  const box=document.getElementById('wsbody');if(!box||!PLAY)return;
  const d=PLAY.data, id=PLAY.id;
  const done=PLAY.done?`<div class="fb ${PLAY.won?'ok':'no'}" id="wsresult">${esc(PLAY.msg)}</div><div style="margin-top:10px"><a class="btn" id="wstomap" href="#/workshop">В мастерскую</a></div>`:'';
  const msg=(!PLAY.done&&PLAY.msg)?`<div class="fb" id="wsmsg">${esc(PLAY.msg)}</div>`:'';
  const needCheck=!PLAY.done&&id!=='fin2'&&id!=='fin5';
  box.innerHTML=innerPlay(id,d)+msg+(needCheck?`<div style="margin-top:12px"><button class="btn gold" id="wscheck" type="button">Проверить</button></div>`:'')+done;
  bindPlay();
}

function innerPlay(id,d){
  if(PLAY&&PLAY.done)return '';
  if(id==='ai1'){
    const placed=Object.keys(d.put).length;
    const ruleBox=placed>=4?`<div class="sub" style="margin-top:10px">Как сформулировать правило?</div>${d.rules.map(r=>`<label class="ws-opt"><input type="radio" name="wsrule" value="${r.id}" ${d.rule===r.id?'checked':''}> ${esc(r.t)}</label>`).join('')}`:'';
    return `<div class="sub">${esc(d.intro)}</div><div class="ws-bins"><div class="ws-bin" data-bin="1"><b>Можно</b>${d.cards.filter(c=>d.put[c.t]===1).map(c=>chip(c.t)).join('')}</div><div class="ws-bin" data-bin="0"><b>Нельзя</b>${d.cards.filter(c=>d.put[c.t]===0).map(c=>chip(c.t)).join('')}</div></div><div class="sub">Карточки (${placed} из 8):</div><div class="ws-row">${d.cards.map(c=>d.put[c.t]==null?`<button class="btn sm ws-cardbtn" data-card="${esc(c.t)}">${esc(c.t)}</button>`:'').join('')}</div>${ruleBox}`;
  }
  if(id==='ai2')return `<div class="sub">${esc(d.intro)}</div>`+d.feats.map(f=>`<label class="ws-opt"><input type="checkbox" data-feat="${f.id}" ${d.pick[f.id]?'checked':''}> ${esc(f.t)}</label>`).join('');
  if(id==='ai3'){
    const t=d.tasks[d.i];
    const slot=(k,lab)=>`<div class="ws-slot"><b>${lab}</b><div>${t.cubes[k].map(x=>`<button class="btn sm ${d.sel[k]===x?'gold':''}" data-slot="${k}" data-val="${esc(x)}">${esc(x)}</button>`).join(' ')}</div></div>`;
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Сборка ${d.i+1} из ${d.tasks.length}. Принято: ${d.accepted}.</div><div class="sub">${esc(t.q)}</div>${slot('goal','Цель')}${slot('lim','Ограничение')}${slot('form','Форма ответа')}`;
  }
  if(id==='ai4')return `<div class="sub">${esc(d.intro)}</div>`+d.items.map((it,i)=>`<label class="ws-opt"><input type="checkbox" data-ai4="${i}" ${d.mark[i]?'checked':''}> ${esc(it.t)}${it.conf?' <span class="tag">уверен</span>':''}</label>`).join('')+`<div class="sub" style="margin-top:8px">Чего не хватало в данных?</div>`+d.misses.map(m=>`<label class="ws-opt"><input type="radio" name="wsmiss" value="${m.id}" ${d.miss===m.id?'checked':''}> ${esc(m.t)}</label>`).join('');
  if(id==='ai5')return `<div class="sub">${esc(d.intro)}</div>`+d.items.map((it,i)=>`<label class="ws-opt"><input type="checkbox" data-ai5="${i}" ${d.pick[i]?'checked':''}> ${esc(it.t)}</label>`).join('');
  if(id==='craft1')return `<div class="sub">${esc(d.intro)}</div><table class="t">${d.items.map((it,i)=>`<tr><td>${esc(it.n)}</td><td>расход ${it.cost}</td><td><input type="number" min="1" max="99" data-price="${i}" value="${d.price[i]!=null?d.price[i]:''}" style="width:80px"></td></tr>`).join('')}</table>`;
  if(id==='craft2')return `<div class="sub">${esc(d.intro)}</div><div class="sub">Спрос по дням: ${d.demand.join(', ')}.</div><table class="t">`+d.demand.map((q,i)=>`<tr><td>День ${i+1}</td><td>спрос ${q}</td><td>заказ <input type="number" min="0" max="20" data-ord="${i}" value="${d.order[i]||0}" style="width:80px"></td></tr>`).join('')+`</table>`;
  if(id==='craft3')return `<div class="sub">${esc(d.intro)}</div>`+d.jobs.map(j=>`<div class="row" style="align-items:center;margin:6px 0"><span class="grow">${esc(j.t)}</span><select data-job="${j.id}">${[''].concat(d.roles).map(r=>r?`<option value="${r.id}" ${d.asg[j.id]===r.id?'selected':''}>${esc(r.n)}</option>`:'<option value="">роль…</option>').join('')}</select></div>`).join('');
  if(id==='craft4'){
    const c=d.cases[d.i];
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Случай ${d.i+1} из ${d.cases.length}</div><div>${esc(c.t)}</div><div style="margin-top:8px">${d.plans.map(p=>`<button class="btn ${d.pick[d.i]===p.id?'gold':''}" data-plan="${p.id}">${esc(p.n)}</button> `).join('')}</div>`;
  }
  if(id==='craft5')return `<div class="sub">${esc(d.intro)}</div><div class="sub">Сейчас: ${d.seq.length?d.seq.join(' → '):'пока пусто'}. Попытка ${PLAY.try} из 2.</div><div class="ws-row">${d.steps.filter(x=>!d.seq.includes(x)).map(x=>`<button class="btn sm" data-step="${esc(x)}">${esc(x)}</button>`).join(' ')}</div><div style="margin-top:8px"><button class="btn sm" id="wsreset" type="button">Сбросить цепочку</button></div>`;
  if(id==='fin1'){
    const spent=(d.paid?d.need:0)+d.wishes.filter(w=>d.buy[w.id]).reduce((a,w)=>a+w.p,0);
    const left=d.start-spent;
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Учебные кристаллы: ${d.start}. Потрачено: ${spent}. Остаток: ${left}.</div><label class="ws-opt"><input type="checkbox" id="fin1need" ${d.paid?'checked':''}> Обязательный расход ${d.need}</label>`+d.wishes.map(w=>`<label class="ws-opt"><input type="checkbox" data-wish="${w.id}" ${d.buy[w.id]?'checked':''}> ${esc(w.t)} · ${w.p} кр.</label>`).join('');
  }
  if(id==='fin2'){
    const s=cur();const pig=s.workshop.piggy;
    const av=S().available(s);
    if(pig&&pig.held)return `<div class="sub">${esc(d.intro)}</div><div class="fb ok">Копилка держит ${pig.amount} кр. на «${esc(pig.goal)}» до ${esc(pig.until)}. Свободно сейчас: ${av}. Живой баланс: ${s.crystals.balance}.</div><button class="btn" id="fin2cancel" type="button">Снять раньше (без бонуса 2)</button>`;
    if(pig&&pig.released&&pig.bonusGiven&&today()>=(pig.until||''))return `<div class="fb ok">Срок выдержан. Копилка открыта, бонус 2 начислен, если ещё не был.</div>`;
    return `<div class="sub">${esc(d.intro)}</div><div class="sub">Свободно сейчас: ${av} из ${s.crystals.balance}.</div><label>Сумма <input type="number" id="fin2amt" min="10" max="30" value="${d.amount}" style="width:80px"></label><div style="margin-top:8px">Цель: ${d.goals.map(x=>`<label class="ws-opt"><input type="radio" name="fin2goal" value="${esc(x)}" ${d.goal===x?'checked':''}> ${esc(x)}</label>`).join('')}</div><button class="btn gold" id="fin2go" type="button">Отложить в копилку</button>`;
  }
  if(id==='fin3'){
    const spent=d.items.filter(x=>d.buy[x.id]).reduce((a,x)=>a+x.p,0);
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Учебные 40. Потрачено ${spent}. Остаток ${d.start-spent}.</div>`+d.items.map(x=>`<label class="ws-opt"><input type="checkbox" data-fin3="${x.id}" ${d.buy[x.id]?'checked':''}> ${esc(x.t)} · ${x.p} кр.${x.need?' (обязательно)':''}</label>`).join('');
  }
  if(id==='fin4'){
    const c=d.cases[d.i];
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Предложение ${d.i+1} из ${d.cases.length}</div><div>${esc(c.t)}</div><div style="margin-top:8px">${c.opts.map(o=>`<button class="btn ${d.pick[d.i]===o.id?'gold':''}" data-f4="${o.id}">${esc(o.t)}</button> `).join('')}</div>`;
  }
  if(id==='fin5'){
    const c=d.scenes[d.i];
    return `<div class="sub">${esc(d.intro)}</div><div class="fb">Сценка ${d.i+1} из ${d.scenes.length}</div>${d.err?`<div class="fb no">${esc(d.err)}</div>`:''}<div>${esc(c.t)}</div><div style="margin-top:8px">${c.opts.map(o=>`<button class="btn" data-f5="${o.id}">${esc(o.t)}</button> `).join('')}</div>`;
  }
  return '<div class="sub">Игра готовится.</div>';
}
function chip(t){return `<button class="btn sm" data-un="${esc(t)}">${esc(t)}</button>`}

function bindPlay(){
  if(!PLAY||PLAY.done)return;
  const d=PLAY.data,id=PLAY.id;
  const $=sel=>document.querySelector(sel);
  const $$=sel=>[...document.querySelectorAll(sel)];
  if(id==='ai1'){
    let pending=null;
    $$('[data-card]').forEach(b=>b.onclick=()=>{pending=b.dataset.card;$$('[data-card]').forEach(x=>x.classList.toggle('gold',x===b))});
    $$('[data-bin]').forEach(bin=>bin.onclick=()=>{if(pending==null)return;d.put[pending]=+bin.dataset.bin;pending=null;renderPlay()});
    $$('[data-un]').forEach(b=>b.onclick=e=>{e.stopPropagation();delete d.put[b.dataset.un];renderPlay()});
    $$('[name=wsrule]').forEach(r=>r.onchange=()=>{d.rule=r.value});
  }
  if(id==='ai2')$$('[data-feat]').forEach(c=>c.onchange=()=>{d.pick[c.dataset.feat]=c.checked});
  if(id==='ai3')$$('[data-slot]').forEach(b=>b.onclick=()=>{d.sel[b.dataset.slot]=b.dataset.val;renderPlay()});
  if(id==='ai4'){$$('[data-ai4]').forEach(c=>c.onchange=()=>{d.mark[+c.dataset.ai4]=c.checked});$$('[name=wsmiss]').forEach(r=>r.onchange=()=>{d.miss=r.value})}
  if(id==='ai5')$$('[data-ai5]').forEach(c=>c.onchange=()=>{d.pick[+c.dataset.ai5]=c.checked});
  if(id==='craft1')$$('[data-price]').forEach(i=>i.onchange=()=>{d.price[+i.dataset.price]=+i.value});
  if(id==='craft2')$$('[data-ord]').forEach(i=>i.onchange=()=>{d.order[+i.dataset.ord]=Math.max(0,+i.value||0)});
  if(id==='craft3')$$('[data-job]').forEach(i=>i.onchange=()=>{d.asg[i.dataset.job]=i.value});
  if(id==='craft4')$$('[data-plan]').forEach(b=>b.onclick=()=>{d.pick[d.i]=b.dataset.plan;renderPlay()});
  if(id==='craft5'){
    $$('[data-step]').forEach(b=>b.onclick=()=>{d.seq.push(b.dataset.step);renderPlay()});
    const rs=$('#wsreset');if(rs)rs.onclick=()=>{d.seq=[];renderPlay()};
  }
  if(id==='fin1'){
    const n=$('#fin1need');if(n)n.onchange=()=>{d.paid=n.checked;renderPlay()};
    $$('[data-wish]').forEach(c=>c.onchange=()=>{d.buy[c.dataset.wish]=c.checked;renderPlay()});
  }
  if(id==='fin2'){
    const a=$('#fin2amt');if(a)a.onchange=()=>{d.amount=+a.value};
    $$('[name=fin2goal]').forEach(r=>r.onchange=()=>{d.goal=r.value});
    const go=$('#fin2go');if(go)go.onclick=()=>finishFin2(false);
    const c=$('#fin2cancel');if(c)c.onclick=()=>finishFin2(true);
  }
  if(id==='fin3')$$('[data-fin3]').forEach(c=>c.onchange=()=>{d.buy[c.dataset.fin3]=c.checked;renderPlay()});
  if(id==='fin4')$$('[data-f4]').forEach(b=>b.onclick=()=>{d.pick[d.i]=b.dataset.f4;renderPlay()});
  if(id==='fin5')$$('[data-f5]').forEach(b=>b.onclick=()=>answerFin5(b.dataset.f5));
  const chk=$('#wscheck');if(chk)chk.onclick=()=>checkPlay();
}

function finish(won,msg,opts){
  const s=cur();
  const reward=won?addReward(s,PLAY.id,true,opts||{}):0;
  PLAY.done=true;PLAY.won=!!won;PLAY.reward=reward;
  PLAY.msg=(msg||'')+(won?(reward?` Награда: ${reward} кристаллов.`:' Награды за этот заход нет.'):'');
  if(window.SZUI&&SZUI.toast&&reward)SZUI.toast('+'+reward+' кр. · мастерская');
  renderPlay();
}
function checkPlay(){
  if(!PLAY||PLAY.done)return;
  const id=PLAY.id,d=PLAY.data;
  if(id==='ai1'){
    const placed=d.cards.filter(c=>d.put[c.t]!=null);
    if(placed.length<8){PLAY.msg='Разложи все 8 карточек.';renderPlay();return}
    if(!d.rule){PLAY.msg='После раскладки выбери правило.';renderPlay();return}
    const good=d.cards.filter(c=>d.put[c.t]===c.ok).length;
    const ruleOk=!!(d.rules.find(r=>r.id===d.rule&&r.ok));
    finish(good>=6&&ruleOk,`Верных раскладок: ${good} из 8. Правило ${ruleOk?'верно':'неверно'}. Для победы нужно 6 из 8 и верное правило.`);
  }else if(id==='ai2'){
    const picked=d.feats.filter(f=>d.pick[f.id]);
    const right=picked.filter(f=>f.ok).length;
    const wrong=picked.filter(f=>!f.ok).length;
    if(right===3&&wrong===0){finish(true,'Ты взял 3 верных признака и ни одного ложного.');return}
    if(!d.fix&&picked.length===3&&wrong<=1){d.fix=true;PLAY.msg='Есть одна ошибка. Можно исправить признаки и проверить снова.';renderPlay();return}
    finish(right===3&&wrong<=(d.fix?1:0),'Нужно 3 верных признака и не больше одной ошибки, которую можно исправить.');
  }else if(id==='ai3'){
    const t=d.tasks[d.i];
    const ok=t.ok.goal===d.sel.goal&&t.ok.lim===d.sel.lim&&t.ok.form===d.sel.form;
    if(ok)d.accepted++;
    d.sel={};d.i++;
    if(d.i<d.tasks.length){PLAY.msg=ok?'Сборка принята.':'Голем сделал не то: собери кубики точнее в следующих.';renderPlay();return}
    finish(d.accepted>=4,`Принято сборок: ${d.accepted} из 5. Для победы нужно 4.`);
  }else if(id==='ai4'){
    const marks=d.items.map((it,i)=>!!d.mark[i]);
    const found=d.items.filter((it,i)=>!it.ok&&marks[i]).length;
    const falseAcc=d.items.filter((it,i)=>it.ok&&marks[i]).length;
    const missOk=!!(d.misses.find(m=>m.id===d.miss&&m.ok));
    finish(found===3&&falseAcc<=1&&missOk,`Найдено ошибок: ${found} из 3, ложных обвинений: ${falseAcc}. Пояснение ${missOk?'верно':'неверно'}.`);
  }else if(id==='ai5'){
    const sel=d.items.filter((it,i)=>d.pick[i]);
    const good=sel.filter(it=>it.ok).length;
    const bad=sel.filter(it=>!it.ok).length;
    finish(good===5&&bad===0&&sel.length===5,`В наборе ${good} нужных и ${bad} лишних. Для победы ровно 5 верных, без лишних.`);
  }else if(id==='craft1'){
    let ok=0,miss=0;
    d.items.forEach((it,i)=>{const p=d.price[i];if(p==null||p===''){miss++;return}if(p>=it.cost+2&&p<=it.cost+6)ok++});
    if(miss){PLAY.msg='Поставь цены на все товары.';renderPlay();return}
    finish(ok>=5,`В коридоре ${ok} из 6 цен. Для победы нужно не меньше 5.`);
  }else if(id==='craft2'){
    let stock=0,store=0,fail=0;
    for(let i=0;i<5;i++){
      stock+=d.order[i]||0;
      if(stock<d.demand[i]){fail++;stock=0}
      else{stock-=d.demand[i];store+=stock}
    }
    finish((5-fail)>=4&&store<=3,`Дней без срыва: ${5-fail}, расход хранения: ${store}. Нужно не меньше 4 дней без срыва и хранение не больше 3.`);
  }else if(id==='craft3'){
    const counts={};
    let all=d.jobs.every(j=>d.asg[j.id]===j.role);
    d.jobs.forEach(j=>{const r=d.asg[j.id];if(r)counts[r]=(counts[r]||0)+1});
    const slots=Object.values(counts).every(n=>n<=2)&&d.jobs.every(j=>d.asg[j.id]);
    finish(all&&slots,all?'Все 6 дел назначены верно, у ролей не больше 2 слотов.':'Нужно верно назначить все 6 дел и не больше 2 дел на роль.');
  }else if(id==='craft4'){
    if(!d.pick[d.i]){PLAY.msg='Выбери план.';renderPlay();return}
    d.i++;
    if(d.i<d.cases.length){PLAY.msg='';renderPlay();return}
    const good=d.cases.filter((c,i)=>d.pick[i]===c.ok).length;
    finish(good>=4,`Верных планов: ${good} из 5. Для победы нужно 4.`);
  }else if(id==='craft5'){
    const ok=d.seq.join('|')===d.correct.join('|');
    if(ok){finish(true,'Цепочка собрана верно.',{noRepeat:PLAY.try>1&&!!((cur().workshop.games||{})[id]||{}).firstWin});return}
    if(PLAY.try<2){PLAY.try=2;d.seq=[];d.tries=1;PLAY.msg='Пока неверно. Можно собрать ещё раз. Со второй попытки награды кристаллов за повтор в этот день не будет.';renderPlay();return}
    finish(false,'Цепочка неверна и со второй попытки. Шаг нельзя перепрыгнуть, ловушку брать нельзя.');
  }else if(id==='fin1'){
    const spent=(d.paid?d.need:0)+d.wishes.filter(w=>d.buy[w.id]).reduce((a,w)=>a+w.p,0);
    const left=d.start-spent;
    const ok=d.paid&&left>=5&&left>=0&&spent<=d.start;
    finish(ok,`Обязательный расход ${d.paid?'закрыт':'не закрыт'}, остаток ${left}. Нужно закрыть 10, без долга, отложить не меньше 5.`);
  }else if(id==='fin2'){
    const pig=cur().workshop.piggy;
    if(pig&&pig.held){PLAY.msg='Копилка уже держит кристаллы. Жди срок или сними раньше.';renderPlay();return}
    if(pig&&pig.released&&pig.bonusGiven){finish(true,'Цель додержана 3 дня, бонус получен.');return}
    PLAY.msg='Отложи сумму кнопкой «Отложить в копилку». Победа — если цель додержана 3 дня.';renderPlay();
  }else if(id==='fin3'){
    const spent=d.items.filter(x=>d.buy[x.id]).reduce((a,x)=>a+x.p,0);
    const left=d.start-spent;
    const needOk=d.items.filter(x=>x.need).every(x=>d.buy[x.id]);
    finish(needOk&&left>=5&&left>=0,`Обязательные ${needOk?'закрыты':'не закрыты'}, запас ${left}. Нужен запас не меньше 5, без минуса.`);
  }else if(id==='fin4'){
    if(!d.pick[d.i]){PLAY.msg='Сделай выбор.';renderPlay();return}
    d.i++;
    if(d.i<d.cases.length){PLAY.msg='';renderPlay();return}
    const good=d.cases.filter((c,i)=>d.pick[i]===c.ok).length;
    finish(good>=4,`Верных выборов: ${good} из 5. Для победы нужно 4.`);
  }
}

function finishFin2(cancel){
  const s=cur();
  if(cancel){
    const e=cancelPiggy(s);
    if(e){PLAY.msg=e;renderPlay();return}
    finish(false,'Копилка снята раньше срока. Кристаллы снова свободны, бонус 2 не выдаётся.');
    return;
  }
  const d=PLAY.data;
  const e=openPiggy(s,d.amount,d.goal);
  if(e){PLAY.msg=e;renderPlay();return}
  PLAY.msg='Копилка открыта на 3 дня. Победа будет, когда срок выдержан (можно проверить позже). Живой баланс не уменьшился, но в лавке эти кристаллы пока не тратятся.';
  renderPlay();
  // не закрываем победу сразу — победа после tick срока
}
function markFin2WinIfReady(){
  const s=cur();if(!s||!PLAY||PLAY.id!=='fin2'||PLAY.done)return;
  const pig=s.workshop.piggy;
  if(pig&&pig.released&&pig.bonusGiven)finish(true,'Цель додержана 3 дня. Бонус 2 начислен один раз.');
}

function answerFin5(oid){
  const d=PLAY.data,c=d.scenes[d.i];
  if(oid!==c.ok){
    PLAY.clean=false;
    d.err='Это небезопасно. PIN и код переноса не показывают никому, кроме родителя на этом устройстве. Повтори сценку.';
    renderPlay();
    return;
  }
  d.err='';d.i++;
  if(d.i<d.scenes.length){renderPlay();return}
  finish(PLAY.clean,'Все 6 сценок пройдены'+(PLAY.clean?' без ошибок.':' с исправлениями. Награда только за чистое прохождение.'));
}

function mountList(){
  document.querySelectorAll('[data-gid]').forEach(a=>{
    a.addEventListener('click',e=>{
      const id=a.getAttribute('data-gid');
      const s=cur();tick(s);
      const err=canEnter(s,id);
      if(err){e.preventDefault();if(window.SZUI&&SZUI.toast)SZUI.toast(err)}
    });
  });
}
function mountPlay(id){
  const sb=document.getElementById('wsstart');
  if(sb){sb.onclick=function(){const st=startPlay(id);if(st&&st.err){if(window.SZUI&&SZUI.toast)SZUI.toast(st.err);return}if(window.SZUI&&SZUI.render)SZUI.render()};return}
  if(!PLAY||PLAY.id!==id){
    // html() already tried startPlay; if gate failed, no PLAY
  }
  renderPlay();
  markFin2WinIfReady();
}

if(window.SZUI&&SZUI.route){
  SZUI.route('workshop',true,function(id){return id?playHtml(id):listHtml()},function(id){if(id)mountPlay(id);else mountList()});
}

window.SZW={
  GAMES,ensure,tick,packOpen,packHint,workshopOpen,canEnter,parentOff,setParentOff,
  addReward,openPiggy,cancelPiggy,weekKey,WEEK_LIMIT,FIRST_REWARD,REPEAT_REWARD,gameById,passedMathReq
};
})();
