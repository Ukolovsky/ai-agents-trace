/* Офлайн-кэш Школы знаний. После первой загрузки оболочка и ресурсы открываются без сети.
   Прогресс остаётся в localStorage. Запросы к облаку этим кэшем не подменяются. */
const CACHE='sz-offline-v31';
const PRECACHE=["./", "./index.html", "./favicon.svg", "./assets/site.css", "./assets/data.js", "./data/game-data.js", "./assets/world.js", "./data/cloud-flag.js", "./data/supabase-config.js", "./assets/gen.js", "./assets/lessons.js", "./assets/banks.js", "./data/shelves.js", "./assets/gen-banks.js", "./assets/topic-banks-g3.js", "./assets/topic-banks-g3-extra.js", "./assets/lessons-g4.js", "./assets/shelves-g4.js", "./assets/topic-banks-g4.js", "./assets/topic-banks-g5.js", "./assets/gen-r23.js", "./assets/olymp.js", "./assets/tower-halls.js", "./assets/story.js", "./assets/core.js", "./assets/cloud.js", "./assets/auth.js", "./assets/app.js", "./assets/sfx.js", "./assets/battle.js", "./assets/screens.js", "./assets/story-ui.js", "./assets/sprites.js", "./assets/workshop.js"];

self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(PRECACHE.map(async u=>{
      const res=await fetch(u,{cache:'reload'});
      if(!res||!res.ok) throw new Error('precache failed: '+u);
      await cache.put(u,res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

function sameOrigin(url){
  try{return new URL(url, self.location.href).origin===self.location.origin}catch(e){return false}
}
function isCloud(url){
  return /supabase\.co|supabase\.in|functions\/v1/i.test(url);
}

self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  if(!sameOrigin(req.url)||isCloud(req.url))return;
  event.respondWith((async()=>{
    try{
      const net=await fetch(req,{cache:'reload'});
      if(net&&net.ok){
        const cache=await caches.open(CACHE);
        cache.put(req, net.clone());
      }
      return net;
    }catch(err){
      const hit=await caches.match(req,{ignoreSearch:true});
      if(hit)return hit;
      if(req.mode==='navigate'){
        const shell=await caches.match('./index.html',{ignoreSearch:true})||await caches.match('./');
        if(shell)return shell;
      }
      throw err;
    }
  })());
});
