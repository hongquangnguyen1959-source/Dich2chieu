export type LangCode = "vi" | "en" | "zh-Hans" | "zh-Hant";
export type ZhScript = "zh-Hans" | "zh-Hant";

export interface LangInfo {
  code: string;
  gtx: string;
  name: string;
  shortName: string;
  speech: string;
}

export interface TranslationResult {
  text: string;
  pinyin: string;
}

export const LANGS: Record<LangCode, LangInfo> = {
  vi: {
    code: "VI",
    gtx: "vi",
    name: "Tiếng Việt",
    shortName: "Tiếng Việt",
    speech: "vi-VN",
  },
  en: {
    code: "EN",
    gtx: "en",
    name: "Tiếng Anh",
    shortName: "Tiếng Anh",
    speech: "en-US",
  },
  "zh-Hans": {
    code: "ZH",
    gtx: "zh-CN",
    name: "Tiếng Trung (Giản thể)",
    shortName: "Tiếng Trung",
    speech: "zh-CN",
  },
  "zh-Hant": {
    code: "ZH",
    gtx: "zh-TW",
    name: "Tiếng Trung (Phồn thể)",
    shortName: "Tiếng Trung (Phồn)",
    speech: "zh-TW",
  },
};

interface OfflineEntry {
  vi: string;
  en: string;
  zhS: string;
  zhT: string;
  py: string;
}

const OFFLINE_PHRASES: OfflineEntry[] = [
  { vi: "xin chào bạn, khỏe không?", en: "Hello, how are you?", zhS: "你好，你好吗？", zhT: "你好，你好嗎？", py: "Nǐ hǎo, nǐ hǎo ma?" },
  { vi: "ờ, ngày mai bạn có bận gì không?", en: "Um, are you busy tomorrow?", zhS: "呃，你明天有什么事吗？", zhT: "呃，你明天有什麼事嗎？", py: "È, nǐ míngtiān yǒu shénme shì ma?" },
  { vi: "bạn là ai?", en: "Who are you?", zhS: "你是哪个人？", zhT: "你是哪個人？", py: "Nǐ shì nǎge rén?" },
  { vi: "xin chào, rất vui được gặp bạn", en: "Hello, nice to meet you", zhS: "你好，很高兴认识你", zhT: "你好，很高興認識你", py: "Nǐ hǎo, hěn gāoxìng rènshi nǐ" },
  { vi: "ngày mai chúng ta họp lúc 9 giờ sáng nhé", en: "Let's meet tomorrow at 9 AM", zhS: "明天上午9点我们开会吧", zhT: "明天上午9點我們開會吧", py: "Míngtiān shàngwǔ 9 diǎn wǒmen kāihuì ba" },
  { vi: "lô hàng này khi nào có thể gửi về hà nội?", en: "When can this shipment be sent to Hanoi?", zhS: "这批货物什么时候可以发往河内？", zhT: "這批貨物什麼時候可以發往河內？", py: "Zhè pī huòwù shénme shíhòu kěyǐ fā wǎng Hénèi?" },
  { vi: "xin chào", en: "Hello", zhS: "你好", zhT: "你好", py: "Nǐ hǎo" },
  { vi: "cảm ơn bạn rất nhiều", en: "Thank you very much", zhS: "非常感谢你", zhT: "非常感謝你", py: "Fēicháng gǎnxiè nǐ" },
  { vi: "cảm ơn", en: "Thank you", zhS: "谢谢", zhT: "謝謝", py: "Xièxie" },
  { vi: "không có gì", en: "You're welcome", zhS: "不客气", zhT: "不客氣", py: "Bù kèqi" },
  { vi: "xin lỗi", en: "Excuse me / Sorry", zhS: "对不起", zhT: "對不起", py: "Duìbuqǐ" },
  { vi: "tạm biệt", en: "Goodbye", zhS: "再见", zhT: "再見", py: "Zàijiàn" },
  { vi: "cái này giá bao nhiêu?", en: "How much is this?", zhS: "这个多少钱？", zhT: "這個多少錢？", py: "Zhège duōshao qián?" },
  { vi: "tôi không hiểu", en: "I don't understand", zhS: "我听不懂", zhT: "我聽不懂", py: "Wǒ tīng bù dǒng" },
  { vi: "xin hãy nói chậm hơn", en: "Please speak more slowly", zhS: "请说慢一点", zhT: "請說慢一點", py: "Qǐng shuō màn yīdiǎn" },
  { vi: "sân bay ở đâu?", en: "Where is the airport?", zhS: "机场在哪里？", zhT: "機場在哪裡？", py: "Jīchǎng zài nǎlǐ?" },
  { vi: "hợp đồng", en: "contract", zhS: "合同", zhT: "合同", py: "hétóng" },
  { vi: "công ty", en: "company", zhS: "公司", zhT: "公司", py: "gōngsī" },
  { vi: "ngày mai", en: "tomorrow", zhS: "明天", zhT: "明天", py: "míngtiān" },
  { vi: "hôm nay", en: "today", zhS: "今天", zhT: "今天", py: "jīntiān" },
];

