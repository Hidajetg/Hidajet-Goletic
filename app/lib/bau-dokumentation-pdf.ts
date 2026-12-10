// Browser-side PDF export for saved construction documentation.
type ImportKind = "photo" | "hours" | "regie" | "material" | "work";
type Item = { key: string; kind: ImportKind; name: string; detail: string; quantity?: number; unit?: string; photos?: {url:string; note:string}[] };
type Attachment = {datei_name:string;datei_typ:"bild"|"plan";public_url:string;mime_type?:string|null};
type Entry = {id:number;dokument_datum:string;titel:string;beschreibung:string;bemerkung:string;erstellt_von:string;bau_dokumentation_dateien?:Attachment[]};
type Input = {site:string;location:string;entries:Entry[];snapshots:Record<number,Item[]>;assets:{logo:string;logoFallback:string;company:string;mountains:string};onProgress?:(text:string)=>void};
const labels: {kind:ImportKind;title:string}[]=[{kind:"hours",title:"Arbeitsstunden"},{kind:"regie",title:"Regiestunden"},{kind:"material",title:"Materialverbrauch"},{kind:"work",title:"Produktivität"},{kind:"photo",title:"Fotodokumentation"}];
const date=(v:string)=>v.split("-").reverse().join(".");
const qty=(n:number)=>new Intl.NumberFormat("de-AT",{maximumFractionDigits:4}).format(n);
const safeName=(v:string)=>v.replace(/[<>:"/\\|?*\u0000-\u001f]/g,"-").trim();
type ImageData={url:string;width:number;height:number};
async function imageData(url:string,limit=1400,opacity=1):Promise<ImageData>{
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw Error("Bild konnte nicht geladen werden: "+response.status);
  let blob=await response.blob();
  const head=new Uint8Array(await blob.slice(0,12).arrayBuffer());
  const brand=String.fromCharCode(...head.slice(8,12));
  if(/\.hei[cf](?:$|[?#])/i.test(url)||/^image\/hei[cf]/i.test(blob.type)||["heic","heix","hevc","hevx","mif1","msf1"].includes(brand)){
    const {heicTo}=await import("heic-to");
    blob=await heicTo({blob,type:"image/jpeg",quality:0.9});
  }
  if(/\.tiff?(?:$|[?#])/i.test(url)||/^image\/tiff/i.test(blob.type)||(head[0]===0x49&&head[1]===0x49&&head[2]===42)||(head[0]===0x4d&&head[1]===0x4d&&head[3]===42)){
    const utif=await import("utif");
    const buffer=await blob.arrayBuffer(),pages=utif.decode(buffer);
    const page=pages[0];if(!page)throw Error("TIFF ohne Bild");
    utif.decodeImage(buffer,page);
    const w=page.width,h=page.height;
    if(!w||!h||w*h>60000000)throw Error("TIFF-Größe nicht unterstützt");
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas nicht verfügbar");
    const pixels=ctx.createImageData(w,h);pixels.data.set(utif.toRGBA8(page));ctx.putImageData(pixels,0,0);
    blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("TIFF-Konvertierung fehlgeschlagen")),"image/png"));
    canvas.width=canvas.height=1;
  }
  const objectUrl=URL.createObjectURL(blob);
  try{
    const img=new Image();img.src=objectUrl;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw Error("Ungültiges Bild");
    const scale=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas nicht verfügbar");
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalAlpha=opacity;ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const result={url:canvas.toDataURL("image/jpeg",0.82),width:canvas.width,height:canvas.height};canvas.width=canvas.height=1;return result;
  }finally{URL.revokeObjectURL(objectUrl);}
}
async function optional(url:string,limit:number,opacity=1){try{return await imageData(url,limit,opacity);}catch{return null;}}
function esc(v:unknown){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function http(v:string){try{const u=new URL(v);return u.protocol==="https:"||u.protocol==="http:"?u.href:"";}catch{return "";}}
function block(title:string,body:string){return '<section class="block"><h3>'+esc(title)+'</h3>'+body+'</section>';}
export async function exportBauDokumentation(input:Input){
  if(!input.entries.length)throw Error("Keine gespeicherten Tagesberichte vorhanden.");
  const progress=input.onProgress||(()=>{});
  progress("Firmenlogo und Hintergrund werden vorbereitet...");
  const [preferred,fallback,company,mountains]=await Promise.all([optional(input.assets.logo,1000),optional(input.assets.logoFallback,1000),optional(input.assets.company,850),optional(input.assets.mountains,1100,0.13)]);
  const logo=preferred||fallback;
  if(!logo)throw Error("Firmenlogo konnte nicht geladen werden.");
  if(!mountains)throw Error("Berg-Hintergrund konnte nicht geladen werden.");
  const title=safeName((input.entries.length===1?"Tagesbericht ":"Bau-Dokumentation ")+input.site+" "+(input.entries.length===1?date(input.entries[0].dokument_datum):date(input.entries[0].dokument_datum)+" - "+date(input.entries[input.entries.length-1].dokument_datum)));
  const cache=new Map<string,ImageData>();
  const failed:string[]=[];
  async function figure(url:string,caption:string){
    const src=http(url);if(!src){failed.push(caption);return '<p class="missing">'+esc(caption)+' – Bild nicht verfügbar</p>';}
    let im=cache.get(src);
    try{if(!im){im=await imageData(src);cache.set(src,im);}}catch{failed.push(caption);return '<p class="missing">'+esc(caption)+' – Bild nicht verfügbar</p>';}
    return '<figure><img src="'+im.url+'" alt="'+esc(caption)+'"><figcaption>'+esc(caption)+'</figcaption></figure>';
  }
  const reports:string[]=[];
  for(let i=0;i<input.entries.length;i++){
    const entry=input.entries[i];progress("Tagesbericht "+(i+1)+" / "+input.entries.length+" wird vorbereitet...");
    const items=input.snapshots[entry.id]||[];
    let html='<article class="report"><header class="reporthead"><span class="date">'+esc(date(entry.dokument_datum))+'</span><h2>'+esc(entry.titel||"Tagesbericht")+'</h2><p>Erstellt von: '+esc(entry.erstellt_von)+'</p></header>';
    if(entry.beschreibung)html+=block("Ausgeführte Arbeiten",'<p class="text">'+esc(entry.beschreibung)+'</p>');
    if(entry.bemerkung)html+=block("Probleme, Kontrollen und Bemerkungen",'<p class="text">'+esc(entry.bemerkung)+'</p>');
    for(const category of labels){
      const rows=items.filter(x=>x.kind===category.kind);if(!rows.length)continue;
      let body="";
      if((category.kind==="hours"||category.kind==="regie")&&rows.every(x=>typeof x.quantity==="number"))body+='<p class="sum">Gesamt: '+esc(qty(rows.reduce((n,x)=>n+(x.quantity||0),0)))+' h</p>';
      for(const row of rows){
        body+='<div class="item"><strong>'+esc(row.name)+(typeof row.quantity==="number"?" · "+esc(qty(row.quantity)+" "+(row.unit||"")):"")+'</strong>'+(row.detail?'<p class="text">'+esc(row.detail)+'</p>':'')+'</div>';
        if(row.photos?.length){body+='<div class="photos">';for(const p of row.photos)body+=await figure(p.url,p.note||row.name);body+='</div>';}
      }
      html+=block(category.title,body);
    }
    const files=entry.bau_dokumentation_dateien||[];
    const images=files.filter(f=>f.datei_typ==="bild");if(images.length){
      let body='<div class="photos">';for(const f of images)body+=await figure(f.public_url,f.datei_name);html+=block("Weitere Bilder",body+'</div>');
    }
    const plans=files.filter(f=>f.datei_typ==="plan");if(plans.length)html+=block("Pläne und Dokumente",plans.map(f=>{const url=http(f.public_url);return '<p class="item">'+(url?'<a href="'+esc(url)+'">'+esc(f.datei_name)+'</a>':esc(f.datei_name))+' <small>(Originaldatei)</small></p>';}).join(""));
    reports.push(html+"</article>");
  }
  if(failed.length&&!window.confirm(failed.length+" Bild(er) konnten nicht geladen werden. PDF mit gekennzeichneten fehlenden Bildern trotzdem erstellen?"))return;
  progress("PDF-Druckansicht wird geöffnet...");
  // The existing Abschlussbericht also uses the system PDF print dialog.
  const iframe=document.createElement("iframe");iframe.setAttribute("title","Bau-Dokumentation PDF");iframe.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(iframe);
  const win=iframe.contentWindow,doc=iframe.contentDocument;
  if(!win||!doc){iframe.remove();throw Error("Druckansicht konnte nicht geöffnet werden.");}
  const markup='<!doctype html><html lang="de"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+
  '@page{size:A4 portrait;margin:13mm 12mm 15mm}*{box-sizing:border-box}html,body{margin:0;color:#171717;font-family:Arial,Helvetica,sans-serif;font-size:10pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{overflow-wrap:anywhere}'+
  '.mountains{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}.brand{display:flex;align-items:center;justify-content:space-between;gap:8mm;border-bottom:1.5mm solid #f58220;padding-bottom:4mm;margin-bottom:5mm}.brand img{width:77mm;height:19mm;object-fit:contain;object-position:left center}.brand p{font-size:8pt;text-align:right;margin:0}.title{font-size:21pt;line-height:1.1;margin:0 0 2mm}.meta{margin:0 0 6mm;color:#444}.reporthead{border-bottom:1px solid #ccc;padding-bottom:2mm;margin-bottom:4mm;break-after:avoid}.reporthead h2{font-size:15pt;margin:1mm 0}.reporthead p{font-size:8.5pt;margin:0;color:#555}.date{color:#a34808;font-size:11pt;font-weight:bold}.report+.report{break-before:page}.block{margin:0 0 4mm;padding:3mm;border:1px solid #d5d5d5;background:rgba(255,255,255,.82)}h3{font-size:12pt;margin:0 0 2mm;color:#a34808;break-after:avoid}p{margin:0 0 1.5mm}.text{white-space:pre-wrap}.item{padding:1.5mm 0;border-top:1px solid #e6e6e6;break-inside:avoid}.sum{font-weight:bold}.photos{display:flex;flex-wrap:wrap;gap:3mm;margin-top:2mm}figure{width:calc(50% - 1.5mm);margin:0;break-inside:avoid;background:white;border:1px solid #ddd;padding:2mm}figure img{display:block;width:100%;height:48mm;object-fit:contain}figcaption{font-size:8pt;margin-top:1mm}.missing{color:#a00}.end{margin-top:5mm;padding-top:3mm;border-top:1px solid #ccc;display:flex;align-items:center;justify-content:space-between;gap:4mm;break-inside:avoid}.end img{max-width:45mm;max-height:27mm;width:auto;height:auto;object-fit:contain}.end p{font-size:8pt;color:#444}a{color:#174c89;text-decoration:underline}small{color:#666}</style></head><body>'+
  '<img class="mountains" src="'+mountains.url+'" alt=""><div class="brand"><img src="'+logo.url+'" alt="Stone Boutique"><p>Nocker &amp; Bernardi GmbH<br>Innweg 3 · 6170 Zirl<br>Tel. 05238/53276</p></div><h1 class="title">BAU-DOKUMENTATION</h1><p class="meta"><strong>'+esc(input.site)+'</strong>'+(input.location?' · '+esc(input.location):'')+'<br>'+esc(title.substring(title.indexOf(input.site)+input.site.length))+'</p>'+reports.join("")+
  '<footer class="end"><p>Nocker &amp; Bernardi GmbH · Stone Boutique<br>Fliesen · Naturstein · Verlegung · Verkauf<br>www.nocker-bernardi.at</p>'+(company?'<img src="'+company.url+'" alt="Firmenlogo">':'')+'</footer></body></html>';
  try{
    doc.open();doc.write(markup);doc.close();
    await Promise.all(Array.from(doc.images).map(img=>img.decode()));
    await doc.fonts.ready;
    const prev=document.title;document.title=title;
    const cleanup=()=>{document.title=prev;iframe.remove();};
    win.addEventListener("afterprint",cleanup,{once:true});
    try{win.focus();win.print();}catch(e){cleanup();throw e;}
  }catch(error){iframe.remove();throw error;}
}
