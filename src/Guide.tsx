import { useEffect, type ReactNode } from "react";
import type { ChapterMeta } from "./types";
import { loadProgress } from "./App";
import "./guide.css";

type Link = (file: string, label: string) => ReactNode;
const guides: Record<string, (link: Link) => ReactNode> = {
  fathers: (link) => <>
    <p>A father waits at a posting station for his son to come home from university. He keeps asking whether the carriage is in sight. When it arrives, Arkady has brought a friend, and Nikolai has to discover how to speak to his son in front of someone whose approval suddenly matters very much.</p>
    <h2>Three names to keep straight</h2>
    <p>Nikolai Petrovitch and Pavel Petrovitch are brothers. Petrovitch means “son of Pyotr.” Arkady Nikolaevitch is Nikolai’s son, also called Arkasha at home. His friend Bazarov is Yevgeny Vassilyitch. When the book gets to {link("20", "Bazarov’s parents")}, listen for what they call him.</p>
    <h2>Start with the date</h2>
    <p>It’s {link("01", "May 1859")}. Russian serfdom will be abolished in 1861. On the opening page Nikolai begins to measure his estate in acres where he once counted “souls.” On {link("03", "the drive home")}, Arkady sees the state of the fields and cottages. The family’s arguments about progress have a cost somebody has to pay.</p>
    <h2>Who gets to define a nihilist?</h2>
    <p>In {link("05", "Chapter V")}, Arkady explains the word to his father and uncle. Each man hears something different. By {link("10", "Chapter X")}, even the choice of a book for Nikolai to read has become a quarrel over who gets to teach whom.</p>
    <p>Then {link("14", "Anna Odintsov enters the story")}. The French phrases, formal introductions and choice of a dance partner can carry as much weight as the arguments. Tap the phrases for translations.</p>
    <h2>Edition</h2>
    <p>Creed uses the familiar title <em>Fathers and Sons</em>. Constance Garnett called her translation <em>Fathers and Children</em>, a close rendering of the Russian title. All 28 chapters are here. <a href="https://www.gutenberg.org/ebooks/30723">Source edition</a></p>
  </>,
  tragic: (link) => <>
    <p>Suppose somebody could promise you that your work will last, your children will remember you and humanity will go on for ever. Would that satisfy your wish to live? Unamuno keeps pressing on the one word those promises leave out. Will <em>I</em> still be there?</p>
    <h2>Where to start</h2>
    <p>Go straight to {link("03", "I · The Man of Flesh and Bone")} to hear Unamuno’s voice. The long {link("01", "introductory essay")} is Salvador de Madariaga’s portrait of him. It reads well after a few chapters. Unamuno’s own {link("02", "preface to the English edition")} is much shorter.</p>
    <h2>Follow the changes of speaker</h2>
    <p>A paragraph may begin with a philosopher’s argument and end with Unamuno asking what that philosopher wanted for himself. With Kant, for instance, he moves from the limits of proof to the hopes of a particular man living in Königsberg. The shift can happen in the middle of a sentence.</p>
    <p>In {link("05", "III · The Hunger of Immortality")}, Unamuno lays out what he wants. Read {link("06", "IV · The Essence of Catholicism")} and {link("07", "V · The Rationalist Dissolution")} together. One gives the hope a bodily form. The other asks what survives a demand for proof. {link("08", "VI · In the Depths of the Abyss")} begins where both arguments have spent their force.</p>
    <h2>What follows from uncertainty?</h2>
    <p>The later essays turn to love, suffering and the kind of God a person could address. In {link("12", "Chapter X")}, the long word <em>apocatastasis</em> means the restoration of all things. If everyone were finally united with God, would anyone still be distinct enough to recognise a friend?</p>
    <p>For the question of how to act while doubt persists, read {link("13", "The Practical Problem")} and the {link("14", "conclusion on Don Quixote")}. You can also follow Unamuno back to <a href="#/b/phaedo">Plato’s Phaedo</a>, where Socrates faces his last day.</p>
    <h2>Edition</h2>
    <p>J. E. Crawford Flitch translated this edition. Tap a bracketed number for the printed footnote. The other marked phrases explain terms, quotations and references. <a href="https://www.gutenberg.org/ebooks/14636">Source edition</a></p>
  </>,
  hero: (link) => <>
    <p>By the time Pechorin speaks for himself, you’ve already heard a long story about him, seen him through a stranger’s eyes and watched him keep an old friend waiting. Each account gives you a different reason to trust the person telling it.</p>
    <h2>Keep track of who says “I”</h2>
    <p>In {link("02", "Bela")}, a travelling officer gets caught in bad weather on the road north from Tiflis. He persuades an older officer, Maksim Maksimych, to tell him a story. When the voice inside the quotation marks says “I,” it usually belongs to Maksim. Each return to the road brings you back to the traveller.</p>
    <p>In {link("13", "Maksim Maksimych")}, the traveller finally gets a good look at Pechorin. Notice how quickly he goes from describing a pair of eyes to guessing what sort of life lies behind them.</p>
    <p>The {link("14", "foreword to the diary")} is the handover. The traveller explains how he got the papers and what he chose to publish. From here on, Pechorin has the pen.</p>
    <h2>Read in the order on the page</h2>
    <p>This translation puts {link("15", "Taman")}, a night adventure on the coast, and {link("16", "The Fatalist")}, a wager over whether anyone can choose the hour of death, before {link("17", "Princess Mary")}. The diary takes you back to an earlier part of Pechorin’s life. The dates help you follow his summer at the mineral springs. Watch for the sudden change of scene in {link("35", "Chapter XIX")}.</p>
    <h2>Two princesses, one surname</h2>
    <p>Princess Ligovski is the mother. Princess Mary is her daughter. The English translation gives them the same title where Russian uses two. Grushnitski is the young man in the soldier’s cloak, Werner is the doctor, and Vera knows Pechorin from an earlier chapter of his life.</p>
    <p>Save {link("39", "Lermontov’s own preface")} for the end. After so many people have offered a portrait of Pechorin, the novelist finally has his say about the word “hero.”</p>
    <h2>Text and notes</h2>
    <p>Translated by J. H. Wisdom and Marr Murray. Tap the marked phrases for word meanings, translations and references. <a href="https://www.gutenberg.org/ebooks/913">English text</a> · <a href="https://feb-web.ru/feb/lermont/texts/selected/gnv/gnv-219-.htm?cmd=2">Russian edition notes</a></p>
  </>,
  paradise: (link) => <>
    <p>Milton starts with Satan waking up in Hell. The war is already over. You’ll hear how it began much later, when an angel sits down to a meal with Adam and Eve.</p>
    <h2>Follow the sentence</h2>
    <p>In the first line, “Of Man’s first disobedience” tells you the subject of the song. The verb comes five lines later. “Sing, Heavenly Muse” is the request that holds the whole opening together. Read the first sixteen lines aloud, letting the punctuation guide your pauses. {link("01", "Book I")}</p>
    <p>Milton writes in blank verse, usually five beats to a line, without end rhyme. The numbers in the margin mark the first verse of each group of eight. A long verse may wrap on a phone. Tap a marked word or phrase for its meaning or the story behind it.</p>
    <h2>Where the story goes</h2>
    <p>Satan rallies the fallen angels in Hell, then sets out alone across Chaos. In Heaven the Father and Son discuss the fate of humanity. In Eden we finally meet the couple whose choices will decide it. {link("01", "I · Hell")} · {link("02", "II · The council")} · {link("03", "III · Heaven")} · {link("04", "IV · Eden")}</p>
    <p>Raphael’s visit carries us back to the rebellion and the creation of the world. Adam then tells Raphael what he remembers of his own first day. {link("05", "V · The visitor")} · {link("06", "VI · The war")} · {link("07", "VII · Creation")} · {link("08", "VIII · Adam’s story")}</p>
    <p>Listen for the moment Eve and Adam begin arguing about whether to work apart. After the fall, Michael shows Adam what will happen to their descendants. The last lines return to the two of them walking together. {link("09", "IX · The fruit")} · {link("10", "X · Judgment")} · {link("11", "XI · The visions")} · {link("12", "XII · The departure")}</p>
    <h2>Three encounters with Satan</h2>
    <p>Milton gives Satan the first long speech. Dante’s Lucifer is trapped in ice, chewing in silence. Iqbal gives the adversary a voice again, this time to lament his role. <a href="#/b/dante/c/inferno-34.json">Inferno XXXIV</a> · <a href="#/b/javid/c/43.json">Satan’s lament in Javid Nama</a></p>
    <h2>Text</h2>
    <p>Creed uses the twelve-book text from Project Gutenberg, with transcription corrections and line counts checked against two other editions. <a href="https://www.gutenberg.org/ebooks/26">Gutenberg</a> · <a href="https://milton.host.dartmouth.edu/reading_room/pl/book_1/text.shtml">Milton Reading Room</a> · <a href="https://www.jacklynch.net/Texts/pl.html">Jack Lynch’s edition</a></p>
  </>,
  asrar: (link) => <>
    <p>In the {link("02", "opening lines")}, an old man goes through the city with a lamp, looking for a human being. Someone tells him they have already looked everywhere. That is exactly the person he wants to find. Iqbal borrows this exchange from Rumi. The rest of the poem asks what it would take to become that person.</p>
    <h2>Read a couplet at a time</h2>
    <p>Each pair of Persian lines rhymes, then the next pair takes a new rhyme. This is a masnavi. Tap a marked word for an English note. Turn the Urdu pages independently or tap the page to enlarge it. Sections often share a printed page. Persian + English puts the translation directly below each pair.</p>
    <h2>Who holds the reins?</h2>
    <p><i>Khudi</i> means the self capable of choosing, promising and acting. Vanity can make you dependent on everyone else’s opinion. By Iqbal’s measure that would make you less yourself. In {link("11", "the three stages")}, follow the camel. First learn its obedience, then take the reins yourself. Only then does Iqbal ask what you might be trusted to govern as God’s deputy.</p>
    <h2>Three ways into the argument</h2>
    <p>Read {link("08", "the sheep’s sermon")} next to {link("13", "the young man from Merv")}. Both offer advice to someone in danger. Who benefits if the listener follows it? Then try {link("15", "the diamond and the coal")}. What can one piece of carbon say to another about the life each has made of itself?</p>
    <p>In {link("19", "Time is a sword")}, watch the bird and the cage exchange places. The last word belongs to {link("20", "a prayer")}. For the translator’s account of his conversations and correspondence with Iqbal, return to the English {link("01", "Introduction")}.</p>
    <h2>Texts and differences</h2>
    <p>The Persian follows <a href="https://ganjoor.net/iqbal/asrar-khodi">Ganjoor</a> with short section titles. The Urdu pages are <a href="https://iqbalcyberlibrary.net/ur/Urdu-Tarjuma-Asrar-e-Khudi.html">Syed Hamid Hussain’s translation</a>. R. A. Nicholson’s <a href="https://www.gutenberg.org/ebooks/57317">English translation</a> follows the second edition. Creed supplies the opening lines by Rumi and Naziri in English and the eighteen couplets beginning “Let me tell you something clear as a pearl” in the chapter on time. In the section on poetry, Nicholson has two extra lines about music and a pen. They follow the tulips.</p>
  </>,
  javid: (link) => <>
    <p>In the {link("01", "opening prayer")}, a man looks at a sky crowded with stars and thinks how lonely each one must be. He wants someone who can answer him. By the last page he has become the one speaking to a younger listener, {link("61", "his son Javid")}.</p>
    <h2>Read a couplet at a time</h2>
    <p>Each Persian block gives you the two halves of a verse. Read them aloud together. The Urdu poet Abdul Aleem Siddiqui sometimes needs more lines to carry the same thought. Turn his pages independently alongside the Persian, or open a page at full size. A page can include the end of one scene and the start of another.</p>
    <p>Choose Persian + English to see a translation under each verse. Tap an underlined Persian word for its meaning. The map opens at your current station. Choose a different stop to see who speaks there and jump to a section.</p>
    <h2>Listen for the change of speaker</h2>
    <p>Rumi gives the traveller the name Zinda-Rud, “living stream.” In the {link("16", "fourth tablet")}, it is Muhammad’s enemy Abu Jahl who complains about the barriers between classes breaking down. In {link("43", "Satan’s lament")}, even the adversary gets to pray. The speaker’s identity changes what a line means.</p>
    <h2>Three words to carry with you</h2>
    <p><i>Khudi</i> is the self that can choose and answer for an action. <i>Ishq</i> is love intense enough to set that self in motion. <i>Faqr</i> can mean material poverty or the independence of someone whose loyalty cannot be bought. Try both senses when you reach {link("23", "the argument about land")}.</p>
    <h2>Other journeys in Creed</h2>
    <p>Compare {link("02", "Heaven’s quarrel with Earth")} with the <a href="#/b/faust/c/scene-03.json">Prologue in Heaven in Faust</a>. Who is prepared to trust a human being? When {link("04", "Rumi arrives")}, recall how <a href="#/b/dante/c/inferno-01.json">Virgil meets Dante</a>. Virgil has a limit to how far he can guide Dante. Watch for Rumi’s last words here.</p>
    <p>Read {link("49", "Rumi on Nietzsche")} after <a href="#/b/zarathustra/c/prologue-03.json">Zarathustra’s speech in the marketplace</a>. How much of the distance between a speaker and his listeners comes from the language he uses? Then compare {link("60", "the Divine Presence")} with <a href="#/b/phaedo/c/section-18.json">Socrates on the soul</a>. What makes a self able to survive an encounter with eternity?</p>
    <h2>Texts and translations</h2>
    <p>The Persian and English text uses <a href="https://github.com/AzeemGhumman/iqbal-demystified-dataset">Iqbal Demystified</a>, with repairs from <a href="https://ganjoor.net/iqbal/javidname">Ganjoor</a> and the <a href="https://iqbalcyberlibrary.net/en/849.html">Iqbal Academy edition</a>. A. J. Arberry translates the journey and Bashir Ahmad Dar the address to Javid. The Urdu pages are from <a href="https://iqbalcyberlibrary.net/ur/Javidnama-Urd-Abdul-Aleem-Siddiqui-2000.html" lang="ur" dir="rtl">سیرِ افلاک، عبدالعلیم صدیقی</a> (2000).</p>
  </>,
  crito: (link) => <>
    <p>It is still dark when Crito arrives at the prison. His friend Socrates has been sentenced to death, and Crito has found a way to get him out. In <a href="#/b/apology/c/section-16.json">Apology</a>, Socrates rejected exile as a sentence. Here he gets a private chance to leave Athens.</p>
    <h2>The clock is running</h2>
    <p>Watch for {link("section-02", "the ship from Delos")}. Its return will end the religious festival that has delayed the execution. Crito thinks they have only one night left. Socrates reads the timing differently through a dream about Achilles.</p>
    <h2>What does a friend owe a friend?</h2>
    <p>Read {link("section-04", "Crito’s plan")} slowly. He worries about money, reputation, the children and what courage demands. Socrates asks him to set those questions aside until they can decide whether escaping would be just.</p>
    <p>In {link("section-06", "the example of the athlete")}, follow the move from a trainer’s knowledge of the body to a question about the health of a person’s character. Then notice what Crito agrees to about {link("section-08", "returning injury for injury")}.</p>
    <h2>When the laws speak</h2>
    <p>At {link("section-10", "the turning point")}, Socrates imagines the laws of Athens questioning him. He supplies their words himself. Listen for three different claims on him, as a child of the city, as someone educated by it and as a citizen who chose to stay.</p>
    <p>The last page leaves Crito almost silent. In <a href="#/b/phaedo/c/section-03.json">Phaedo</a> he is back at the prison with the other friends on the day the sentence is carried out.</p>
  </>,
  phaedo: (link) => <>
    <p>The conversation starts in Phlius, far from Athens. Echecrates asks Phaedo what happened on the day Socrates died. Phaedo was there. Plato, he tells us, was ill. Most of the book is Phaedo’s account of what the friends said and did in the prison.</p>
    <p>If you have read <a href="#/b/crito/c/section-02.json">Crito</a>, you already know why the friends were waiting for a ship. Here you hear the story of Theseus and the religious custom that gave Socrates those extra days.</p>
    <h2>Keep two questions apart</h2>
    <p>At {link("section-07", "the definition of death")}, Socrates asks what it means for soul and body to separate. At {link("section-11", "Cebes’s objection")}, the question changes. What reason is there to believe the soul continues to exist once it has separated?</p>
    <p>The first arguments move through {link("section-12", "opposites")}, {link("section-13", "recollection")} and {link("section-17", "what can fall apart")}. When Jowett writes of an “idea” or an “absolute,” think of a Form such as equality itself, the standard against which we judge two sticks that look equal.</p>
    <h2>Two objections, two different pictures</h2>
    <p>Simmias imagines {link("section-23", "a lyre and its tuning")}. Cebes imagines {link("section-24", "a weaver and his coats")}. In the first picture the soul could disappear before the body. In the second it could outlast many bodies and still perish. The friends’ reaction matters enough that Echecrates interrupts the story.</p>
    <p>For the {link("section-37", "last argument")}, follow the examples of fire, heat, three and oddness. Then look closely at the extra step from {link("section-38", "deathless to indestructible")}. Simmias still has doubts when the discussion ends.</p>
    <h2>From argument to story</h2>
    <p>The account of the earth and its rivers is a picture of where souls might go. In {link("section-46", "the risk worth taking")}, Socrates tells the friends how much confidence he places in the details. The conversation then returns to the practical question Crito has been waiting to ask.</p>
  </>,
  apology: (link) => <>
    <p>In 399 BCE, Socrates stood before a jury of Athenian citizens accused of corrupting the young and religious wrongdoing. The Greek word <em>apologia</em> means a speech in defence. Listen to how Socrates addresses people who have the power to put him to death.</p>
    <p>Plato names himself among those present. Read this as his account of the trial, with the speeches shaped for a reader. This edition uses Benjamin Jowett’s translation and adds section headings and speaker names to help you follow the exchanges.</p>
    <h2>Two sets of accusers</h2>
    <p>At first, Socrates defends himself against {link("section-02", "a reputation")}. Many jurors grew up hearing stories about a man who could make a weak argument sound strong. In {link("section-04", "the story of the oracle")}, listen for how a remark about wisdom turns into a lifelong habit of questioning people.</p>
    <p>When {link("section-07", "Meletus answers him")}, follow the short replies. Each one gives Socrates something to use in the next question. The first dispute concerns the young. The second concerns {link("section-09", "which gods he believes in")}.</p>
    <h2>Two votes</h2>
    <p>The jury first votes on guilt. At {link("section-15", "the verdict")}, the prosecutors and Socrates each propose a penalty. The jurors must choose between them. That makes the suggestion of free meals in the city hall especially startling.</p>
    <h2>Who is he speaking to now?</h2>
    <p>After the second vote, Socrates addresses {link("section-17", "those who condemned him")} and then {link("section-18", "those who voted to acquit him")}. Notice how the tone changes. The final pages return to the question of what anyone can really know about death.</p>
    <p>References such as 38a use the standard page and letter divisions of Plato’s works, known as Stephanus numbers. Creed’s twenty sections follow the turns of the speech.</p>
  </>,
  dante: (link) => <>
    <p>Halfway through life, a man wakes to the discovery that he has lost the road. A sunlit hill looks like the obvious way out. Before you look up what the animals mean, watch what happens each time he tries to climb.</p>
    <h2>Two Dantes</h2>
    <p>The traveller is walking through the afterlife in the imagined spring of 1300. The poet telling the story knows what happened after that year. Florence exiled him in 1302 when the Black Guelfs gained power over his White faction. A prophecy to the traveller can be a painful memory for the writer.</p>
    <p>Florence’s older quarrel set Guelf supporters of the papacy against Ghibellines aligned with the emperor. Even after the Guelf victory, families split over papal influence. When a stranger asks Dante about his ancestors, he may be trying to find out which side Dante is on.</p>
    <h2>Follow the voices</h2>
    <p>Virgil wrote the Aeneid, in which a living man visits the dead. He gives Dante the help of a poet who has imagined this journey before. Beatrice, the woman Dante celebrated in his earlier Vita nuova, brings a knowledge of divine things beyond Virgil’s reach. The travellers draw on reason, affection and revelation in different measures.</p>
    <h2>Three shapes to remember</h2>
    <p>Open the journey map on any canto. Select a band or its label to see its cantos. The diamond marks your place. The diagrams show the order of the journey, with distances simplified.</p>
    <p>In {link("inferno-01","Inferno")} the circles narrow towards earth’s centre. A punishment often makes a habit visible. In {link("inferno-05","the hurricane")}, hear how Francesca describes what moved her, then look at what moves her now. The Italian name for this correspondence is <em>contrapasso</em>.</p>
    <p>On the opposite side of the globe rises {link("purgatorio-01","Purgatory")}. Here souls can change. Look for ways the same appetite can lead to a different future. The mountain’s seven terraces begin above a shore and a long approach.</p>
    <p>In {link("paradiso-01","Paradiso")} imagine a stationary earth surrounded by turning heavens. Read the rings from the inside out. Dante meets souls in different spheres so that he can grasp their differences. All belong to the Empyrean, beyond physical motion.</p>
    <h2>One canto at a time</h2>
    <p>In Italian the middle rhyme of each three-line stanza becomes the outer rhyme of the next, ABA BCB CDC. Longfellow uses unrhymed English verse. Let the punctuation carry your voice over the gaps. Each canto closes with one line on its own.</p>
    <p>Start with the first two cantos. Keep track of who asked whom for help. When a name gets in your way, tap the marked words. Save the rest for a second pass. The small numbers mark the first line of each stanza.</p>
  </>,
  faust: (link) => <>
    <p>Faust has spent years studying everything a university can teach him. Now he sits alone in his study, convinced that he has missed out on life. What would it take for this man to feel, even for a moment, that he has enough?</p>
    <h2>Give it a voice</h2>
    <p>Goethe wrote a play mostly in verse. Imagine a stage. The gold names tell you who speaks, the italics tell you what you can see or hear. In Sir Theodore Martin’s translation, try reading these lines from {link("scene-04", "Night")} aloud.</p>
    <blockquote>All that philosophy can teach,<br/>The craft of lawyer and of leech,<br/>I’ve mastered, ah! and sweated through<br/>Theology’s dreary deserts, too;</blockquote>
    <p>“Leech” here means physician. Let your breath carry you from “through” straight into “Theology’s.” Follow the sentence across the line break. You can hear a learned man getting thoroughly sick of the sound of his own qualifications.</p>
    <h2>Three doors into the play</h2>
    <p>In the {link("scene-01", "Dedication")}, the poet remembers the people who first heard his work. In the {link("scene-02", "Prelude at the Theatre")}, a manager wants a full house, a poet wants lasting art and a comic actor wants a laugh tonight. All three get their way at different points in the play.</p>
    <p>In the {link("scene-03", "Prologue in Heaven")}, the Lord and Mephistopheles discuss Faust before we meet him. Remember what each expects of him. Later, in {link("scene-07", "Faust’s study")}, listen for the precise terms Faust proposes on his own behalf. The two conversations are easy to confuse.</p>
    <h2>Who’s speaking?</h2>
    <p><strong>Faust</strong> also goes by Heinrich, or Henry in this translation. <strong>Mephistopheles</strong> is the devil. Give him good comic timing. Wherever Faust sees something sublime, his companion can usually find a bodily appetite or an awkward practical detail.</p>
    <p><strong>Wagner</strong> is Faust’s scholarly assistant. He hears his teacher speaking passionately behind a door and assumes he’s practising a speech. That tells you a great deal about him. The composer Richard Wagner, familiar to readers of Nietzsche, was born in 1813, five years after Part I appeared.</p>
    <p><strong>Margaret, Margarete and Gretchen</strong> are one person. Margaret is the English form of Margarete, and Gretchen is an affectionate German form. In {link("scene-18", "Margaret’s Room")}, listen to the way her thoughts keep circling back as the spinning wheel turns. This is the song Schubert set to music as <em>Gretchen am Spinnrade</em>.</p>
    <h2>Two different rhythms</h2>
    <p>In Part I, read a scene or two at a time. Notice what happens to the language when someone is alone. A character who can barely get a word in during a conversation may have an entire song to herself.</p>
    <p>{link("scene-29", "Part II")} moves through an imperial court, ancient Greece and landscapes that change before your eyes. Start each scene by picturing the set and finding out what each speaker wants. Look up a mythological name when it blocks the action. The procession of masks is easier to enjoy if you let some of them pass.</p>
    <h2>Coming from Nietzsche</h2>
    <p>Follow Faust’s impatience with a comfortable life. It can sound heroic when he speaks about himself. Listen again when someone else has to live with the consequences of his restlessness.</p>
    <p>For a first sitting, read the three openings and stop after <em>Night</em>. By then you’ve heard what heaven expects of Faust and what Faust thinks of himself.</p>
  </>,
  genealogy: (link) => <>
    <p>Take a word you use without hesitation, like “good.” Who first got to use it about themselves? Who had to accept the name somebody else gave them? This is how Nietzsche gets a history moving inside a familiar word.</p>
    <h2>Read in stretches</h2>
    <p>The numbered sections belong to three sustained arguments. Read two or three together. A section often opens by objecting to a claim made a page earlier. If the speaker suddenly sounds unlike Nietzsche, check the quotation marks.</p>
    <p>Start with the Preface. Its {link("preface-08", "last section")} explains why a short sentence might take a whole essay to read well.</p>
    <h2>Keep three distinctions handy</h2>
    <p>In the {link("essay-1-01", "first essay")}, keep “good and bad” separate from “good and evil.” Listen for which half of each pair gets named first. When you reach {link("essay-1-10", "§10")}, Samuel’s “resentment” translates <em>ressentiment</em>, a lingering grievance that begins to create values of its own.</p>
    <p>In the {link("essay-2-01", "second essay")}, keep a creditor and a debtor in view when the discussion turns to conscience. The German <em>Schuld</em> can mean both debt and guilt. Also keep the origin of a practice separate from the many uses people later find for it.</p>
    <p>In the {link("essay-3-01", "third essay")}, the same ideal of self-denial passes through the hands of artists, philosophers, priests and scholars. Each has a different use for it. When the argument seems to repeat itself, check whose interests are now at stake.</p>
    <h2>On a first evening</h2>
    <p>Read the Preface, then the opening two sections of the first essay. Try to put the rival explanation of “good” into your own words before Nietzsche dismantles it. You’ll be in a much better position to judge the alternative he offers.</p>
  </>,
  beyond: (link) => <>
    <p>Suppose a philosopher spends a lifetime defending truth. Nietzsche wants to know what made truth so desirable to that particular person. The philosopher has just become part of the evidence.</p>
    <h2>Listen for the turn</h2>
    <p>Many of these short, numbered pieces start with a position Nietzsche expects you to recognize. Then a question, a joke or a sudden “we” changes who is under examination. Read to the last sentence before deciding what he believes.</p>
    <p>In {link("section-001", "§1")}, for example, a question about the source of our desire for truth turns into a question about the value of truth itself. Those questions need quite different answers.</p>
    <h2>Read the first six together</h2>
    <p>Begin with the {link("preface", "Preface")} and take §§1–6 in one sitting. When you reach {link("section-006", "philosophy as confession")}, turn the suggestion back on the author. What kind of person would enjoy looking for hidden motives in other philosophers?</p>
    <h2>Change pace in the middle</h2>
    <p>The nine main parts move from philosophers and religion through morality, scholarship, politics and rank. The very short sayings in {link("section-063", "Apophthegms and Interludes")} reward sampling. Pick one that seems obvious and see whether changing the emphasis makes it sound cruel, comic or self-mocking.</p>
    <p>Later, when Nietzsche makes sweeping claims about nations or groups of people, separate the observation he offers from the generalization he draws. A memorable sentence can conceal quite a distance between the two.</p>
  </>,
  science: (link) => <>
    <p>“Gay” here carries the older sense of joyful or lighthearted. The German <em>Wissenschaft</em> includes disciplined inquiry across many fields. Can someone pursue a difficult truth and still enjoy the pursuit?</p>
    <h2>Start with the recovering patient</h2>
    <p>The {link("preface-1", "Preface to the Second Edition")} looks back on the book through the experience of recovering from illness. Notice how often a philosophical opinion gets described in terms of temperature, appetite, exhaustion or fresh air.</p>
    <p>Read a handful of the {link("prelude-01", "opening rhymes")} aloud, then move into {link("section-001", "Book I")}. Come back to the poems between longer pieces. A joke in four lines can change how seriously you take a grand declaration on the next page.</p>
    <h2>Read the audience too</h2>
    <p>In {link("section-125", "§125, The Madman")}, notice who is already standing in the marketplace. The listeners’ beliefs make the speaker’s choice of audience surprising. Give their laughter and their eventual silence as much attention as his famous words.</p>
    <h2>Where to pause</h2>
    <p>Try three to five aphorisms at a time. Leave the short ones beside their neighbours. A good example is the end of Book IV. Read {link("section-341", "The Heaviest Burden")} and {link("section-342", "Incipit Tragœdia")} together. The first asks you to imagine a visitor. The second begins a story you may recognize from <em>Thus Spoke Zarathustra</em>.</p>
    <p>Book V and the closing songs give the book another ending. Listen for what has changed in the voice that first spoke of recovery.</p>
  </>,
  twilight: (link) => <>
    <p>Imagine tapping a statue to hear whether it’s hollow. In the {link("preface-01", "Preface")}, Nietzsche puts a hammer in the philosopher’s hand and compares it to a tuning fork. Listen for the sound he expects each revered idea to make.</p>
    <h2>Begin with a few missiles</h2>
    <p>The {link("maxims-01", "opening maxims")} are jokes, provocations and arguments compressed into a line or two. Read five, pick the one that most annoys you and try to name its target. Some of the longer chapters return to these targets with more evidence.</p>
    <h2>Follow one diagnosis</h2>
    <p>Read {link("socrates-01", "The Problem of Socrates")} in one sitting. First follow what Socrates is said to believe about reason and happiness. Then notice where Nietzsche starts asking what sort of life would make such a belief necessary. A diagnosis of the speaker leaves room to ask whether the speaker’s argument is sound.</p>
    <h2>Six very short scenes</h2>
    <p>Keep all six sections of {link("fable-01", "How the “True World” Ultimately Became a Fable")} together. Watch the verbs. At first the wise person can reach the true world. Later it is promised, then it becomes unknowable. Each change quietly alters the authority this other world can claim over daily life.</p>
    <p>When the names come thick and fast in {link("skirmishes-01", "Skirmishes")}, use the notes to identify the person and return to the sentence. The particular quality Nietzsche admires or mocks is usually enough to follow the encounter.</p>
  </>,
  zarathustra: (link) => <>
    <p>A man has spent ten years alone on a mountain. One morning he speaks to the sun and decides to go down to the people. He has plenty to say. Finding someone who can hear it is another matter.</p>
    <h2>Read the Prologue as a story</h2>
    <p>Give the ten short sections from {link("prologue-01", "The Sun and the Cave")} to {link("prologue-10", "The Eagle and the Serpent")} a single sitting. Pay attention to why the crowd has gathered in the marketplace. They came to see a rope-dancer. Zarathustra starts talking about a rope.</p>
    <p>Keep three voices separate in your ear. A narrator describes what happens, Zarathustra interprets it, and his listeners sometimes hear something else entirely. Give the crowd’s reply the last word for a moment before you move on.</p>
    <h2>Let the pictures work</h2>
    <p>In {link("discourse-01", "The Three Metamorphoses")}, picture a camel kneeling for a load, a lion facing a dragon and a child playing. What can each do that the previous creature couldn’t? Keep those actions in mind when the language grows abstract.</p>
    <h2>A word about this translation</h2>
    <p>Thomas Common uses “Superman” for <em>Übermensch</em>. In {link("prologue-03", "the marketplace speech")}, listen for the idea of going beyond what human beings are now. Common’s “thou,” “ye” and repeated “thus” also give the speeches the cadence of scripture. Try saying a paragraph aloud, especially when the speaker sounds solemn enough to be funny.</p>
    <p>After the Prologue, one discourse at a time is plenty. Across the four parts, watch what happens to the teacher when he has to live with his own teaching.</p>
  </>,
  crime: (link) => <>
    <p>Start in {link("part-01-01", "the garret in Petersburg")}. Raskolnikov knows the distance to the pawnbroker’s flat down to the number of steps. Watch how quickly he loses track of his own movements once he gets there.</p>
    <p>Constance Garnett’s {link("preface", "preface")} tells the story of Dostoevsky’s mock execution and imprisonment in Siberia. It gives you a way into the novel’s questions about punishment. You can also come back to it after the epilogue.</p>
    <h2>Who is speaking?</h2>
    <p>Rodion Romanovitch Raskolnikov is Rodya to his family. His sister Avdotya Romanovna is Dounia. The shared middle name tells you that both are children of Roman. Sonia is Sofya Semyonovna, daughter of Semyon Marmeladov. The painter Nikolay and the man called Mikolka in the childhood dream share a name.</p>
    <h2>Follow the money and the objects</h2>
    <p>In {link("part-01-02", "Marmeladov’s story")}, notice who earns the money and who spends it. Keep an eye on the green shawl. In {link("part-01-07", "the pawnbroker’s room")}, notice where the purse hangs and what else is on the string. Those details return when Sonia and Raskolnikov meet again.</p>
    <h2>Read the arguments in pairs</h2>
    <p>Read {link("part-03-05", "Porfiry’s questions about the article")} alongside {link("part-05-04", "Raskolnikov’s confession to Sonia")}. In each conversation he uses Napoleon to explain what he wanted to prove. Listen for the difference between defending a theory and explaining a particular act.</p>
    <p>Porfiry also asks about Lazarus. When Sonia reads {link("part-04-04", "the Gospel of John")}, pay attention to where she stops, what she skips and which words she can barely bring herself to say. Return to the book under the pillow in {link("epilogue-02", "the last chapter")}.</p>
  </>,
  karamazov: (link) => <>
    <p>Think of the opening as a local storyteller pulling up a chair to explain a family scandal. He knows the town, has strong opinions about the people in it and occasionally has to admit that he’s relying on gossip.</p>
    <h2>One family, several names</h2>
    <p><strong>Fyodor Pavlovitch Karamazov</strong> is the father. His sons share the patronymic <em>Fyodorovitch</em>, meaning “son of Fyodor.” In this translation, a first name followed by Fyodorovitch usually means someone is addressing one of the brothers formally.</p>
    <p><strong>Dmitri, or Mitya,</strong> is the eldest, from the first marriage. Keep an eye on what he thinks his father owes him and what his father thinks he has already paid.</p>
    <p><strong>Ivan</strong> and <strong>Alexey, or Alyosha,</strong> are the sons of the second marriage. Ivan has a reputation for intellectual independence. Alyosha, the youngest, is drawn to the monastery and the elder Zossima. When a name changes in the middle of a conversation, listen for a change in intimacy or temper.</p>
    <h2>Get everyone into the same room</h2>
    <p>The first five chapters give you the {link("01-01-01", "family history")}. By the end, it’s enough to remember who brought up each boy and why the brothers have come together. The steward and the distant relatives can wait.</p>
    <p>At the {link("01-02-01", "monastery gathering")}, follow the embarrassment around the room. Who tries to calm the father down? Who gives him the audience he wants? A character’s reaction to a bad joke can tell you as much as a page of biography.</p>
    <h2>When a conversation becomes an essay</h2>
    <p>Keep the listener in the picture. In {link("02-05-01", "Pro and Contra")}, Ivan is speaking to his younger brother. Even at the height of an argument about suffering or faith, there’s a personal question underneath it. What will Alyosha think of Ivan once he has heard him out?</p>
  </>,
};

export function hasGuide(book: string) {
  return Object.prototype.hasOwnProperty.call(guides, book);
}

export function Guide({ book, title, flat }: {
  book: string;
  title: string;
  flat: ChapterMeta[];
}) {
  const home = `#/b/${book}`;
  const saved = loadProgress(book);
  const resume = flat.find(c => c.file === saved?.file);
  const link: Link = (file, label) => <a href={`${home}/c/${file}.json`}>{label}</a>;

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `How to read ${title} — creed`;
    return () => { document.title = `${title} — creed`; };
  }, [title]);

  return (
    <main className="reading-guide">
      <h1><span className="overline">How to read</span> {title}</h1>
      <article>{guides[book](link)}</article>
      <footer>
        {resume && <a className="btn primary" href={`${home}/c/${resume.file}`}>Continue — {resume.title}</a>}
        <a className={resume ? "btn" : "btn primary"} href={`${home}/c/${flat[book === "asrar" ? 1 : 0].file}`}>Begin reading</a>
        <a className="btn" href={home}>Back to book</a>
      </footer>
    </main>
  );
}
