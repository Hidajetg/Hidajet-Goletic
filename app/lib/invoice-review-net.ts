// Exact decimal arithmetic for the financial part of invoice review.
// AI supplies sourced quantities/rates; only this code multiplies and sums.
type Decimal={n:bigint;d:bigint};
const zero=BigInt(0),hundred=BigInt(100);
function decimal(value:unknown):Decimal|null{
 if(typeof value!=="string"||!/^-?\d{1,12}(?:\.\d{1,6})?$/.test(value))return null;
 const negative=value.startsWith("-");
 const [a,b=""]=value.replace(/^-/,"").split(".");
 return {n:BigInt(a+b)*(negative?BigInt(-1):BigInt(1)),d:BigInt("1"+"0".repeat(b.length))};
}
function cents(n:bigint,d:bigint):bigint{
 const sign=n<zero?BigInt(-1):BigInt(1),a=n<zero?-n:n;
 return sign*((a*hundred*BigInt(2)+d)/(d*BigInt(2)));
}
function safe(n:bigint|null):number|null{
 if(n===null)return null;const v=Number(n);return Number.isSafeInteger(v)?v:null;
}
function amount(v:unknown){const d=decimal(v);return d?cents(d.n,d.d):null;}
export function computeInvoiceNet(result:any,hasInvoice:boolean){
 const source=result.net_source??{};
 const offer=amount(source.offer_net),invoice=hasInvoice?amount(source.invoice_net):null;
 const lines=(Array.isArray(result.items)?result.items:[]).map((i:any)=>{
  const b=i.billing??{};let value:bigint|null=null;
  const evidence=typeof b.basis_evidence==="string"&&b.basis_evidence.trim().length>0;
  if(evidence&&b.basis==="unit"){
   const q=decimal(b.quantity),p=decimal(b.unit_net);
   if(q&&p&&q.n>=zero&&p.n>=zero)value=cents(q.n*p.n,q.d*p.d);
  }else if(evidence&&b.basis==="fixed")value=amount(b.fixed_net);
  else if(evidence&&b.basis==="excluded")value=zero;
  return {position:String(i.position??""),description:String(i.description??""),basis:String(b.basis??"unknown"),quantity:String(b.quantity??""),unit_net:String(b.unit_net??""),fixed_net:String(b.fixed_net??""),evidence:String(b.basis_evidence??""),expected_cents:safe(value)};
 });
 let known=zero,unknown=0;
 for(const line of lines){if(line.expected_cents===null)unknown++;else known+=BigInt(line.expected_cents);}
 const adjustments:Array<{description:string;expected_cents:number|null;evidence:string}>=[];
 for(const a of Array.isArray(source.adjustments)?source.adjustments:[]){
  let value:bigint|null=null;
  const evidence=typeof a.evidence==="string"&&a.evidence.trim().length>0;
  if(evidence&&a.kind==="fixed")value=amount(a.value);
  if(evidence&&a.kind==="percent"&&unknown===0){
   const p=decimal(a.value);
   if(p&&p.n>=-p.d*hundred&&p.n<=p.d*hundred)value=cents(known*p.n,p.d*hundred*hundred);
  }
  const v=safe(value);if(v===null)unknown++;else known+=BigInt(v);
  adjustments.push({description:String(a.description??""),expected_cents:v,evidence:String(a.evidence??"")});
 }
 const complete=lines.length>0&&unknown===0&&source.adjustments_complete===true&&source.coverage_complete===true&&lines.some((l:any)=>l.basis==="unit"||l.basis==="fixed");
 const expected=complete?safe(known):null;
 const offerCents=typeof source.offer_evidence==="string"&&source.offer_evidence.trim()?safe(offer):null;
 const invoiceCents=hasInvoice&&typeof source.invoice_evidence==="string"&&source.invoice_evidence.trim()?safe(invoice):null;
 const materialSubtotal=(value:unknown,evidence:unknown,total:number|null)=>{const a=amount(value);return typeof evidence==="string"&&evidence.trim()&&total!==null&&a!==null&&a>=0&&a<=total?a:null;};
 const offerMaterialCents=materialSubtotal(source.offer_material_net,source.offer_material_evidence,offerCents),invoiceMaterialCents=hasInvoice?materialSubtotal(source.invoice_material_net,source.invoice_material_evidence,invoiceCents):null;
 const reference=hasInvoice?invoiceCents:offerCents;
 const difference=expected!==null&&reference!==null?safe(BigInt(reference)-BigInt(expected)):null;
 const openPositions=Array.isArray(result.items)?result.items.filter((i:any)=>i.status!=="ok"&&i.status!=="extra").length:0;
 return {version:1,offer_cents:offerCents,invoice_cents:invoiceCents,offer_material_cents:offerMaterialCents,invoice_material_cents:invoiceMaterialCents,offer_material_evidence:offerMaterialCents!==null?String(source.offer_material_evidence):"",invoice_material_evidence:invoiceMaterialCents!==null?String(source.invoice_material_evidence):"",expected_cents:expected,known_cents:safe(known),difference_cents:difference,unknown_count:unknown,coverage_complete:source.coverage_complete===true,adjustments_complete:source.adjustments_complete===true,open_positions:openPositions,offer_evidence:String(source.offer_evidence??""),invoice_evidence:String(source.invoice_evidence??""),lines,adjustments};
}
