import { INTL_TAG, type Locale } from '@trmnl-games/platform'
/**
 * The public dev log's newest entries (D153), newest first: changes players can see, in their words, dated by the day
 * they went live. A new change goes at the top of this file, in the same commit as the change it describes, in every
 * language, with no decision numbers or internal names. A later change on the same day goes first in that day's list,
 * so each change keeps its key (see `changeKeys` in changelog.ts).
 *
 * Only the newest few live here: the front page shows the latest three from this file alone, so it never loads the
 * whole log (changelogEarlier.ts). When this file holds more than ten changes, move the oldest days to the top of
 * changelogEarlier.ts; the test in tests/web/changelog.test.ts keeps the two in order.
 */
/** The games a change can belong to (D225). A change without a `game` is for every player: the site, the companion shell, both games. */
export type GameTag = 'desk-crawler' | 'idle-angler'
export const GAME_TAGS: readonly GameTag[] = ['desk-crawler', 'idle-angler']
export const GAME_TAG_NAMES: Readonly<Record<GameTag, string>> = { 'desk-crawler': 'Desk Crawler', 'idle-angler': 'Idle Angler' }

/**
 * One change in English and every other language (D169, D193): an entry without them fails the typecheck. `game` names
 * the one game it is about (D225); leave it out for a change every player sees, and each game's card and the page's
 * filter sort them accordingly.
 */
export interface Change {
  readonly game?: GameTag
  readonly title: string
  readonly body: string
  readonly fr: { readonly title: string; readonly body: string }
  readonly de: { readonly title: string; readonly body: string }
  readonly es: { readonly title: string; readonly body: string }
  readonly it: { readonly title: string; readonly body: string }
  readonly pt: { readonly title: string; readonly body: string }
  readonly pl: { readonly title: string; readonly body: string }
  readonly nl: { readonly title: string; readonly body: string }
}

export interface ChangelogEntry {
  /** The day it went live, as YYYY-MM-DD. */
  readonly date: string
  readonly changes: ReadonlyArray<Change>
}

