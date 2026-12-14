/* Solstone scheduled personal note reminders.
   No personal note content is sent through third-party push providers. */
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=>{
 event.waitUntil(self.registration.showNotification("Solstone 🔔",{
  body:"Podsjetnik / Erinnerung / Reminder",
  tag:"solstone-personal-notes",
  renotify:true,
  data:{url:"/private-notes"},
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const existing=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of existing){
   const url=new URL(client.url);
   if(url.origin===self.location.origin){
    if("navigate" in client)await client.navigate("/private-notes");
    return client.focus();
   }
  }
  return self.clients.openWindow("/private-notes");
 })());
});
