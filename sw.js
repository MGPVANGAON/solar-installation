/* Installation Report – service worker: network first (new versions arrive at once),
   falls back to the saved copy when the phone is offline. It never stores report data.
   It only removes its own old caches (si-app-…), so other apps on this address are not touched.
   It also receives files shared to the installed app from WhatsApp (Share → Installation)
   and hands them to the page, which imports them. */
const CACHE='si-app-v14';
const FILES=['./','./index.html','./hi.html','./manifest.webmanifest','./manifest-hi.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('si-app-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;const u=new URL(r.url);if(u.origin!==location.origin)return;
  const base=new URL('./',self.registration.scope);
  if(r.method==='POST'&&u.pathname===base.pathname+'share-target'){e.respondWith((async()=>{
    try{const fd=await r.formData(),files=fd.getAll('file').filter(f=>f&&typeof f==='object'&&'size' in f);const c=await caches.open('si-share');
      for(const k of await c.keys())await c.delete(k);let i=0;
      for(const f of files)await c.put(new Request(new URL('__shared/'+(i++),base).href),new Response(f,{headers:{'x-name':encodeURIComponent(f.name||'shared.json'),'content-type':f.type||'application/octet-stream'}}))}catch(err){}
    return Response.redirect(new URL(u.searchParams.get('lang')==='hi'?'hi.html?share=1':'./?share=1',base).href,303)})());return}
  if(r.method!=='GET'||!u.pathname.startsWith(base.pathname))return;
  e.respondWith(fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})
   .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match(u.pathname.endsWith('hi.html')?'./hi.html':'./index.html'))))});
