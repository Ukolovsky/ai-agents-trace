/* Экран сценки сюжета: реплики по одной, без задержек. */
(function(){
const S=window.SZ,UI=window.SZUI,{esc,$,$$}=UI;
const route=UI.route;
let ST=null;

function storyHref(a,s){
 const href=(a&&a.href)||'';
 const g=(s&&s.grade)||3;
 const w=href.match(/^#\/wmap\/([^/]+)/);
 if(w)return '#/wmap/'+w[1]+'/'+g;
 if((a&&a.id==='map')||/^#\/map(\/\d+)?$/.test(href))return (S.mapHref&&S.mapHref(g))||('#/map/'+g);
 if((a&&a.id==='boss')||/^#\/boss\/\d+/.test(href))return '#/boss/'+g;
 return href;
}

function whoOf(s,id){
 const H=(window.SZ_STORY&&SZ_STORY.who)||{};
 const base=H[id]||{name:id,img:'assets/characters/heroes/lumik-1.png'};
 if(id==='lumik'&&s){const st=S.heroStage(s,S.stageOf(s).n);return {name:base.name,img:st.img||base.img}}
 return base;
}

route('story',true,(id)=>{
 const s=UI.cur();
 const sc=window.SZ_STORY&&SZ_STORY.scene(id);
 if(!sc){location.hash=S._storyRet||'#/menu';return ''}
 if(!ST||ST.id!==id)ST={id,i:0};
 if(ST.i>=sc.lines.length)ST.i=sc.lines.length-1;
 const line=sc.lines[ST.i];
 const last=ST.i>=sc.lines.length-1;
 const w=whoOf(s,line.who);
 window.__STORY={id:sc.id,i:ST.i,total:sc.lines.length,last,unlock:sc.unlock||null};
 UI.setBg('');
 const others=[...new Set(sc.lines.map(x=>x.who).filter(x=>x!==line.who))].slice(0,2).map(id2=>{
  const o=whoOf(s,id2);return `<div class="story-side"><img src="${esc(o.img)}" alt=""><span>${esc(o.name)}</span></div>`;
 }).join('');
 const actions=(sc.actions||[{id:'ok',label:'Дальше'}]).map(a=>`<button class="btn ${a.id==='join'||a.id==='boss'||a.id==='map'?'gold':''}" data-act="${esc(a.id)}" data-href="${esc(storyHref(a,s))}">${esc(a.label)}</button>`).join('');
 return `<div class="topbar plain"><a class="logo" href="#/menu">Школа знаний</a><span class="ttl">${esc(sc.title||'Сценка')}</span><span class="sp"></span>
  <button class="btn ghost" id="storyskip">Пропустить</button></div>
 <div class="story-stage">
  <div class="win story-win">
   <div class="sub">${esc(sc.place||'')}</div>
   <div class="story-who">
    <img class="sprite idle" src="${esc(w.img)}" alt="">
    <div><b>${esc(w.name)}</b><div class="sub">реплика ${ST.i+1} из ${sc.lines.length}</div></div>
    <div class="story-others">${others}</div>
   </div>
   <div class="say story-line" id="storyline">${esc(line.text)}</div>
   <div class="row story-nav" style="gap:10px;flex-wrap:wrap;margin-top:14px">
    ${last?actions:'<button class="btn gold pulse" id="storynext">Дальше</button>'}
    <button class="btn ghost" id="storyskip2">Пропустить</button>
   </div>
  </div>
 </div>`;
},()=>{
 const s=UI.cur();
 const id=ST&&ST.id;
 const go=(href)=>{
  if(id)S.applyStory(s,id);
  ST=null;window.__STORY=null;
  const to=storyHref({id:'',href:href||''},s)||href;
  UI.go(to||S._storyRet||'#/menu');
 };
 const skip=()=>go(S._storyRet||'#/menu');
 const nx=$('#storynext');if(nx)nx.onclick=()=>{ST.i++;UI.render()};
 const sk=$('#storyskip');if(sk)sk.onclick=skip;
 const sk2=$('#storyskip2');if(sk2)sk2.onclick=skip;
 $$('[data-act]').forEach(b=>b.onclick=()=>go(b.dataset.href||S._storyRet||'#/menu'));
});
UI.render=UI.render||(()=>{});
})();
