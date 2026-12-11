import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LANGS,
  LangCode,
  ZhScript,
  detectDirection,
  fallbackPinyin,
  formatElapsed,
  langFamily,
  translatePair,
} from "./translator";

type ScreenMode = "home" | "stream" | "subtitle";

interface Utterance {
  id: number;
  speaker: 1 | 2;
  time: string;
  srcLang: LangCode;
  tgtLang: LangCode;
  original: string;
  translated: string;
  pinyin: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function readStoredLang(key: string, fallback: LangCode): LangCode {
  try {
    const val = localStorage.getItem(key) as LangCode | null;
    if (val && val in LANGS) return val;
  } catch {
    // ignore storage access issues
  }
  return fallback;
}

function readStoredString(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialLangA = readStoredLang("hc_lang_a", "zh-Hans");
  const rawLangB = readStoredLang("hc_lang_b", "vi");
  const initialLangB: LangCode =
    langFamily(initialLangA) === langFamily(rawLangB)
      ? initialLangA === "vi"
        ? "zh-Hans"
        : "vi"
      : rawLangB;

  const [screen, setScreen] = useState<ScreenMode>("home");
  const [langA, setLangA] = useState<LangCode>(initialLangA);
  const [langB, setLangB] = useState<LangCode>(initialLangB);
  const [zhScript, setZhScript] = useState<ZhScript>(
    readStoredString("hc_zh_script", "zh-Hans") === "zh-Hant" ? "zh-Hant" : "zh-Hans",
  );
  const [listenSide, setListenSide] = useState<"A" | "B">("B");
  const [showPinyin, setShowPinyin] = useState<boolean>(
    readStoredString("hc_pinyin", "true") !== "false",
  );
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true);
  const [largeFont, setLargeFont] = useState<boolean>(
    readStoredString("hc_font", "normal") === "large",
  );
  const [theme, setTheme] = useState<"light" | "dark">(
    readStoredString("hc_theme", "light") === "dark" ? "dark" : "light",
  );

  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [quickInput, setQuickInput] = useState<string>("");
  const [interimText, setInterimText] = useState<string>("");
  const [micRunning, setMicRunning] = useState<boolean>(false);

  // Subtitle ("Phụ đề") state
  const [subTextA, setSubTextA] = useState<string>("");
  const [subTextB, setSubTextB] = useState<string>("");
  const [subPinyinA, setSubPinyinA] = useState<string>("");
  const [subPinyinB, setSubPinyinB] = useState<string>("");
  const [subActiveSide, setSubActiveSide] = useState<"A" | "B">("A");

  // Sheets & Toast
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [toastVisible, setToastVisible] = useState<boolean>(false);

