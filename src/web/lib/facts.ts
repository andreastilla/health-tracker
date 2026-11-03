// "Lo sapevi?": short, well-established facts shown while the coach is working. Written by hand
// (no AI call, no cost); keep them prudent and verifiable, no miracle claims.

export type FactTopic = 'cibo' | 'allenamento'

export const FACTS: { topic: FactTopic; text: string }[] = [
  // Food
  { topic: 'cibo', text: 'Un grammo di grassi vale 9 kcal, proteine e carboidrati 4, l’alcol 7.' },
  {
    topic: 'cibo',
    text: 'Digerire le proteine costa energia: circa il 20–30% delle loro calorie se ne va nella digestione, contro il 5–10% dei carboidrati e lo 0–3% dei grassi.',
  },
  { topic: 'cibo', text: 'A parità di calorie, le proteine saziano più di carboidrati e grassi: per questo il piano parte da loro.' },
  {
    topic: 'cibo',
    text: 'Il peso sulla bilancia può cambiare di 1–2 kg da un giorno all’altro solo per acqua e sale: per questo l’app guarda la media di 7 giorni.',
  },
  { topic: 'cibo', text: 'Per perdere un chilo di grasso serve un deficit di circa 7700 kcal: è il numero che usa l’app per i target.' },
  { topic: 'cibo', text: 'Legumi e cereali si completano: insieme, come in pasta e fagioli, danno tutti gli aminoacidi essenziali.' },
  { topic: 'cibo', text: 'Lo yogurt greco viene filtrato: per questo ha due o tre volte le proteine di uno yogurt normale.' },
  { topic: 'cibo', text: 'Quasi metà delle proteine dell’uovo sta nel tuorlo, non solo nell’albume.' },
  { topic: 'cibo', text: 'Il Parmigiano Reggiano stagionato è praticamente privo di lattosio: lo consumano i batteri durante la stagionatura.' },
  { topic: 'cibo', text: 'Sgombro, sardine e alici sono tra le fonti più ricche di omega-3, e tra i pesci più economici.' },
  { topic: 'cibo', text: 'Un kiwi copre gran parte del fabbisogno giornaliero di vitamina C.' },
  { topic: 'cibo', text: 'La zucca ha circa 25 kcal per 100 g: tanto volume e sazietà per poche calorie.' },
  { topic: 'cibo', text: 'Agli adulti servono circa 25–30 g di fibre al giorno; la maggior parte delle persone ne mangia meno.' },
  { topic: 'cibo', text: 'Distribuire le proteine in 3–4 pasti, con 25–40 g ciascuno, aiuta i muscoli più che concentrarle in un pasto solo.' },
  { topic: 'cibo', text: 'Mentre il corpo smaltisce l’alcol, usa meno grassi come energia: l’alcol ha la precedenza.' },
  { topic: 'cibo', text: 'Dormire poco tende ad aumentare la fame il giorno dopo, soprattutto per i cibi più calorici.' },
  { topic: 'cibo', text: 'La frutta di stagione viene raccolta più matura e di solito costa meno: per questo il coach la segue.' },
  { topic: 'cibo', text: 'Il pomodoro arrivò in Europa dalle Americhe nel Cinquecento e per decenni fu coltivato soprattutto come pianta ornamentale.' },
  { topic: 'cibo', text: 'L’olio è il condimento più calorico: un cucchiaio sono circa 90 kcal. Al ristorante è la parte più difficile da stimare.' },
  { topic: 'cibo', text: 'La caffeina, circa 3 mg per kg un’ora prima, migliora la resistenza e la forza nella maggior parte delle persone.' },
  // Training
  { topic: 'allenamento', text: 'I muscoli non crescono mentre ti alleni, ma nei giorni di recupero dopo.' },
  { topic: 'allenamento', text: 'Il motore dei progressi è il sovraccarico progressivo: aggiungere poco alla volta carico, ripetizioni o serie.' },
  { topic: 'allenamento', text: 'Fermarsi a 1–3 ripetizioni dal cedimento dà risultati simili ad arrivarci, con molta meno fatica.' },
  { topic: 'allenamento', text: 'Sulla scala RPE, 8 vuol dire che potevi fare ancora circa 2 ripetizioni; 10 che non ne avevi più.' },
  { topic: 'allenamento', text: 'Allenare ogni muscolo almeno due volte a settimana tende a far crescere di più che una volta sola.' },
  { topic: 'allenamento', text: 'Il dolore muscolare del giorno dopo (DOMS) compare di solito tra 24 e 72 ore dopo, ed è normale.' },
  { topic: 'allenamento', text: 'A parità di peso il muscolo occupa meno volume del grasso: per questo le misure contano quanto la bilancia.' },
  { topic: 'allenamento', text: 'Correndo si brucia circa 1 kcal per ogni kg di peso per ogni km, quasi indipendentemente dalla velocità.' },
  { topic: 'allenamento', text: 'Una regola pratica per la corsa: non aumentare i km settimanali di più del 10% circa alla volta.' },
  {
    topic: 'allenamento',
    text: 'I 10.000 passi al giorno nascono da un contapassi giapponese degli anni ’60 chiamato “manpo-kei”, cioè “misuratore di 10.000 passi”.',
  },
  {
    topic: 'allenamento',
    text: 'Le calorie del movimento quotidiano (passi, scale, stare in piedi) possono variare di diverse centinaia al giorno tra una persona e l’altra.',
  },
  { topic: 'allenamento', text: 'Prima dei pesi, qualche serie leggera dello stesso esercizio scalda meglio di un lungo stretching statico.' },
  { topic: 'allenamento', text: 'Chi è all’inizio o torna ad allenarsi può perdere grasso e mettere muscolo insieme: è la ricomposizione.' },
]

// A shuffled order of the facts for the given topics, different on every wait.
export function factDeck(topics: readonly FactTopic[]) {
  const deck = FACTS.filter((f) => topics.includes(f.topic)).map((f) => f.text)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}
