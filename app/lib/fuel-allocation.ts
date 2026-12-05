// Monthly payment allocation is a cost-accounting estimate, not tank inventory.
type FuelRow={car_id:unknown;amount:unknown;created_at:string};
type AllocationRow={car_id:unknown;month:string;total_km:unknown;site_km:unknown};
export function viennaMonth(value:string){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit"}).format(new Date(value));}
export function splitMonthlyCents(cents:number,totalKm:number,siteKm:Record<string,number>){
 if(!Number.isSafeInteger(cents)||cents<0||!Number.isFinite(totalKm)||totalKm<=0)return null;
 const entries=Object.entries(siteKm);
 if(entries.some(([id,km])=>!/^\d+$/.test(id)||!Number.isFinite(km)||km<0))return null;
 const assigned=entries.reduce((s,[,km])=>s+km,0);
 if(assigned>totalKm+0.000001)return null;
 const shares=[...entries.map(([id,km])=>({id,raw:cents*km/totalKm})),{id:"unassigned",raw:cents*Math.max(0,totalKm-assigned)/totalKm}].map(r=>({...r,whole:Math.floor(r.raw)}));
 let remaining=cents-shares.reduce((s,r)=>s+r.whole,0);
 if(remaining<0||remaining>shares.length)return null;
 for(const row of [...shares].sort((a,b)=>(b.raw-b.whole)-(a.raw-a.whole)||a.id.localeCompare(b.id))){if(remaining<=0)break;row.whole++;remaining--;}
 return Object.fromEntries(shares.map(r=>[r.id,r.whole]));
}
export function allocateFuel(fuelRows:FuelRow[],allocations:AllocationRow[]){
 const monthly=new Map<string,number>();for(const f of fuelRows){const key=String(f.car_id)+"|"+viennaMonth(f.created_at);monthly.set(key,(monthly.get(key)||0)+Math.round(Number(f.amount)*100));}
 const siteCents=new Map<string,number>();let allocatedCents=0,unassignedCents=0;
 for(const [key,cents] of monthly){const a=allocations.find(r=>String(r.car_id)+"|"+String(r.month).slice(0,7)===key);const split=a&&a.site_km&&typeof a.site_km==="object"&&!Array.isArray(a.site_km)?splitMonthlyCents(cents,Number(a.total_km),a.site_km as Record<string,number>):null;
 if(!split){unassignedCents+=cents;continue;}for(const [id,value] of Object.entries(split)){if(id==="unassigned"){unassignedCents+=value;continue;}siteCents.set(id,(siteCents.get(id)||0)+value);allocatedCents+=value;}}
 return {siteCents,allocatedCents,unassignedCents};
}
