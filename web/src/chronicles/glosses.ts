// The explanations follow the ordered keywords in folios.ts. Each paragraph
// distinguishes what a text attests from what it cannot settle on its own.
type Gloss = [
  attribution: string,
  translation: string,
  explanations: string[],
  analysis: string,
];
export const glosses: Record<string, Gloss[]> = {
  zh: [
    [
      "战国楚辞 · 旧题宋玉，作者存疑 · 节选",
      "竹制的博箸，象牙做的棋子，六博的用具都齐了。宾客分成两队一齐上场，越争越紧。",
      [
        "旧注释为行六博时投掷的竹箸。",
        "棊同棋。依古注，象说的是棋子的材质。",
        "曹指同伴。分曹就是分成两组。",
        "今常读 suò，是楚辞句末的语气词。",
      ],
      "把「象棊」和下一句的「六簙」连读，便能看出诗人在铺陈宴饮中的博戏。清代《山带阁注楚辞》把象解释为象牙。这条线索可以说明古人如何读这个词，单凭这两个字还推不出棋盘有几路。",
    ],
    [
      "西汉 · 司马迁 · 卷七节选",
      "项羽于是与汉王订立和约，平分天下。鸿沟以西的地方归汉，鸿沟以东的地方归楚。",
      ["项羽，西楚霸王。", "订立盟约。", "划出、划分土地。"],
      "史家沿着水道分的是东西，落在棋盘上，界河却横在两位棋手之间。一边是约定疆域的地名，一边是规定走法的界线。原文没有棋盘，也没有交代「楚河汉界」四字何时写上棋盘。",
    ],
    [
      "五代后晋 · 刘昫等撰 · 卷七十九节选",
      "吕才反复推究了一夜，就画出图来讲解。蔡允恭看过，重新记起旧日的玩法，恰与吕才所解相合。",
      [
        "吕才的名，在句中作主语。",
        "顺着线索，反复推究。",
        "宿读 xiǔ，指一夜。",
        "蔡允恭，年轻时曾玩这种游戏。",
      ],
      "传记把两个证人放在了一起。一个人据书推图，另一个人凭记忆认图。这样写，突出了吕才的才思。传文没有附上他画的图，凭这一段还原北周棋盘的尺寸和棋子数量，证据就不够了。",
    ],
    [
      "南宋 · 刘克庄 · 五言古诗节选",
      "两国巍然相对，一条大河分开疆界。营垒相连，都听中央调度，四面布下坚固的防备。三十二枚棋子，每一枚都有许多变化。",
      [
        "高耸稳立的样子。",
        "居中指挥的权柄，诗中把棋局写成军阵。",
        "变化的姿态和作用。这里用的是古义。",
      ],
      "两国之间横着一条河，双方共有三十二子。四川江油宋代窖藏中的一副铜棋，数目也相合。实物能让我们数棋子，诗句又补出了河界。两者合看，仍不足以确定当时每一种走法。",
    ],
    [
      "北宋 · 程颢 · 七言律诗后四句",
      "将军居中，担着八方的重任。河那边小卒穿行，身影轻捷。诗人扶着棋盘暗自一笑，刘邦和项羽那样的英雄相争，看来也像一局闲棋。",
      [
        "河界的另一边。",
        "纹理细美的楸木，在这里借指棋盘。",
        "刘邦和项羽，借指楚汉争雄。",
      ],
      "上一联用「重」和「轻」排出棋子间的分量，下一联一个「笑」字，又把争天下的分量放轻。和《事林广记》里的棋谱对读，棋谱能让一局重现，这首诗却留下了棋手忽然从局中抽身的一刻。",
    ],
    [
      "明 · 朱晋桢辑 · 崇祯五年刊本歌诀节选",
      "开局把炮移到中路，比起别的开局更有气势。马常常守着中间的卒，士一往上走，就得留心将军身边的空隙。",
      ["指当头炮所在的中路。", "各种开局布置。", "己方正中一路的卒。"],
      "「较雄」说的是气势。清代王再越《梅花谱》把屏风马应对当头炮的变化列成八局，读者可以逐一复盘。十个字便于记住一种主张，八局棋则让人检验，换一个应手，这种主张还能走多远。",
    ],
  ],
  tw: [
    [
      "戰國楚辭 · 舊題宋玉，作者存疑 · 節選",
      "竹製的博箸，象牙做的棋子，六博的用具都齊了。賓客分成兩隊一齊上場，越爭越緊。",
      [
        "舊注釋為行六博時投擲的竹箸。",
        "棊同棋。依古注，象說的是棋子的材質。",
        "曹指同伴。分曹就是分成兩組。",
        "今常讀 suò，是楚辭句末的語氣詞。",
      ],
      "把「象棊」和下一句的「六簙」連讀，便能看出詩人在鋪陳宴飲中的博戲。清代《山帶閣注楚辭》把象解釋為象牙。這條線索可以說明古人如何讀這個詞，單憑這兩個字還推不出棋盤有幾路。",
    ],
    [
      "西漢 · 司馬遷 · 卷七節選",
      "項羽於是與漢王訂立和約，平分天下。鴻溝以西的地方歸漢，鴻溝以東的地方歸楚。",
      ["項羽，西楚霸王。", "訂立盟約。", "劃出、劃分土地。"],
      "史家沿著水道分的是東西，落在棋盤上，界河卻橫在兩位棋手之間。一邊是約定疆域的地名，一邊是規定走法的界線。原文沒有棋盤，也沒有交代「楚河漢界」四字何時寫上棋盤。",
    ],
    [
      "五代後晉 · 劉昫等撰 · 卷七十九節選",
      "呂才反覆推究了一夜，就畫出圖來講解。蔡允恭看過，重新記起舊日的玩法，恰與呂才所解相合。",
      [
        "呂才的名，在句中作主語。",
        "順著線索，反覆推究。",
        "宿讀 xiǔ，指一夜。",
        "蔡允恭，年輕時曾玩這種遊戲。",
      ],
      "傳記把兩個證人放在了一起。一個人據書推圖，另一個人憑記憶認圖。這樣寫，突出了呂才的才思。傳文沒有附上他畫的圖，憑這一段還原北周棋盤的尺寸和棋子數量，證據就不夠了。",
    ],
    [
      "南宋 · 劉克莊 · 五言古詩節選",
      "兩國巍然相對，一條大河分開疆界。營壘相連，都聽中央調度，四面布下堅固的防備。三十二枚棋子，每一枚都有許多變化。",
      [
        "高聳穩立的樣子。",
        "居中指揮的權柄，詩中把棋局寫成軍陣。",
        "變化的姿態和作用。這裡用的是古義。",
      ],
      "兩國之間橫著一條河，雙方共有三十二子。四川江油宋代窖藏中的一副銅棋，數目也相合。實物能讓我們數棋子，詩句又補出了河界。兩者合看，仍不足以確定當時每一種走法。",
    ],
    [
      "北宋 · 程顥 · 七言律詩後四句",
      "將軍居中，擔著八方的重任。河那邊小卒穿行，身影輕捷。詩人扶著棋盤暗自一笑，劉邦和項羽那樣的英雄相爭，看來也像一局閒棋。",
      [
        "河界的另一邊。",
        "紋理細美的楸木，在這裡借指棋盤。",
        "劉邦和項羽，借指楚漢爭雄。",
      ],
      "上一聯用「重」和「輕」排出棋子間的分量，下一聯一個「笑」字，又把爭天下的分量放輕。和《事林廣記》裡的棋譜對讀，棋譜能讓一局重現，這首詩卻留下了棋手忽然從局中抽身的一刻。",
    ],
    [
      "明 · 朱晉楨輯 · 崇禎五年刊本歌訣節選",
      "開局把炮移到中路，比起別的開局更有氣勢。馬常常守著中間的卒，士一往上走，就得留心將軍身邊的空隙。",
      ["指當頭炮所在的中路。", "各種開局佈置。", "己方正中一路的卒。"],
      "「較雄」說的是氣勢。清代王再越《梅花譜》把屏風馬應對當頭炮的變化列成八局，讀者可以逐一覆盤。十個字便於記住一種主張，八局棋則讓人檢驗，換一個應手，這種主張還能走多遠。",
    ],
  ],

  en: [
    [
      "Warring States · Traditionally attributed to Song Yu, authorship disputed · Excerpt",
      "Bamboo casting sticks and ivory pieces, all is ready for liubo. The guests form two sides, advance together and press each other close.",
      [
        "Bamboo sticks thrown in liubo, according to early commentary.",
        "Ivory playing pieces in the traditional reading. 棊 is a form of 棋.",
        "To divide the players into teams.",
        "A line-ending particle in the Songs of Chu, commonly read suò.",
      ],
      "Read 象棊 alongside the mention of liubo that follows it. A Qing commentary, the Shandaige edition of the Songs of Chu, takes 象 to mean ivory. That helps explain the words at this feast. It tells us nothing about the number of lines on the board.",
    ],
    [
      "Western Han · Sima Qian · Scroll 7, excerpt",
      "King Xiang agreed with Han to divide the realm. Land west of the Honggou Canal would go to Han, land east of it to Chu.",
      [
        "Xiang Yu, the Hegemon-King of Western Chu.",
        "To conclude a pact.",
        "To apportion territory.",
      ],
      "The historian divides the land into west and east. On the board the river runs between the two players. A geographical boundary becomes a line that changes how pieces move. The passage mentions no board and gives no date for the four-character inscription.",
    ],
    [
      "Later Jin, Five Dynasties · Liu Xu and others · Scroll 79, excerpt",
      "After one night of study, Lü Cai could explain the text with a diagram. Seeing it, Cai Yungong remembered the old rules. They agreed exactly with Lü Cai’s reading.",
      [
        "Lü Cai’s given name, the subject of the sentence.",
        "To follow clues and work out their meaning.",
        "One night. Here 宿 is read xiǔ.",
        "Cai Yungong, who had played the game in his youth.",
      ],
      "One man draws from a book, the other recognises the drawing from memory. The biographer uses their agreement to show Lü Cai’s ingenuity. The drawing itself is absent, so this account alone cannot establish the size of the Northern Zhou board or its number of pieces.",
    ],
    [
      "Southern Song · Liu Kezhuang · Excerpt from a five-character poem",
      "Two realms stand firm, divided by a great river. The linked camps obey one command, strong defences on all sides. Each of the thirty-two pieces can take on many roles.",
      [
        "Standing tall and firm.",
        "Central command. The poet sees the board as an array of camps.",
        "Shifting forms and functions, an older sense of this expression.",
      ],
      "A river separates the camps, and the poem counts thirty-two pieces. A bronze set from a Song hoard in Jiangyou, Sichuan, yields the same count. The objects give us a number, the poem a river. Together they still leave the exact rules of movement open.",
    ],
    [
      "Northern Song · Cheng Hao · Final four lines of a regulated poem",
      "At the centre the general bears a heavy charge. Beyond the river the foot soldiers dart lightly about. I lean on the grained wood and smile. Even the struggle of Liu and Xiang seems an idle game.",
      [
        "Across the river on the board.",
        "Finely grained catalpa wood, standing for the board.",
        "Liu Bang and Xiang Yu, rivals for the realm.",
      ],
      "The first couplet weighs the general against the soldiers. A smile in the second makes even a contest for an empire feel light. Set this beside the games recorded in the Shilin Guangji. A score lets us replay a game. The poem catches a player stepping outside it.",
    ],
    [
      "Ming · Compiled by Zhu Jinzhen · Mnemonic verse, 1632 edition",
      "Open with the cannon in the centre, a bold beginning among openings. The horse often guards the central soldier. When the advisor advances, mind the gap beside the general.",
      [
        "The central file, where the opening cannon comes to rest.",
        "The various opening formations.",
        "The soldier on one’s own central file.",
      ],
      "The verse praises boldness. In the Qing, Wang Zaiyue’s Plum Blossom Manual laid out eight games answering the central cannon with the Screen Horses. Ten characters make an idea easy to remember. Eight games let a reader test how well it holds when the reply changes.",
    ],
  ],
  fr: [
    [
      "Royaumes combattants · Attribution à Song Yu discutée · Extrait",
      "Bâtonnets de bambou, pions d’ivoire, tout est prêt pour le liubo. Les convives se partagent en deux camps, avancent ensemble et se serrent de près.",
      [
        "Bâtonnets de bambou que l’on lançait au liubo, selon les commentaires.",
        "Pions d’ivoire selon la lecture traditionnelle. 棊 est une variante de 棋.",
        "Répartir les joueurs en équipes.",
        "Particule en fin de vers dans les Chants de Chu, souvent lue suò.",
      ],
      "Juste après 象棊 vient le nom du liubo. Dans son commentaire des Chants de Chu, l’édition Shandaige des Qing donne à 象 le sens d’ivoire. Cette lecture éclaire les mots du banquet. Elle ne dit rien du nombre de lignes du plateau.",
    ],
    [
      "Han occidentaux · Sima Qian · Livre VII, extrait",
      "Le roi Xiang convint avec les Han de partager le pays. Les terres à l’ouest du canal de Honggou reviendraient aux Han, celles de l’est aux Chu.",
      [
        "Xiang Yu, roi hégémon de Chu occidental.",
        "Conclure un pacte.",
        "Répartir un territoire.",
      ],
      "L’historien distingue l’ouest de l’est. Sur le plateau, la rivière passe entre les deux joueurs. La limite géographique devient une ligne qui modifie la marche des pièces. Le passage ne mentionne aucun plateau et ne date pas l’apparition de l’inscription.",
    ],
    [
      "Jin postérieurs, Cinq Dynasties · Liu Xu et ses collaborateurs · Livre 79, extrait",
      "Après une nuit d’étude, Lü Cai sut expliquer le texte par un dessin. En le voyant, Cai Yungong se rappela les anciennes règles. Elles concordaient avec la lecture de Lü Cai.",
      [
        "Prénom de Lü Cai, sujet de la phrase.",
        "Suivre les indices et en démêler le sens.",
        "Une nuit. 宿 se lit ici xiǔ.",
        "Cai Yungong, qui jouait dans sa jeunesse.",
      ],
      "L’un dessine à partir d’un livre, l’autre reconnaît le dessin de mémoire. Leur accord souligne l’ingéniosité de Lü Cai. Le dessin manque toutefois au récit. Ce texte seul ne permet de fixer ni la taille du plateau des Zhou du Nord ni le nombre de pièces.",
    ],
    [
      "Song du Sud · Liu Kezhuang · Extrait, vers de cinq caractères",
      "Deux royaumes se dressent, séparés par un grand fleuve. Les camps voisins obéissent à un commandement central, protégés de toutes parts. Chacune des trente-deux pièces peut changer de rôle.",
      [
        "Dressé, solidement établi.",
        "Le commandement central. Le poète voit des camps sur le plateau.",
        "Les formes et fonctions changeantes, au sens ancien.",
      ],
      "Le poème donne un fleuve et trente-deux pièces. Un jeu de bronze découvert parmi les objets enfouis à Jiangyou, au Sichuan, sous les Song, en compte autant. Les objets confirment le nombre, les vers ajoutent la rivière. Les règles précises de déplacement restent à établir.",
    ],
    [
      "Song du Nord · Cheng Hao · Quatre derniers vers d’un poème régulier",
      "Au centre, le général porte une lourde charge. Au-delà du fleuve, les soldats se faufilent, légers. Accoudé au bois veiné, je souris. Même la rivalité de Liu et Xiang ressemble à un simple jeu.",
      [
        "De l’autre côté de la rivière.",
        "Le bois de catalpa finement veiné désigne ici le plateau.",
        "Liu Bang et Xiang Yu, rivaux pour l’empire.",
      ],
      "Le premier distique oppose le poids du général à la légèreté des soldats. Dans le second, un sourire allège jusqu’à la lutte pour un empire. Dans le Shilin Guangji, la notation permet de rejouer la partie. Le poème saisit le moment où le joueur en sort par la pensée.",
    ],
    [
      "Ming · Recueilli par Zhu Jinzhen · Vers mnémotechniques, édition de 1632",
      "Le canon au centre donne à l’ouverture une hardiesse singulière. Le cheval garde souvent le soldat central. Quand le conseiller avance, prenez garde au vide près du général.",
      [
        "La colonne centrale où vient se placer le canon.",
        "Les différentes ouvertures.",
        "Le soldat de son propre camp sur la colonne centrale.",
      ],
      "Ces vers louent l’audace du premier coup. Sous les Qing, Wang Zaiyue réunit dans son Manuel de la fleur de prunier huit parties où les chevaux en paravent répondent au canon central. Dix caractères fixent l’idée en mémoire. Huit parties la mettent à l’épreuve de réponses différentes.",
    ],
  ],

  ja: [
    [
      "戦国時代の楚辞 · 宋玉作と伝わるが異説あり · 抄録",
      "竹の投げ箸に象牙の駒、六博の道具がそろった。客は二組に分かれ、いっせいに進み、互いに迫る。",
      [
        "古注では六博に用いる竹の投げ箸。",
        "棊は棋の異体字。古注では象牙の駒。",
        "仲間を二組に分けること。",
        "楚辞の句末の助字。現代中国語では通常 suò。",
      ],
      "「象棊」の直後には「六簙」が出てくる。清代の『山帯閣注楚辞』は「象」を象牙と解釈した。宴で使う駒についての読み方は伝わっても、この二字だけから盤の線の数まではわからない。",
    ],
    [
      "前漢 · 司馬遷 · 巻七より",
      "項王は漢と和約を結び、天下を二分した。鴻溝の西を漢、東を楚と定めた。",
      ["西楚の覇王、項羽。", "取り決めを交わす。", "領土を分ける。"],
      "史書の水路は土地を東西に分け、盤上の川は向き合う二人の間を横切る。領土の境が、駒の動きを左右する境になった。原文には盤も、「楚河漢界」の四字が盤に記された時期も登場しない。",
    ],
    [
      "五代の後晋 · 劉昫ら編 · 巻七十九より",
      "呂才は一晩考え抜いて図を描き、説明した。蔡允恭は図を見て昔の遊び方を思い出した。それは呂才の解釈とぴたりと合っていた。",
      [
        "呂才の名で、この文の主語。",
        "手がかりをたどって考え抜く。",
        "一晩。宿はここでは xiǔ。",
        "若い頃この遊びを知っていた蔡允恭。",
      ],
      "一人は書物から図を描き、もう一人は記憶から図を確かめる。二人の一致が呂才の才知を際立たせている。伝記にはその図がないため、北周の盤の大きさや駒の数をこの一節から確定することはできない。",
    ],
    [
      "南宋 · 劉克荘 · 五言古詩より",
      "二国が堂々と立ち並び、大河を境とする。連なる陣は中央の指揮に従い、四方の守りも堅い。三十二枚の駒は、それぞれ多様な働きを見せる。",
      [
        "高くそびえ、揺るがぬさま。",
        "中央の指揮権。盤を陣にたとえる。",
        "姿や役割がさまざまに変わるという古い意味。",
      ],
      "二国の間を流れる川と三十二枚の駒。四川省江油の宋代の埋蔵品から出た銅製の一組も同じ枚数だった。実物で枚数を確かめ、詩からは川の存在を読み取れる。それでも一つ一つの駒の動きまでは決められない。",
    ],
    [
      "北宋 · 程顥 · 七言律詩の後半四句",
      "中央の将軍は八方に重責を負い、川向こうの兵は軽やかに駆ける。木目の美しい盤に寄りかかってふと笑う。劉邦と項羽の争いさえ、暇つぶしの一局のようだ。",
      [
        "盤の川の向こう側。",
        "木目の美しいキササゲの材。ここでは盤のこと。",
        "天下を争った劉邦と項羽。",
      ],
      "前の二句は将と兵の「重」「軽」を対照させる。次の二句では、ひとつの笑いが天下を争う重みさえ軽くする。『事林広記』の棋譜が一局を再現させるのに対し、この詩は指し手の心がふと盤を離れた瞬間をとらえた。",
    ],
    [
      "明 · 朱晋楨編 · 崇禎五年刊の歌訣より",
      "初手で炮を中央に据えると、ほかの出だしに比べて勢いがある。馬はしばしば中央の卒を守る。士を上げるときは将のそばの隙に注意する。",
      ["炮が移る中央の筋。", "さまざまな序盤の形。", "自陣中央の筋にいる卒。"],
      "「較雄」とは勢いの評価だ。清代の王再越は『梅花譜』で、当頭炮に屏風馬で応じる八局を示した。十文字なら一つの考え方を覚えやすい。八局を並べれば、応手を変えたときもその考え方が通じるかを試せる。",
    ],
  ],
  de: [
    [
      "Zeit der Streitenden Reiche · Zuschreibung an Song Yu umstritten · Auszug",
      "Wurfstäbchen aus Bambus, Spielsteine aus Elfenbein, alles ist für Liubo bereit. Die Gäste bilden zwei Gruppen, rücken gemeinsam vor und bedrängen einander.",
      [
        "Nach alten Kommentaren die Wurfstäbchen beim Liubo.",
        "Spielsteine aus Elfenbein nach überlieferter Lesart. 棊 ist eine Variante von 棋.",
        "Die Spieler in Gruppen teilen.",
        "Satzpartikel am Versende, heute meist suò gelesen.",
      ],
      "Gleich nach 象棊 folgt der Name Liubo. Der Shandaige-Kommentar aus der Qing-Zeit deutet 象 als Elfenbein. Das erklärt eine mögliche Lesart der Festschilderung. Wie viele Linien das Brett hatte, lässt sich aus diesen Zeichen allein nicht ableiten.",
    ],
    [
      "Westliche Han · Sima Qian · Buch 7, Auszug",
      "König Xiang vereinbarte mit Han die Teilung des Reichs. Das Land westlich des Honggou-Kanals sollte Han gehören, das Land östlich davon Chu.",
      [
        "Xiang Yu, Herrscher von West-Chu.",
        "Einen Vertrag schließen.",
        "Land aufteilen.",
      ],
      "Der Historiker trennt Westen und Osten. Auf dem Brett verläuft der Fluss zwischen den Spielern. Die alte Landesgrenze beeinflusst nun, wie sich die Figuren bewegen. Im Text gibt es weder ein Spielbrett noch ein Datum für die Inschrift.",
    ],
    [
      "Spätere Jin, Fünf Dynastien · Liu Xu und andere · Buch 79, Auszug",
      "Nach einer Nacht des Grübelns konnte Lü Cai den Text mit einer Zeichnung erklären. Beim Anblick der Zeichnung erinnerte sich Cai Yungong an die alten Regeln. Sie stimmten genau mit Lü Cais Deutung überein.",
      [
        "Der Vorname Lü Cais, hier das Subjekt.",
        "Hinweisen folgen, bis sich der Sinn erschließt.",
        "Eine Nacht. 宿 wird hier xiǔ gelesen.",
        "Cai Yungong, der das Spiel aus seiner Jugend kannte.",
      ],
      "Einer zeichnet nach einem Buch, der andere erkennt die Zeichnung aus der Erinnerung. So stellt der Biograf Lü Cais Scharfsinn heraus. Die Zeichnung selbst fehlt. Aus der Erzählung allein lassen sich weder Brettgröße noch Figurenanzahl der Nördlichen Zhou bestimmen.",
    ],
    [
      "Südliche Song · Liu Kezhuang · Auszug, fünf Zeichen je Vers",
      "Zwei Reiche stehen fest, ein mächtiger Fluss trennt sie. Die verbundenen Lager folgen einem Befehl, ringsum sind sie gut geschützt. Jeder der zweiunddreißig Steine kann viele Rollen übernehmen.",
      [
        "Hoch aufragend und fest.",
        "Zentraler Oberbefehl. Der Dichter sieht Heerlager auf dem Brett.",
        "Wechselnde Gestalt und Funktion, eine ältere Wortbedeutung.",
      ],
      "Der Dichter nennt einen Fluss und zweiunddreißig Steine. Ein bronzener Satz aus einem Song-Hortfund in Jiangyou, Sichuan, hat genau diese Zahl. Der Fund bestätigt die Anzahl, das Gedicht ergänzt den Fluss. Die genauen Zugregeln bleiben offen.",
    ],
    [
      "Nördliche Song · Cheng Hao · Letzte vier Verse eines Regelgedichts",
      "Der General in der Mitte trägt schwer an seinem Amt. Jenseits des Flusses eilen die Soldaten leichtfüßig umher. Auf das gemaserte Holz gestützt, lächle ich. Selbst der Streit von Liu und Xiang wirkt wie ein Zeitvertreib.",
      [
        "Jenseits des Flusses auf dem Brett.",
        "Fein gemasertes Trompetenbaumholz, hier das Spielbrett.",
        "Liu Bang und Xiang Yu, Rivalen um das Reich.",
      ],
      "Das erste Verspaar stellt schwer und leicht einander gegenüber. Im zweiten nimmt ein Lächeln sogar dem Ringen um ein Reich die Schwere. Die Notation im Shilin Guangji lässt uns eine Partie nachspielen. Das Gedicht zeigt, wie sich ein Spieler für einen Augenblick von ihr löst.",
    ],
    [
      "Ming · Herausgegeben von Zhu Jinzhen · Merkvers der Ausgabe von 1632",
      "Die Kanone zu Beginn in die Mitte zu stellen, gilt als besonders kraftvoll. Das Pferd deckt oft den mittleren Soldaten. Rückt der Berater vor, achte auf die Lücke beim General.",
      [
        "Die mittlere Linie, auf die die Kanone zieht.",
        "Die verschiedenen Eröffnungen.",
        "Der eigene Soldat auf der Mittellinie.",
      ],
      "Der Vers lobt die Kraft des Anfangszugs. Wang Zaiyue zeigte in seinem Pflaumenblütenbuch aus der Qing-Zeit acht Partien, die mit dem Pferdeschirm antworten. Zehn Zeichen prägen eine Idee ein. Acht Partien prüfen, wie gut sie auf verschiedene Antworten passt.",
    ],
  ],

  es: [
    [
      "Reinos Combatientes · Atribución tradicional a Song Yu, discutida · Fragmento",
      "Palillos de bambú para lanzar, fichas de marfil, todo está listo para el liubo. Los invitados se dividen en dos bandos, avanzan a la vez y se acosan de cerca.",
      [
        "Según los comentaristas, palillos de bambú que se lanzaban en el liubo.",
        "Fichas de marfil según la lectura tradicional. 棊 es una variante de 棋.",
        "Repartir a los jugadores en dos bandos.",
        "Partícula que cierra el verso en los Cantos de Chu. Suele leerse suò.",
      ],
      "Conviene leer 象棊 junto a la mención del liubo que sigue. El comentario de Shandaige, de época Qing, interpreta 象 como marfil. Esto aclara qué objetos acompañaban la fiesta, pero no permite contar las líneas del tablero.",
    ],
    [
      "Han occidental · Sima Qian · Libro VII, fragmento",
      "El rey Xiang acordó con Han dividir el reino en dos. A Han le tocarían las tierras al oeste del canal de Honggou y a Chu las del este.",
      [
        "Xiang Yu, rey hegemón de Chu occidental.",
        "Concertar un pacto.",
        "Repartir un territorio.",
      ],
      "En la crónica, el canal separa el oeste del este. En el tablero, el río cruza el espacio entre los jugadores. Una frontera entre territorios se convierte en una línea que modifica el movimiento de las piezas. El texto no menciona el tablero ni fecha la inscripción de cuatro caracteres.",
    ],
    [
      "Jin posterior, Cinco Dinastías · Liu Xu y otros · Libro LXXIX, fragmento",
      "Tras una noche de estudio, Lü Cai pudo explicar el texto con un dibujo. Al verlo, Cai Yungong recordó las antiguas reglas. Coincidían exactamente con la interpretación de Lü Cai.",
      [
        "Nombre de pila de Lü Cai, sujeto de la frase.",
        "Seguir las pistas hasta desentrañar el sentido.",
        "Una noche. Aquí 宿 se lee xiǔ.",
        "Cai Yungong, que había jugado en su juventud.",
      ],
      "Uno dibuja guiándose por un libro. El otro reconoce el dibujo de memoria. El biógrafo destaca así el ingenio de Lü Cai. Al faltar el dibujo, el relato no basta para determinar las dimensiones del tablero de los Zhou del Norte ni el número de piezas.",
    ],
    [
      "Song del Sur · Liu Kezhuang · Fragmento de un poema de cinco caracteres por verso",
      "Dos reinos se alzan firmes, separados por un gran río. Los campamentos unidos obedecen a un solo mando, bien defendidos por todos lados. Cada una de las treinta y dos piezas cumple mil papeles.",
      [
        "Erguirse con firmeza.",
        "Mando central. El poeta ve en el tablero una hilera de campamentos.",
        "Formas y funciones cambiantes, en el sentido antiguo de la expresión.",
      ],
      "El poema traza un río entre los dos bandos y cuenta treinta y dos piezas. Un juego de bronce hallado en un depósito de época Song en Jiangyou, Sichuan, da la misma cifra. Los objetos permiten contar, el verso añade el río. Aún queda por saber cómo se movía cada pieza.",
    ],
    [
      "Song del Norte · Cheng Hao · Últimos cuatro versos de un poema de forma regulada",
      "Sobre el general en el centro pesa toda la responsabilidad. Más allá del río, los soldados se mueven ligeros. Me apoyo en la madera veteada y sonrío. Hasta la pugna de Liu y Xiang parece un juego de ocio.",
      [
        "Al otro lado del río del tablero.",
        "Madera de catalpa de finas vetas, por extensión el tablero.",
        "Liu Bang y Xiang Yu, rivales por el imperio.",
      ],
      "El primer pareado sopesa al general y a los soldados. En el segundo basta una sonrisa para quitarle peso a la lucha por un imperio. Una partida anotada en el Shilin Guangji nos permite volver a jugarla. El poema recoge el instante en que el jugador toma distancia.",
    ],
    [
      "Ming · Recopilado por Zhu Jinzhen · Versos para memorizar, edición de 1632",
      "Abrir con el cañón en el centro es un comienzo audaz. El caballo suele guardar al soldado central. Cuando el consejero avanza, cuidado con el hueco junto al general.",
      [
        "La columna central, donde se coloca el cañón al abrir.",
        "Las distintas formaciones de apertura.",
        "El soldado propio de la columna central.",
      ],
      "El verso elogia la audacia. En época Qing, el Manual de la flor del ciruelo de Wang Zaiyue reunió ocho partidas en las que la defensa de los caballos en pantalla responde al cañón central. Diez caracteres fijan una idea en la memoria. Ocho partidas la ponen a prueba ante respuestas distintas.",
    ],
  ],
  it: [
    [
      "Stati Combattenti · Attribuzione tradizionale a Song Yu, discussa · Estratto",
      "Bastoncini di bambù da lanciare e pedine d’avorio, tutto è pronto per il liubo. Gli ospiti si dividono in due schiere, avanzano insieme e si incalzano.",
      [
        "Secondo gli antichi commenti, bastoncini di bambù da lanciare nel liubo.",
        "Pedine d’avorio nella lettura tradizionale. 棊 è una variante di 棋.",
        "Dividere i giocatori in due squadre.",
        "Particella finale del verso nei Canti di Chu. Di solito si legge suò.",
      ],
      "Leggiamo 象棊 insieme al riferimento al liubo che segue. Nel commento Shandaige ai Canti di Chu, di epoca Qing, 象 indica l’avorio. Questa lettura aiuta a riconoscere gli oggetti del banchetto. Non svela quante linee avesse il tavoliere.",
    ],
    [
      "Han occidentali · Sima Qian · Libro VII, estratto",
      "Il re Xiang si accordò con Han di spartire il regno. Le terre a ovest del canale Honggou sarebbero andate a Han e quelle a est a Chu.",
      [
        "Xiang Yu, re egemone di Chu occidentale.",
        "Stringere un patto.",
        "Ripartire un territorio.",
      ],
      "Nella cronaca il canale separa l’ovest dall’est. Sul tavoliere il fiume passa fra i due giocatori. Il confine geografico diventa una linea che cambia il movimento dei pezzi. Il brano tace sul tavoliere e sulla data in cui vi furono scritti i quattro caratteri.",
    ],
    [
      "Jin posteriori, Cinque Dinastie · Liu Xu e altri · Libro LXXIX, estratto",
      "Dopo una notte di studio, Lü Cai riuscì a spiegare il testo con un disegno. Vedendolo, Cai Yungong ricordò le antiche regole. Coincidevano esattamente con la lettura di Lü Cai.",
      [
        "Nome personale di Lü Cai, soggetto della frase.",
        "Seguire gli indizi fino a scioglierne il senso.",
        "Una notte. Qui 宿 si legge xiǔ.",
        "Cai Yungong, che da giovane aveva praticato il gioco.",
      ],
      "Uno disegna seguendo un libro, l’altro riconosce il disegno a memoria. Il biografo fa risaltare così l’ingegno di Lü Cai. Manca però il disegno. Da questo solo racconto non si possono ricavare le dimensioni del tavoliere dei Zhou settentrionali o il numero dei pezzi.",
    ],
    [
      "Song meridionali · Liu Kezhuang · Estratto da una poesia in versi di cinque caratteri",
      "Due regni si ergono saldi, divisi da un grande fiume. I campi collegati obbediscono a un unico comando, ben difesi su ogni lato. Ognuno dei trentadue pezzi sa assumere molti ruoli.",
      [
        "Ergersi alto e saldo.",
        "Comando centrale. Il poeta vede negli schieramenti una catena di accampamenti.",
        "Forme e funzioni mutevoli, nel senso antico dell’espressione.",
      ],
      "La poesia divide i campi con un fiume e conta trentadue pezzi. Tanti se ne contano anche in una serie di bronzo rinvenuta in un ripostiglio di epoca Song a Jiangyou, nel Sichuan. Gli oggetti danno il numero, i versi aggiungono il fiume. Le mosse precise restano da chiarire.",
    ],
    [
      "Song settentrionali · Cheng Hao · Ultimi quattro versi di una poesia in metro regolato",
      "Al centro, il generale porta un grave peso. Oltre il fiume i soldati si muovono leggeri. Mi appoggio al legno venato e sorrido. Anche la contesa fra Liu e Xiang pare un passatempo.",
      [
        "Oltre il fiume del tavoliere.",
        "Legno di catalpa dalle venature fini, qui il tavoliere.",
        "Liu Bang e Xiang Yu, rivali per il dominio dell’impero.",
      ],
      "Il primo distico pesa il generale e i soldati. Nel secondo un sorriso rende leggera perfino la contesa per un impero. Con la notazione dello Shilin Guangji si può rigiocare una partita. Questa poesia coglie l’istante in cui il giocatore se ne distacca.",
    ],
    [
      "Ming · A cura di Zhu Jinzhen · Versi mnemonici, edizione del 1632",
      "Aprire col cannone al centro è fra gli inizi più audaci. Il cavallo protegge spesso il soldato centrale. Quando il consigliere avanza, bada al varco accanto al generale.",
      [
        "La colonna centrale, su cui viene portato il cannone.",
        "Le diverse formazioni d’apertura.",
        "Il proprio soldato sulla colonna centrale.",
      ],
      "Il verso elogia l’audacia. Sotto i Qing, il Manuale del fiore di pruno di Wang Zaiyue presentò otto partite in cui al cannone centrale si risponde con lo schermo di cavalli. Dieci caratteri fissano in mente un’idea. Otto partite mostrano come regge al variare delle risposte.",
    ],
  ],

  ru: [
    [
      "Сражающиеся царства · Традиционно приписывается Сун Юю, авторство спорно · Отрывок",
      "Бамбуковые палочки для броска и фишки из слоновой кости. Всё готово для любо. Гости делятся на две стороны, дружно выступают и теснят друг друга.",
      [
        "По старинным толкованиям, бамбуковые палочки, которые бросали в любо.",
        "Фишки из слоновой кости по традиционному толкованию. 棊 — вариант знака 棋.",
        "Разделить игроков на две команды.",
        "Частица в конце строки «Чуских строф». Обычно читается suò.",
      ],
      "Сразу после 象棊 в стихе упомянута игра любо. В цинском комментарии «Шаньдайгэ» к «Чуским строфам» знак 象 означает слоновую кость. Так мы узнаём, чем играли на пиру. Число линий на доске по этим словам определить нельзя.",
    ],
    [
      "Западная Хань · Сыма Цянь · Свиток 7, отрывок",
      "Правитель Сян заключил с Хань соглашение о разделе Поднебесной. Земли к западу от канала Хунгоу отходили Хань, к востоку от него — Чу.",
      [
        "Сян Юй, правитель-гегемон Западного Чу.",
        "Заключить соглашение.",
        "Разделить земли.",
      ],
      "В летописи канал разделяет запад и восток. На доске река проходит между игроками. Географическая граница превращается в линию, от которой зависят ходы фигур. Здесь не упоминается доска, и дата появления на ней четырёх знаков остаётся неизвестной.",
    ],
    [
      "Поздняя Цзинь, эпоха Пяти династий · Лю Сюй и другие · Свиток 79, отрывок",
      "За ночь Люй Цай разобрал текст и начертил схему для пояснения. Увидев её, Цай Юньгун припомнил прежние правила. Они в точности совпали с толкованием Люй Цая.",
      [
        "Личное имя Люй Цая, подлежащее в этой фразе.",
        "Шаг за шагом прослеживать смысл.",
        "Одна ночь. Здесь 宿 читается xiǔ.",
        "Цай Юньгун, в юности знавший эту игру.",
      ],
      "Один рисует по книге, другой узнаёт рисунок по памяти. Так биограф подчёркивает находчивость Люй Цая. Самого рисунка в тексте нет. По этому рассказу нельзя установить ни размеры доски времён Северной Чжоу, ни число фигур.",
    ],
    [
      "Южная Сун · Лю Кэчжуан · Отрывок из стихотворения с пятью знаками в строке",
      "Два царства стоят неколебимо, разделённые великой рекой. У смежных лагерей единое командование, кругом крепкая защита. У каждой из тридцати двух фигур много ролей.",
      [
        "Стоять высоко и неколебимо.",
        "Единое командование. Поэт видит на доске череду лагерей.",
        "Перемены облика и роли, старинное значение выражения.",
      ],
      "Поэт проводит реку между сторонами и насчитывает тридцать две фигуры. Столько же их в бронзовом наборе из сунского клада в Цзянъю, провинция Сычуань. Находка даёт число, стих добавляет реку. Точные правила хода каждой фигуры пока остаются за рамками картины.",
    ],
    [
      "Северная Сун · Чэн Хао · Последние четыре строки стихотворения люйши",
      "В центре на генерале лежит тяжкое бремя. За рекой легко снуют пешие солдаты. Облокочусь на узорчатое дерево и усмехнусь. Даже спор Лю и Сяна кажется досужей игрой.",
      [
        "На другом берегу реки на доске.",
        "Древесина катальпы с тонким узором. Здесь так названа доска.",
        "Лю Бан и Сян Юй, соперники в борьбе за Поднебесную.",
      ],
      "В первом двустишии тяжесть долга генерала оттеняет лёгкость солдат. Во втором от одной улыбки теряет вес даже спор за империю. По записи из «Шилинь гуанцзи» можно воспроизвести партию. Стихи ловят миг, когда игрок вдруг видит её со стороны.",
    ],
    [
      "Мин · Составитель Чжу Цзиньчжэнь · Стихи для запоминания, издание 1632 года",
      "Поставить пушку в центр — одно из самых смелых начал. Конь часто прикрывает центрального солдата. Когда советник идёт вперёд, следи за брешью рядом с генералом.",
      [
        "Центральная вертикаль, куда в начале ставят пушку.",
        "Различные дебютные построения.",
        "Свой солдат на центральной вертикали.",
      ],
      "Стих хвалит смелость дебюта. В эпоху Цин Ван Цзайюэ привёл в «Трактате о цветке сливы» восемь партий, где на центральную пушку отвечают построением «Кони-ширма». Десять знаков помогают запомнить мысль. Восемь партий позволяют проверить её при разных ответах.",
    ],
  ],
  ar: [
    [
      "عصر الممالك المتحاربة · تُنسب إلى سونغ يو ونسبتها محل خلاف · مقتطف",
      "عصيّ من الخيزران للرمي وقطع من العاج. كل شيء مهيّأ للعب الليوبو. ينقسم الضيوف فريقين ويتقدّمون معًا ويضيّق كلّ فريق على الآخر.",
      [
        "عصيّ من الخيزران كانت تُرمى في لعبة الليوبو، وفقًا للشروح القديمة.",
        "قطع من العاج بحسب القراءة الموروثة. والحرف 棊 صورة أخرى من 棋.",
        "تقسيم اللاعبين إلى فريقين.",
        "أداة تقع في آخر البيت في «أناشيد تشو»، وتُقرأ عادةً suò.",
      ],
      "بعد عبارة 象棊 مباشرة تَرِد لعبة الليوبو. وفي شرح «شاندايغه» لأناشيد تشو، من عهد تشينغ، يدلّ الحرف 象 على العاج. يكشف هذا التفسير عن بعض ما حضر الوليمة من أدوات اللعب، لكنه لا يخبرنا بعدد خطوط الرقعة.",
    ],
    [
      "هان الغربية · سيما تشيان · مقتطف من الجزء السابع",
      "اتفق الملك شيانغ مع هان على اقتسام البلاد. ما كان غربيّ قناة هونغقو فهو لهان، وما كان شرقيّها فهو لتشو.",
      [
        "شيانغ يو، ملك تشو الغربية وصاحب السيادة فيها.",
        "إبرام عهد.",
        "تقسيم الأرض.",
      ],
      "تفصل القناة في رواية المؤرخ بين الغرب والشرق. وعلى الرقعة يمتد النهر بين اللاعبَين. هكذا يصير الحدّ الجغرافي خطًّا يغيّر حركة القطع. لم يذكر النص رقعة اللعب، ولا نعرف منه متى كُتبت عليها الأحرف الأربعة.",
    ],
    [
      "جين المتأخرة، عصر الأسر الخمس · ليو شيو وآخرون · مقتطف من الجزء التاسع والسبعين",
      "قضى ليو تساي ليلةً يدرس النص حتى استطاع أن يشرحه برسم. فلما رآه تساي يونغونغ تذكّر قواعد اللعبة القديمة، فوافقت تفسير ليو تساي تمامًا.",
      [
        "الاسم الشخصي لليو تساي، وهو الفاعل في هذه العبارة.",
        "تتبّع القرائن لاستخراج المعنى شيئًا فشيئًا.",
        "ليلة واحدة. يُقرأ الحرف 宿 هنا xiǔ.",
        "تساي يونغونغ، وقد مارس اللعبة في شبابه.",
      ],
      "أحدهما يرسم مستعينًا بكتاب، والآخر يتعرّف إلى الرسم من ذاكرته. يبرز كاتب السيرة فطنة ليو تساي بهذا التوافق. وغاب الرسم عن السيرة، فلا تكفي وحدها لمعرفة أبعاد الرقعة في زمن تشو الشمالية أو عدد قطعها.",
    ],
    [
      "سونغ الجنوبية · ليو كه تشوانغ · مقتطف من قصيدة من خمسة أحرف في كل شطر",
      "مملكتان شامختان يفصل بينهما نهر عظيم. معسكرات متصلة تأتمر بأمر قيادة واحدة، ودفاع متين من كل جهة. ولكل قطعة من القطع الاثنتين والثلاثين أدوار شتّى.",
      [
        "الوقوف بشموخ وثبات.",
        "القيادة المركزية. يرى الشاعر في الرقعة صفوفًا من المعسكرات.",
        "تبدّل الأشكال والأدوار، وهو المعنى القديم للعبارة.",
      ],
      "يرسم الشاعر نهرًا بين المعسكرين ويحصي اثنتين وثلاثين قطعة. وهو عدد قطع إحدى المجموعات البرونزية في دفينة من عهد سونغ عُثر عليها في جيانغيو بمقاطعة سيتشوان. يتيح لنا الأثر أن نعدّ القطع، ويضيف الشعر النهر. وتظلّ تفاصيل حركة كل قطعة مسألة مفتوحة.",
    ],
    [
      "سونغ الشمالية · تشنغ هاو · الأشطر الأربعة الأخيرة من قصيدة موزونة مقفّاة",
      "في الوسط يثقل العبء على القائد. وراء النهر يتحرّك الجنود بخفّة. أتّكئ على الخشب الموشّى بعروقه وأبتسم. حتى صراع ليو وشيانغ يبدو لي لَهوًا عابرًا.",
      [
        "على الضفة الأخرى من نهر الرقعة.",
        "خشب الكتالبا الدقيق العروق، ويُراد به هنا رقعة اللعب.",
        "ليو بانغ وشيانغ يو اللذان تنازعا السيادة على البلاد.",
      ],
      "يقابل الشاعر في الشطرين الأولين بين ثقل عبء القائد وخفّة الجنود. ثم تأتي ابتسامة واحدة فيخفّ معها حتى الصراع على إمبراطورية. يتيح سجلّ «شيلين غوانغجي» أن نعيد لعب المباراة. وتلتقط القصيدة لحظة خروج اللاعب من جوّها ليراها من بعيد.",
    ],
    [
      "مينغ · جمع تشو جين تشن · أبيات للحفظ من طبعة ١٦٣٢",
      "أن تبدأ بالمدفع في الوسط افتتاح جريء بين الافتتاحات. يحرس الحصان الجندي الأوسط في الغالب. وإذا تقدّم المستشار فاحذر الثغرة عند القائد.",
      [
        "العمود الأوسط الذي ينتقل إليه المدفع في الافتتاح.",
        "أشكال الافتتاح المختلفة.",
        "جندي اللاعب في العمود الأوسط.",
      ],
      "تمدح الأبيات جرأة الافتتاح. وفي عهد تشينغ عرض وانغ تساي يويه في «دليل زهرة البرقوق» ثماني مباريات يردّ فيها على مدفع الوسط بتشكيلة «ستار الحصانين». عشرة أحرف ترسّخ الفكرة في الذاكرة. وثماني مباريات تتيح لنا اختبارها حين تتغيّر الردود.",
    ],
  ],
};
