/*
  How to do each catalog exercise well: the key cue, the steps and the mistakes to avoid.
  Reference data like the exercise names (Italian only until SPEC §10 phase 5), keyed by the catalog name;
  exercises the person made themselves have none.
*/
export type ExerciseTips = {
  // The one thing to keep in mind during the set.
  cue: string
  // Execution, step by step.
  how: string[]
  // What not to do, each with why.
  mistakes: string[]
}

export const EXERCISE_TIPS: Record<string, ExerciseTips> = {
  'Squat con bilanciere': {
    cue: 'Petto alto e ginocchia che seguono le punte dei piedi.',
    how: [
      'Bilanciere sui trapezi, mani appena più larghe delle spalle, scapole strette.',
      'Piedi alla larghezza delle spalle, punte leggermente in fuori.',
      'Scendi spingendo indietro le anche e piegando le ginocchia insieme, fino a cosce almeno parallele.',
      'Risali spingendo con tutto il piede, busto e anche che salgono insieme.',
    ],
    mistakes: [
      'Ginocchia che cadono verso l’interno: carico sulle ginocchia invece che su glutei e cosce.',
      'Talloni che si alzano: il peso va sulle punte e perdi equilibrio.',
      'Schiena che si arrotonda in basso: fermati prima, dove riesci a tenerla dritta.',
    ],
  },
  'Panca piana con bilanciere': {
    cue: 'Scapole strette e basse, piedi piantati a terra.',
    how: [
      'Sdraiato con gli occhi sotto il bilanciere, glutei e scapole appoggiati alla panca.',
      'Presa poco più larga delle spalle, polsi dritti sopra i gomiti.',
      'Scendi in 2–3 secondi fino a sfiorare il petto, all’altezza dei capezzoli.',
      'Spingi su e leggermente indietro, verso la posizione di partenza.',
    ],
    mistakes: [
      'Gomiti aperti a 90°: stressi le spalle. Tienili a 45–70° dal busto.',
      'Far rimbalzare il bilanciere sul petto: perdi il controllo e il lavoro del petto.',
      'Sollevare i glutei dalla panca per spingere di più.',
    ],
  },
  'Military press': {
    cue: 'Glutei e addome contratti: il busto non si inarca.',
    how: [
      'In piedi, bilanciere appoggiato sulle clavicole, presa alla larghezza delle spalle.',
      'Stringi glutei e addome, gomiti appena davanti al bilanciere.',
      'Spingi il bilanciere in verticale, spostando la testa indietro per farlo passare.',
      'In cima la testa torna sotto il bilanciere, braccia tese. Scendi controllando.',
    ],
    mistakes: [
      'Inarcare la schiena per spingere: carico sulla zona lombare.',
      'Spingere il bilanciere in avanti invece che in verticale.',
      'Usare le gambe per dare slancio: diventa un altro esercizio.',
    ],
  },
  Plank: {
    cue: 'Una linea dritta dalla testa ai talloni.',
    how: [
      'Avambracci a terra, gomiti sotto le spalle.',
      'Gambe tese, appoggio sulle punte dei piedi.',
      'Stringi glutei e addome, come se dovessi ricevere un pugno sulla pancia.',
      'Respira in modo regolare e tieni la posizione.',
    ],
    mistakes: ['Anche che cedono verso il basso: carico sulla schiena.', 'Sedere troppo alto: l’addome lavora poco.', 'Trattenere il respiro.'],
  },
  'Stacco rumeno': {
    cue: 'Le anche vanno indietro, non giù.',
    how: [
      'In piedi, bilanciere davanti alle cosce, presa alla larghezza delle spalle.',
      'Ginocchia leggermente piegate e ferme per tutta la ripetizione.',
      'Spingi le anche indietro e fai scendere il bilanciere lungo le cosce, schiena dritta.',
      'Scendi finché senti tirare i femorali, di solito sotto le ginocchia, poi risali spingendo le anche avanti.',
    ],
    mistakes: [
      'Schiena che si arrotonda per scendere di più.',
      'Bilanciere che si allontana dalle gambe: il peso tira sulla schiena.',
      'Piegare troppo le ginocchia: diventa uno stacco normale.',
    ],
  },
  'Rematore con bilanciere': {
    cue: 'Tira con i gomiti verso i fianchi.',
    how: [
      'Busto inclinato in avanti a circa 45°, schiena dritta, ginocchia leggermente piegate.',
      'Presa poco più larga delle spalle, braccia tese verso il basso.',
      'Tira il bilanciere verso la parte bassa del petto, stringendo le scapole.',
      'Scendi controllando fino a braccia tese.',
    ],
    mistakes: ['Alzare il busto a ogni ripetizione per aiutarsi.', 'Schiena arrotondata.', 'Tirare solo con le braccia, senza stringere le scapole.'],
  },
  'Lat machine': {
    cue: 'Petto verso la sbarra, scapole giù.',
    how: [
      'Seduto con le cosce bloccate sotto i rulli, presa più larga delle spalle.',
      'Busto appena inclinato indietro, petto in fuori.',
      'Porta la sbarra al petto alto abbassando le scapole e i gomiti.',
      'Risali controllando fino a braccia tese.',
    ],
    mistakes: [
      'Portare la sbarra dietro la nuca: stress per le spalle.',
      'Dondolare il busto per tirare giù il peso.',
      'Fermarsi a metà: le braccia devono tornare tese.',
    ],
  },
  'Curl con manubri': {
    cue: 'Gomiti fermi ai fianchi.',
    how: [
      'In piedi, manubri lungo i fianchi, palmi in avanti.',
      'Piega i gomiti e porta i manubri verso le spalle.',
      'Stringi i bicipiti in cima per un istante.',
      'Scendi in 2–3 secondi fino a braccia tese.',
    ],
    mistakes: ['Dondolare il busto per dare slancio.', 'Gomiti che vanno avanti mentre sali: lavorano le spalle.', 'Scendere a metà: il bicipite lavora meno.'],
  },
  'Hip thrust': {
    cue: 'Spingi con i talloni e stringi i glutei in cima.',
    how: [
      'Parte alta della schiena appoggiata alla panca, bilanciere sulle anche (con un cuscinetto).',
      'Piedi a terra alla larghezza delle anche, tibie verticali in cima.',
      'Spingi con i talloni e solleva le anche fino ad allineare spalle, anche e ginocchia.',
      'Tieni un istante stringendo i glutei, poi scendi controllando.',
    ],
    mistakes: [
      'Inarcare la schiena in cima invece di estendere le anche.',
      'Piedi troppo lontani: lavorano i femorali più dei glutei.',
      'Mento in alto: guarda avanti, la testa segue il busto.',
    ],
  },
  'Stacco da terra': {
    cue: 'Bilanciere vicino alle gambe, schiena dritta dall’inizio alla fine.',
    how: [
      'Piedi alla larghezza delle anche, bilanciere sopra la metà del piede.',
      'Afferra il bilanciere appena fuori dalle gambe, anche più alte delle ginocchia, schiena dritta.',
      'Spingi il pavimento con le gambe e porta il bilanciere su lungo tibie e cosce.',
      'In cima anche e ginocchia tese insieme; scendi rifacendo lo stesso percorso.',
    ],
    mistakes: [
      'Schiena che si arrotonda per staccare il peso: carico sui dischi della colonna.',
      'Bilanciere lontano dalle gambe: il peso tira sulla schiena.',
      'Inarcarsi all’indietro in cima: basta stare dritti.',
    ],
  },
  'Goblet squat': {
    cue: 'Manubrio stretto al petto, gomiti tra le ginocchia.',
    how: [
      'Tieni un manubrio o un kettlebell in verticale contro il petto.',
      'Piedi poco più larghi delle spalle, punte leggermente in fuori.',
      'Scendi tra le gambe tenendo il busto dritto, finché i gomiti sfiorano le ginocchia.',
      'Risali spingendo con tutto il piede.',
    ],
    mistakes: ['Peso che si allontana dal petto: il busto cade in avanti.', 'Ginocchia che cadono verso l’interno.', 'Talloni che si alzano in fondo.'],
  },
  'Affondi con manubri': {
    cue: 'Busto dritto e passo lungo abbastanza.',
    how: [
      'In piedi con un manubrio per mano lungo i fianchi.',
      'Fai un passo avanti e scendi finché entrambe le ginocchia sono piegate a circa 90°.',
      'Il ginocchio dietro arriva vicino a terra senza toccarla.',
      'Spingi con il piede davanti per tornare in piedi, poi cambia gamba.',
    ],
    mistakes: [
      'Passo troppo corto: il ginocchio davanti va molto oltre la punta del piede.',
      'Ginocchio davanti che cade verso l’interno.',
      'Busto che si piega in avanti.',
    ],
  },
  'Stacco rumeno con manubri': {
    cue: 'Le anche vanno indietro, i manubri restano vicini alle gambe.',
    how: [
      'In piedi, manubri davanti alle cosce, ginocchia leggermente piegate.',
      'Spingi le anche indietro e fai scorrere i manubri lungo le gambe.',
      'Scendi finché senti tirare i femorali, schiena sempre dritta.',
      'Risali spingendo le anche avanti e stringendo i glutei.',
    ],
    mistakes: ['Schiena arrotondata per scendere di più.', 'Manubri che si allontanano dalle gambe.', 'Piegare troppo le ginocchia.'],
  },
  'Panca con manubri': {
    cue: 'Scapole strette, manubri che scendono ai lati del petto.',
    how: [
      'Sdraiato sulla panca, piedi a terra, manubri sopra il petto.',
      'Scendi in 2–3 secondi con i gomiti a 45–70° dal busto.',
      'Fermati quando i manubri arrivano ai lati del petto.',
      'Spingi su avvicinando i manubri, senza farli sbattere.',
    ],
    mistakes: ['Gomiti aperti a 90°: stress per le spalle.', 'Scendere a metà: il petto lavora meno.', 'Polsi piegati all’indietro sotto il peso.'],
  },
  'Panca inclinata con manubri': {
    cue: 'Gomiti a 45° dal busto, non aperti.',
    how: [
      'Schienale inclinato, glutei e scapole appoggiati, piedi a terra.',
      'Manubri sopra le spalle, gomiti a 45–60° dal busto.',
      'Scendi in 2–3 secondi fino ai lati del petto alto, avambracci verticali.',
      'Spingi su e leggermente verso l’interno.',
    ],
    mistakes: ['Gomiti troppo aperti: carico sulla spalla invece che sul petto.', 'Perdere le scapole strette in cima.', 'Rimbalzare in basso.'],
  },
  'Lento avanti con manubri': {
    cue: 'Addome contratto, i manubri salgono in verticale.',
    how: [
      'Seduto o in piedi, manubri all’altezza delle spalle, palmi in avanti.',
      'Stringi addome e glutei, schiena dritta.',
      'Spingi i manubri sopra la testa fino a braccia quasi tese.',
      'Scendi controllando fino all’altezza delle orecchie.',
    ],
    mistakes: ['Inarcare la schiena per spingere.', 'Manubri che vanno in avanti invece che in alto.', 'Scendere troppo poco: la spalla lavora a metà.'],
  },
  'Rematore con manubrio': {
    cue: 'Tira il gomito verso il fianco, non verso l’alto.',
    how: [
      'Una mano e un ginocchio sulla panca, schiena dritta e parallela a terra.',
      'Manubrio a braccio teso sotto la spalla.',
      'Tira il manubrio verso il fianco, stringendo la scapola.',
      'Scendi controllando fino a braccio teso.',
    ],
    mistakes: ['Ruotare il busto per sollevare il peso.', 'Tirare con il bicipite invece che con la schiena.', 'Schiena che si arrotonda.'],
  },
  'Alzate laterali': {
    cue: 'Sali con i gomiti, fino all’altezza delle spalle.',
    how: [
      'In piedi, manubri lungo i fianchi, gomiti appena piegati.',
      'Solleva le braccia di lato guidando con i gomiti.',
      'Fermati quando le braccia sono parallele a terra.',
      'Scendi lentamente, in 2–3 secondi.',
    ],
    mistakes: ['Dare slancio con il busto.', 'Salire oltre le spalle: lavorano i trapezi più delle spalle.', 'Peso troppo alto: si perde il controllo.'],
  },
  'French press': {
    cue: 'Gomiti fermi, si muovono solo gli avambracci.',
    how: [
      'Sdraiato sulla panca, manubri sopra il petto a braccia tese.',
      'Piega solo i gomiti e porta i manubri ai lati della testa.',
      'Gomiti che puntano verso il soffitto per tutta la ripetizione.',
      'Torna su stendendo le braccia.',
    ],
    mistakes: ['Gomiti che si aprono verso l’esterno.', 'Muovere le spalle: lavorano meno i tricipiti.', 'Scendere di colpo verso la testa.'],
  },
  'Kettlebell swing': {
    cue: 'È una spinta di anche, non un’alzata con le braccia.',
    how: [
      'Piedi poco più larghi delle spalle, kettlebell davanti a te.',
      'Spingi le anche indietro e porta il kettlebell tra le gambe, schiena dritta.',
      'Spingi le anche avanti con forza: il kettlebell sale fino all’altezza del petto.',
      'Lascialo ricadere e accompagnalo tra le gambe per la ripetizione dopo.',
    ],
    mistakes: ['Sollevare il peso con le braccia o le spalle.', 'Piegare le ginocchia come in uno squat.', 'Schiena arrotondata quando il peso scende.'],
  },
  'Pulley basso': {
    cue: 'Petto in fuori, tira verso l’ombelico.',
    how: [
      'Seduto con i piedi sulla pedana, ginocchia leggermente piegate.',
      'Busto dritto, braccia tese verso la maniglia.',
      'Tira la maniglia verso l’ombelico stringendo le scapole.',
      'Torna avanti allungando le braccia, senza piegare la schiena.',
    ],
    mistakes: ['Dondolare il busto avanti e indietro.', 'Schiena che si arrotonda in avanti.', 'Spalle che salgono verso le orecchie.'],
  },
  'Leg press': {
    cue: 'Ginocchia nella direzione dei piedi, schiena incollata allo schienale.',
    how: [
      'Piedi sulla pedana alla larghezza delle spalle.',
      'Sblocca la pedana e scendi piegando le ginocchia verso il petto.',
      'Fermati prima che il bacino si stacchi dallo schienale.',
      'Spingi con tutto il piede fino a gambe quasi tese.',
    ],
    mistakes: ['Bloccare le ginocchia a gambe tese in cima.', 'Bacino che si solleva in basso: carico sulla schiena.', 'Ginocchia che cadono verso l’interno.'],
  },
  'Leg curl': {
    cue: 'Movimento lento, soprattutto quando torni.',
    how: [
      'Regola la macchina con il rullo sopra le caviglie.',
      'Anche ferme sul sedile o sulla panca.',
      'Piega le ginocchia portando il rullo verso i glutei.',
      'Torna in 2–3 secondi fino a gambe quasi tese.',
    ],
    mistakes: ['Sollevare le anche per aiutarsi.', 'Lasciar cadere il peso al ritorno.', 'Fare solo metà movimento.'],
  },
  'Leg extension': {
    cue: 'Stringi le cosce in cima per un istante.',
    how: [
      'Schiena appoggiata, ginocchia allineate al perno della macchina.',
      'Rullo sopra le caviglie.',
      'Stendi le gambe fino in fondo, tieni un istante.',
      'Scendi controllando in 2–3 secondi.',
    ],
    mistakes: ['Dare slancio: il peso sale da solo.', 'Staccare i glutei dal sedile.', 'Peso troppo alto: le ginocchia soffrono.'],
  },
  'Croci ai cavi': {
    cue: 'Braccia leggermente piegate e ferme, come ad abbracciare un albero.',
    how: [
      'In piedi al centro dei cavi, un passo avanti, busto appena inclinato.',
      'Maniglie in mano, gomiti leggermente piegati.',
      'Porta le mani davanti al petto con un arco ampio.',
      'Torna indietro lentamente finché senti allungare il petto.',
    ],
    mistakes: ['Piegare e stendere i gomiti: diventa una spinta.', 'Andare troppo indietro: stress per le spalle.', 'Usare il busto per tirare.'],
  },
  'Pushdown ai cavi': {
    cue: 'Gomiti incollati ai fianchi.',
    how: [
      'In piedi davanti al cavo alto, presa sulla barra o sulla corda.',
      'Gomiti piegati ai fianchi, busto appena inclinato.',
      'Spingi verso il basso fino a braccia tese.',
      'Torna su controllando, senza muovere i gomiti.',
    ],
    mistakes: ['Gomiti che si alzano e vanno avanti.', 'Usare il peso del corpo per spingere.', 'Tornare su di colpo.'],
  },
  'Face pull': {
    cue: 'Tira la corda verso la fronte, gomiti alti.',
    how: [
      'Cavo all’altezza della testa, corda con i pollici verso di te.',
      'Fai un passo indietro, braccia tese.',
      'Tira la corda verso la fronte aprendo le mani ai lati del viso.',
      'Stringi le scapole un istante, poi torna controllando.',
    ],
    mistakes: [
      'Gomiti bassi: lavora il dorso invece delle spalle posteriori.',
      'Inclinarsi all’indietro per tirare.',
      'Peso troppo alto: il movimento si accorcia.',
    ],
  },
  'Calf raise': {
    cue: 'Sali più in alto che puoi e scendi lento.',
    how: [
      'In piedi con le punte su un gradino, talloni fuori, manubri in mano.',
      'Sali sulle punte più in alto che puoi.',
      'Tieni un istante in cima.',
      'Scendi lentamente sotto il livello del gradino.',
    ],
    mistakes: ['Rimbalzare in basso.', 'Piegare le ginocchia per aiutarsi.', 'Fare solo metà movimento.'],
  },
  Piegamenti: {
    cue: 'Corpo dritto come una tavola dalla testa ai talloni.',
    how: [
      'Mani a terra poco più larghe delle spalle, gambe tese.',
      'Stringi glutei e addome.',
      'Scendi con il petto verso il pavimento, gomiti a circa 45° dal busto.',
      'Spingi fino a braccia tese, mantenendo il corpo dritto.',
    ],
    mistakes: ['Anche che cedono o sedere in alto.', 'Gomiti aperti a 90°: stress per le spalle.', 'Scendere a metà.'],
  },
  'Piegamenti inclinati': {
    cue: 'Corpo dritto, più è alto l’appoggio più è facile.',
    how: [
      'Mani su una panca, un tavolo o un muretto, poco più larghe delle spalle.',
      'Piedi indietro, corpo dritto dalla testa ai talloni.',
      'Scendi con il petto verso il bordo, gomiti a 45°.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Anche che cedono.', 'Testa che va avanti prima del petto.', 'Appoggio instabile che si sposta.'],
  },
  'Piegamenti a braccia larghe': {
    cue: 'Mani larghe ma gomiti sopra i polsi in basso.',
    how: [
      'Mani a terra a circa una volta e mezza la larghezza delle spalle.',
      'Corpo dritto, addome contratto.',
      'Scendi finché il petto è vicino al pavimento.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Mani troppo larghe: stress per le spalle.', 'Anche che cedono.', 'Scendere a metà.'],
  },
  'Piegamenti a diamante': {
    cue: 'Gomiti stretti lungo i fianchi.',
    how: [
      'Mani vicine sotto il petto, pollici e indici a formare un rombo.',
      'Corpo dritto, gambe tese.',
      'Scendi con il petto verso le mani, gomiti che sfiorano i fianchi.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Gomiti che si aprono di lato.', 'Anche che cedono.', 'Polsi doloranti: allarga un po’ le mani.'],
  },
  'Piegamenti con piedi rialzati': {
    cue: 'Addome contratto: la schiena non deve cedere.',
    how: [
      'Piedi su una sedia o un gradino, mani a terra alla larghezza delle spalle.',
      'Corpo dritto dai talloni alla testa.',
      'Scendi con il petto verso il pavimento, gomiti a 45°.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Anche che cedono verso il basso.', 'Testa che va verso terra prima del petto.', 'Appoggio dei piedi instabile.'],
  },
  Trazioni: {
    cue: 'Petto verso la sbarra, scapole giù.',
    how: [
      'Appeso alla sbarra, presa poco più larga delle spalle, palmi in avanti.',
      'Abbassa le scapole prima di piegare le braccia.',
      'Tira fino a portare il mento sopra la sbarra.',
      'Scendi controllando fino a braccia tese.',
    ],
    mistakes: ['Dondolare o calciare con le gambe.', 'Fermarsi a metà discesa.', 'Spalle che salgono verso le orecchie.'],
  },
  'Trazioni assistite con elastico': {
    cue: 'Stessa tecnica delle trazioni, l’elastico aiuta solo in basso.',
    how: [
      'Aggancia l’elastico alla sbarra e appoggiaci un piede o un ginocchio.',
      'Presa poco più larga delle spalle.',
      'Abbassa le scapole e tira fino al mento sopra la sbarra.',
      'Scendi lentamente fino a braccia tese.',
    ],
    mistakes: ['Rimbalzare sull’elastico in basso.', 'Fare solo la metà alta del movimento.', 'Elastico troppo forte: lavori poco.'],
  },
  'Rematore inverso': {
    cue: 'Corpo dritto, tira il petto verso la sbarra.',
    how: [
      'Sotto una sbarra bassa o un tavolo robusto, presa alla larghezza delle spalle.',
      'Corpo dritto dai talloni alle spalle, talloni a terra.',
      'Tira il petto verso la sbarra stringendo le scapole.',
      'Scendi controllando fino a braccia tese.',
    ],
    mistakes: ['Anche che cedono verso terra.', 'Tirare solo con le braccia.', 'Mento in avanti invece del petto.'],
  },
  'Dip alla sedia': {
    cue: 'Spalle basse, gomiti che puntano indietro.',
    how: [
      'Mani sul bordo di una sedia stabile dietro di te, dita in avanti.',
      'Gambe davanti, glutei vicino alla sedia.',
      'Scendi piegando i gomiti fino a circa 90°.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Scendere troppo: stress per le spalle.', 'Gomiti che si aprono di lato.', 'Sedia che scivola: appoggiala a un muro.'],
  },
  'Squat a corpo libero': {
    cue: 'Siediti indietro, petto alto.',
    how: [
      'Piedi alla larghezza delle spalle, punte leggermente in fuori.',
      'Braccia avanti per l’equilibrio.',
      'Scendi spingendo indietro le anche, fino a cosce almeno parallele.',
      'Risali spingendo con tutto il piede.',
    ],
    mistakes: ['Ginocchia che cadono verso l’interno.', 'Talloni che si alzano.', 'Busto che crolla in avanti.'],
  },
  Affondi: {
    cue: 'Busto dritto, scendi in verticale.',
    how: [
      'In piedi, mani sui fianchi.',
      'Fai un passo avanti e scendi finché entrambe le ginocchia sono a circa 90°.',
      'Il ginocchio dietro arriva vicino a terra.',
      'Spingi con il piede davanti e torna in piedi; alterna le gambe.',
    ],
    mistakes: ['Passo troppo corto.', 'Ginocchio davanti che cade verso l’interno.', 'Busto che si piega in avanti.'],
  },
  'Squat bulgaro': {
    cue: 'Il peso sta sulla gamba davanti.',
    how: [
      'Piede dietro appoggiato su una panca o una sedia, collo del piede in giù.',
      'Piede davanti abbastanza lontano da scendere dritto.',
      'Scendi in verticale finché la coscia davanti è parallela a terra.',
      'Spingi con il tallone davanti per risalire.',
    ],
    mistakes: ['Spingere con la gamba dietro.', 'Ginocchio davanti che cade verso l’interno.', 'Piede davanti troppo vicino alla panca.'],
  },
  'Ponte glutei': {
    cue: 'Spingi con i talloni e stringi i glutei in cima.',
    how: [
      'Sdraiato sulla schiena, ginocchia piegate, piedi a terra alla larghezza delle anche.',
      'Braccia lungo i fianchi.',
      'Solleva il bacino fino ad allineare spalle, anche e ginocchia.',
      'Tieni un istante, poi scendi controllando.',
    ],
    mistakes: ['Inarcare la schiena in cima.', 'Spingere con le punte invece che con i talloni.', 'Ginocchia che si aprono o si chiudono.'],
  },
  'Plank laterale': {
    cue: 'Anche alte, corpo dritto di lato.',
    how: [
      'Sdraiato su un fianco, avambraccio a terra con il gomito sotto la spalla.',
      'Gambe tese una sopra l’altra.',
      'Solleva le anche finché il corpo è dritto dalla testa ai piedi.',
      'Tieni la posizione respirando, poi cambia lato.',
    ],
    mistakes: ['Anche che cedono verso il basso.', 'Spalla che sprofonda: spingi via il pavimento.', 'Busto che ruota in avanti.'],
  },
  'Hollow hold': {
    cue: 'Zona lombare premuta a terra, sempre.',
    how: [
      'Sdraiato sulla schiena, braccia oltre la testa.',
      'Premi la zona lombare contro il pavimento.',
      'Solleva spalle e gambe tese di pochi centimetri.',
      'Tieni la posizione respirando.',
    ],
    mistakes: ['Schiena che si stacca da terra: alza un po’ le gambe.', 'Trattenere il respiro.', 'Collo teso: guarda verso le gambe.'],
  },
  'Dead bug': {
    cue: 'Schiena ferma a terra mentre braccia e gambe si muovono.',
    how: [
      'Sdraiato sulla schiena, braccia verso il soffitto, ginocchia a 90° sopra le anche.',
      'Premi la zona lombare a terra.',
      'Allunga insieme il braccio destro dietro la testa e la gamba sinistra.',
      'Torna al centro e ripeti dall’altro lato.',
    ],
    mistakes: ['Schiena che si inarca quando allunghi.', 'Muoversi troppo in fretta.', 'Trattenere il respiro.'],
  },
  'Mountain climber': {
    cue: 'Spalle sopra le mani e anche basse.',
    how: [
      'Posizione di piegamento a braccia tese.',
      'Porta un ginocchio verso il petto.',
      'Cambia gamba in modo rapido, come se corressi.',
      'Mantieni le anche all’altezza delle spalle.',
    ],
    mistakes: ['Sedere troppo alto.', 'Spalle che vanno dietro le mani.', 'Piedi che toccano appena: porta davvero il ginocchio al petto.'],
  },
  Burpees: {
    cue: 'Ritmo costante, schiena dritta quando scendi.',
    how: [
      'In piedi, accosciati e appoggia le mani a terra.',
      'Salta con i piedi indietro in posizione di piegamento e fai un piegamento.',
      'Riporta i piedi vicino alle mani con un saltello.',
      'Salta in alto con le braccia sopra la testa.',
    ],
    mistakes: [
      'Anche che cedono nella posizione di piegamento.',
      'Atterrare rigidi: piega le ginocchia.',
      'Partire troppo forte e fermarsi dopo poche ripetizioni.',
    ],
  },
  'Rematore con elastico': {
    cue: 'Stringi le scapole alla fine di ogni tirata.',
    how: [
      'Elastico fissato davanti a te all’altezza del petto, o sotto i piedi da seduto.',
      'Busto dritto, braccia tese.',
      'Tira verso l’ombelico portando i gomiti indietro.',
      'Torna avanti controllando la tensione.',
    ],
    mistakes: ['Inclinarsi all’indietro per tirare.', 'Spalle che salgono.', 'Lasciare andare l’elastico di colpo.'],
  },
  'Pike push-up': {
    cue: 'La testa scende davanti alle mani.',
    how: [
      'Mani a terra, anche in alto: il corpo forma una V rovesciata.',
      'Gambe tese o leggermente piegate.',
      'Piega i gomiti e porta la testa verso terra davanti alle mani.',
      'Spingi fino a braccia tese.',
    ],
    mistakes: ['Anche che scendono: diventa un piegamento normale.', 'Gomiti che si aprono di lato.', 'Testa che scende tra le mani invece che davanti.'],
  },
  'Lat pulldown con elastico': {
    cue: 'Porta i gomiti verso i fianchi.',
    how: [
      'Elastico fissato in alto, inginocchiato o seduto sotto.',
      'Braccia tese sopra la testa.',
      'Tira verso il petto abbassando scapole e gomiti.',
      'Torna su controllando.',
    ],
    mistakes: ['Inclinarsi troppo all’indietro.', 'Spalle che salgono.', 'Lasciare andare l’elastico di colpo.'],
  },
  'Alzate laterali con elastico': {
    cue: 'Sali con i gomiti, fino all’altezza delle spalle.',
    how: [
      'Elastico sotto i piedi, estremità in mano.',
      'Gomiti appena piegati.',
      'Solleva le braccia di lato fino all’altezza delle spalle.',
      'Scendi lentamente.',
    ],
    mistakes: ['Slancio con il busto.', 'Salire oltre le spalle.', 'Spalle che salgono verso le orecchie.'],
  },
  'Curl con elastico': {
    cue: 'Gomiti fermi ai fianchi.',
    how: [
      'Elastico sotto i piedi, estremità in mano, palmi in avanti.',
      'Gomiti vicini ai fianchi.',
      'Piega i gomiti portando le mani verso le spalle.',
      'Scendi lentamente fino a braccia tese.',
    ],
    mistakes: ['Dondolare il busto.', 'Gomiti che vanno avanti.', 'Lasciare andare l’elastico di colpo.'],
  },
  'Calf raise a corpo libero': {
    cue: 'Sali più in alto che puoi e scendi lento.',
    how: [
      'Punte su un gradino, talloni fuori, una mano al muro per l’equilibrio.',
      'Sali sulle punte più in alto che puoi.',
      'Tieni un istante in cima.',
      'Scendi lentamente sotto il livello del gradino.',
    ],
    mistakes: ['Rimbalzare in basso.', 'Piegare le ginocchia per aiutarsi.', 'Fare solo metà movimento.'],
  },
  'Hip thrust monopodalico': {
    cue: 'Bacino dritto: le anche non ruotano.',
    how: [
      'Parte alta della schiena sulla panca, un piede a terra, l’altra gamba sollevata.',
      'Piede a terra sotto il ginocchio.',
      'Spingi con il tallone e solleva il bacino fino ad allinearlo alle spalle.',
      'Tieni un istante, scendi controllando; poi cambia gamba.',
    ],
    mistakes: ['Bacino che si inclina da un lato.', 'Inarcare la schiena in cima.', 'Spingere con le punte.'],
  },
  'Stacco rumeno monopodalico': {
    cue: 'Bacino parallelo al pavimento, gamba dietro in linea con il busto.',
    how: [
      'In piedi su una gamba, ginocchio d’appoggio leggermente piegato.',
      'Piegati in avanti dalle anche allungando l’altra gamba indietro.',
      'Scendi finché il busto è quasi parallelo a terra, schiena dritta.',
      'Torna su spingendo l’anca avanti; poi cambia gamba.',
    ],
    mistakes: ['Anca della gamba sollevata che si apre verso l’alto.', 'Schiena che si arrotonda.', 'Perdere l’equilibrio: guarda un punto fisso a terra.'],
  },
  'Good morning con elastico': {
    cue: 'Le anche vanno indietro, schiena dritta.',
    how: [
      'Elastico sotto i piedi e dietro il collo, sulle spalle.',
      'Piedi alla larghezza delle anche, ginocchia leggermente piegate.',
      'Piegati in avanti spingendo le anche indietro, schiena dritta.',
      'Risali spingendo le anche avanti.',
    ],
    mistakes: ['Schiena arrotondata.', 'Piegare troppo le ginocchia.', 'Scendere oltre dove riesci a tenere la schiena dritta.'],
  },
}

export function exerciseTips(name: string): ExerciseTips | null {
  return EXERCISE_TIPS[name] ?? null
}
