import zh from "./zh.json";
import tw from "./tw.json";
import en from "./en.json";
import fr from "./fr.json";
import ru from "./ru.json";
import it from "./it.json";
import es from "./es.json";
import ja from "./ja.json";
import de from "./de.json";
import ar from "./ar.json";

export interface Chapter {
  id: string;
  period: string;
  title: string;
  body: string[];
  sources: { label: string; url: string }[];
}

// Source titles stay in the original language so readers can match them to the linked pages.
const museum = {
  label: "中国文化研究院 · 故宫内的非一般中国象棋",
  url: "https://chiculture.org.hk/index.php/sc/china-five-thousand-years/4174",
};
const overview = {
  label: "中国奥委会 · 中国象棋",
  url: "https://www.olympic.cn/sports/other/2003/0917/24512.html",
};
const references: Record<string, Chapter["sources"]> = {
  origins: [
    { label: "《楚辞》招魂", url: "https://zh.wikisource.org/wiki/招䰟" },
    museum,
  ],
  river: [
    {
      label: "《史记》项羽本纪",
      url: "https://zh.wikisource.org/wiki/史記/卷007",
    },
    {
      label: "《人民文摘》· “楚河汉界”指的是什么地方",
      url: "https://paper.people.com.cn/rmwz/html/2014-02/01/content_1404413.htm",
    },
  ],
  court: [
    {
      label: "《周书》武帝纪上",
      url: "https://zh.wikisource.org/wiki/周書/卷05",
    },
    {
      label: "《旧唐书》吕才传",
      url: "https://zh.wikisource.org/zh-hans/舊唐書/卷79",
    },
  ],
  bronze: [museum, overview],
  manual: [
    overview,
    {
      label: "深圳市棋国象棋博物馆 · 宋代象棋",
      url: "https://www.xqmuseum.cn/articledetail/25.html",
    },
  ],
  plum: [
    {
      label: "《象棋梅花谱》影印本 · 目录",
      url: "https://upload.wikimedia.org/wikipedia/commons/9/97/NLC416-16jh003346-86863_%E8%B1%A1%E6%A3%8B%E6%A2%85%E8%8A%B1%E8%AD%9C.pdf#page=2",
    },
    {
      label: "上海棋牌网 · 《象棋梅花谱》的数字化重生",
      url: "https://www.shqipai.org/App/Web/HistoryCultureDetail.aspx?masterIds=20250407101344716506620063842733",
    },
  ],
};

const books: Record<string, Omit<Chapter, "sources">[]> = {
  zh,
  tw,
  en,
  fr,
  ru,
  it,
  es,
  ja,
  de,
  ar,
};

export function chaptersFor(lang: string): Chapter[] {
  const pages = Object.hasOwn(books, lang) ? books[lang] : zh;
  return pages.map((page) => ({ ...page, sources: references[page.id] }));
}

export const chapters = chaptersFor("zh");
