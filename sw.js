const VERSION='892089ec3e584d'
const PREFIX='afteryou-screen-'+new URL(self.registration.scope).pathname+'-'
const KEY=PREFIX+VERSION
const href=p=>new URL(p,self.registration.scope).href
const entry=href('index.html')
const resources=['index.html','wall.jpg','manifest.webmanifest','touch.png','icon192.png','icon512.png'].map(href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(KEY)
 await Promise.all(resources.map(async url=>{
  const response=await fetch(url,{cache:'reload',credentials:'same-origin'})
  if(!response.ok)throw Error('Asset missing')
  if(url===entry&&!(await response.clone().text()).includes('data-build="'+VERSION+'"'))throw Error('Build mismatch')
  await c.put(url,response)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const older=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==KEY)
 await self.clients.claim()
 await Promise.all(older.map(k=>caches.delete(k)))
 if(older.length){
  for(const c of await self.clients.matchAll({type:'window'})){
   const u=new URL(c.url)
   if(!u.hash&&u.href.startsWith(self.registration.scope)&&['','index.html'].includes(u.pathname.slice(new URL(self.registration.scope).pathname.length))){
    c.navigate(self.registration.scope).catch(()=>{})
   }
  }
 }
})()))
self.addEventListener('message',e=>{
 if(e.data!=='screenReady'||!e.ports[0])return
 e.waitUntil((async()=>{let c=await caches.open(KEY)
 const results=await Promise.all(resources.map(u=>c.match(u)))
 e.ports[0].postMessage(results.every(Boolean)?VERSION:'unavailable')
 })())
})
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 u.hash='';u.search=''
 const url=r.mode==='navigate'?entry:u.href
 if(!resources.includes(url))return
 e.respondWith((async()=>{
  const c=await caches.open(KEY)
  const result=await c.match(url)
  if(result)return result
  const live=await fetch(r)
  if(live.ok&&r.url===url){await c.put(url,live.clone())}
  return live
 })())
})
