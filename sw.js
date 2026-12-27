const CACHE="zhixu-compact-v6";
const FILES=["./","./index.html","./styles.css","./app.js","./engine.js","./quality.js","./lab.js","./lab-data.js","./course.js","./course-ui.js","./course-material.js","./ai-client.js","./sql-runner.js","./sql-wasm.js","./sql-wasm.wasm","./favicon.svg","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("zhixu-compact-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=="GET"||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope)) return;
  const relative=url.href.slice(self.registration.scope.length);
  if(["pdf.mjs","pdf.worker.mjs","pdf-assets.js","pdf-assets.bin"].includes(relative)) {
    e.respondWith(caches.open(CACHE).then(async c=>{
      const hit=await c.match(e.request); if(hit) return hit;
      const response=await fetch(e.request); if(response.ok) await c.put(e.request,response.clone()); return response;
    }));
  } else if(e.request.mode==="navigate"||FILES.some(f=>new URL(f,self.registration.scope).href===url.origin+url.pathname)) {
    e.respondWith(caches.open(CACHE).then(async c=>{
      try {const response=await fetch(e.request); if(response.ok) await c.put(e.request,response.clone()); return response;}
      catch {return (await c.match(e.request,{ignoreSearch:true})) || (e.request.mode==="navigate"?await c.match("./index.html"):Response.error());}
    }));
  }
});