const CHAR_PY: Record<string, string> = {
  "你": "nǐ", "您": "nín", "好": "hǎo", "我": "wǒ", "们": "men", "們": "men", "他": "tā", "她": "tā",
  "的": "de", "是": "shì", "不": "bù", "在": "zài", "有": "yǒu", "这": "zhè", "這": "zhè", "个": "gè",
  "個": "gè", "人": "rén", "哪": "nǎ", "呃": "è", "事": "shì", "中": "zhōng", "国": "guó", "國": "guó",
  "文": "wén", "越": "yuè", "南": "nán", "语": "yǔ", "語": "yǔ", "英": "yīng", "明": "míng", "天": "tiān",
  "今": "jīn", "早": "zǎo", "上": "shàng", "下": "xià", "午": "wǔ", "晚": "wǎn", "点": "diǎn", "點": "diǎn",
  "开": "kāi", "開": "kāi", "会": "huì", "會": "huì", "见": "jiàn", "見": "jiàn", "谢": "xiè", "謝": "xiè",
  "请": "qǐng", "請": "qǐng", "问": "wèn", "問": "wèn", "多": "duō", "少": "shǎo", "钱": "qián", "錢": "qián",
  "很": "hěn", "高": "gāo", "兴": "xìng", "興": "xìng", "认": "rèn", "認": "rèn", "识": "shi", "識": "shi",
  "公": "gōng", "司": "sī", "合": "hé", "作": "zuò", "同": "tóng", "河": "hé", "内": "nèi", "內": "nèi",
  "货": "huò", "貨": "huò", "物": "wù", "什": "shén", "么": "me", "麼": "me", "时": "shí", "時": "shí",
  "候": "hòu", "可": "kě", "以": "yǐ", "发": "fā", "發": "fā", "往": "wǎng", "吗": "ma", "嗎": "ma",
  "吧": "ba", "去": "qù", "来": "lái", "來": "lái",
};

export function langFamily(code: LangCode): string {
  return code.startsWith("zh") ? "zh" : code;
}

