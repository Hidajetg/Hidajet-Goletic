// Draft only. Not imported by the active application.
// Calculate a whole-invoice net estimate, separate from the verified total.
// Amounts in integer EUR cents. The baseline is the current invoice, or offer if no invoice.
export type EstimateLine={
 position:string;referenceKey:string;referenceCents:number|null;estimatedCents:number|null;
 basis:"documented"|"estimated"|"unknown";reason:string;evidence:string;
 discountBasisConfirmed:boolean;isNew?:boolean;
};
export type EstimateInput={referenceCents:number|null;referenceKind:"invoice"|"offer";lines:EstimateLine[];coverageComplete?:boolean};
type EstimateChange={position:string;referenceKey:string;referenceCents:number;estimatedCents:number;deltaCents:number;basis:string;reason:string;evidence:string};
type EstimateIssue={position:string;referenceKey:string;reason:string};

export function estimateInvoiceTotal(input: EstimateInput) {
 const base = input.referenceCents;
 const safe = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);
 const rows = Array.isArray(input.lines) ? input.lines : [];
 if (!safe(base) || base < 0 || !["invoice","offer"].includes(input.referenceKind)) return {status:"unavailable",estimatedCents:null,differenceCents:null,changes:[],unresolved:[],referenceKind:input.referenceKind,reason:"Reference net total not verified"};
 const ids = new Map<string,number>();
 for(const r of rows) if(typeof r.referenceKey==="string"&&r.referenceKey.trim())ids.set(r.referenceKey.trim(),(ids.get(r.referenceKey.trim())||0)+1);
 let total=BigInt(base);
 const changes: EstimateChange[]=[],unresolved: EstimateIssue[]=[];
 for(const r of rows){
   const key=typeof r.referenceKey==="string"?r.referenceKey.trim():"";
   const old=r.referenceCents, next=r.estimatedCents;
   const source=typeof r.evidence==="string"&&r.evidence.trim();
   const reason=typeof r.reason==="string"&&r.reason.trim();
   if(!key||ids.get(key)!==1||!safe(old)||!safe(next)||old<0||next<0||!source||!reason||!["documented","estimated"].includes(r.basis)||r.discountBasisConfirmed!==true||(r.isNew===true&&old!==0)){
      unresolved.push({position:r.position,referenceKey:key,reason:reason||"No reliable adjustment; original reference retained"});continue;
   }
   const delta=BigInt(next)-BigInt(old);
   total+=delta;
   changes.push({position:r.position,referenceKey:key,referenceCents:old,estimatedCents:next,deltaCents:Number(delta),basis:r.basis,reason,evidence:source});
 }
 // Unmapped reference positions remain in the baseline. Unpriced new work is not silently assigned zero.
 const estimated=Number(total),difference=Number(BigInt(base)-total);
 if(!safe(estimated)||estimated<0||!safe(difference))return {status:"unavailable",estimatedCents:null,differenceCents:null,changes:[],unresolved,referenceKind:input.referenceKind,reason:"Invalid aggregate"};
 return {status:"estimate",estimatedCents:estimated,differenceCents:difference,referenceCents:base,referenceKind:input.referenceKind,changes,unresolved,coverageComplete:input.coverageComplete===true&&unresolved.length===0,reason:changes.length?"Reference net total plus supported or explicitly estimated corrections":"Unadjusted reference; no reliable correction identified"};
}

// Future AI extraction contract (not yet connected):
// 1. Read the explicitly printed net total before VAT and prepayments.
// 2. Identify unique reference lines (document + page + position + occurrence).
// 3. Start with that entire net total. Retain unclear positions at reference amounts;
//    missing evidence does not mean zero. Record unpriced additional work as unresolved.
// 4. Correct quantities using Solstone and the agreed net rates. Convert units where
//    package sizes or dimensions are documented; mark uncertain matching as estimated.
// 5. Use both old and corrected effective amounts on the same discount basis, including
//    global discounts where applicable. Otherwise leave the line unchanged and flag it.
// 6. Do not double-count work/materials or a reference line. Zero reference is allowed
//    for a genuinely new separately billable item, never as a substitute for missing data.
// 7. Display estimatedCents as "Geschätzter Nettobetrag", never as a verified invoice.
//    differenceCents = reference - estimate; positive means reference exceeds estimate.
//    Retain strict verified calculation and manual approval as separate concepts.
// 8. If no corrections are supportable, clearly label the reference as unadjusted.
//    No API calls, database writes, UI imports or deployment actions in this module.
