import { productivityQuestions, ceramicMovementQuestions, type ProductivityKind, type ProductivityMeasurements, type CeramicMovement, type QuestionKey, type MovementKey } from "./productivity-questions";

export type DialogueQuestion = { field: QuestionKey | MovementKey; category: "productivity" | "material"; prompt: string };
type Locale = "ba" | "de" | "uz" | "en" | "cz";

const productivity: Record<QuestionKey, Record<Locale, string>> = {
  work_name: {ba:"Kako se zove posao koji si radio?",de:"Wie heißt die ausgeführte Arbeit?",uz:"Qaysi ishni bajardingiz?",en:"What work did you perform?",cz:"Jakou práci jste provedl?"},
  unit: {ba:"U kojoj jedinici mjerimo posao: m², dužni metri, sati ili komadi?",de:"In welcher Einheit: m², Laufmeter, Stunden oder Stück?",uz:"O'lchov birligi qaysi: m², metr, soat yoki dona?",en:"Which unit: m², linear metres, hours or pieces?",cz:"Jaká jednotka: m², běžné metry, hodiny nebo kusy?"},
  floor_length: {ba:"Kolika je dužina površine u metrima?",de:"Wie lang ist der Boden in Metern?",uz:"Pol uzunligi necha metr?",en:"What is the floor length in metres?",cz:"Jaká je délka podlahy v metrech?"},
  floor_width: {ba:"Kolika je širina površine u metrima?",de:"Wie breit ist der Boden in Metern?",uz:"Pol kengligi necha metr?",en:"What is the floor width in metres?",cz:"Jaká je šířka podlahy v metrech?"},
  wall_orientation: {ba:"Koji zid, gledano od ulaznih vrata: lijevi, desni, prednji ili zid s vratima?",de:"Welche Wand, vom Eingang aus gesehen: links, rechts, vorne oder die Türwand?",uz:"Kirish eshigidan qaraganda qaysi devor: chap, o‘ng, old yoki eshik tomoni?",en:"Which wall, viewed from the entrance: left, right, front or entrance wall?",cz:"Která stěna od vstupu: levá, pravá, přední nebo vstupní?"},
  wall_length: {ba:"Kolika je dužina površine u metrima?",de:"Wie lang ist die Fläche in Metern?",uz:"Yuza uzunligi necha metr?",en:"What is the surface length in metres?",cz:"Jaká je délka plochy v metrech?"},
  wall_height: {ba:"Kolika je visina površine u metrima?",de:"Wie hoch ist die Fläche in Metern?",uz:"Yuza balandligi necha metr?",en:"What is the surface height in metres?",cz:"Jaká je výška plochy v metrech?"},
  area: {ba:"Znaš li ukupnu površinu u kvadratnim metrima?",de:"Kennst du die gesamte Fläche in Quadratmetern?",uz:"Umumiy maydon necha kvadrat metr?",en:"Do you know the total area in square metres?",cz:"Znáte celkovou plochu v metrech čtverečních?"},
  linear_metres: {ba:"Koliko dužnih metara si uradio?",de:"Wie viele Laufmeter hast du ausgeführt?",uz:"Necha pogon metr ish bajardingiz?",en:"How many linear metres did you complete?",cz:"Kolik běžných metrů jste provedl?"},
  duration: {ba:"Koliko je minuta trajao taj posao?",de:"Wie viele Minuten hat die Arbeit gedauert?",uz:"Bu ish necha daqiqa davom etdi?",en:"How many minutes did the work take?",cz:"Kolik minut práce trvala?"},
  ceramic_name: {ba:"Koji je naziv keramike? Ako ne znaš, reci 'ne znam'.",de:"Wie heißt die Fliese? Wenn du es nicht weißt, sag 'weiß ich nicht'.",uz:"Plitka nomi nima? Bilmasangiz, 'bilmayman' deng.",en:"What is the tile name? If unknown, say 'I don't know'.",cz:"Jak se dlaždice jmenuje? Pokud nevíte, řekněte 'nevím'."},
  ceramic_format: {ba:"Koji je format keramike, na primjer 60 puta 120 centimetara?",de:"Welches Fliesenformat, zum Beispiel 60 mal 120 Zentimeter?",uz:"Plitka o'lchami qanday, masalan 60 ga 120?",en:"What is the tile format, for example 60 by 120 centimetres?",cz:"Jaký je formát dlaždic, například 60 krát 120 centimetrů?"}
};
const material: Record<MovementKey, Record<Locale, string>> = {
  takenCartons:{ba:"Koliko kartona keramike si preuzeo?",de:"Wie viele Kartons Fliesen hast du übernommen?",uz:"Necha quti plitka oldingiz?",en:"How many cartons of tiles did you take?",cz:"Kolik kartonů dlaždic jste převzal?"},
  consumedCartons:{ba:"Koliko kartona si potrošio?",de:"Wie viele Kartons hast du verbraucht?",uz:"Necha quti ishlatdingiz?",en:"How many cartons did you use?",cz:"Kolik kartonů jste spotřeboval?"},
  reservedOnSiteCartons:{ba:"Koliko kartona je ostalo na gradilištu?",de:"Wie viele Kartons sind auf der Baustelle geblieben?",uz:"Qurilishda necha quti qoldi?",en:"How many cartons remain on site?",cz:"Kolik kartonů zůstalo na stavbě?"},
  returnedToCompanyCartons:{ba:"Koliko kartona si vratio u firmu?",de:"Wie viele Kartons hast du in die Firma zurückgebracht?",uz:"Firmaga necha quti qaytardingiz?",en:"How many cartons did you return to the company?",cz:"Kolik kartonů jste vrátil do firmy?"}
};
export function nextDialogueQuestion(input: { language: string; kind: ProductivityKind; measurements: ProductivityMeasurements; ceramicWork: boolean; movement: CeramicMovement }): DialogueQuestion | null {
  const language: Locale = input.language in {ba:1,de:1,uz:1,en:1,cz:1} ? input.language as Locale : "ba";
  const missingWork = productivityQuestions(input.kind, input.measurements, input.ceramicWork);
  if (missingWork.length) {
    const field = missingWork[0];
    return { field, category:"productivity", prompt:productivity[field][language] };
  }
  if (false && input.ceramicWork) {
    const missingMaterial = ceramicMovementQuestions(input.movement);
    if (missingMaterial.length) {
      const field = missingMaterial[0];
      return { field, category:"material", prompt:material[field][language] };
    }
  }
  return null;
}