export function fallbackPinyin(str: string): string {
  if (!/[\u4e00-\u9fff]/.test(str)) return "";
  const out: string[] = [];
  for (const ch of str) {
    out.push(CHAR_PY[ch] || ch);
  }
  return out
    .join(" ")
    .replace(/\s+([，。？！,.?!])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function offlineLookup(text: string, src: LangCode, tgt: LangCode): TranslationResult {
  const norm = text.trim().toLowerCase().replace(/[.!?。！？]+$/g, "").trim();
  const pick = (e: OfflineEntry, c: LangCode) =>
    c === "vi"
      ? e.vi.charAt(0).toUpperCase() + e.vi.slice(1)
      : c === "en"
        ? e.en
        : c === "zh-Hant"
          ? e.zhT
          : e.zhS;

  for (const e of OFFLINE_PHRASES) {
    const pool = [e.vi, e.en.toLowerCase(), e.zhS.toLowerCase(), e.zhT.toLowerCase()].map((s) =>
      s.replace(/[.!?。！？]+$/g, "").trim(),
    );
    if (pool.includes(norm)) {
      return {
        text: pick(e, tgt),
        pinyin: tgt.startsWith("zh") || src.startsWith("zh") ? e.py : "",
      };
    }
  }

  let out = text;
  for (const e of OFFLINE_PHRASES) {
    const key = src === "vi" ? e.vi : src === "en" ? e.en : src === "zh-Hant" ? e.zhT : e.zhS;
    if (key.length < 2) continue;
    const rx = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    if (rx.test(out)) {
      out = out.replace(rx, pick(e, tgt));
    }
  }
  return {
    text: out,
    pinyin: tgt.startsWith("zh") ? fallbackPinyin(out) : src.startsWith("zh") ? fallbackPinyin(text) : "",
  };
}

const cache = new Map<string, TranslationResult>();

export async function translatePair(
  text: string,
  srcCode: LangCode,
  tgtCode: LangCode,
  signal?: AbortSignal,
): Promise<TranslationResult> {
  const sl = LANGS[srcCode]?.gtx || "auto";
  const tl = LANGS[tgtCode]?.gtx || "vi";
  const key = `${sl}|${tl}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  // Tier 1: Direct Browser Cloud Neural GTX API
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&dt=rm&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { method: "GET", signal });
    if (res.ok) {
      const data = await res.json();
      let translated = "";
      let tPy = "";
      let sPy = "";
      if (Array.isArray(data) && Array.isArray(data[0])) {
        for (const seg of data[0]) {
          if (!Array.isArray(seg)) continue;
          if (typeof seg[0] === "string") {
            translated += seg[0];
          } else if (seg[0] === null && seg[1] === null) {
            if (typeof seg[2] === "string") tPy = seg[2];
            if (typeof seg[3] === "string") sPy = seg[3];
          }
        }
      }
      const py = tgtCode.startsWith("zh")
        ? tPy || fallbackPinyin(translated)
        : srcCode.startsWith("zh")
          ? sPy || fallbackPinyin(text)
          : "";
      const out: TranslationResult = { text: translated.trim(), pinyin: py };
      cache.set(key, out);
      return out;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  // Tier 2: Offline dictionary fallback
  return offlineLookup(text, srcCode, tgtCode);
}

const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const VI_WORDS_RE = /\b(xin|chao|ban|toi|khong|ngay|mai|cam|on|chung|ta|anh|chi|em|duoc|bao|nhieu|khoe|dau|nay)\b/i;
const CJK_RE = /[\u3400-\u9fff]/;

export function detectDirection(
  text: string,
  langLeft: LangCode,
  langRight: LangCode,
): { src: LangCode; tgt: LangCode; speaker: 1 | 2 } {
  const hasCjk = CJK_RE.test(text);
  const leftIsZh = langLeft.startsWith("zh");
  const rightIsZh = langRight.startsWith("zh");

  if (hasCjk) {
    if (leftIsZh) return { src: langLeft, tgt: langRight, speaker: 1 };
    if (rightIsZh) return { src: langRight, tgt: langLeft, speaker: 2 };
  }

  if (leftIsZh && !hasCjk) return { src: langRight, tgt: langLeft, speaker: 2 };
  if (rightIsZh && !hasCjk) return { src: langLeft, tgt: langRight, speaker: 1 };

  const looksVi = VI_DIACRITIC_RE.test(text) || VI_WORDS_RE.test(text);
  if (looksVi) {
    if (langLeft === "vi") return { src: "vi", tgt: langRight, speaker: 1 };
    if (langRight === "vi") return { src: "vi", tgt: langLeft, speaker: 2 };
  } else {
    if (langLeft === "en") return { src: "en", tgt: langRight, speaker: 1 };
    if (langRight === "en") return { src: "en", tgt: langLeft, speaker: 2 };
  }

  return { src: langLeft, tgt: langRight, speaker: 1 };
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}
