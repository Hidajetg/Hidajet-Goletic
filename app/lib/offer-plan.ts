export type Room={id:number;name:string};
export type Material={id:number;name:string;unit:string};
export type PlanRow={position:string;roomId:number|null;materialId:number|null;name:string;quantity:number;unit:string;kind:"material"|"work"|"review";included:boolean;legacyId?:number;names?:Record<string,string>;sourceKey?:string;sourceQuantity?:number};
export const norm=(s:unknown)=>String(s??"").toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu," ").trim();
export const normalizeUnit=(s:unknown)=>{const u=norm(s);return ["stk","st","stück","kom","pcs","ks"].includes(u)?"Stk.":u==="m2"?"m²":["lfm","lm","m"].includes(u)?"m":["h","std","stunden"].includes(u)?"h":String(s??"").trim()};
export function parseOfferPlan(text:string,rooms:Room[],materials:Material[]):PlanRow[]{
 let roomId:number|null=null;const rows:PlanRow[]=[];
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim();const heading=norm(line.replace(/^#+\s*/,"").replace(/\*\*/g,"").replace(/:$/,""));
  const matches=rooms.filter(r=>norm(r.name)===heading);if(matches.length===1){roomId=matches[0].id;continue;}
  if(/^summe\b/i.test(line)){roomId=null;continue;}
  const parts=line.replace(/^\|\s*/,"").split("|").map(p=>p.trim());
  const position=(parts[0]||"").replace(/\*\*/g,"").replace(/^pos(?:ition)?\.?\s*/i,"").trim();
  // Offers often use positions 1, 2, 43, 45, not just 1.1 or 1.2.3.
  if(parts.length<3||!/^\d{1,4}(?:\.\d{1,4}){0,3}[a-z]?$/i.test(position))continue;
  const q=parts[1].replace(/\*\*/g,"").match(/^([\d.,]+)\s+(.+)$/);if(!q)continue;
  const quantity=Number(q[1].includes(",")?q[1].replace(/\./g,"").replace(",","."):q[1]);if(!Number.isFinite(quantity)||quantity<=0)continue;
  const name=parts[2].slice(0,300),unit=normalizeUnit(q[2]);if(!name||!unit)continue;
  const matching=materials.filter(m=>norm(m.name)===norm(name)&&normalizeUnit(m.unit)===unit);
  const work=/^(herstellen|verlegen|montage|ziehen|entfernen|abbruch|reinigen|ausführen|verfugen|schneiden|arbeiten|demontage)\b/i.test(name)||/^(h|psl\.?|pauschal)$/i.test(unit);
  const known=/dichtfolie|dichtband|dichtmanschette|entkoppelungsbahn|entkopplungsbahn|klebemörtel|fugenmörtel|sanitärsilikon|abschlussprofil|duschkeilschiene|lager material|park avenue|fliesenmaterial/i.test(name);
  const kind=work?"work":matching.length===1||known?"material":"review";
  rows.push({position,roomId,materialId:kind==="material"&&matching.length===1?matching[0].id:null,name,quantity,unit,kind,included:kind!=="review"&&roomId!==null,sourceKey:String(rows.length),sourceQuantity:quantity});
  if(rows.length>=300)break;
 }
 return rows;
}
