/* ==========================================================================
   Hai Chiều — Live Bidirectional Translator Web App (VI ⇄ EN ⇄ ZH)
   Pure Client-Side Browser Engine (Cloud Neural GTX + Local API + Offline Dict)
   ========================================================================== */

(function () {
  "use strict";

  const LANGS = {
    "vi": {
      code: "VI",
      gtx: "vi",
      name: "Tiếng Việt",
      shortName: "Tiếng Việt",
      speech: "vi-VN"
    },
    "en": {
      code: "EN",
      gtx: "en",
      name: "Tiếng Anh",
      shortName: "Tiếng Anh",
      speech: "en-US"
    },
    "zh-Hans": {
      code: "ZH",
      gtx: "zh-CN",
      name: "Tiếng Trung (Giản thể)",
      shortName: "Tiếng Trung",
      speech: "zh-CN"
    },
    "zh-Hant": {
      code: "ZH",
      gtx: "zh-TW",
      name: "Tiếng Trung (Phồn thể)",
      shortName: "Tiếng Trung (Phồn)",
      speech: "zh-TW"
    }
  };

  // Offline / Sandboxed Fallback Dictionary + Character Pinyin
  const OFFLINE_PHRASES = [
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
    { vi: "hôm nay", en: "today", zhS: "今天", zhT: "今天", py: "jīntiān" }
  ];

  const CHAR_PY = {
    "你":"nǐ","您":"nín","好":"hǎo","我":"wǒ","们":"men","們":"men","他":"tā","她":"tā","的":"de","是":"shì","不":"bù","在":"zài",
    "有":"yǒu","这":"zhè","這":"zhè","个":"gè","個":"gè","人":"rén","哪":"nǎ","呃":"è","事":"shì","中":"zhōng","国":"guó","國":"guó",
    "文":"wén","越":"yuè","南":"nán","语":"yǔ","語":"yǔ","英":"yīng","明":"míng","天":"tiān","今":"jīn","早":"zǎo","上":"shàng",
    "下":"xià","午":"wǔ","晚":"wǎn","点":"diǎn","點":"diǎn","开":"kāi","開":"kāi","会":"huì","會":"huì","见":"jiàn","見":"jiàn",
    "谢":"xiè","謝":"xiè","请":"qǐng","請":"qǐng","问":"wèn","問":"wèn","多":"duō","少":"shǎo","钱":"qián","錢":"qián","很":"hěn",
    "高":"gāo","兴":"xìng","興":"xìng","认":"rèn","認":"rèn","识":"shi","識":"shi","公":"gōng","司":"sī","合":"hé","作":"zuò",
    "同":"tóng","河":"hé","内":"nèi","內":"nèi","货":"huò","貨":"huò","物":"wù","什":"shén","么":"me","麼":"me","时":"shí","時":"shí",
    "候":"hòu","可":"kě","以":"yǐ","发":"fā","發":"fā","往":"wǎng","吗":"ma","嗎":"ma","吧":"ba","去":"qù","来":"lái","來":"lái"
  };

  function fallbackPinyin(str) {
    if (!/[\u4e00-\u9fff]/.test(str)) return "";
    const out = [];
    for (const ch of str) out.push(CHAR_PY[ch] || ch);
    return out.join(" ").replace(/\s+([，。？！,.?!])/g, "$1").replace(/\s{2,}/g, " ").trim();
  }

  function offlineLookup(text, src, tgt) {
    const norm = text.trim().toLowerCase().replace(/[.!?。！？]+$/g, "").trim();
    const pick = (e, c) => c === "vi"
      ? e.vi.charAt(0).toUpperCase() + e.vi.slice(1)
      : c === "en" ? e.en : c === "zh-Hant" ? e.zhT : e.zhS;

    for (const e of OFFLINE_PHRASES) {
      const pool = [e.vi, e.en.toLowerCase(), e.zhS.toLowerCase(), e.zhT.toLowerCase()]
        .map((s) => s.replace(/[.!?。！？]+$/g, "").trim());
      if (pool.includes(norm)) {
        return {
          text: pick(e, tgt),
          pinyin: tgt.startsWith("zh") ? e.py : (src.startsWith("zh") ? e.py : "")
        };
      }
    }

    let out = text;
    for (const e of OFFLINE_PHRASES) {
      const key = src === "vi" ? e.vi : src === "en" ? e.en : (src === "zh-Hant" ? e.zhT : e.zhS);
      if (key.length < 2) continue;
      const rx = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      if (rx.test(out)) out = out.replace(rx, pick(e, tgt));
    }
    return {
      text: out,
      pinyin: tgt.startsWith("zh") ? fallbackPinyin(out) : (src.startsWith("zh") ? fallbackPinyin(text) : "")
    };
  }

  // Translation Cache
  const cache = new Map();

  async function translatePair(text, srcCode, tgtCode, signal) {
    const sl = LANGS[srcCode]?.gtx || "auto";
    const tl = LANGS[tgtCode]?.gtx || "vi";
    const key = `${sl}|${tl}|${text}`;
    if (cache.has(key)) return cache.get(key);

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
            if (typeof seg[0] === "string") translated += seg[0];
            else if (seg[0] === null && seg[1] === null) {
              if (typeof seg[2] === "string") tPy = seg[2];
              if (typeof seg[3] === "string") sPy = seg[3];
            }
          }
        }
        const py = tgtCode.startsWith("zh")
          ? (tPy || fallbackPinyin(translated))
          : (srcCode.startsWith("zh") ? (sPy || fallbackPinyin(text)) : "");
        const out = { text: translated.trim(), pinyin: py };
        cache.set(key, out);
        return out;
      }
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
    }

    // Tier 2: Optional local /api/translate fallback
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, source_lang: srcCode, target_langs: [tgtCode] }),
        signal
      });
      if (res.ok) {
        const data = await res.json();
        const item = data.translations?.[tgtCode] || { text: "", pinyin: "" };
        const out = {
          text: item.text,
          pinyin: item.pinyin || data.source_pinyin || ""
        };
        cache.set(key, out);
        return out;
      }
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
    }

    // Tier 3: Offline dictionary fallback
    return offlineLookup(text, srcCode, tgtCode);
  }

  // Automatic 2-Way Direction Detection between selected pair (langA ⇄ langB)
  const VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const VI_WORDS_RE = /\b(xin|chao|ban|toi|khong|ngay|mai|cam|on|chung|ta|anh|chi|em|duoc|bao|nhieu|khoe|dau|nay)\b/i;
  const CJK_RE = /[\u3400-\u9fff]/;

  function detectDirection(text, langLeft, langRight) {
    const hasCjk = CJK_RE.test(text);
    const leftIsZh = langLeft.startsWith("zh");
    const rightIsZh = langRight.startsWith("zh");

    if (hasCjk) {
      if (leftIsZh) return { src: langLeft, tgt: langRight, speaker: 1 };
      if (rightIsZh) return { src: langRight, tgt: langLeft, speaker: 2 };
    }

    // If one side is Chinese and text has no Chinese characters, it must be the other language!
    if (leftIsZh && !hasCjk) return { src: langRight, tgt: langLeft, speaker: 2 };
    if (rightIsZh && !hasCjk) return { src: langLeft, tgt: langRight, speaker: 1 };

    // VI ⇄ EN detection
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

  // App State
  const state = {
    screen: "home", // 'home' | 'stream' | 'subtitle'
    langA: localStorage.getItem("hc_lang_a") || "zh-Hans",
    langB: localStorage.getItem("hc_lang_b") || "vi",
    zhScript: localStorage.getItem("hc_zh_script") || "zh-Hans",
    listenSide: "B", // Which of the 2 pair codes mic listens to ('A' or 'B'); default 'B' (VI) when pair is ZH ⇄ VI
    showPinyin: localStorage.getItem("hc_pinyin") !== "false",
    autoSpeak: false,
    isPaused: false,
    showKeyboard: true,
    largeFont: localStorage.getItem("hc_font") === "large",
    theme: localStorage.getItem("hc_theme") || "light",
    sessionStartedAt: 0,
    utterances: [],
    recognition: null,
    micShouldRun: false,
    subAbort: null,
    subTimer: null,
    subActiveSide: "A"
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    frame: $("app-frame"),
    homeTitle: $("home-title"),
    compactPill: $("compact-pair-pill"),
    btnCodeLeft: $("btn-code-left"),
    btnCodeRight: $("btn-code-right"),
    btnCompactSwap: $("btn-compact-swap"),
    btnSparkle: $("btn-pinyin-sparkle"),
    btnSettings: $("btn-settings"),
    btnMenu: $("btn-menu"),

    langRow: $("lang-selector-row"),
    selA: $("select-lang-a"),
    selB: $("select-lang-b"),
    btnHomeSwap: $("btn-home-swap"),

    screenHome: $("screen-home"),
    screenStream: $("screen-stream"),
    screenSubtitle: $("screen-subtitle"),
    homeBottom: $("home-bottom"),
    micLaunchGroup: $("mic-launch-group"),
    sessionDock: $("session-dock"),

    btnStartMic: $("btn-start-mic"),
    btnStartKeyboard: $("btn-start-keyboard"),
    btnDemoViZh: $("btn-demo-vi-zh"),
    btnDemoViEn: $("btn-demo-vi-en"),
    tabDich: $("tab-dich"),
    tabPhude: $("tab-phude"),

    utteranceList: $("utterance-list"),
    listeningRow: $("listening-row"),
    listeningText: $("listening-text"),

    quickComposer: $("quick-composer"),
    quickInput: $("quick-input"),
    btnDockMute: $("btn-dock-mute"),
    iconSpeakerOff: $("icon-speaker-off"),
    iconSpeakerOn: $("icon-speaker-on"),
    btnDockPause: $("btn-dock-pause"),
    iconPause: $("icon-pause"),
    iconResume: $("icon-resume"),
    btnDockStop: $("btn-dock-stop"),
    btnToggleKeyboard: $("btn-toggle-keyboard"),

    // Subtitle elements
    subCardA: $("sub-card-a"),
    subCardB: $("sub-card-b"),
    subTitleA: $("sub-title-a"),
    subTitleB: $("sub-title-b"),
    subInputA: $("sub-input-a"),
    subInputB: $("sub-input-b"),
    subPinyinA: $("sub-pinyin-a"),
    subPinyinB: $("sub-pinyin-b"),
    btnSubSpeakA: $("btn-sub-speak-a"),
    btnSubSpeakB: $("btn-sub-speak-b"),
    btnSubCopyA: $("btn-sub-copy-a"),
    btnSubCopyB: $("btn-sub-copy-b"),
    btnSubClear: $("btn-sub-clear"),

    // Sheets
    menuBackdrop: $("menu-backdrop"),
    btnCloseMenu: $("btn-close-menu"),
    btnMenuSample: $("btn-menu-sample"),
    btnMenuCopyAll: $("btn-menu-copy-all"),
    btnMenuClearAll: $("btn-menu-clear-all"),

    settingsBackdrop: $("settings-backdrop"),
    btnCloseSettings: $("btn-close-settings"),
    setPyOn: $("set-py-on"),
    setPyOff: $("set-py-off"),
    setZhHans: $("set-zh-hans"),
    setZhHant: $("set-zh-hant"),
    setFontNormal: $("set-font-normal"),
    setFontLarge: $("set-font-large"),
    setThemeLight: $("set-theme-light"),
    setThemeDark: $("set-theme-dark"),

    toast: $("toast-pill")
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("is-shown"), 2100);
  }

  function fam(code) {
    return code.startsWith("zh") ? "zh" : code;
  }

  function formatElapsed(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  // Sync Top & Screen Chrome
  function syncUI() {
    document.documentElement.setAttribute("data-theme", state.theme);
    el.frame.classList.toggle("font-large", state.largeFont);

    el.selA.value = state.langA;
    el.selB.value = state.langB;

    // Compact pair capsule in Active Stream mode (shows e.g. VI ⇄ ZH)
    // Match Screenshot 1 & 2 order: put listenSide / primary cleanly
    el.btnCodeLeft.textContent = LANGS[state.langB].code;
    el.btnCodeRight.textContent = LANGS[state.langA].code;
    el.btnCodeLeft.classList.toggle("is-listening-lang", state.listenSide === "B");
    el.btnCodeRight.classList.toggle("is-listening-lang", state.listenSide === "A");

    el.btnSparkle.classList.toggle("is-off", !state.showPinyin);

    const isStream = state.screen === "stream";
    const isHome = state.screen === "home";
    const isSub = state.screen === "subtitle";

    el.homeTitle.hidden = isStream;
    el.homeTitle.textContent = isSub ? "Phụ đề 2 chiều" : "Hai chiều";
    el.compactPill.hidden = !isStream;
    el.langRow.hidden = isStream;

    el.screenHome.hidden = !isHome;
    el.screenStream.hidden = !isStream;
    el.screenSubtitle.hidden = !isSub;

    el.homeBottom.hidden = isStream;
    el.micLaunchGroup.style.display = isHome ? "flex" : "none";
    el.sessionDock.hidden = !isStream;

    el.tabDich.classList.toggle("is-active", isHome);
    el.tabPhude.classList.toggle("is-active", isSub);

    // Quick keyboard visibility inside stream session
    el.quickComposer.hidden = !state.showKeyboard;
    el.btnToggleKeyboard.classList.toggle("is-active", state.showKeyboard);
    const activeListenLang = state.listenSide === "B" ? state.langB : state.langA;
    el.quickInput.placeholder = `Gõ ${LANGS[state.langB].shortName} hoặc ${LANGS[state.langA].shortName} để dịch tức thì...`;

    // Dock icons
    el.iconSpeakerOff.hidden = state.autoSpeak;
    el.iconSpeakerOn.hidden = !state.autoSpeak;
    el.iconPause.hidden = state.isPaused;
    el.iconResume.hidden = !state.isPaused;
    el.listeningRow.classList.toggle("is-paused", state.isPaused);
    if (state.isPaused) {
      el.listeningText.textContent = "Đã tạm dừng";
    } else if (!state.micShouldRun) {
      el.listeningText.textContent = `Sẵn sàng dịch (${LANGS[state.langB].code} ⇄ ${LANGS[state.langA].code})...`;
    } else {
      el.listeningText.textContent = `Đang lắng nghe (${LANGS[activeListenLang].shortName})...`;
    }

    // Subtitle card titles
    el.subTitleA.textContent = LANGS[state.langA].name;
    el.subTitleB.textContent = LANGS[state.langB].name;

    // Settings sheet active segments
    el.setPyOn.classList.toggle("is-on", state.showPinyin);
    el.setPyOff.classList.toggle("is-on", !state.showPinyin);
    el.setZhHans.classList.toggle("is-on", state.zhScript === "zh-Hans");
    el.setZhHant.classList.toggle("is-on", state.zhScript === "zh-Hant");
    el.setFontNormal.classList.toggle("is-on", !state.largeFont);
    el.setFontLarge.classList.toggle("is-on", state.largeFont);
    el.setThemeLight.classList.toggle("is-on", state.theme === "light");
    el.setThemeDark.classList.toggle("is-on", state.theme === "dark");

    // Toggle Pinyin lines in existing stream items
    document.querySelectorAll(".utterance-pinyin-stream").forEach((node) => {
      node.hidden = !state.showPinyin || !node.textContent.trim();
    });
  }

  // ========================================================================
  // STREAM SESSION & UTTERANCE RENDERING (Matches Screenshot 2!)
  // ========================================================================
  function ensureSessionStarted() {
    if (!state.sessionStartedAt) {
      state.sessionStartedAt = Date.now();
    }
  }

  async function addUtterance(rawText, customElapsedStr) {
    const text = rawText.trim();
    if (!text) return;
    ensureSessionStarted();

    // Note: on compact pill, left is langB (e.g. VI) and right is langA (e.g. ZH)
    const dir = detectDirection(text, state.langB, state.langA);
    const timeLabel = customElapsedStr || formatElapsed(Date.now() - state.sessionStartedAt);
    const speakerNum = dir.speaker;

    const item = {
      id: Date.now() + Math.random(),
      speaker: speakerNum,
      time: timeLabel,
      srcLang: dir.src,
      tgtLang: dir.tgt,
      original: text,
      translated: "Đang dịch...",
      pinyin: ""
    };
    state.utterances.push(item);

    const row = document.createElement("article");
    row.className = "utterance-item";

    const meta = document.createElement("div");
    meta.className = "utterance-meta";

    const metaLeft = document.createElement("span");
    metaLeft.className = "utterance-meta-left";
    metaLeft.textContent = `Người nói ${item.speaker} • ${item.time}`;

    const actions = document.createElement("div");
    actions.className = "utterance-actions";

    const btnSpeak = document.createElement("button");
    btnSpeak.type = "button";
    btnSpeak.className = "mini-icon-action";
    btnSpeak.title = "Nghe bản dịch";
    btnSpeak.textContent = "🔊";

    const btnCopy = document.createElement("button");
    btnCopy.type = "button";
    btnCopy.className = "mini-icon-action";
    btnCopy.title = "Sao chép";
    btnCopy.textContent = "📋";

    actions.appendChild(btnSpeak);
    actions.appendChild(btnCopy);
    meta.appendChild(metaLeft);
    meta.appendChild(actions);

    const pOrig = document.createElement("p");
    pOrig.className = "utterance-original";
    pOrig.textContent = item.original;

    const pTrans = document.createElement("p");
    pTrans.className = "utterance-translated";
    pTrans.textContent = item.translated;

    const pPy = document.createElement("p");
    pPy.className = "utterance-pinyin utterance-pinyin-stream";
    pPy.hidden = true;

    row.appendChild(meta);
    row.appendChild(pOrig);
    row.appendChild(pTrans);
    row.appendChild(pPy);
    el.utteranceList.appendChild(row);
    el.screenStream.scrollTop = el.screenStream.scrollHeight;

    try {
      const res = await translatePair(item.original, item.srcLang, item.tgtLang);
      item.translated = res.text || item.original;
      item.pinyin = res.pinyin || "";

      pTrans.textContent = item.translated;
      if (item.pinyin) {
        pPy.textContent = item.pinyin;
        pPy.hidden = !state.showPinyin;
      }

      btnSpeak.addEventListener("click", () => speakText(item.translated, item.tgtLang));
      btnCopy.addEventListener("click", () => copyText(`${item.original}\n${item.translated}`));

      el.screenStream.scrollTop = el.screenStream.scrollHeight;
      if (state.autoSpeak && item.translated) {
        speakText(item.translated, item.tgtLang);
      }
    } catch (_) {
      pTrans.textContent = "Không thể dịch câu này.";
    }
  }

  // ========================================================================
  // CONTINUOUS WEB SPEECH RECOGNITION (MICROPHONE)
  // ========================================================================
  function startMicrophone() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      state.micShouldRun = false;
      state.showKeyboard = true;
      syncUI();
      el.quickInput.focus();
      showToast("Trình duyệt không hỗ trợ micro trực tiếp — hãy gõ ở khung bên dưới");
      return;
    }

    stopMicrophoneInstance();
    state.micShouldRun = true;
    state.isPaused = false;
    syncUI();

    try {
      const rec = new SR();
      const listenLang = state.listenSide === "B" ? state.langB : state.langA;
      rec.lang = LANGS[listenLang]?.speech || "vi-VN";
      rec.interimResults = true;
      rec.continuous = true;
      state.recognition = rec;

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            addUtterance(transcript);
            el.listeningText.textContent = `Đang lắng nghe (${LANGS[listenLang].shortName})...`;
          } else {
            interim += transcript;
          }
        }
        if (interim.trim()) {
          el.listeningText.textContent = interim.trim();
        }
      };

      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          state.micShouldRun = false;
          state.showKeyboard = true;
          syncUI();
          showToast("Micro chưa được cấp quyền — bạn có thể gõ trực tiếp bên dưới");
        }
      };

      rec.onend = () => {
        if (state.micShouldRun && !state.isPaused && state.screen === "stream") {
          try { rec.start(); } catch (_) {}
        }
      };

      rec.start();
    } catch (_) {
      state.micShouldRun = false;
      syncUI();
    }
  }

  function stopMicrophoneInstance() {
    if (state.recognition) {
      const r = state.recognition;
      state.recognition = null;
      try { r.onend = null; r.stop(); } catch (_) {}
    }
  }

  function enterLiveSession(withMic) {
    state.screen = "stream";
    ensureSessionStarted();
    state.isPaused = false;
    if (withMic) {
      startMicrophone();
    } else {
      state.micShouldRun = false;
      state.showKeyboard = true;
      syncUI();
      setTimeout(() => el.quickInput.focus(), 60);
    }
  }

  function stopLiveSession() {
    state.micShouldRun = false;
    state.isPaused = false;
    stopMicrophoneInstance();
    state.screen = "home";
    syncUI();
  }

  // ========================================================================
  // SUBTITLE ("Phụ đề") BIDIRECTIONAL LIVE DUAL CARD
  // ========================================================================
  function triggerSubtitleTranslate(side) {
    state.subActiveSide = side;
    const isA = side === "A";
    el.subCardA.classList.toggle("is-active-pane", isA);
    el.subCardB.classList.toggle("is-active-pane", !isA);
    el.subCardA.classList.toggle("is-target-pane", !isA);
    el.subCardB.classList.toggle("is-target-pane", isA);

    const text = isA ? el.subInputA.value : el.subInputB.value;
    clearTimeout(state.subTimer);

    if (!text.trim()) {
      if (state.subAbort) state.subAbort.abort();
      if (isA) el.subInputB.value = "";
      else el.subInputA.value = "";
      el.subPinyinA.hidden = true;
      el.subPinyinB.hidden = true;
      return;
    }

    state.subTimer = setTimeout(async () => {
      if (state.subAbort) state.subAbort.abort();
      const ctrl = new AbortController();
      state.subAbort = ctrl;

      const src = isA ? state.langA : state.langB;
      const tgt = isA ? state.langB : state.langA;
      try {
        const res = await translatePair(text, src, tgt, ctrl.signal);
        if (isA) {
          el.subInputB.value = res.text;
        } else {
          el.subInputA.value = res.text;
        }
        const pyA = state.langA.startsWith("zh") ? (res.pinyin || fallbackPinyin(el.subInputA.value)) : "";
        const pyB = state.langB.startsWith("zh") ? (res.pinyin || fallbackPinyin(el.subInputB.value)) : "";
        el.subPinyinA.textContent = pyA;
        el.subPinyinA.hidden = !state.showPinyin || !pyA;
        el.subPinyinB.textContent = pyB;
        el.subPinyinB.hidden = !state.showPinyin || !pyB;
      } catch (_) {}
    }, 190);
  }

  // ========================================================================
  // TTS & CLIPBOARD
  // ========================================================================
  function speakText(text, langCode) {
    if (!text || !text.trim()) return;
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt không hỗ trợ phát âm");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const bcp = LANGS[langCode]?.speech || "vi-VN";
    u.lang = bcp;
    u.rate = langCode.startsWith("zh") ? 0.92 : 0.98;
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(bcp.toLowerCase()))
      || voices.find((v) => v.lang.toLowerCase().startsWith(bcp.split("-")[0]));
    if (matched) u.voice = matched;
    window.speechSynthesis.speak(u);
  }

  async function copyText(text) {
    if (!text || !text.trim()) {
      showToast("Chưa có nội dung để sao chép");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    showToast("Đã sao chép");
  }

  // Demo Conversation Loader (Matches Screenshot 2!)
  async function loadSampleConversation(langA, langB, turns) {
    state.langA = langA;
    state.langB = langB;
    localStorage.setItem("hc_lang_a", langA);
    localStorage.setItem("hc_lang_b", langB);
    state.utterances = [];
    el.utteranceList.innerHTML = "";
    state.sessionStartedAt = Date.now();
    state.screen = "stream";
    state.micShouldRun = false;
    state.isPaused = false;
    state.showKeyboard = true;
    syncUI();

    for (const turn of turns) {
      await addUtterance(turn.text, turn.time);
    }
  }

  function swapLanguages() {
    const tmp = state.langA;
    state.langA = state.langB;
    state.langB = tmp;
    localStorage.setItem("hc_lang_a", state.langA);
    localStorage.setItem("hc_lang_b", state.langB);

    if (state.screen === "subtitle") {
      const valTmp = el.subInputA.value;
      el.subInputA.value = el.subInputB.value;
      el.subInputB.value = valTmp;
    }
    if (state.micShouldRun && !state.isPaused) {
      startMicrophone();
    }
    syncUI();
  }

  function setChineseScript(scriptCode) {
    state.zhScript = scriptCode;
    localStorage.setItem("hc_zh_script", scriptCode);
    if (state.langA.startsWith("zh")) state.langA = scriptCode;
    if (state.langB.startsWith("zh")) state.langB = scriptCode;
    localStorage.setItem("hc_lang_a", state.langA);
    localStorage.setItem("hc_lang_b", state.langB);
    syncUI();
    if (state.screen === "subtitle" && (el.subInputA.value.trim() || el.subInputB.value.trim())) {
      triggerSubtitleTranslate(state.subActiveSide);
    }
  }

  // ========================================================================
  // EVENT LISTENERS
  // ========================================================================
  function bindEvents() {
    el.selA.addEventListener("change", () => {
      if (fam(el.selA.value) === fam(state.langB)) {
        state.langB = state.langA;
      }
      state.langA = el.selA.value;
      localStorage.setItem("hc_lang_a", state.langA);
      localStorage.setItem("hc_lang_b", state.langB);
      syncUI();
      if (state.screen === "subtitle") triggerSubtitleTranslate("A");
    });

    el.selB.addEventListener("change", () => {
      if (fam(el.selB.value) === fam(state.langA)) {
        state.langA = state.langB;
      }
      state.langB = el.selB.value;
      localStorage.setItem("hc_lang_a", state.langA);
      localStorage.setItem("hc_lang_b", state.langB);
      syncUI();
      if (state.screen === "subtitle") triggerSubtitleTranslate("B");
    });

    el.btnHomeSwap.addEventListener("click", swapLanguages);
    el.btnCompactSwap.addEventListener("click", swapLanguages);

    el.btnCodeLeft.addEventListener("click", () => {
      state.listenSide = "B";
      if (state.micShouldRun && !state.isPaused) startMicrophone();
      else syncUI();
      showToast(`Ưu tiên nghe ${LANGS[state.langB].shortName}`);
    });

    el.btnCodeRight.addEventListener("click", () => {
      state.listenSide = "A";
      if (state.micShouldRun && !state.isPaused) startMicrophone();
      else syncUI();
      showToast(`Ưu tiên nghe ${LANGS[state.langA].shortName}`);
    });

    el.btnSparkle.addEventListener("click", () => {
      state.showPinyin = !state.showPinyin;
      localStorage.setItem("hc_pinyin", String(state.showPinyin));
      syncUI();
      showToast(state.showPinyin ? "Đã bật phiên âm Pinyin" : "Đã ẩn phiên âm Pinyin");
    });

    // Launch buttons
    el.btnStartMic.addEventListener("click", () => enterLiveSession(true));
    el.btnStartKeyboard.addEventListener("click", () => enterLiveSession(false));

    el.btnDemoViZh.addEventListener("click", () => {
      loadSampleConversation(state.zhScript, "vi", [
        { text: "Xin chào bạn, khỏe không?", time: "00:00" },
        { text: "Ờ, ngày mai bạn có bận gì không?", time: "00:04" },
        { text: "你是哪个人?", time: "00:08" }
      ]);
    });

    el.btnDemoViEn.addEventListener("click", () => {
      loadSampleConversation("en", "vi", [
        { text: "Xin chào, ngày mai chúng ta họp lúc 9 giờ sáng nhé!", time: "00:00" },
        { text: "Sounds great! Could you send me the agenda before Friday?", time: "00:05" },
        { text: "Chắc chắn rồi, tôi sẽ gửi ngay chiều nay.", time: "00:09" }
      ]);
    });

    // Bottom Navigation Tabs (Dịch | Phụ đề)
    el.tabDich.addEventListener("click", () => {
      state.screen = state.utterances.length ? "stream" : "home";
      syncUI();
    });

    el.tabPhude.addEventListener("click", () => {
      stopMicrophoneInstance();
      state.micShouldRun = false;
      state.screen = "subtitle";
      syncUI();
    });

    // Active Stream Dock Controls
    el.quickComposer.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = el.quickInput.value.trim();
      if (!val) return;
      el.quickInput.value = "";
      addUtterance(val);
    });

    el.btnDockMute.addEventListener("click", () => {
      state.autoSpeak = !state.autoSpeak;
      syncUI();
      showToast(state.autoSpeak ? "Tự động đọc bản dịch: Bật" : "Tự động đọc bản dịch: Tắt");
    });

    el.btnDockPause.addEventListener("click", () => {
      state.isPaused = !state.isPaused;
      if (state.isPaused) {
        stopMicrophoneInstance();
      } else if (state.micShouldRun) {
        startMicrophone();
      }
      syncUI();
    });

    el.btnDockStop.addEventListener("click", stopLiveSession);

    el.btnToggleKeyboard.addEventListener("click", () => {
      state.showKeyboard = !state.showKeyboard;
      syncUI();
      if (state.showKeyboard) el.quickInput.focus();
    });

    // Subtitle editors
    el.subInputA.addEventListener("input", () => triggerSubtitleTranslate("A"));
    el.subInputB.addEventListener("input", () => triggerSubtitleTranslate("B"));
    el.btnSubSpeakA.addEventListener("click", () => speakText(el.subInputA.value, state.langA));
    el.btnSubSpeakB.addEventListener("click", () => speakText(el.subInputB.value, state.langB));
    el.btnSubCopyA.addEventListener("click", () => copyText(el.subInputA.value));
    el.btnSubCopyB.addEventListener("click", () => copyText(el.subInputB.value));
    el.btnSubClear.addEventListener("click", () => {
      el.subInputA.value = "";
      el.subInputB.value = "";
      el.subPinyinA.hidden = true;
      el.subPinyinB.hidden = true;
    });

    // Menu Sheet
    el.btnMenu.addEventListener("click", () => { el.menuBackdrop.hidden = false; });
    el.btnCloseMenu.addEventListener("click", () => { el.menuBackdrop.hidden = true; });
    el.menuBackdrop.addEventListener("click", (e) => {
      if (e.target === el.menuBackdrop) el.menuBackdrop.hidden = true;
    });

    document.querySelectorAll(".quick-pair-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const a = btn.dataset.a.startsWith("zh") ? state.zhScript : btn.dataset.a;
        const b = btn.dataset.b.startsWith("zh") ? state.zhScript : btn.dataset.b;
        state.langB = a;
        state.langA = b;
        localStorage.setItem("hc_lang_a", state.langA);
        localStorage.setItem("hc_lang_b", state.langB);
        el.menuBackdrop.hidden = true;
        syncUI();
        showToast(`Đã chọn ${LANGS[a].code} ⇄ ${LANGS[b].code}`);
      });
    });

    el.btnMenuSample.addEventListener("click", () => {
      el.menuBackdrop.hidden = true;
      el.btnDemoViZh.click();
    });

    el.btnMenuCopyAll.addEventListener("click", () => {
      el.menuBackdrop.hidden = true;
      if (!state.utterances.length) {
        showToast("Chưa có hội thoại nào để sao chép");
        return;
      }
      const full = state.utterances
        .map((u) => `[Người nói ${u.speaker} • ${u.time}]\n${u.original}\n${u.translated}`)
        .join("\n\n");
      copyText(full);
    });

    el.btnMenuClearAll.addEventListener("click", () => {
      el.menuBackdrop.hidden = true;
      state.utterances = [];
      state.sessionStartedAt = 0;
      el.utteranceList.innerHTML = "";
      showToast("Đã xóa hội thoại");
    });

    // Settings Sheet
    el.btnSettings.addEventListener("click", () => { el.settingsBackdrop.hidden = false; });
    el.btnCloseSettings.addEventListener("click", () => { el.settingsBackdrop.hidden = true; });
    el.settingsBackdrop.addEventListener("click", (e) => {
      if (e.target === el.settingsBackdrop) el.settingsBackdrop.hidden = true;
    });

    el.setPyOn.addEventListener("click", () => { state.showPinyin = true; localStorage.setItem("hc_pinyin", "true"); syncUI(); });
    el.setPyOff.addEventListener("click", () => { state.showPinyin = false; localStorage.setItem("hc_pinyin", "false"); syncUI(); });
    el.setZhHans.addEventListener("click", () => setChineseScript("zh-Hans"));
    el.setZhHant.addEventListener("click", () => setChineseScript("zh-Hant"));
    el.setFontNormal.addEventListener("click", () => { state.largeFont = false; localStorage.setItem("hc_font", "normal"); syncUI(); });
    el.setFontLarge.addEventListener("click", () => { state.largeFont = true; localStorage.setItem("hc_font", "large"); syncUI(); });
    el.setThemeLight.addEventListener("click", () => { state.theme = "light"; localStorage.setItem("hc_theme", "light"); syncUI(); });
    el.setThemeDark.addEventListener("click", () => { state.theme = "dark"; localStorage.setItem("hc_theme", "dark"); syncUI(); });
  }

  function init() {
    if (fam(state.langA) === fam(state.langB)) {
      state.langA = "zh-Hans";
      state.langB = "vi";
    }
    bindEvents();
    syncUI();
  }

  init();
})();
