/* Solstone notes. Push services receive no note content; the worker shows
   a localized generic alert and opens the translated note in the app. */
const labels={
 ba:{title:"Solstone – napomene",body:"Imate novu napomenu ili podsjetnik."},
 de:{title:"Solstone – Notizen",body:"Neue Mitteilung oder Erinnerung vorhanden."},
 en:{title:"Solstone – Notes",body:"You have a new note or reminder."},
 cz:{title:"Solstone – poznámky",body:"Máte novou poznámku nebo připomínku."},
 uz:{title:"Solstone – eslatmalar",body:"Yangi eslatma yoki xabar keldi."}
};
const CACHE="solstone-notes-language-v1", KEY="/_solstone_notes_language";
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("message",event=>{
 if(event.data?.type!=="SOLSTONE_NOTES_LANGUAGE")return;
 const lang=String(event.data.language||"");
 if(!Object.prototype.hasOwnProperty.call(labels,lang))return;
 event.waitUntil(caches.open(CACHE).then(cache=>cache.put(KEY,new Response(lang))));
});
async function language(){
 try{const c=await caches.open(CACHE),r=await c.match(KEY);
  const x=r?await r.text():"";return Object.prototype.hasOwnProperty.call(labels,x)?x:"de";
 }catch{return "de";}
}
self.addEventListener("push",event=>{
 event.waitUntil((async()=>{
  const lang=await language(),label=labels[lang];
  let title=label.title,body=label.body,route="/private-notes";
  try{
   const response=await fetch("/api/notes/notification-preview?lang="+encodeURIComponent(lang),{
    credentials:"include",cache:"no-store"
   });
   if(response.ok){
    const note=await response.json();
    if(typeof note.title==="string"&&note.title.trim())title=note.title;
    if(typeof note.body==="string"&&note.body.trim())body=note.body;
    if(typeof note.route==="string"&&note.route.startsWith("/private-notes"))route=note.route;
   }
  }catch{}
  await self.registration.showNotification(title,{
   body,tag:"solstone-user-notes",renotify:true,
   data:{url:route}
  });
 })());
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const url=event.notification.data?.url||"/private-notes";
  const existing=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of existing)if(new URL(client.url).origin===self.location.origin){
   if("navigate" in client)await client.navigate(url);
   return client.focus();
  }
  return self.clients.openWindow(url);
 })());
});