  // Refs for stable callbacks
  const sessionStartedAtRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const micShouldRunRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const screenRef = useRef<ScreenMode>(screen);
  const langARef = useRef<LangCode>(langA);
  const langBRef = useRef<LangCode>(langB);
  const autoSpeakRef = useRef<boolean>(autoSpeak);
  const streamStageRef = useRef<HTMLElement | null>(null);
  const quickInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const subTimerRef = useRef<number | null>(null);
  const subAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    langARef.current = langA;
    try {
      localStorage.setItem("hc_lang_a", langA);
    } catch {
      // ignore
    }
  }, [langA]);

  useEffect(() => {
    langBRef.current = langB;
    try {
      localStorage.setItem("hc_lang_b", langB);
    } catch {
      // ignore
    }
  }, [langB]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("hc_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("hc_pinyin", String(showPinyin));
    } catch {
      // ignore
    }
  }, [showPinyin]);

  useEffect(() => {
    try {
      localStorage.setItem("hc_zh_script", zhScript);
    } catch {
      // ignore
    }
  }, [zhScript]);

  useEffect(() => {
    try {
      localStorage.setItem("hc_font", largeFont ? "large" : "normal");
    } catch {
      // ignore
    }
  }, [largeFont]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2100);
  }, []);

  const speakText = useCallback(
    (text: string, langCode: LangCode) => {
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
      const matched =
        voices.find((v) => v.lang.toLowerCase().startsWith(bcp.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(bcp.split("-")[0]));
      if (matched) u.voice = matched;
      window.speechSynthesis.speak(u);
    },
    [showToast],
  );

  const copyText = useCallback(
    async (text: string) => {
      if (!text || !text.trim()) {
        showToast("Chưa có nội dung để sao chép");
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const t = document.createElement("textarea");
        t.value = text;
        document.body.appendChild(t);
        t.select();
        document.execCommand("copy");
        t.remove();
      }
      showToast("Đã sao chép");
    },
    [showToast],
  );

  const scrollStreamToBottom = useCallback(() => {
    window.requestAnimationFrame(() => {
      if (streamStageRef.current) {
        streamStageRef.current.scrollTop = streamStageRef.current.scrollHeight;
      }
    });
  }, []);

  const addUtterance = useCallback(
    async (
      rawText: string,
      customElapsedStr?: string,
      overridePair?: { left: LangCode; right: LangCode },
    ) => {
      const text = rawText.trim();
      if (!text) return;

      if (!sessionStartedAtRef.current) {
        sessionStartedAtRef.current = Date.now();
      }

      const leftLang = overridePair ? overridePair.left : langBRef.current;
      const rightLang = overridePair ? overridePair.right : langARef.current;
      const dir = detectDirection(text, leftLang, rightLang);
      const timeLabel = customElapsedStr || formatElapsed(Date.now() - sessionStartedAtRef.current);

      const id = Date.now() + Math.random();
      const placeholder: Utterance = {
        id,
        speaker: dir.speaker,
        time: timeLabel,
        srcLang: dir.src,
        tgtLang: dir.tgt,
        original: text,
        translated: "Đang dịch...",
        pinyin: "",
      };

      setUtterances((prev) => [...prev, placeholder]);
      scrollStreamToBottom();

      try {
        const res = await translatePair(text, dir.src, dir.tgt);
        const translatedText = res.text || text;
        const py = res.pinyin || "";

        setUtterances((prev) =>
          prev.map((u) => (u.id === id ? { ...u, translated: translatedText, pinyin: py } : u)),
        );
        scrollStreamToBottom();

        if (autoSpeakRef.current && translatedText) {
          speakText(translatedText, dir.tgt);
        }
      } catch {
        setUtterances((prev) =>
          prev.map((u) => (u.id === id ? { ...u, translated: "Không thể dịch câu này." } : u)),
        );
      }
    },
    [scrollStreamToBottom, speakText],
  );

  const stopMicrophoneInstance = useCallback(() => {
    if (recognitionRef.current) {
      const r = recognitionRef.current;
      recognitionRef.current = null;
      try {
        r.onend = null;
        r.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  const startMicrophone = useCallback(
    (sideOverride?: "A" | "B", pairOverride?: { a: LangCode; b: LangCode }) => {
      const SR = getSpeechRecognitionCtor();
      if (!SR) {
        micShouldRunRef.current = false;
        setMicRunning(false);
        setShowKeyboard(true);
        window.setTimeout(() => quickInputRef.current?.focus(), 60);
        showToast("Trình duyệt không hỗ trợ micro trực tiếp — hãy gõ ở khung bên dưới");
        return;
      }

      stopMicrophoneInstance();
      micShouldRunRef.current = true;
      isPausedRef.current = false;
      setMicRunning(true);
      setIsPaused(false);
      setInterimText("");

      const activeSide = sideOverride ?? listenSide;
      const curA = pairOverride ? pairOverride.a : langARef.current;
      const curB = pairOverride ? pairOverride.b : langBRef.current;
      const listenLang = activeSide === "B" ? curB : curA;

      try {
        const rec = new SR();
        rec.lang = LANGS[listenLang]?.speech || "vi-VN";
        rec.interimResults = true;
        rec.continuous = true;
        recognitionRef.current = rec;

        rec.onresult = (event) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              void addUtterance(transcript);
              setInterimText("");
            } else {
              interim += transcript;
            }
          }
          if (interim.trim()) {
            setInterimText(interim.trim());
          }
        };

        rec.onerror = (e) => {
          if (
            e.error === "not-allowed" ||
            e.error === "service-not-allowed" ||
            e.error === "audio-capture"
          ) {
            micShouldRunRef.current = false;
            setMicRunning(false);
            setShowKeyboard(true);
            showToast("Micro chưa được cấp quyền — bạn có thể gõ trực tiếp bên dưới");
          }
        };

        rec.onend = () => {
          if (micShouldRunRef.current && !isPausedRef.current && screenRef.current === "stream") {
            try {
              rec.start();
            } catch {
              // ignore restart error
            }
          }
        };

        rec.start();
      } catch {
        micShouldRunRef.current = false;
        setMicRunning(false);
      }
    },
    [addUtterance, listenSide, showToast, stopMicrophoneInstance],
  );

  // Clean up mic on unmount
  useEffect(() => {
    return () => {
      micShouldRunRef.current = false;
      stopMicrophoneInstance();
      if (subAbortRef.current) subAbortRef.current.abort();
      if (subTimerRef.current !== null) window.clearTimeout(subTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [stopMicrophoneInstance]);

  const enterLiveSession = (withMic: boolean) => {
    setScreen("stream");
    screenRef.current = "stream";
    if (!sessionStartedAtRef.current) {
      sessionStartedAtRef.current = Date.now();
    }
    setIsPaused(false);
    isPausedRef.current = false;
    if (withMic) {
      startMicrophone();
    } else {
      micShouldRunRef.current = false;
      setMicRunning(false);
      setShowKeyboard(true);
      window.setTimeout(() => quickInputRef.current?.focus(), 60);
    }
  };

  const stopLiveSession = () => {
    micShouldRunRef.current = false;
    setMicRunning(false);
    setIsPaused(false);
    isPausedRef.current = false;
    setInterimText("");
    stopMicrophoneInstance();
    setScreen("home");
  };

  const triggerSubtitleTranslate = useCallback(
    (side: "A" | "B", nextText: string, curA: LangCode, curB: LangCode) => {
      setSubActiveSide(side);
      if (subTimerRef.current !== null) {
        window.clearTimeout(subTimerRef.current);
      }

      if (!nextText.trim()) {
        if (subAbortRef.current) subAbortRef.current.abort();
        if (side === "A") setSubTextB("");
        else setSubTextA("");
        setSubPinyinA("");
        setSubPinyinB("");
        return;
      }

      subTimerRef.current = window.setTimeout(async () => {
        if (subAbortRef.current) subAbortRef.current.abort();
        const ctrl = new AbortController();
        subAbortRef.current = ctrl;

        const src = side === "A" ? curA : curB;
        const tgt = side === "A" ? curB : curA;
        try {
          const res = await translatePair(nextText, src, tgt, ctrl.signal);
          const nextA = side === "A" ? nextText : res.text;
          const nextB = side === "A" ? res.text : nextText;
          if (side === "A") {
            setSubTextB(res.text);
          } else {
            setSubTextA(res.text);
          }
          setSubPinyinA(curA.startsWith("zh") ? res.pinyin || fallbackPinyin(nextA) : "");
          setSubPinyinB(curB.startsWith("zh") ? res.pinyin || fallbackPinyin(nextB) : "");
        } catch {
          // aborted or failed
        }
      }, 190);
    },
    [],
  );

  const loadSampleConversation = async (
    nextLangA: LangCode,
    nextLangB: LangCode,
    turns: { text: string; time: string }[],
  ) => {
    setLangA(nextLangA);
    setLangB(nextLangB);
    langARef.current = nextLangA;
    langBRef.current = nextLangB;
    setUtterances([]);
    sessionStartedAtRef.current = Date.now();
    setScreen("stream");
    screenRef.current = "stream";
    micShouldRunRef.current = false;
    setMicRunning(false);
    setIsPaused(false);
    isPausedRef.current = false;
    setShowKeyboard(true);
    stopMicrophoneInstance();

    for (const turn of turns) {
      await addUtterance(turn.text, turn.time, { left: nextLangB, right: nextLangA });
    }
  };

  const swapLanguages = () => {
    const nextA = langB;
    const nextB = langA;
    setLangA(nextA);
    setLangB(nextB);
    langARef.current = nextA;
    langBRef.current = nextB;

    if (screen === "subtitle") {
      const prevA = subTextA;
      setSubTextA(subTextB);
      setSubTextB(prevA);
      const prevPyA = subPinyinA;
      setSubPinyinA(subPinyinB);
      setSubPinyinB(prevPyA);
    }

    if (micShouldRunRef.current && !isPausedRef.current) {
      startMicrophone(listenSide, { a: nextA, b: nextB });
    }
  };

  const handleSetChineseScript = (scriptCode: ZhScript) => {
    setZhScript(scriptCode);
    const nextA: LangCode = langA.startsWith("zh") ? scriptCode : langA;
    const nextB: LangCode = langB.startsWith("zh") ? scriptCode : langB;
    setLangA(nextA);
    setLangB(nextB);
    langARef.current = nextA;
    langBRef.current = nextB;

    if (screen === "subtitle" && (subTextA.trim() || subTextB.trim())) {
      const text = subActiveSide === "A" ? subTextA : subTextB;
      triggerSubtitleTranslate(subActiveSide, text, nextA, nextB);
    }
  };

  const handleSelectLangA = (val: LangCode) => {
    const nextB = langFamily(val) === langFamily(langB) ? langA : langB;
    setLangA(val);
    setLangB(nextB);
    if (screen === "subtitle" && subTextA.trim()) {
      triggerSubtitleTranslate("A", subTextA, val, nextB);
    }
  };

  const handleSelectLangB = (val: LangCode) => {
    const nextA = langFamily(val) === langFamily(langA) ? langB : langA;
    setLangA(nextA);
    setLangB(val);
    if (screen === "subtitle" && subTextB.trim()) {
      triggerSubtitleTranslate("B", subTextB, nextA, val);
    }
  };

  const handleQuickPair = (aRaw: LangCode, bRaw: LangCode) => {
    const a: LangCode = aRaw.startsWith("zh") ? zhScript : aRaw;
    const b: LangCode = bRaw.startsWith("zh") ? zhScript : bRaw;
    setLangB(a);
    setLangA(b);
    setMenuOpen(false);
    showToast(`Đã chọn ${LANGS[a].code} ⇄ ${LANGS[b].code}`);
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = quickInput.trim();
    if (!val) return;
    setQuickInput("");
    void addUtterance(val);
  };

  const activeListenLang = listenSide === "B" ? langB : langA;
  const listeningLabel = isPaused
    ? "Đã tạm dừng"
    : interimText
      ? interimText
      : !micRunning
        ? `Sẵn sàng dịch (${LANGS[langB].code} ⇄ ${LANGS[langA].code})...`
        : `Đang lắng nghe (${LANGS[activeListenLang].shortName})...`;

  const isStream = screen === "stream";
  const isHome = screen === "home";
  const isSub = screen === "subtitle";

  return (
    <div className="viewport-wrap">
      <div id="app-frame" className={`app-frame ${largeFont ? "font-large" : ""}`}>
        {/* TOP HEADER BAR */}
        <header className="top-nav">
          <div className="nav-left">
            <button
              className="circle-pill-btn"
              type="button"
              aria-label="Mở menu tùy chọn"
              title="Menu & Cặp ngôn ngữ nhanh"
              onClick={() => setMenuOpen(true)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="16" y2="12" />
                <line x1="4" y1="17" x2="12" y2="17" />
              </svg>
            </button>
            {!isStream && (
              <h1 className="home-title">{isSub ? "Phụ đề 2 chiều" : "Hai chiều"}</h1>
            )}
          </div>

          {isStream && (
            <div className="compact-pair-pill">
              <button
                className={`pair-code-btn ${listenSide === "B" ? "is-listening-lang" : ""}`}
                type="button"
                title="Nhấn để ưu tiên nghe ngôn ngữ này"
                onClick={() => {
                  setListenSide("B");
                  if (micShouldRunRef.current && !isPausedRef.current) {
                    startMicrophone("B");
                  }
                  showToast(`Ưu tiên nghe ${LANGS[langB].shortName}`);
                }}
              >
                {LANGS[langB].code}
              </button>
              <button
                className="compact-swap-btn"
                type="button"
                title="Đổi chiều cặp ngôn ngữ"
                aria-label="Đổi chiều ngôn ngữ"
                onClick={swapLanguages}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 10h14l-4-4" />
                  <path d="M17 14H3l4 4" />
                </svg>
              </button>
              <button
                className={`pair-code-btn ${listenSide === "A" ? "is-listening-lang" : ""}`}
                type="button"
                title="Nhấn để ưu tiên nghe ngôn ngữ này"
                onClick={() => {
                  setListenSide("A");
                  if (micShouldRunRef.current && !isPausedRef.current) {
                    startMicrophone("A");
                  }
                  showToast(`Ưu tiên nghe ${LANGS[langA].shortName}`);
                }}
              >
                {LANGS[langA].code}
              </button>
            </div>
          )}

          <div className="right-action-pill">
            <button
              className={`pill-icon-btn sparkle-btn ${!showPinyin ? "is-off" : ""}`}
              type="button"
              title="Bật / Tắt phiên âm Pinyin tiếng Trung"
              aria-label="Bật tắt Pinyin"
              onClick={() => {
                const next = !showPinyin;
                setShowPinyin(next);
                showToast(next ? "Đã bật phiên âm Pinyin" : "Đã ẩn phiên âm Pinyin");
              }}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 3 9.2 8.2 4 10l5.2 1.8L11 17l1.8-5.2L18 10l-5.2-1.8L11 3Z" />
                <path d="M18.5 16v4" />
                <path d="M16.5 18h4" />
              </svg>
            </button>
            <button
              className="pill-icon-btn"
              type="button"
              title="Cài đặt hiển thị & giọng đọc"
              aria-label="Cài đặt"
              onClick={() => setSettingsOpen(true)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="8" y1="4" x2="8" y2="8" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="16" y1="10" x2="16" y2="14" />
                <line x1="4" y1="18" x2="20" y2="18" />
                <line x1="10" y1="16" x2="10" y2="20" />
              </svg>
            </button>
          </div>
        </header>

        {/* FULL LANGUAGE SELECTOR ROW */}
        {!isStream && (
          <section className="lang-selector-row" aria-label="Chọn hai ngôn ngữ dịch trực tiếp">
            <div className="lang-pill-box">
              <select
                className="lang-pill-select"
                aria-label="Ngôn ngữ thứ nhất"
                value={langA}
                onChange={(e) => handleSelectLangA(e.target.value as LangCode)}
              >
                <option value="zh-Hans">Tiếng Trung (Giản thể)</option>
                <option value="zh-Hant">Tiếng Trung (Phồn thể)</option>
                <option value="vi">Tiếng Việt</option>
                <option value="en">Tiếng Anh</option>
              </select>
            </div>

            <button
              className="swap-mid-btn"
              type="button"
              title="Đổi chiều hai ngôn ngữ"
              aria-label="Đổi chiều hai ngôn ngữ"
              onClick={swapLanguages}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 10h14l-4-4" />
                <path d="M17 14H3l4 4" />
              </svg>
            </button>

            <div className="lang-pill-box">
              <select
                className="lang-pill-select"
                aria-label="Ngôn ngữ thứ hai"
                value={langB}
                onChange={(e) => handleSelectLangB(e.target.value as LangCode)}
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">Tiếng Anh</option>
                <option value="zh-Hans">Tiếng Trung (Giản thể)</option>
                <option value="zh-Hant">Tiếng Trung (Phồn thể)</option>
              </select>
            </div>
          </section>
        )}

        {/* SCREEN 1: HOME READY STAGE */}
        {isHome && (
          <main className="home-stage">
            <div className="mascot-wrap" aria-hidden="true">
              <svg width="184" height="164" viewBox="0 0 220 196" fill="none">
                <path
                  d="M52 108C40 132 56 154 88 156"
                  stroke="#F5DFAD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M83 151L90 156L82 160"
                  stroke="#F5DFAD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M168 96C180 68 164 42 124 40"
                  stroke="#F5DFAD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M129 35L122 40L129 45"
                  stroke="#F5DFAD"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <ellipse cx="64" cy="48" rx="22" ry="18" fill="#F99639" />
                <path d="M68 64L74 71L77 62" fill="#F99639" />
                <text
                  x="64"
                  y="54"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="18"
                  fontWeight="700"
                  fontFamily="sans-serif"
                >
                  文
                </text>

                <path
                  d="M77 74C75 61 86 58 95 66L110 56L125 66C134 58 145 61 143 74C152 86 153 108 143 124C135 136 125 140 110 140C95 140 85 136 77 124C67 108 68 86 77 74Z"
                  fill="url(#mascotGrad)"
                />
                <rect x="93" y="136" width="11" height="16" rx="5.5" fill="#F15B32" />
                <ellipse cx="97" cy="151" rx="7.5" ry="4.5" fill="#F15B32" />
                <rect x="116" y="136" width="11" height="16" rx="5.5" fill="#F15B32" />
                <ellipse cx="122" cy="151" rx="7.5" ry="4.5" fill="#F15B32" />

                <rect
                  x="76"
                  y="83"
                  width="68"
                  height="31"
                  rx="15.5"
                  fill="#FFE6D4"
                  fillOpacity="0.65"
                  stroke="#FFD6BA"
                  strokeWidth="2"
                />
                <path
                  d="M93 99C94.5 93 101.5 93 103 99"
                  stroke="#3B231A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M117 99C118.5 93 125.5 93 127 99"
                  stroke="#3B231A"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path d="M105 107C107 111 113 111 115 107" fill="#7A2E1D" />

                <ellipse
                  cx="70"
                  cy="102"
                  rx="9"
                  ry="13"
                  fill="#FFF3E0"
                  stroke="#F59B42"
                  strokeWidth="2.5"
                />
                <circle cx="68" cy="102" r="4" fill="#F58233" />
                <ellipse
                  cx="150"
                  cy="102"
                  rx="8"
                  ry="12"
                  fill="#FFF3E0"
                  stroke="#F59B42"
                  strokeWidth="2.5"
                />

                <g transform="rotate(11 124 126)">
                  <rect x="111" y="110" width="24" height="33" rx="5" fill="#32353E" />
                  <path d="M117 126H129" stroke="#7E8596" strokeWidth="2" strokeLinecap="round" />
                  <path d="M120 123V129" stroke="#7E8596" strokeWidth="2" strokeLinecap="round" />
                  <path d="M124 121V131" stroke="#7E8596" strokeWidth="2" strokeLinecap="round" />
                </g>
                <ellipse cx="106" cy="127" rx="8" ry="5.5" fill="#F05A30" />
                <ellipse cx="136" cy="125" rx="7" ry="5.5" fill="#F05A30" />

                <line
                  x1="145"
                  y1="56"
                  x2="148"
                  y2="48"
                  stroke="#F26739"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <line
                  x1="152"
                  y1="63"
                  x2="159"
                  y2="58"
                  stroke="#F26739"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />

                <ellipse cx="166" cy="108" rx="18" ry="15" fill="#F57931" />
                <path d="M153 117L147 122L156 121" fill="#F57931" />
                <text
                  x="166"
                  y="113"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="sans-serif"
                >
                  Aa
                </text>

                <defs>
                  <linearGradient
                    id="mascotGrad"
                    x1="110"
                    y1="56"
                    x2="110"
                    y2="142"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#FF9848" />
                    <stop offset="1" stopColor="#F15F36" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <h2 className="home-heading">Dịch trực tiếp</h2>
            <p className="home-desc">
              Chọn hai ngôn ngữ để dịch hai chiều theo thời gian thực bằng giọng nói hoặc gõ trực tiếp.
            </p>

            <div className="home-quick-chips">
              <button
                className="mini-sample-pill"
                type="button"
                onClick={() =>
                  void loadSampleConversation(zhScript, "vi", [
                    { text: "Xin chào bạn, khỏe không?", time: "00:00" },
                    { text: "Ờ, ngày mai bạn có bận gì không?", time: "00:04" },
                    { text: "你是哪个人?", time: "00:08" },
                  ])
                }
              >
                ✨ Xem hội thoại mẫu Việt ⇄ Trung
              </button>
              <button
                className="mini-sample-pill"
                type="button"
                onClick={() =>
                  void loadSampleConversation("en", "vi", [
                    { text: "Xin chào, ngày mai chúng ta họp lúc 9 giờ sáng nhé!", time: "00:00" },
                    {
                      text: "Sounds great! Could you send me the agenda before Friday?",
                      time: "00:05",
                    },
                    { text: "Chắc chắn rồi, tôi sẽ gửi ngay chiều nay.", time: "00:09" },
                  ])
                }
              >
                ✨ Hội thoại mẫu Việt ⇄ Anh
              </button>
            </div>
          </main>
        )}

        {/* SCREEN 2: ACTIVE LIVE 2-WAY STREAM */}
        {isStream && (
          <main ref={streamStageRef} className="stream-stage">
            <div className="utterance-list">
              {utterances.map((item) => (
                <article key={item.id} className="utterance-item">
                  <div className="utterance-meta">
                    <span className="utterance-meta-left">
                      Người nói {item.speaker} • {item.time}
                    </span>
                    <div className="utterance-actions">
                      <button
                        type="button"
                        className="mini-icon-action"
                        title="Nghe bản dịch"
                        onClick={() => speakText(item.translated, item.tgtLang)}
                      >
                        🔊
                      </button>
                      <button
                        type="button"
                        className="mini-icon-action"
                        title="Sao chép"
                        onClick={() => void copyText(`${item.original}\n${item.translated}`)}
                      >
                        📋
                      </button>
                    </div>
                  </div>
                  <p className="utterance-original">{item.original}</p>
                  <p className="utterance-translated">{item.translated}</p>
                  {showPinyin && item.pinyin && (
                    <p className="utterance-pinyin">{item.pinyin}</p>
                  )}
                </article>
              ))}
            </div>

            <div className={`listening-row ${isPaused ? "is-paused" : ""}`}>
              <div className="wave-bars" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <span>{listeningLabel}</span>
            </div>
          </main>
        )}

        {/* SCREEN 3: SUBTITLE / DUAL-CARD LIVE TEXT VIEW */}
        {isSub && (
          <main className="subtitle-stage">
            <div
              className={`subtitle-pane ${
                subActiveSide === "A" ? "is-active-pane" : "is-target-pane"
              }`}
            >
              <div className="subtitle-pane-head">
                <span>{LANGS[langA].name}</span>
                <div className="subtitle-pane-actions">
                  <button
                    className="mini-icon-action"
                    type="button"
                    title="Nghe phát âm"
                    onClick={() => speakText(subTextA, langA)}
                  >
                    🔊
                  </button>
                  <button
                    className="mini-icon-action"
                    type="button"
                    title="Sao chép"
                    onClick={() => void copyText(subTextA)}
                  >
                    📋
                  </button>
                  <button
                    className="mini-icon-action"
                    type="button"
                    title="Xóa"
                    onClick={() => {
                      setSubTextA("");
                      setSubTextB("");
                      setSubPinyinA("");
                      setSubPinyinB("");
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>
              <textarea
                className="subtitle-textarea"
                placeholder="Gõ trực tiếp ở đây để dịch tức thì xuống bên dưới..."
                spellCheck={false}
                value={subTextA}
                onChange={(e) => {
                  const val = e.target.value;
                  setSubTextA(val);
                  triggerSubtitleTranslate("A", val, langA, langB);
                }}
              />
              {showPinyin && subPinyinA && <p className="utterance-pinyin">{subPinyinA}</p>}
            </div>

            <div
              className={`subtitle-pane ${
                subActiveSide === "B" ? "is-active-pane" : "is-target-pane"
              }`}
            >
              <div className="subtitle-pane-head">
                <span>{LANGS[langB].name}</span>
                <div className="subtitle-pane-actions">
                  <button
                    className="mini-icon-action"
                    type="button"
                    title="Nghe phát âm"
                    onClick={() => speakText(subTextB, langB)}
                  >
                    🔊
                  </button>
                  <button
                    className="mini-icon-action"
                    type="button"
                    title="Sao chép"
                    onClick={() => void copyText(subTextB)}
                  >
                    📋
                  </button>
                </div>
              </div>
              <textarea
                className="subtitle-textarea"
                placeholder="Bản dịch hiển thị ở đây — hoặc gõ vào đây để dịch ngược lên trên..."
                spellCheck={false}
                value={subTextB}
                onChange={(e) => {
                  const val = e.target.value;
                  setSubTextB(val);
                  triggerSubtitleTranslate("B", val, langA, langB);
                }}
              />
              {showPinyin && subPinyinB && <p className="utterance-pinyin">{subPinyinB}</p>}
            </div>
          </main>
        )}

        {/* HOME & SUBTITLE BOTTOM NAVIGATION */}
        {!isStream && (
          <footer className="home-bottom">
            {isHome && (
              <div className="mic-launch-group">
                <button
                  className="mic-launch-ring"
                  type="button"
                  aria-label="Chạm để bắt đầu dịch trực tiếp"
                  onClick={() => enterLiveSession(true)}
                >
                  <span className="mic-launch-core">
                    <svg
                      width="26"
                      height="26"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="22" />
                    </svg>
                  </span>
                </button>
                <div className="mic-caption-row">
                  <span>Chạm để bắt đầu</span>
                  <button
                    className="text-start-link"
                    type="button"
                    onClick={() => enterLiveSession(false)}
                  >
                    hoặc Gõ chữ ⌨️
                  </button>
                </div>
              </div>
            )}

            <nav className="bottom-nav-pill" aria-label="Chế độ hiển thị">
              <button
                className={`nav-tab-btn ${isHome ? "is-active" : ""}`}
                type="button"
                onClick={() => setScreen(utterances.length > 0 ? "stream" : "home")}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="11" height="9" rx="2.5" />
                  <rect x="10" y="12" width="11" height="9" rx="2.5" />
                  <path d="M7 9l1.5-3.5L10 9" />
                  <path d="M14 15h3" />
                  <path d="M15.5 14v4" />
                </svg>
                <span>Dịch</span>
              </button>

              <button
                className={`nav-tab-btn ${isSub ? "is-active" : ""}`}
                type="button"
                onClick={() => {
                  stopMicrophoneInstance();
                  micShouldRunRef.current = false;
                  setMicRunning(false);
                  setScreen("subtitle");
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  <path d="M9 10h.01" />
                  <path d="M15 10h.01" />
                </svg>
                <span>Phụ đề</span>
              </button>
            </nav>
          </footer>
        )}

        {/* ACTIVE SESSION FLOATING DOCK */}
        {isStream && (
          <div className="session-dock-wrap">
            {showKeyboard && (
              <form className="quick-composer" onSubmit={handleQuickSubmit}>
                <input
                  ref={quickInputRef}
                  className="quick-input"
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder={`Gõ ${LANGS[langB].shortName} hoặc ${LANGS[langA].shortName} để dịch tức thì...`}
                  autoComplete="off"
                />
                <button className="quick-send-btn" type="submit">
                  Dịch
                </button>
              </form>
            )}

            <div className="dock-controls-row">
              <div className="control-capsule">
                <button
                  className="dock-mute-btn"
                  type="button"
                  title="Bật / Tắt tự động đọc to bản dịch"
                  aria-label="Bật tắt âm thanh"
                  onClick={() => {
                    const next = !autoSpeak;
                    setAutoSpeak(next);
                    showToast(next ? "Tự động đọc bản dịch: Bật" : "Tự động đọc bản dịch: Tắt");
                  }}
                >
                  {autoSpeak ? (
                    <svg
                      width="21"
                      height="21"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                      <path d="M18.8 5.5a9.5 9.5 0 0 1 0 13" />
                    </svg>
                  ) : (
                    <svg
                      width="21"
                      height="21"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                      <line x1="22" y1="9" x2="16" y2="15" />
                      <line x1="16" y1="9" x2="22" y2="15" />
                    </svg>
                  )}
                </button>

                <button
                  className="dock-pause-btn"
                  type="button"
                  title="Tạm dừng / Tiếp tục nghe"
                  aria-label="Tạm dừng hoặc tiếp tục"
                  onClick={() => {
                    const nextPaused = !isPaused;
                    setIsPaused(nextPaused);
                    isPausedRef.current = nextPaused;
                    if (nextPaused) {
                      stopMicrophoneInstance();
                    } else if (micShouldRunRef.current) {
                      startMicrophone();
                    }
                  }}
                >
                  {isPaused ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="7 5 19 12 7 19 7 5" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="5" width="4" height="14" rx="1.5" />
                      <rect x="14" y="5" width="4" height="14" rx="1.5" />
                    </svg>
                  )}
                </button>

                <button
                  className="dock-stop-btn"
                  type="button"
                  title="Kết thúc phiên và về màn hình chính"
                  aria-label="Dừng phiên dịch"
                  onClick={stopLiveSession}
                >
                  <span className="stop-square" />
                </button>
              </div>

              <button
                className={`assistant-fab ${showKeyboard ? "is-active" : ""}`}
                type="button"
                title="Ẩn / Hiện khung gõ bàn phím nhanh"
                aria-label="Bàn phím nhập nhanh"
                onClick={() => {
                  const next = !showKeyboard;
                  setShowKeyboard(next);
                  if (next) {
                    window.setTimeout(() => quickInputRef.current?.focus(), 40);
                  }
                }}
              >
                <svg width="26" height="26" viewBox="0 0 36 36" fill="none">
                  <path
                    d="M18 5L22.5 9.5L28 8.5L27.5 14.5L31 19L27 23.5L25 28L18 29.5L11 28L9 23.5L5 19L8.5 14.5L8 8.5L13.5 9.5L18 5Z"
                    fill="url(#fabGrad)"
                  />
                  <circle cx="18" cy="18" r="6.5" fill="#FFFFFF" />
                  <line
                    x1="16"
                    y1="16.5"
                    x2="16"
                    y2="19.5"
                    stroke="#EE5A36"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <line
                    x1="20"
                    y1="16.5"
                    x2="20"
                    y2="19.5"
                    stroke="#EE5A36"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient
                      id="fabGrad"
                      x1="18"
                      y1="5"
                      x2="18"
                      y2="30"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#FF8C3B" />
                      <stop offset="1" stopColor="#EB5038" />
                    </linearGradient>
                  </defs>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* MENU BOTTOM SHEET */}
        {menuOpen && (
          <div
            className="overlay-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <div className="bottom-sheet" role="dialog" aria-label="Menu cặp ngôn ngữ và tiện ích">
              <div className="sheet-handle" />
              <div className="sheet-header">
                <h2>Cặp ngôn ngữ &amp; Phiên dịch</h2>
                <button
                  className="mini-icon-action"
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setMenuOpen(false)}
                >
                  ✕
                </button>
              </div>

              <div className="menu-list">
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => handleQuickPair("vi", "zh-Hans")}
                >
                  <span>🇻🇳 Tiếng Việt ⇄ 🇨🇳 Tiếng Trung (Giản thể)</span>
                  <span>VI ⇄ ZH</span>
                </button>
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => handleQuickPair("vi", "en")}
                >
                  <span>🇻🇳 Tiếng Việt ⇄ 🇬🇧 Tiếng Anh</span>
                  <span>VI ⇄ EN</span>
                </button>
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => handleQuickPair("en", "zh-Hans")}
                >
                  <span>🇬🇧 Tiếng Anh ⇄ 🇨🇳 Tiếng Trung (Giản thể)</span>
                  <span>EN ⇄ ZH</span>
                </button>
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void loadSampleConversation(zhScript, "vi", [
                      { text: "Xin chào bạn, khỏe không?", time: "00:00" },
                      { text: "Ờ, ngày mai bạn có bận gì không?", time: "00:04" },
                      { text: "你是哪个人?", time: "00:08" },
                    ]);
                  }}
                >
                  <span>✨ Chèn hội thoại mẫu 2 chiều (Việt ⇄ Trung)</span>
                  <span>Thử ngay</span>
                </button>
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    if (utterances.length === 0) {
                      showToast("Chưa có hội thoại nào để sao chép");
                      return;
                    }
                    const full = utterances
                      .map((u) => `[Người nói ${u.speaker} • ${u.time}]\n${u.original}\n${u.translated}`)
                      .join("\n\n");
                    void copyText(full);
                  }}
                >
                  <span>📋 Sao chép toàn bộ bản ghi hội thoại</span>
                  <span>Copy</span>
                </button>
                <button
                  className="menu-action-item"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setUtterances([]);
                    sessionStartedAtRef.current = 0;
                    showToast("Đã xóa hội thoại");
                  }}
                >
                  <span>🗑️ Xóa sạch hội thoại hiện tại</span>
                  <span>Xóa</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS BOTTOM SHEET */}
        {settingsOpen && (
          <div
            className="overlay-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSettingsOpen(false);
            }}
          >
            <div className="bottom-sheet" role="dialog" aria-label="Cài đặt ứng dụng">
              <div className="sheet-handle" />
              <div className="sheet-header">
                <h2>Cài đặt hiển thị</h2>
                <button
                  className="mini-icon-action"
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setSettingsOpen(false)}
                >
                  ✕
                </button>
              </div>

              <div>
                <div className="setting-row">
                  <div className="setting-label">
                    <strong>Phiên âm Pinyin</strong>
                    <span>Hiển thị cách đọc bên dưới chữ Hán</span>
                  </div>
                  <div className="pill-segment">
                    <button
                      className={showPinyin ? "is-on" : ""}
                      type="button"
                      onClick={() => setShowPinyin(true)}
                    >
                      Bật
                    </button>
                    <button
                      className={!showPinyin ? "is-on" : ""}
                      type="button"
                      onClick={() => setShowPinyin(false)}
                    >
                      Tắt
                    </button>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-label">
                    <strong>Hệ chữ Tiếng Trung</strong>
                    <span>Áp dụng cho dịch và nhận diện</span>
                  </div>
                  <div className="pill-segment">
                    <button
                      className={zhScript === "zh-Hans" ? "is-on" : ""}
                      type="button"
                      onClick={() => handleSetChineseScript("zh-Hans")}
                    >
                      Giản thể
                    </button>
                    <button
                      className={zhScript === "zh-Hant" ? "is-on" : ""}
                      type="button"
                      onClick={() => handleSetChineseScript("zh-Hant")}
                    >
                      Phồn thể
                    </button>
                  </div>
                </div>

                <div className="setting-row">
                  <div className="setting-label">
                    <strong>Cỡ chữ hội thoại</strong>
                    <span>Tăng kích thước chữ để dễ nhìn từ xa</span>
                  </div>
                  <div className="pill-segment">
                    <button
                      className={!largeFont ? "is-on" : ""}
                      type="button"
                      onClick={() => setLargeFont(false)}
                    >
                      Vừa
                    </button>
                    <button
                      className={largeFont ? "is-on" : ""}
                      type="button"
                      onClick={() => setLargeFont(true)}
                    >
                      Lớn
                    </button>
                  </div>
                </div>

                <div className="setting-row setting-row-last">
                  <div className="setting-label">
                    <strong>Giao diện nền</strong>
                    <span>Nền kem dịu mắt hoặc chế độ ban đêm</span>
                  </div>
                  <div className="pill-segment">
                    <button
                      className={theme === "light" ? "is-on" : ""}
                      type="button"
                      onClick={() => setTheme("light")}
                    >
                      Kem sáng
                    </button>
                    <button
                      className={theme === "dark" ? "is-on" : ""}
                      type="button"
                      onClick={() => setTheme("dark")}
                    >
                      Tối
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TOAST FEEDBACK PILL */}
        <div
          className={`toast-pill ${toastVisible ? "is-shown" : ""}`}
          role="status"
          aria-live="polite"
        >
          {toastMsg}
        </div>
      </div>
    </div>
  );
}
