import recitals from "./recitals.json";
import { glosses } from "./glosses";
import { chapters } from "./index";

export interface Passage {
  work: string;
  attribution: string;
  original: string;
  translation: string;
  notes: { term: string; explanation: string }[];
  analysis: string;
  sources: { label: string; url: string }[];
  narration: string;
}

// Short excerpts in traditional characters. Punctuation and line breaks are editorial.
// Source titles are left in the language of the edition. Notes point to literal substrings.
const texts = [
  {
    work: "《楚辭·招魂》",
    original: "菎蔽象棊，有六簙些。\n分曹竝進，遒相迫些。",
    terms: ["菎蔽", "象棊", "分曹", "些"],
    sources: [
      chapters[0].sources[0],
      {
        label: "《山帶閣注楚辭》· 招魂",
        url: "https://www.shidianguji.com/zh/book/HY1086/chapter/1kuzwy31cor9r",
      },
    ],
  },
  {
    work: "《史記·項羽本紀》",
    original: "項王乃與漢約，中分天下，割鴻溝以西者為漢，鴻溝而東者為楚。",
    terms: ["項王", "約", "割"],
    sources: chapters[1].sources,
  },
  {
    work: "《舊唐書·呂才傳》",
    original: "才尋繹一宿，便能作圖解釋，允恭覽之，依然記其舊法，與才正同。",
    terms: ["才", "尋繹", "一宿", "允恭"],
    sources: [chapters[2].sources[1], chapters[2].sources[0]],
  },
  {
    work: "《象奕一首呈葉潛仲》",
    original:
      "屹然兩國立，限以大河界。\n連營禀中權，四壁設堅械。\n三十二子者，一一具變態。",
    terms: ["屹然", "中權", "變態"],
    sources: [
      {
        label: "《後村居士詩》卷五 · 象奕一首呈葉潛仲",
        url: "https://www.shidianguji.com/zh/book/HY0849/chapter/1kij0cfmx3tah",
      },
      chapters[3].sources[0],
    ],
  },
  {
    work: "《象戲》",
    original:
      "中權八面將軍重，河外尖斜步卒輕。\n卻憑紋楸聊自笑，雄如劉項亦閒爭。",
    terms: ["河外", "紋楸", "劉項"],
    sources: [
      {
        label: "《二程文集》· 象戲",
        url: "https://www.shidianguji.com/book/SK3189/chapter/1jupagulv1auf",
      },
      {
        label: "《中国古代象棋诗词述略》· 程颢诗异文",
        url: "https://www.wxf-xiangqi.org/images/hangzhou-chess/201901_37.pdf#page=6",
      },
    ],
  },
  {
    work: "《橘中秘·當頭炮訣》",
    original: "起炮在中宮，比諸局較雄。\n馬常守中卒，士上將防空。",
    terms: ["中宮", "諸局", "中卒"],
    sources: [
      {
        label: "《橘中秘》· 歌括辑文",
        url: "https://www.wxf-xiangqi.org/images/hangzhou-chess/0101_Ji_Benhan_620192019.pdf#page=10",
      },
      chapters[5].sources[0],
    ],
  },
];

// This is a script variant of the same Chinese reading. Both share one recording.
const traditionalReadings = [
  "《楚辭》裡寫道，分曹並進，遒相迫些。分曹，就是分成兩隊。這幾句說的是六博，今天的象棋還要晚得多。",
  "《史記》裡說，割鴻溝以西者為漢，鴻溝而東者為楚。這句話記下了雙方的約定。棋盤上的題字，是後人對這段歷史的追憶。",
  "《舊唐書》說，才尋繹一宿，便能作圖解釋。才，是呂才的名字。尋繹，就是循著文字，一點點理出頭緒。",
  "劉克莊寫道，屹然兩國立，限以大河界。三十二子者，一一具變態。這裡的變態，說的是每一枚棋子，都能走出不同的變化。",
  "程顥寫道，卻憑紋楸聊自笑，雄如劉項亦閒爭。紋楸，指木紋細美的棋盤。詩人低頭一笑，連劉邦和項羽的爭雄，也像是一局棋。",
  "《橘中秘》說，起炮在中宮，比諸局較雄。中宮在這裡指中路。短短十個字，把一種開局，編成了好記的歌訣。",
];

export function passagesFor(lang: string): Passage[] {
  const localized = Object.hasOwn(glosses, lang) ? glosses[lang] : glosses.zh;
  const readings =
    lang === "tw"
      ? traditionalReadings
      : lang === "en" || lang === "fr"
        ? recitals[lang]
        : recitals.zh;
  return texts.map(({ terms, ...text }, i) => {
    const [attribution, translation, explanations, analysis] = localized[i];
    return {
      ...text,
      attribution,
      translation,
      notes: terms.map((term, j) => ({ term, explanation: explanations[j] })),
      analysis,
      narration: readings[i],
    };
  });
}
