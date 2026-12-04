const CACHE='yard-show-v1';
const FILES=['./','index.html','intro.mp3','song.mp3','santa-face.jpg','trex-face.jpg','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function ranged(req,res){
  const b=await res.blob(),h=req.headers.get('range'),m=/bytes=(\d*)-(\d*)/.exec(h||'');
  if(!m)return res;
  let s=m[1]===''?NaN:+m[1],e=m[2]===''?NaN:+m[2];
  if(isNaN(s)){s=b.size-e;e=b.size-1}else if(isNaN(e)||e>=b.size)e=b.size-1;
  return new Response(b.slice(s,e+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${s}-${e}/${b.size}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    e.respondWith((async()=>{
      const hit=await caches.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await caches.match('index.html'):null);
      if(hit)return req.headers.has('range')?ranged(req,hit):hit;
      try{return await fetch(req)}catch(err){return new Response('',{status:504})}
    })());
  }else if(/fonts\.(googleapis|gstatic)\.com/.test(url.host)){
    e.respondWith(caches.open(CACHE).then(async c=>{const h=await c.match(req);if(h)return h;try{const r=await fetch(req);c.put(req,r.clone());return r}catch(err){return new Response('',{status:504})}}));
  }
});
