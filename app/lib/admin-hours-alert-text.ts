import { normalizeAppLanguage } from "./language";

type AlertPayload = {kind:string;worker_name:string;work_date:string;hours:number|null};
export function infoMessageText(message:{message:string;alert?:AlertPayload|null},language:unknown):string{
  const a=message.alert;
  if(!a)return message.message;
  const lang=normalizeAppLanguage(language);
  const date=a.work_date.split("-").reverse().join(".");
  const hours=new Intl.NumberFormat(lang==="ba"?"bs-BA":lang==="cz"?"cs-CZ":lang,{maximumFractionDigits:2}).format(Number(a.hours??0));
  const missing={
    de:`${a.worker_name}: Arbeitsstunden für den ${date} fehlen.`,
    ba:`${a.worker_name}: nisu uneseni radni sati za ${date}.`,
    en:`${a.worker_name}: working hours for ${date} are missing.`,
    uz:`${a.worker_name}: ${date} uchun ish soatlari kiritilmagan.`,
    cz:`${a.worker_name}: chybí pracovní hodiny za ${date}.`
  };
  const overtime={
    de:`${a.worker_name}: ${hours} Netto-Arbeitsstunden am ${date} (über 8,5 Std.).`,
    ba:`${a.worker_name}: ${hours} neto radnih sati za ${date} (više od 8,5 sati).`,
    en:`${a.worker_name}: ${hours} net working hours on ${date} (over 8.5 hours).`,
    uz:`${a.worker_name}: ${date} kuni ${hours} sof ish soati (8,5 soatdan ortiq).`,
    cz:`${a.worker_name}: ${hours} čistých pracovních hodin dne ${date} (více než 8,5 h).`
  };
  return a.kind==="missing"?missing[lang]:overtime[lang];
}
