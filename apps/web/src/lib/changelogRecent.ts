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
import type { GameTag } from './gameTags'
export type { GameTag } from './gameTags'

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
    date: '2027-01-01',
    changes: [
      {
        title: 'Rewards come first, and less scrolling',
        body: 'A goal reward waiting to be claimed now sits right under your hero or angler, above the weekly code and any celebration. In Desk Crawler, the Bag’s Sell and Salvage buttons no longer cover its title on a phone, and the Log leaves out raids and coworkers until your hero can meet them. In Idle Angler, Sell catch is above the fish instead of below them, the Dock shows what that sale really pays, and the fly code form opens when you tap it. The Dock’s recap and sale now follow your goal, and a hero who is resting, paused or out of bag space has its buttons right under it. Solid gold buttons now mark what is waiting for you; travel and shopping are outlined. Desk Crawler’s achievements and field notes fold up, so you open only the part you want. Pages, pop-ups and cards now move smoothly instead of jumping.',
        fr: { title: 'Les récompenses d’abord, et moins de défilement', body: 'Une récompense d’objectif à réclamer s’affiche maintenant juste sous votre héros ou votre pêcheur, au-dessus du code de la semaine et des célébrations. Dans Desk Crawler, les boutons Vendre et Démonter du sac ne cachent plus son titre sur téléphone, et le journal laisse de côté les raids et les collègues tant que votre héros ne peut pas en croiser. Dans Idle Angler, la vente des prises est au-dessus des poissons et non plus en dessous, le ponton affiche ce que cette vente rapporte vraiment, et le formulaire du code mouche s’ouvre quand vous le touchez. Le récapitulatif et la vente du ponton suivent maintenant votre objectif, et un héros au repos, en pause ou au sac plein a ses boutons juste en dessous de lui. Les boutons dorés signalent maintenant ce qui vous attend ; les voyages et les achats ont un simple contour. Les succès et les notes de terrain de Desk Crawler se replient : vous n’ouvrez que la partie voulue. Les pages, les fenêtres et les cartes bougent maintenant en douceur au lieu de sauter.' },
        de: { title: 'Belohnungen zuerst und weniger Scrollen', body: 'Eine Zielbelohnung, die auf dich wartet, steht jetzt direkt unter deinem Helden oder Angler, über dem Wochencode und allen Feiern. In Desk Crawler verdecken die Knöpfe zum Verkaufen und Zerlegen auf dem Handy nicht mehr den Titel der Tasche, und das Log zeigt Überfälle und Kollegen erst, wenn dein Held ihnen begegnen kann. In Idle Angler steht der Verkauf des Fangs über den Fischen statt darunter, der Steg zeigt, was dieser Verkauf wirklich einbringt, und das Feld für den Fliegencode öffnet sich, wenn du darauf tippst. Rückblick und Verkauf am Steg folgen jetzt direkt auf dein Ziel, und ein Held, der rastet, pausiert oder keinen Platz mehr in der Tasche hat, hat seine Knöpfe direkt unter sich. Goldene Knöpfe zeigen jetzt, was auf dich wartet; Reisen und Einkäufe haben nur einen Rahmen. Die Erfolge und Feldnotizen von Desk Crawler lassen sich einklappen, sodass du nur den Teil öffnest, den du willst. Seiten, Fenster und Karten bewegen sich jetzt flüssig, statt zu springen.' },
        es: { title: 'Las recompensas primero y menos desplazamiento', body: 'Una recompensa de objetivo por reclamar aparece ahora justo debajo de tu héroe o pescador, por encima del código de la semana y de las celebraciones. En Desk Crawler, los botones para vender y desmontar de la bolsa ya no tapan su título en el móvil, y el registro no muestra incursiones ni compañeros hasta que tu héroe puede encontrárselos. En Idle Angler, la venta de la captura está encima de los peces y no debajo, el muelle muestra lo que paga de verdad esa venta, y el formulario del código de mosca se abre al tocarlo. El resumen y la venta del muelle van ahora justo después de tu objetivo, y un héroe que descansa, está en pausa o tiene la bolsa llena lleva sus botones justo debajo. Los botones dorados marcan ahora lo que te espera; los viajes y las compras solo llevan contorno. Los logros y las notas de campo de Desk Crawler se pliegan, así que abres solo la parte que quieres. Las páginas, las ventanas y las tarjetas ahora se mueven con suavidad en vez de dar saltos.' },
        it: { title: 'Prima le ricompense, e meno scorrimento', body: 'Una ricompensa da riscuotere ora sta subito sotto il tuo eroe o pescatore, sopra il codice della settimana e i festeggiamenti. In Desk Crawler i pulsanti per vendere e smontare della borsa non coprono più il titolo sul telefono, e il diario non mostra incursioni e colleghi finché il tuo eroe non può incontrarli. In Idle Angler la vendita del pescato è sopra i pesci e non più sotto, il pontile mostra quanto rende davvero quella vendita, e il modulo del codice mosca si apre quando lo tocchi. Il riepilogo e la vendita del pontile ora seguono il tuo obiettivo, e un eroe che riposa, è in pausa o ha la borsa piena ha i suoi pulsanti subito sotto. I pulsanti dorati ora indicano ciò che ti aspetta; viaggi e acquisti hanno solo il contorno. Gli obiettivi e gli appunti di campo di Desk Crawler si ripiegano: apri solo la parte che vuoi. Pagine, finestre e schede ora si muovono in modo fluido invece di scattare.' },
        pt: { title: 'Recompensas primeiro e menos rolagem', body: 'Uma recompensa de objetivo à espera agora fica logo abaixo do seu herói ou pescador, acima do código da semana e das comemorações. No Desk Crawler, os botões de vender e desmontar da bolsa não cobrem mais o título no celular, e o registro só mostra incursões e colegas quando o seu herói pode encontrá-los. No Idle Angler, a venda da pesca fica acima dos peixes e não mais abaixo, o píer mostra quanto essa venda paga de verdade, e o formulário do código da mosca abre quando você toca nele. O resumo e a venda do píer agora vêm logo depois do seu objetivo, e um herói descansando, em pausa ou com a bolsa cheia tem os botões logo abaixo dele. Os botões dourados agora marcam o que espera por você; viagens e compras têm só contorno. As conquistas e as notas de campo do Desk Crawler agora se recolhem, e você abre só a parte que quiser. Páginas, janelas e cartões agora se movem com suavidade, sem saltos.' },
        pl: { title: 'Najpierw nagrody i mniej przewijania', body: 'Nagroda za cel czekająca na odebranie jest teraz tuż pod twoim bohaterem lub wędkarzem, nad kodem tygodnia i gratulacjami. W Desk Crawler przyciski sprzedaży i rozbiórki w torbie nie zasłaniają już jej tytułu na telefonie, a dziennik pokazuje rajdy i współpracowników dopiero wtedy, gdy bohater może ich spotkać. W Idle Angler sprzedaż połowu jest nad rybami, a nie pod nimi, pomost pokazuje, ile ta sprzedaż naprawdę przyniesie, a formularz kodu muchy otwiera się po dotknięciu. Podsumowanie i sprzedaż na pomoście są teraz zaraz po celu, a bohater, który odpoczywa, jest wstrzymany lub ma pełną torbę, ma swoje przyciski tuż pod sobą. Złote przyciski oznaczają teraz to, co na ciebie czeka; podróże i zakupy mają tylko obramowanie. Osiągnięcia i notatki terenowe w Desk Crawler zwijają się, więc otwierasz tylko tę część, którą chcesz. Strony, okna i karty poruszają się teraz płynnie, zamiast przeskakiwać.' },
        nl: { title: 'Beloningen eerst, en minder scrollen', body: 'Een doelbeloning die op je wacht staat nu direct onder je held of visser, boven de code van de week en alle felicitaties. In Desk Crawler bedekken de knoppen voor verkopen en demonteren de titel van de tas niet meer op een telefoon, en het logboek toont raids en collega’s pas als je held ze kan tegenkomen. In Idle Angler staat de verkoop van je vangst boven de vissen in plaats van eronder, toont de stek wat die verkoop echt oplevert, en opent het formulier voor de vliegcode als je erop tikt. Het overzicht en de verkoop op de stek volgen nu direct op je doel, en een held die rust, gepauzeerd is of geen ruimte in de tas heeft, heeft zijn knoppen direct onder zich. Gouden knoppen geven nu aan wat op je wacht; reizen en aankopen hebben alleen een rand. De prestaties en veldnotities van Desk Crawler klappen in, zodat je alleen het deel opent dat je wilt. Pagina’s, vensters en kaarten bewegen nu vloeiend in plaats van te verspringen.' },
      },
      {
        game: 'idle-angler',
        title: 'Room on the wall for every fish',
        body: 'The trophy wall stopped at 24 pegs, so you could never mount one of each fish. You can now add pegs up to 58, one for every species in the game. Each step past 24 costs 6,000 coins.',
        fr: { title: 'De la place au mur pour chaque poisson', body: 'Le mur des trophées s’arrêtait à 24 crochets : impossible d’y accrocher un poisson de chaque espèce. Vous pouvez maintenant aller jusqu’à 58 crochets, un pour chaque espèce du jeu. Chaque étape après 24 coûte 6 000 pièces.' },
        de: { title: 'Platz an der Wand für jeden Fisch', body: 'Die Trophäenwand endete bei 24 Haken, also konntest du nie von jeder Art einen Fisch aufhängen. Jetzt sind bis zu 58 Haken möglich, einer für jede Art im Spiel. Jede Stufe nach 24 kostet 6.000 Münzen.' },
        es: { title: 'Sitio en la pared para cada pez', body: 'La pared de trofeos se quedaba en 24 ganchos, así que no podías colgar un pez de cada especie. Ahora puedes llegar a 58 ganchos, uno por cada especie del juego. Cada ampliación a partir de 24 cuesta 6000 monedas.' },
        it: { title: 'Posto sulla parete per ogni pesce', body: 'La parete dei trofei si fermava a 24 ganci, quindi non potevi appendere un pesce per ogni specie. Ora puoi arrivare a 58 ganci, uno per ogni specie del gioco. Ogni ampliamento oltre i 24 costa 6.000 monete.' },
        pt: { title: 'Lugar na parede para cada peixe', body: 'A parede de troféus parava em 24 ganchos, então não dava para pendurar um peixe de cada espécie. Agora você pode chegar a 58 ganchos, um para cada espécie do jogo. Cada ampliação depois de 24 custa 6.000 moedas.' },
        pl: { title: 'Miejsce na ścianie dla każdej ryby', body: 'Ściana trofeów kończyła się na 24 haczykach, więc nie dało się powiesić po jednej rybie z każdego gatunku. Teraz możesz mieć do 58 haczyków, po jednym na każdy gatunek w grze. Każde powiększenie powyżej 24 kosztuje 6000 monet.' },
        nl: { title: 'Plek aan de wand voor elke vis', body: 'De trofeeënwand stopte bij 24 haken, dus je kon nooit van elke soort één vis ophangen. Nu kun je tot 58 haken gaan, één voor elke soort in het spel. Elke uitbreiding na 24 kost 6.000 munten.' },
      },
    ],
  },
  {
    date: '2026-12-31',
    changes: [
      {
        title: 'Achievement rarity is counted every six hours',
        body: 'The share of players holding each achievement used to be counted every hour. It is now counted four times a day, so a new achievement can take a little longer to show its rarity. Leaderboards still update every hour.',
        fr: { title: 'La rareté des succès est calculée toutes les six heures', body: 'La part des joueurs qui possèdent chaque succès était calculée toutes les heures. Elle l’est maintenant quatre fois par jour : un nouveau succès peut donc mettre un peu plus de temps à afficher sa rareté. Les classements restent mis à jour toutes les heures.' },
        de: { title: 'Die Seltenheit von Erfolgen wird alle sechs Stunden gezählt', body: 'Der Anteil der Spieler, die einen Erfolg haben, wurde bisher stündlich gezählt. Jetzt geschieht das viermal am Tag, daher kann es bei einem neuen Erfolg etwas länger dauern, bis seine Seltenheit erscheint. Die Ranglisten werden weiterhin stündlich aktualisiert.' },
        es: { title: 'La rareza de los logros se calcula cada seis horas', body: 'La parte de jugadores que tiene cada logro se calculaba cada hora. Ahora se calcula cuatro veces al día, así que un logro nuevo puede tardar un poco más en mostrar su rareza. Las clasificaciones se siguen actualizando cada hora.' },
        it: { title: 'La rarità degli obiettivi si calcola ogni sei ore', body: 'La quota di giocatori che possiede ogni obiettivo veniva calcolata ogni ora. Ora si calcola quattro volte al giorno, quindi un nuovo obiettivo può metterci un po’ di più a mostrare la sua rarità. Le classifiche si aggiornano ancora ogni ora.' },
        pt: { title: 'A raridade das conquistas é calculada a cada seis horas', body: 'A parcela de jogadores que tem cada conquista era calculada de hora em hora. Agora é calculada quatro vezes por dia, então uma conquista nova pode demorar um pouco mais para mostrar sua raridade. Os rankings continuam sendo atualizados de hora em hora.' },
        pl: { title: 'Rzadkość osiągnięć liczymy co sześć godzin', body: 'Odsetek graczy z danym osiągnięciem był liczony co godzinę. Teraz liczymy go cztery razy dziennie, więc nowe osiągnięcie może trochę później pokazać swoją rzadkość. Rankingi nadal aktualizują się co godzinę.' },
        nl: { title: 'De zeldzaamheid van prestaties wordt om de zes uur geteld', body: 'Het aandeel spelers met een prestatie werd elk uur geteld. Dat gebeurt nu vier keer per dag, dus bij een nieuwe prestatie kan het iets langer duren voordat je de zeldzaamheid ziet. De ranglijsten worden nog steeds elk uur bijgewerkt.' },
      },
    ],
  },
  {
    date: '2026-12-28',
    changes: [
      {
        game: 'desk-crawler',
        title: 'The Bag tab keeps count when your bag is full',
        body: 'The number on the Bag tab dropped to 1 when a find was waiting for a slot. It now keeps showing how many slots are in use.',
        fr: { title: 'L’onglet Sac garde le compte quand le sac est plein', body: 'Le nombre sur l’onglet Sac retombait à 1 quand une trouvaille attendait une place. Il indique désormais toujours le nombre de places utilisées.' },
        de: { title: 'Der Taschen-Tab zählt auch bei voller Tasche richtig', body: 'Die Zahl am Taschen-Tab fiel auf 1, wenn ein Fund auf einen Platz wartete. Jetzt zeigt sie weiterhin, wie viele Plätze belegt sind.' },
        es: { title: 'La pestaña Bolsa mantiene la cuenta con la bolsa llena', body: 'El número de la pestaña Bolsa bajaba a 1 cuando un hallazgo esperaba un hueco. Ahora sigue mostrando cuántos huecos están ocupados.' },
        it: { title: 'La scheda Borsa tiene il conto anche a borsa piena', body: 'Il numero sulla scheda Borsa scendeva a 1 quando un ritrovamento aspettava un posto. Ora continua a mostrare quanti posti sono occupati.' },
        pt: { title: 'A aba Bolsa mantém a conta com a bolsa cheia', body: 'O número na aba Bolsa caía para 1 quando um achado esperava por um espaço. Agora ele continua mostrando quantos espaços estão ocupados.' },
        pl: { title: 'Zakładka Torba dobrze liczy także przy pełnej torbie', body: 'Liczba na zakładce Torba spadała do 1, gdy znalezisko czekało na miejsce. Teraz nadal pokazuje, ile miejsc jest zajętych.' },
        nl: { title: 'Het tabblad Tas blijft tellen als je tas vol is', body: 'Het getal op het tabblad Tas viel terug naar 1 als een vondst op een plek wachtte. Nu blijft het tonen hoeveel plekken bezet zijn.' },
      },
    ],
  },
  {
    date: '2026-12-13',
    changes: [
      {
        game: 'idle-angler',
        title: 'No Use as bait with a full deadbait box',
        body: 'The cooler only offers Use as bait while your deadbait box has room for the fish. Fish a few casts with deadbait and the button comes back.',
        fr: { title: 'Plus de « Utiliser comme appât » avec une boîte pleine', body: 'La glacière ne propose « Utiliser comme appât » que si votre boîte à poisson mort a de la place pour le poisson. Pêchez quelques lancers au poisson mort et le bouton revient.' },
        de: { title: 'Kein „Als Köder nutzen“ bei voller Köderfischbox', body: 'Die Kühlbox bietet „Als Köder nutzen“ nur an, solange deine Köderfischbox Platz für den Fisch hat. Fisch ein paar Würfe mit Köderfisch, und der Knopf ist wieder da.' },
        es: { title: 'Sin «Usar como cebo» con la caja llena', body: 'La nevera solo ofrece «Usar como cebo» mientras tu caja de pez muerto tenga sitio para el pez. Pesca unos lances con pez muerto y el botón vuelve.' },
        it: { title: 'Niente «Usa come esca» con la scatola piena', body: 'La ghiacciaia offre «Usa come esca» solo finché la scatola del pesce morto ha posto per il pesce. Fai qualche lancio col pesce morto e il pulsante torna.' },
        pt: { title: 'Sem «Usar como isca» com a caixa cheia', body: 'A geleira só oferece «Usar como isca» enquanto a sua caixa de peixe morto tiver espaço para o peixe. Faça alguns lançamentos com peixe morto e o botão volta.' },
        pl: { title: 'Bez „Użyj jako przynęty” przy pełnym pudełku', body: 'Lodówka proponuje „Użyj jako przynęty” tylko wtedy, gdy w pudełku na martwe rybki jest miejsce na rybę. Zarzuć kilka razy na martwą rybkę, a przycisk wróci.' },
        nl: { title: 'Geen „Als aas gebruiken” met een volle aasvisbak', body: 'De koelbox biedt „Als aas gebruiken” alleen aan zolang je aasvisbak ruimte heeft voor de vis. Vis een paar worpen met aasvis en de knop komt terug.' },
      },
    ],
  },
  {
    date: '2026-12-11',
    changes: [
      {
        title: 'More of the TRMNL Frame in colour',
        body: 'On the TRMNL Frame, colour now reaches past the scene. In Desk Crawler the XP bar and XP gains are blue, healing is green and a new badge wears its tier’s colour. In Idle Angler the board’s gems show their rarity, your row is blue, a goal to claim is green, and your newest catch and new badges are painted. Half and quarter views in a mashup are unchanged.',
        fr: { title: 'Plus de couleur sur le TRMNL Frame', body: 'Sur le TRMNL Frame, la couleur dépasse maintenant la scène. Dans Desk Crawler, la barre d’XP et les gains d’XP sont bleus, les soins verts, et un nouveau badge porte la couleur de son palier. Dans Idle Angler, les gemmes du classement montrent leur rareté, votre ligne est bleue, un objectif à réclamer est vert, et votre dernière prise et vos nouveaux badges sont peints. Les vues moitié et quart d’une mosaïque ne changent pas.' },
        de: { title: 'Mehr Farbe auf dem TRMNL Frame', body: 'Auf dem TRMNL Frame reicht die Farbe jetzt über die Szene hinaus. In Desk Crawler sind die XP-Leiste und XP-Gewinne blau, Heilung grün, und ein neues Abzeichen trägt die Farbe seiner Stufe. In Idle Angler zeigen die Edelsteine der Rangliste ihre Seltenheit, deine Zeile ist blau, ein abholbares Ziel grün, und dein neuester Fang und neue Abzeichen sind farbig gemalt. Halbe und Viertelansichten in einem Mashup bleiben unverändert.' },
        es: { title: 'Más color en el TRMNL Frame', body: 'En el TRMNL Frame, el color llega ahora más allá de la escena. En Desk Crawler, la barra de XP y las ganancias de XP son azules, la curación verde y una insignia nueva lleva el color de su nivel. En Idle Angler, las gemas de la clasificación muestran su rareza, tu fila es azul, un objetivo por reclamar es verde, y tu última captura y tus insignias nuevas van pintadas. Las vistas de mitad y cuarto en un mosaico no cambian.' },
        it: { title: 'Più colore sul TRMNL Frame', body: 'Sul TRMNL Frame il colore ora va oltre la scena. In Desk Crawler la barra degli XP e gli XP guadagnati sono blu, le cure verdi e un nuovo distintivo porta il colore del suo livello. In Idle Angler le gemme della classifica mostrano la rarità, la tua riga è blu, un obiettivo da riscuotere è verde, e la tua ultima cattura e i nuovi distintivi sono dipinti. Le viste a metà e a quarto in un mosaico non cambiano.' },
        pt: { title: 'Mais cor no TRMNL Frame', body: 'No TRMNL Frame, a cor vai agora além da cena. No Desk Crawler, a barra de XP e os ganhos de XP são azuis, a cura é verde e uma insígnia nova tem a cor do seu nível. No Idle Angler, as gemas da classificação mostram a raridade, a sua linha é azul, um objetivo por reclamar é verde, e a sua captura mais recente e as insígnias novas aparecem pintadas. As vistas de metade e quarto num mosaico não mudam.' },
        pl: { title: 'Więcej koloru na TRMNL Frame', body: 'Na TRMNL Frame kolor sięga teraz poza scenę. W Desk Crawler pasek XP i zdobyte XP są niebieskie, leczenie zielone, a nowa odznaka ma kolor swojego poziomu. W Idle Angler klejnoty w rankingu pokazują rzadkość, twój wiersz jest niebieski, cel do odebrania zielony, a najnowszy połów i nowe odznaki są pomalowane. Widoki połówkowe i ćwiartkowe w mozaice się nie zmieniają.' },
        nl: { title: 'Meer kleur op de TRMNL Frame', body: 'Op de TRMNL Frame gaat de kleur nu verder dan de scène. In Desk Crawler zijn de XP-balk en XP-winst blauw, genezing groen en draagt een nieuwe badge de kleur van zijn niveau. In Idle Angler tonen de edelstenen op het klassement hun zeldzaamheid, is jouw rij blauw, een doel om te claimen groen, en zijn je nieuwste vangst en nieuwe badges geschilderd. Halve en kwart weergaven in een mashup blijven gelijk.' },
      },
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
]

/** A change's stable key: its day and its number within that day, counted from the day's first change. */
export const changeKey = (entry: ChangelogEntry, index: number) => `${entry.date}.${String(entry.changes.length - index).padStart(2, '0')}`

/** The day an entry went live, written out ("14 October 2026", "14 octobre 2026"), the same on the server and in every browser. */
export const changeDay = (date: string, year = true, locale: Locale = 'en') => new Date(`${date}T12:00:00Z`).toLocaleDateString(INTL_TAG[locale], { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' })

/** The newest `count` changes from the recent file, newest first, each with the day it went live and its key on the What's new page. */
export const latestChanges = (count: number, locale: Locale = 'en'): Array<{ key: string; date: string; title: string; body: string }> =>
  RECENT_CHANGES.flatMap((entry) => entry.changes.map((change, index) => ({ key: changeKey(entry, index), date: entry.date, ...changeIn(change, locale) }))).slice(0, count)

/** Whether a change concerns a player of `game` (D225): its own game's changes and the ones for everyone. */
export const changeIsFor = (change: { readonly game?: GameTag }, game: GameTag | undefined): boolean => game === undefined || change.game === undefined || change.game === game

/**
 * D154: each change in `entries` that concerns `game`, with a key that sorts by when it was added: its day, then its
 * place in that day counted from the day's first change ("2026-10-14.03").
 */
export const changeKeysIn = (entries: ReadonlyArray<ChangelogEntry>, locale: Locale = 'en', game?: GameTag): Array<{ key: string; title: string }> =>
  entries.flatMap((entry) => entry.changes.flatMap((change, index) => (changeIsFor(change, game) ? [{ key: changeKey(entry, index), title: changeIn(change, locale).title }] : [])))

/** The oldest key in this file: a mark older than it may leave changes from changelogEarlier.ts unseen. */
export const OLDEST_RECENT_KEY = changeKey(RECENT_CHANGES.at(-1)!, RECENT_CHANGES.at(-1)!.changes.length - 1)
