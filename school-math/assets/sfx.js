/* Оригинальные боевые звуки через Web Audio, настроение в духе JRPG / FF9.
   Мелодии и тембры свои: не копируют и не воспроизводят нота в ноту темы и эффекты FF9. */
(function(){
let ctx=null;
function ac(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return null;
  if(!ctx)ctx=new C();
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
}
function on(){try{return !window.SZ||!SZ.app||SZ.app().settings.sound!==false}catch(e){return true}}
function env(g,t0,a,h,d,peak){
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(peak,t0+a);
  g.gain.linearRampToValueAtTime(peak*0.7,t0+a+h);
  g.gain.exponentialRampToValueAtTime(0.0008,t0+a+h+d);
}
function osc(a,type,freq,t0,dur,peak,aAt,h,d){
  const o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t0);
  o.connect(g);g.connect(a.destination);
  env(g,t0,aAt||0.01,h||0.02,d||dur,peak);
  o.start(t0);o.stop(t0+dur+0.05);
  return o;
}
function noise(a,t0,dur,peak,hpHz){
  const n=Math.ceil(a.sampleRate*dur);
  const buf=a.createBuffer(1,n,a.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,0.6);
  const src=a.createBufferSource();src.buffer=buf;
  const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=hpHz||800;
  const g=a.createGain();
  src.connect(f);f.connect(g);g.connect(a.destination);
  env(g,t0,0.002,0.01,dur,peak);
  src.start(t0);src.stop(t0+dur+0.02);
}
const SFX=window.SZSFX={
  click(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    osc(a,'square',1850,t,0.04,0.07,0.001,0.005,0.03);
    osc(a,'square',2450,t,0.03,0.035,0.001,0.004,0.02);
  },
  hit(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    noise(a,t,0.09,0.22,1800);
    // звонкий металлический удар: негармоничные частичные, короткий хвост
    [[1630,0.11],[2140,0.08],[2860,0.06],[3470,0.04],[4120,0.03]].forEach(([f,p],i)=>{
      const o=osc(a,'square',f,t,0.18,p,0.002,0.01,0.15);
      o.frequency.exponentialRampToValueAtTime(f*0.86,t+0.16);
    });
    osc(a,'sine',220,t,0.12,0.08,0.002,0.02,0.1);
  },
  magic(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    // искрящееся арпеджио колокольчиков, своя последовательность (ре-фа#-ля-ми), не тема заклинания FF9
    const notes=[587.33,739.99,880,1318.51,1760];
    notes.forEach((f,i)=>{
      const t0=t+i*0.07;
      osc(a,'sine',f,t0,0.35,0.09,0.008,0.04,0.28);
      osc(a,'sine',f*2.01,t0,0.22,0.04,0.008,0.03,0.18);
    });
    noise(a,t,0.2,0.05,4000);
  },
  win(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    // Короткая победная фанфара в духе JRPG. Своя мелодия в ми мажоре, пунктирный ритм.
    // Не копия Victory Fanfare: нет четырёх повторов одной ноты и каденции «доминанта-медианта-тоника» из этой темы.
    const line=[
      [0.00,659.25,0.16,0.13],
      [0.17,830.61,0.16,0.13],
      [0.34,987.77,0.14,0.12],
      [0.50,1318.51,0.28,0.16],
      [0.82,1244.51,0.14,0.10],
      [0.98,1318.51,0.55,0.18]
    ];
    line.forEach(([at,f,dur,peak])=>{
      osc(a,'triangle',f,t+at,dur,peak,0.01,0.04,dur-0.05);
      osc(a,'sine',f*0.5,t+at,dur,peak*0.45,0.01,0.05,dur-0.05);
    });
  },
  lose(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    // мрачноватый нисходящий мотив, низкий, без заимствования фанфар поражения
    const line=[[0,164.81],[0.28,146.83],[0.58,130.81],[0.95,110],[1.40,82.41]];
    line.forEach(([at,f],i)=>{
      const dur=i===line.length-1?0.7:0.4;
      osc(a,'triangle',f,t+at,dur,0.14,0.02,0.08,dur-0.08);
      osc(a,'sine',f*0.5,t+at,dur,0.08,0.03,0.1,dur-0.1);
    });
  },
  levelup(){
    if(!on())return;const a=ac();if(!a)return;const t=a.currentTime;
    // светлый колокольчик нового уровня
    [1046.5,1318.5,1568,2093,2637].forEach((f,i)=>{
      const t0=t+i*0.09;
      osc(a,'sine',f,t0,0.45,0.1,0.006,0.04,0.38);
      osc(a,'sine',f*2,t0,0.25,0.035,0.006,0.03,0.2);
    });
  }
};
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('#cmd li, .menu li, .cmd li');
  if(el)SFX.click();
},true);
})();
