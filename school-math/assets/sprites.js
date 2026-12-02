/* Процедурные спрайты стражей: запасной рисунок по идентификатору, готовые PNG не подменяет. */
(function(){
function hash(s){s=String(s||'mon');let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function pal(h){const hues=[18,32,140,190,210,265,300,345];const hue=hues[h%hues.length];
 const c=(l,a)=>`hsl(${hue},55%,${l}%)`;return {body:c(42),dark:c(28),light:c(62),eye:'#1a120c',glow:`hsl(${(hue+40)%360},70%,70%)`}}
function procSprite(id,name){
  const h=hash(id||name||'mon');const p=pal(h);const w=220,ht=260;
  const ear=20+h%18, horn=(h>>3)&1, spots=(h>>4)%4, eyeW=8+h%6;
  const horns=horn?`<path d="M70 78 Q60 40 80 52" fill="none" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>
    <path d="M150 78 Q160 40 140 52" fill="none" stroke="${p.dark}" stroke-width="8" stroke-linecap="round"/>`:'';
  let sp='';for(let i=0;i<spots;i++){const x=80+(h>>i*3)%60,y=120+(h>>i*5)%50;sp+=`<circle cx="${x}" cy="${y}" r="${6+i}" fill="${p.dark}" opacity=".35"/>`}
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}">
    <ellipse cx="110" cy="236" rx="58" ry="12" fill="#000" opacity=".2"/>
    <path d="M110 48 C ${60-ear} 70, 48 130, 62 190 Q110 230 158 190 C 172 130, ${160+ear} 70, 110 48 Z" fill="${p.body}" stroke="${p.dark}" stroke-width="3"/>
    <ellipse cx="110" cy="100" rx="52" ry="40" fill="${p.light}"/>
    ${horns}
    <circle cx="88" cy="108" r="${eyeW}" fill="#fff"/><circle cx="132" cy="108" r="${eyeW}" fill="#fff"/>
    <circle cx="${88+2}" cy="110" r="${Math.max(3,eyeW/2)}" fill="${p.eye}"/><circle cx="${132+2}" cy="110" r="${Math.max(3,eyeW/2)}" fill="${p.eye}"/>
    <ellipse cx="110" cy="150" rx="18" ry="10" fill="${p.dark}" opacity=".4"/>
    ${sp}
    <circle cx="70" cy="88" r="7" fill="${p.glow}" opacity=".7"/>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
function bindImgFallback(root){
  const box=root||document;
  (box.querySelectorAll?box.querySelectorAll('img'):[]).forEach(img=>{
    if(img.dataset.procBound)return;img.dataset.procBound='1';
    img.addEventListener('error',()=>{
      if(img.dataset.proc)return;img.dataset.proc='1';
      const id=img.getAttribute('data-mon')||img.getAttribute('alt')||img.getAttribute('src')||'mon';
      img.src=procSprite(id, img.getAttribute('alt')||'')
    })
  })
}
window.SZ_SPRITES={procSprite,bindImgFallback};
if(window.SZ){SZ.procSprite=procSprite;SZ.bindImgFallback=bindImgFallback}
if(typeof document!=='undefined'){
 document.addEventListener('DOMContentLoaded',()=>bindImgFallback(document));
 const mo=new MutationObserver(()=>bindImgFallback(document));
 if(document.documentElement)mo.observe(document.documentElement,{childList:true,subtree:true});
}
})();