/** A change's title and body in the reader's language. */
export const changeIn = (change: Change, locale: Locale): { title: string; body: string } => (locale === 'en' ? change : change[locale])
export const RECENT_CHANGES: ReadonlyArray<ChangelogEntry> = [
  {
    date: '2026-12-11',
    changes: [
      {
        title: 'The TRMNL Frame shows your scene in colour',
        body: 'On the TRMNL Frame, the scene at the top of the screen is now painted in the Frame’s six inks: the hero’s red cardigan and the green Cable Serpent in Desk Crawler, and in Idle Angler a blue sky by day, a navy one at night, a pink one at dusk and water that changes with it. Other screens keep their black-and-white art.',
        fr: { title: 'Le TRMNL Frame affiche votre scène en couleur', body: 'Sur le TRMNL Frame, la scène en haut de l’écran est désormais peinte avec les six encres du Frame : le gilet rouge du héros et le Serpent de câbles vert dans Desk Crawler, et dans Idle Angler un ciel bleu le jour, bleu nuit la nuit, rose au crépuscule, avec une eau qui change avec lui. Les autres écrans gardent leur dessin en noir et blanc.' },
        de: { title: 'Der TRMNL Frame zeigt deine Szene in Farbe', body: 'Auf dem TRMNL Frame ist die Szene oben auf dem Bildschirm jetzt mit den sechs Tinten des Frame gemalt: die rote Strickjacke des Helden und die grüne Kabelschlange in Desk Crawler, und in Idle Angler ein blauer Himmel am Tag, ein dunkelblauer in der Nacht, ein rosafarbener in der Dämmerung und Wasser, das sich mit ihm ändert. Andere Bildschirme behalten ihre Schwarz-Weiß-Grafik.' },
        es: { title: 'El TRMNL Frame muestra tu escena en color', body: 'En el TRMNL Frame, la escena de la parte superior de la pantalla ahora se pinta con las seis tintas del Frame: la rebeca roja del héroe y la Serpiente de cables verde en Desk Crawler, y en Idle Angler un cielo azul de día, azul marino de noche, rosa al atardecer y un agua que cambia con él. Las demás pantallas conservan su dibujo en blanco y negro.' },
        it: { title: 'Il TRMNL Frame mostra la tua scena a colori', body: 'Sul TRMNL Frame la scena in cima allo schermo ora è dipinta con i sei inchiostri del Frame: il cardigan rosso dell’eroe e il Serpente di cavi verde in Desk Crawler, e in Idle Angler un cielo azzurro di giorno, blu notte di notte, rosa al tramonto e un’acqua che cambia con lui. Gli altri schermi mantengono il disegno in bianco e nero.' },
        pt: { title: 'O TRMNL Frame mostra a sua cena a cores', body: 'No TRMNL Frame, a cena no topo do ecrã é agora pintada com as seis tintas do Frame: o casaco vermelho do herói e a Serpente de cabos verde no Desk Crawler, e no Idle Angler um céu azul de dia, azul-marinho à noite, cor-de-rosa ao entardecer e uma água que muda com ele. Os outros ecrãs mantêm o desenho a preto e branco.' },
        pl: { title: 'TRMNL Frame pokazuje scenę w kolorze', body: 'Na TRMNL Frame scena u góry ekranu jest teraz malowana sześcioma tuszami Frame: czerwony sweter bohatera i zielony Kablowy wąż w Desk Crawler, a w Idle Angler niebieskie niebo za dnia, granatowe nocą, różowe o zmierzchu i woda, która zmienia się razem z nim. Inne ekrany zachowują czarno-białą grafikę.' },
        nl: { title: 'De TRMNL Frame toont je scène in kleur', body: 'Op de TRMNL Frame is de scène boven aan het scherm nu geschilderd in de zes inkten van de Frame: het rode vest van de held en de groene Kabelslang in Desk Crawler, en in Idle Angler een blauwe lucht overdag, een donkerblauwe ’s nachts, een roze bij schemering en water dat meekleurt. Andere schermen houden hun zwart-witte tekening.' },
      },
      {
        title: 'Both games fill the TRMNL Frame',
        body: 'On the 31.5-inch TRMNL Frame, Desk Crawler and Idle Angler were drawn at the small screen’s sizes: tiny text and an empty lower half. They now fill the Frame at twice the size, with the pixel art still sharp, and show more of the log. Half and quarter views in a mashup are unchanged.',
        fr: { title: 'Les deux jeux remplissent le TRMNL Frame', body: 'Sur le TRMNL Frame de 31,5 pouces, Desk Crawler et Idle Angler s’affichaient aux tailles du petit écran : un texte minuscule et une moitié basse vide. Ils remplissent maintenant le Frame à taille double, avec un pixel art toujours net, et montrent davantage du journal. Les vues moitié et quart d’une mosaïque ne changent pas.' },
        de: { title: 'Beide Spiele füllen den TRMNL Frame', body: 'Auf dem 31,5-Zoll-TRMNL Frame wurden Desk Crawler und Idle Angler in den Größen des kleinen Bildschirms gezeichnet: winziger Text und eine leere untere Hälfte. Jetzt füllen sie den Frame in doppelter Größe, die Pixelgrafik bleibt scharf, und es passt mehr vom Protokoll darauf. Halbe und Viertelansichten in einem Mashup bleiben unverändert.' },
        es: { title: 'Los dos juegos llenan el TRMNL Frame', body: 'En el TRMNL Frame de 31,5 pulgadas, Desk Crawler e Idle Angler se dibujaban a los tamaños de la pantalla pequeña: texto diminuto y la mitad inferior vacía. Ahora llenan el Frame al doble de tamaño, con el pixel art igual de nítido, y muestran más del registro. Las vistas de mitad y cuarto en un mosaico no cambian.' },
        it: { title: 'Entrambi i giochi riempiono il TRMNL Frame', body: 'Sul TRMNL Frame da 31,5 pollici, Desk Crawler e Idle Angler venivano disegnati alle dimensioni dello schermo piccolo: testo minuscolo e la metà inferiore vuota. Ora riempiono il Frame a dimensione doppia, con la pixel art sempre nitida, e mostrano più del diario. Le viste a metà e a quarto in un mosaico non cambiano.' },
        pt: { title: 'Os dois jogos preenchem o TRMNL Frame', body: 'No TRMNL Frame de 31,5 polegadas, o Desk Crawler e o Idle Angler eram desenhados nos tamanhos do ecrã pequeno: texto minúsculo e a metade de baixo vazia. Agora preenchem o Frame ao dobro do tamanho, com a pixel art nítida, e mostram mais do registo. As vistas de metade e quarto num mosaico não mudam.' },
        pl: { title: 'Obie gry wypełniają TRMNL Frame', body: 'Na 31,5-calowym TRMNL Frame Desk Crawler i Idle Angler były rysowane w rozmiarach małego ekranu: maleńki tekst i pusta dolna połowa. Teraz wypełniają Frame w podwójnym rozmiarze, pikselowa grafika pozostaje ostra, a dziennik mieści więcej wpisów. Widoki połówkowe i ćwiartkowe w mozaice się nie zmieniają.' },
        nl: { title: 'Beide spellen vullen de TRMNL Frame', body: 'Op de 31,5-inch TRMNL Frame werden Desk Crawler en Idle Angler getekend op de maten van het kleine scherm: piepkleine tekst en een lege onderste helft. Nu vullen ze de Frame op dubbele grootte, met scherpe pixelart, en tonen ze meer van het logboek. Halve en kwart weergaven in een mashup blijven gelijk.' },
      },
    ],
  },
  {
    date: '2026-12-04',
    changes: [
      {
        title: 'Only the button you press says it’s working',
        body: 'When you pressed a button in the companion, every button waiting on it changed its label too: buy one item and each Buy button read “Buying…”. Now only the button you pressed changes. The others turn grey until it’s done and keep their own label.',
        fr: { title: 'Seul le bouton que vous touchez indique qu’il travaille', body: 'Quand vous touchiez un bouton dans le compagnon, tous les boutons qui attendaient changeaient de libellé eux aussi : pour un seul achat, chaque bouton Acheter affichait « Achat… ». Désormais, seul le bouton touché change. Les autres deviennent gris jusqu’à la fin et gardent leur libellé.' },
        de: { title: 'Nur die Schaltfläche, die du drückst, zeigt, dass sie arbeitet', body: 'Wenn du in der Begleit-App eine Schaltfläche gedrückt hast, änderten auch alle anderen wartenden Schaltflächen ihre Beschriftung: Bei einem einzigen Kauf stand auf jeder Kaufen-Schaltfläche „Kaufe…“. Jetzt ändert sich nur die gedrückte Schaltfläche. Die anderen werden grau, bis es erledigt ist, und behalten ihre Beschriftung.' },
        es: { title: 'Solo el botón que pulsas indica que está trabajando', body: 'Cuando pulsabas un botón en la app compañera, todos los botones que esperaban cambiaban también su texto: al comprar un solo objeto, cada botón Comprar decía «Comprando…». Ahora solo cambia el botón que pulsaste. Los demás se ponen grises hasta que termina y conservan su texto.' },
        it: { title: 'Solo il pulsante che premi indica che sta lavorando', body: 'Quando premevi un pulsante nell’app compagna, anche tutti i pulsanti in attesa cambiavano etichetta: per un solo acquisto, ogni pulsante Compra mostrava «Acquisto…». Ora cambia solo il pulsante premuto. Gli altri diventano grigi finché non ha finito e mantengono la loro etichetta.' },
        pt: { title: 'Só o botão em que toca indica que está a trabalhar', body: 'Quando tocava num botão na app companheira, todos os botões à espera mudavam também de texto: ao comprar um só item, cada botão Comprar mostrava «A comprar…». Agora só muda o botão em que tocou. Os outros ficam cinzentos até terminar e mantêm o seu texto.' },
        pl: { title: 'Tylko naciśnięty przycisk pokazuje, że pracuje', body: 'Gdy naciskałeś przycisk w aplikacji towarzyszącej, wszystkie czekające przyciski też zmieniały napis: przy jednym zakupie każdy przycisk Kup pokazywał „Kupowanie…”. Teraz zmienia się tylko naciśnięty przycisk. Pozostałe szarzeją do zakończenia i zachowują swój napis.' },
        nl: { title: 'Alleen de knop die je indrukt, laat zien dat hij bezig is', body: 'Als je in de companion op een knop drukte, veranderden alle wachtende knoppen ook van tekst: bij één aankoop stond op elke Koop-knop „Kopen…”. Nu verandert alleen de knop die je indrukte. De andere worden grijs tot het klaar is en houden hun eigen tekst.' },
      },
      {
        game: 'desk-crawler',
        title: 'A screen whose setup never finished can now finish it without reinstalling',
        body: 'Sometimes TRMNL adds Desk Crawler to a screen but the last step of setup doesn’t reach us, and the screen showed an error until you reinstalled. That screen now shows “Scan to finish setup”, and the companion shows a Finish setup button. Tap it and the screen shows your hero from its next refresh.',
        fr: { title: 'Un écran dont l’installation n’a jamais abouti peut maintenant la terminer sans réinstaller', body: 'Il arrive que TRMNL ajoute Desk Crawler à un écran sans que la dernière étape de l’installation nous parvienne, et l’écran affichait une erreur jusqu’à une réinstallation. Cet écran affiche maintenant « Scannez pour terminer l’installation », et le compagnon propose un bouton Terminer l’installation. Touchez-le et l’écran affichera votre héros dès sa prochaine actualisation.' },
        de: { title: 'Ein Bildschirm mit unvollständiger Einrichtung kann sie jetzt ohne Neuinstallation abschließen', body: 'Manchmal fügt TRMNL Desk Crawler zu einem Bildschirm hinzu, aber der letzte Schritt der Einrichtung kommt bei uns nicht an, und der Bildschirm zeigte bis zu einer Neuinstallation einen Fehler. Dieser Bildschirm zeigt jetzt „Scannen, um die Einrichtung abzuschließen“, und die Begleit-App zeigt eine Schaltfläche Einrichtung abschließen. Tippe darauf, und der Bildschirm zeigt ab der nächsten Aktualisierung deinen Helden.' },
        es: { title: 'Una pantalla cuya configuración no terminó ya puede terminarla sin reinstalar', body: 'A veces TRMNL añade Desk Crawler a una pantalla pero el último paso de la configuración no nos llega, y la pantalla mostraba un error hasta que reinstalabas. Ahora esa pantalla muestra «Escanea para terminar la configuración», y la app compañera muestra un botón Terminar configuración. Tócalo y la pantalla mostrará tu héroe desde su próxima actualización.' },
        it: { title: 'Uno schermo con la configurazione incompleta ora può completarla senza reinstallare', body: 'A volte TRMNL aggiunge Desk Crawler a uno schermo ma l’ultimo passo della configurazione non ci arriva, e lo schermo mostrava un errore finché non reinstallavi. Ora quello schermo mostra «Scansiona per completare la configurazione», e l’app compagna mostra un pulsante Completa configurazione. Toccalo e lo schermo mostrerà il tuo eroe dal prossimo aggiornamento.' },
        pt: { title: 'Um ecrã cuja configuração não terminou já pode concluí-la sem reinstalar', body: 'Às vezes o TRMNL adiciona o Desk Crawler a um ecrã mas o último passo da configuração não nos chega, e o ecrã mostrava um erro até reinstalar. Agora esse ecrã mostra «Escaneie para concluir a configuração», e a app companheira mostra um botão Concluir configuração. Toque nele e o ecrã mostra o seu herói a partir da próxima atualização.' },
        pl: { title: 'Ekran z niedokończoną konfiguracją może ją teraz dokończyć bez ponownej instalacji', body: 'Czasem TRMNL dodaje Desk Crawler do ekranu, ale ostatni krok konfiguracji do nas nie dociera, a ekran pokazywał błąd aż do ponownej instalacji. Teraz taki ekran pokazuje „Zeskanuj, by dokończyć konfigurację”, a aplikacja towarzysząca pokazuje przycisk Dokończ konfigurację. Dotknij go, a od następnego odświeżenia ekran pokaże Twojego bohatera.' },
        nl: { title: 'Een scherm waarvan de installatie nooit is afgerond, kan die nu afronden zonder opnieuw te installeren', body: 'Soms voegt TRMNL Desk Crawler toe aan een scherm, maar komt de laatste stap van de installatie niet bij ons aan, en toonde het scherm een fout tot je opnieuw installeerde. Dat scherm toont nu „Scan om de installatie af te ronden”, en de companion toont een knop Installatie afronden. Tik erop en vanaf de volgende verversing toont het scherm je held.' },
      },
    ],
  },
  {
    date: '2026-11-30',
    changes: [
      {
        game: 'desk-crawler',
        title: 'The TRMNL X side view shows more of the ranking',
        body: 'When Desk Crawler shares the TRMNL X side by side with another plugin, the space left under the stories now goes to the ranking. It shows more rows around your hero, up to ten, and never at the cost of a story.',
        fr: { title: 'La vue côte à côte du TRMNL X montre une plus grande part du classement', body: 'Quand Desk Crawler partage le TRMNL X côte à côte avec un autre plugin, la place qui reste sous les récits revient maintenant au classement. Il affiche plus de lignes autour de votre héros, jusqu’à dix, et jamais aux dépens d’un récit.' },
        de: { title: 'Die Nebeneinander-Ansicht des TRMNL X zeigt mehr von der Rangliste', body: 'Wenn sich Desk Crawler den TRMNL X nebeneinander mit einem anderen Plugin teilt, geht der Platz unter den Geschichten jetzt an die Rangliste. Sie zeigt mehr Zeilen rund um deinen Helden, bis zu zehn, und nie auf Kosten einer Geschichte.' },
        es: { title: 'La vista lado a lado del TRMNL X muestra más de la clasificación', body: 'Cuando Desk Crawler comparte el TRMNL X lado a lado con otro plugin, el espacio que queda bajo las historias pasa ahora a la clasificación. Muestra más filas alrededor de tu héroe, hasta diez, y nunca a costa de una historia.' },
        it: { title: 'La vista affiancata del TRMNL X mostra una parte più ampia della classifica', body: 'Quando Desk Crawler divide il TRMNL X fianco a fianco con un altro plugin, lo spazio che resta sotto le storie ora va alla classifica. Mostra più righe intorno al tuo eroe, fino a dieci, e mai a scapito di una storia.' },
        pt: { title: 'A vista lado a lado do TRMNL X mostra mais do ranking', body: 'Quando o Desk Crawler divide o TRMNL X lado a lado com outro plugin, o espaço que sobra embaixo das histórias agora vai para o ranking. Ele mostra mais linhas em volta do seu herói, até dez, e nunca às custas de uma história.' },
        pl: { title: 'Widok obok siebie na TRMNL X pokazuje większą część rankingu', body: 'Gdy Desk Crawler dzieli TRMNL X obok siebie z inną wtyczką, miejsce, które zostaje pod historiami, trafia teraz do rankingu. Pokazuje on więcej wierszy wokół twojego bohatera, do dziesięciu, i nigdy kosztem historii.' },
        nl: { title: 'De naast-elkaar-weergave van de TRMNL X toont meer van de ranglijst', body: 'Als Desk Crawler de TRMNL X naast elkaar deelt met een andere plug-in, gaat de ruimte die onder de verhalen overblijft nu naar de ranglijst. Die toont meer rijen rond je held, tot tien, en nooit ten koste van een verhaal.' },
      },
      {
        game: 'desk-crawler',
        title: 'A knockout now says where your hero went, with a button to go back',
        body: 'A knockout outside the Office sends your hero back to the Office Cubicles, where they stay until you send them back. The Hero page now says which floor they were knocked out on, with a button to go straight back, and every revival line in the story says where they woke up.',
        fr: { title: 'Un K.-O. indique maintenant où est passé votre héros, avec un bouton pour y retourner', body: 'Un K.-O. hors de l’Open space renvoie votre héros dans l’Open space, où il reste jusqu’à ce que vous l’envoyiez ailleurs. La page Héros indique maintenant l’étage du K.-O., avec un bouton pour y retourner directement, et chaque ligne de réanimation du récit dit où il s’est réveillé.' },
        de: { title: 'Ein K. o. sagt jetzt, wo dein Held gelandet ist, mit einem Knopf für den Rückweg', body: 'Ein K. o. außerhalb des Großraumbüros schickt deinen Helden zurück ins Großraumbüro, wo er bleibt, bis du ihn wieder losschickst. Die Heldenseite nennt jetzt das Stockwerk des K. o. und hat einen Knopf, der direkt dorthin zurückführt, und jede Wiederbelebung in der Geschichte sagt, wo er aufgewacht ist.' },
        es: { title: 'Un K.O. ahora dice adónde fue tu héroe, con un botón para volver', body: 'Un K.O. fuera de los Cubículos manda a tu héroe de vuelta a los Cubículos, donde se queda hasta que lo envíes de nuevo. La página del héroe dice ahora en qué planta cayó, con un botón para volver directamente, y cada línea de reanimación de la historia dice dónde despertó.' },
        it: { title: 'Un KO ora dice dove è finito il tuo eroe, con un pulsante per tornare', body: 'Un KO fuori dall’Open space rimanda il tuo eroe nell’Open space, dove resta finché non lo rimandi via. La pagina dell’eroe ora indica il piano del KO, con un pulsante per tornarci subito, e ogni riga di rianimazione nella storia dice dove si è risvegliato.' },
        pt: { title: 'Um nocaute agora diz para onde foi seu herói, com um botão para voltar', body: 'Um nocaute fora das Baias do escritório manda seu herói de volta para as Baias, onde ele fica até você mandá-lo de novo. A página do herói agora diz em qual andar foi o nocaute, com um botão para voltar direto, e cada linha de reanimação da história diz onde ele acordou.' },
        pl: { title: 'Nokaut mówi teraz, gdzie trafił bohater, i ma przycisk powrotu', body: 'Nokaut poza Boksami biurowymi odsyła bohatera do Boksów biurowych, gdzie zostaje, dopóki nie wyślesz go z powrotem. Strona bohatera pokazuje teraz piętro, na którym doszło do nokautu, z przyciskiem powrotu, a każdy wpis o ocuceniu w historii mówi, gdzie bohater się ocknął.' },
        nl: { title: 'Een knock-out zegt nu waar je held heen ging, met een knop om terug te gaan', body: 'Een knock-out buiten de Kantoortuin stuurt je held terug naar de Kantoortuin, waar hij blijft tot je hem terugstuurt. De heldenpagina zegt nu op welke verdieping hij knock-out ging, met een knop om meteen terug te gaan, en elke regel over bijkomen in het verhaal zegt waar hij wakker werd.' },
      },
    ],
  },
]

/** A change's stable key: its day and its number within that day, counted from the day's first change. */
export const changeKey = (entry: ChangelogEntry, index: number) => `${entry.date}.${String(entry.changes.length - index).padStart(2, '0')}`

/** The day an entry went live, written out ("14 October 2026", "14 octobre 2026"), the same on the server and in every browser. */
export const changeDay = (date: string, year = true, locale: Locale = 'en') => new Date(`${date}T12:00:00Z`).toLocaleDateString(INTL_TAG[locale], { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' })

/** The newest `count` changes from the recent file, newest first, each with the day it went live and its key on the What's new page. */
export const latestChanges = (count: number, locale: Locale = 'en'): Array<{ key: string; date: string; title: string; body: string }> =>
  RECENT_CHANGES.flatMap((entry) => entry.changes.map((change, index) => ({ key: changeKey(entry, index), date: entry.date, ...changeIn(change, locale) }))).slice(0, count)
