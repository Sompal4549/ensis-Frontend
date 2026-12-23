"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { chatFont } from "./chatFont";
import type { OpenMode } from "./Chatbot";
import { startAvatar, type RealAvatar } from "./saumyaRealAvatar";
import { launcherLang, type LauncherLang } from "./launcherLang";
import { CHAT_API } from "@/voyage/lib/chatApi";
import "./SaumyaAvatar.css";

// The chat window and everything behind it: only needed once the page is idle, or Shilpa Sharma is clicked
const Chatbot = dynamic(() => import("./Chatbot"), { ssr: false });

/* Shilpa Sharma in the corner: her video (public/videos/homengtalk.mp4 in English, homehintalk.mp4 in Hindi; each made lighter
   as home-<en|hi>-alpha.webm, VP9 with transparency, her white backdrop taken out), saying who she is and asking the
   visitor to talk to her, with her words as subtitles and a "Chat here" button under her. Safari can't show a
   see-through WebM, so there she stands in a small card (home-<en|hi>-card.mp4). The video carries her own voice.
   English the first time; after that the language the visitor last talked in (launcherLang: Hindi or Hinglish → the Hindi
   video, else English).
   She speaks once per page load, whole and with her voice: at once if the browser lets the page play sound, else from
   the visitor's first tap or key anywhere (until then she stands smiling, on her first frame). Not again after: once she
   has spoken (or the chat has been opened) she stands smiling, also on the next pages. */
type Line = { end: number; words: [string, number][] };
type Version = { alpha: string; card: string; posterAlpha: string; posterCard: string; lines: Line[]; idle: string; idleCard: string; soundLabel: string };

/* What she says, each word with the second she starts it, a line at a time (timed from the videos: their words as speech
   recognition heard them), so each word lights up as she says it. */
const LINES_EN: Line[] = [
  { end: 3.84, words: [["Namaskar.", 2.56]] },
  { end: 5.36, words: [["Welcome", 3.84], ["to", 4.24], ["Ensis.", 4.4]] },
  { end: 7.52, words: [["I'm", 5.36], ["Shilpa", 5.68], ["Sharma.", 6.16]] },
  { end: 10.81, words: [["Whether", 7.52], ["you're", 7.92], ["choosing", 8.16], ["equipment", 8.48], ["for", 9.04], ["your", 9.2], ["Panchakarma", 9.36], ["clinic", 10.08]] },
  { end: 15.37, words: [["or", 10.81], ["spa", 11.21], ["or", 12.09], ["planning", 12.57], ["a", 12.97], ["complete", 13.29], ["wellness", 13.69], ["setup,", 14.17]] },
  { end: 17.45, words: [["I", 15.37], ["can", 15.61], ["help.", 15.77]] },
  { end: 18.89, words: [["Let's", 17.45], ["talk.", 17.85]] },
  { end: 22.7, words: [["Please", 18.89], ["click", 19.29], ["the", 19.61], ["chat", 19.85], ["button", 20.17], ["below.", 20.49]] },
];
const LINES_HI: Line[] = [
  { end: 4.0, words: [["नमस्कार,", 2.96]] },
  { end: 6.4, words: [["Ensis", 4.0], ["में", 4.72], ["आपका", 5.04], ["स्वागत", 5.44], ["है।", 5.84]] },
  { end: 8.56, words: [["मैं", 6.4], ["शिल्पा", 6.72], ["शर्मा", 7.2], ["हूं।", 7.6]] },
  { end: 11.52, words: [["अपने", 8.56], ["पंचकर्म", 8.88], ["clinic", 9.52], ["या", 10.08], ["spa", 10.4], ["के", 10.72], ["लिए", 11.04]] },
  { end: 13.76, words: [["सही", 11.52], ["उपकरण", 11.92], ["चुनने", 12.4], ["हो", 12.8], ["या", 13.44]] },
  { end: 16.3, words: [["पूरा", 13.76], ["wellness", 14.08], ["setup", 14.56], ["plan", 14.88], ["करना", 15.2], ["हो,", 15.52]] },
  { end: 18.46, words: [["मैं", 16.3], ["आपकी", 16.62], ["मदद", 16.94], ["कर", 17.26], ["सकती", 17.42], ["हूं।", 17.66]] },
  { end: 19.9, words: [["मुझसे", 18.46], ["बात", 18.86], ["करने", 19.1], ["के", 19.42], ["लिए", 19.58]] },
  { end: 23.4, words: [["नीचे", 19.9], ["दिए", 20.22], ["गए", 20.54], ["chat", 20.78], ["button", 21.18], ["पर", 21.5], ["click", 21.66], ["कीजिए।", 21.98]] },
];
const VERSIONS: Record<LauncherLang, Version> = {
  en: {
    alpha: "/home-en-alpha.webm",
    card: "/home-en-card.mp4",
    posterAlpha: "/home-en-alpha-poster.webp",
    posterCard: "/home-en-poster.webp",
    lines: LINES_EN,
    // After she has spoken: her standing smiling, eyes open, from the start of the video, back and forth (home-en-idle*)
    idle: "/home-en-idle.webm",
    idleCard: "/home-en-idle-card.mp4",
    soundLabel: "🔊 Tap to hear",
  },
  hi: {
    alpha: "/home-hi-alpha.webm",
    card: "/home-hi-card.mp4",
    posterAlpha: "/home-hi-alpha-poster.webp",
    posterCard: "/home-hi-poster.webp",
    lines: LINES_HI,
    idle: "/home-hi-idle.webm",
    idleCard: "/home-hi-idle-card.mp4",
    soundLabel: "🔊 आवाज़ सुनें",
  },
};
// Before she speaks: held still on her first frame, smiling (she starts talking at about 2.5 s, so no loop)
const IDLE_AT = 0.05;

const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

/* She speaks once until the page is reloaded (F5 / the reload button), with her voice, once the browser allows it: on
   another page of the site she doesn't speak again (remembered in sessionStorage, as the menu's links may load each page
   afresh). After that she stays, smiling, in her loop. */
const SPOKEN_KEY = "ensis_swati_intro_spoken";
let spoken = false;
let spokenChecked = false;
/** The page was reloaded, not opened from a link */
const isReload = () => {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === "reload";
};
const hasSpoken = (): boolean => {
  if (spoken) return true;
  if (!spokenChecked) {
    spokenChecked = true;
    try {
      // A reload: she speaks again; another page: she has spoken already
      if (isReload()) sessionStorage.removeItem(SPOKEN_KEY);
      else spoken = sessionStorage.getItem(SPOKEN_KEY) === "1";
    } catch {
      // storage unavailable: the in-memory flag only
    }
  }
  return spoken;
};
const markSpoken = () => {
  spoken = true;
  spokenChecked = true;
  try {
    sessionStorage.setItem(SPOKEN_KEY, "1");
  } catch {
    // storage unavailable
  }
};
// The drawn Shilpa Sharma (Moksha) never takes over now: Disha's video stays, held smiling once she has spoken
const videoOver = false;

/** Music and the like pause while she talks (components/layout/MusicToggle) */
const announceVoice = (speaking: boolean) => window.dispatchEvent(new CustomEvent("moksha:voice", { detail: { speaking } }));

/** Safari (and every iPhone browser) can't show a WebM with transparency */
const seeThroughVideo = () => {
  const ua = navigator.userAgent;
  const apple = /iP(hone|ad|od)/.test(ua) || (/^((?!chrome|chromium|android|edg|crios|fxios).)*safari/i.test(ua) && !/chrome/i.test(ua));
  return !apple && document.createElement("video").canPlayType('video/webm; codecs="vp9"') !== "";
};

function VideoBot({
  hidden,
  leaving,
  onOpen,
  onDismiss,
}: {
  hidden: boolean;
  // Handing over to the drawn Shilpa Sharma: she fades and shrinks a little into her (see .vb-leaving)
  leaving: boolean;
  onOpen: (mode: OpenMode) => void;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const idleRef = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  // She has spoken already on this page visit (another page, not a reload): only her idle loop is asked for
  const [heardBefore, setHeardBefore] = useState(false);
  // Her idle loop is showing (after she has spoken)
  const [looping, setLooping] = useState(false);
  // Safari: in a small card, as there is no see-through video there
  const [card, setCard] = useState(false);
  // English, or Hindi if the visitor last talked in Hindi on this browser (set before the video is asked for)
  const [lang, setLang] = useState<LauncherLang>("en");
  const langRef = useRef<LauncherLang>("en");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // "idle": still, waiting to speak; "speaking"; "done": she has said it, and stands smiling
  const [phase, setPhase] = useState<"idle" | "speaking" | "done">("idle");
  const phaseRef = useRef<"idle" | "speaking" | "done">("idle");
  // Speaking without sound (the browser held it back): a tap anywhere starts her again, heard
  const [silent, setSilent] = useState(false);
  const [time, setTime] = useState(0);
  const voiceOnRef = useRef(false);

  const setPhaseBoth = (next: "idle" | "speaking" | "done") => {
    phaseRef.current = next;
    setPhase(next);
  };
  const voice = (on: boolean) => {
    if (voiceOnRef.current === on) return;
    voiceOnRef.current = on;
    announceVoice(on);
  };

  // Her video: asked for at once, so she speaks as soon as the page is there. If she already spoke on an earlier page,
  // skip straight to smiling.
  useEffect(() => {
    langRef.current = launcherLang();
    setLang(langRef.current);
    if (hasSpoken()) {
      setPhaseBoth("done");
      setHeardBefore(true);
    }
    setCard(!seeThroughVideo());
    setLoad(true);
  }, []);

  /** She stands smiling, silent: her idle loop fades in over the video, which stays on its last picture (never a frozen blink) */
  const rest = () => {
    setPhaseBoth("done");
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.muted = true;
    }
    setLooping(true);
    const idle = idleRef.current;
    if (idle) {
      idle.currentTime = 0;
      void idle.play().catch(() => undefined);
    }
  };

  /** She says it from the start, with her voice; if the browser won't play sound yet, she waits for a tap */
  const speak = () => {
    if (hasSpoken()) {
      setSilent(false);
      rest();
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    setLooping(false);
    idleRef.current?.pause();
    setPhaseBoth("speaking");
    setSilent(false);
    voice(true);
    video.play().then(
      () => {
        markSpoken();
      },
      () => {
        voice(false);
        setPhaseBoth("idle");
        setSilent(true);
        video.muted = true;
        video.pause();
        video.currentTime = IDLE_AT;
      }
    );
  };

  const onReady = () => {
    if (ready) return;
    setReady(true);
    if (hasSpoken()) rest();
    else if (!hidden && document.visibilityState === "visible") speak();
  };

  // Opened in a background tab: she speaks when the tab is shown
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (hasSpoken()) {
        setSilent(false);
        rest();
      } else if (ready && !hidden && phaseRef.current === "idle" && !silent) {
        speak();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, hidden, silent]);

  // She speaks from the visitor's first tap or key anywhere (when the browser held her voice back)
  useEffect(() => {
    if (!silent) return;
    const cleanup = () => GESTURES.forEach((type) => window.removeEventListener(type, tap, { capture: true }));
    const tap = (e: Event) => {
      // Her own buttons and links opening another page/tab do their own thing
      if ((e.target as Element)?.closest?.(".vb-actions, .vb-stage, .sv-close, a[target='_blank']")) return;
      cleanup();
      if (hasSpoken()) {
        setSilent(false);
        rest();
        return;
      }
      speak();
    };
    GESTURES.forEach((type) => window.addEventListener(type, tap, { capture: true }));
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silent]);

  // The chat opened: she stops talking (the chat has her voice now); back from it, she stands smiling
  useEffect(() => {
    if (!ready || !hidden) return;
    markSpoken();
    voice(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSilent(false);
    rest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, ready]);

  useEffect(
    () => () => {
      voice(false);
    },
    []
  );

  /** Her buttons open the chat: she stops talking first (the chat has her voice now) */
  const open = (mode: OpenMode) => {
    markSpoken();
    voice(false);
    setSilent(false);
    rest();
    onOpen(mode);
  };

  const onTime = () => {
    const video = videoRef.current;
    if (video && phaseRef.current === "speaking") setTime(video.currentTime);
  };

  // Said all of it: she stands smiling
  const onEnded = () => {
    voice(false);
    setSilent(false);
    rest();
  };

  const version = VERSIONS[lang];
  const line = phase === "speaking" ? version.lines.find((l) => time < l.end && time >= l.words[0][1] - 0.15) : undefined;

  return (
    // Phones: above the bottom tab bar. Tablets and up: in the corner, left of the social buttons on the right edge.
    <div
      className={`sv-bot vb-bot ${ready ? "vb-ready" : ""} ${looping ? "vb-looping" : ""} ${failed ? "mv-failed" : ""} vb-intro ${leaving ? "vb-leaving" : ""} ${phase === "done" ? "vb-rest" : ""} ${hidden ? "sv-hidden" : ""} ${card ? "vb-card" : ""} ${chatFont.className} right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[45] md:right-2 md:bottom-0`}
      aria-hidden={hidden || undefined}
    >
      <button type="button" className="vb-stage" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0} aria-label="Talk to Shilpa Sharma">
        {/* Shown at once, before the video arrives (see-through, like her video, until the browser is known) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vb-poster" src={card ? version.posterCard : version.posterAlpha} alt="" width={360} height={640} />
        {load && !heardBefore && (
          <video
            ref={videoRef}
            className="vb-video"
            poster={card ? version.posterCard : version.posterAlpha}
            playsInline
            muted
            preload="auto"
            onCanPlay={onReady}
            onTimeUpdate={onTime}
            onEnded={onEnded}
            onError={() => {
              console.warn("[Shilpa Sharma] launcher video unavailable");
              setFailed(true);
            }}
          >
            <source src={card ? version.card : version.alpha} type={card ? "video/mp4" : "video/webm"} />
          </video>
        )}
        {/* Her idle loop, once she has spoken (and on the next pages): silent, eyes open, fading in over her video */}
        {load && (
          <video
            ref={idleRef}
            className="vb-idle"
            playsInline
            muted
            loop
            preload="auto"
            aria-hidden
            tabIndex={-1}
            onCanPlay={heardBefore ? onReady : undefined}
            onError={() => {
              if (heardBefore) setFailed(true);
            }}
          >
            <source src={card ? version.idleCard : version.idle} type={card ? "video/mp4" : "video/webm"} />
          </video>
        )}
      </button>

      {!hidden && (
        <button type="button" onClick={onDismiss} aria-label="Hide Shilpa Sharma (she comes back when the page is reloaded)" title="Hide" className="sv-close">
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 3l6 6M9 3l-6 6" />
          </svg>
        </button>
      )}

      {/* Her voice held back by the browser: a tap anywhere (or here) and she says it all, heard */}
      {silent && phase === "idle" && ready && (
        <button type="button" className="vb-sound" onClick={() => speak()} tabIndex={hidden ? -1 : 0}>
          {version.soundLabel}
        </button>
      )}

      {/* What she is saying */}
      {line && (
        <p className="vb-sub" lang={lang} key={line.end}>
          {line.words.map(([word, at]) => (
            <span key={at} className={time >= at ? "vb-said" : undefined}>
              {word}{" "}
            </span>
          ))}
        </p>
      )}

      <div className="vb-actions">
        <button type="button" className="vb-btn vb-talk" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" />
          </svg>
          Chat here
        </button>
      </div>

      <span className="mv-fallback" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ width: "0.9em", height: "0.9em" }}>
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
        </svg>
      </span>
    </div>
  );
}

// The drawn Shilpa Sharma's namaste plays once per page load
let drawnIntroPlayed = false;
// How long the video and the drawn Shilpa Sharma cross-fade (as .vb-leaving / .mv-arriving in SaumyaAvatar.css)
const HANDOVER_MS = 900;
// Her drawing (its layers): fetched while the video plays, so she is ready the moment it ends
const AVATAR_SVG = "/moksha-chatbot/saumya-real.svg";

/* The drawn Shilpa Sharma (the designer's page, public/moksha-ai-assistant-real.html) after the video: she rises with a
   namaste, blinks, glances around and turns her head a little towards the pointer; a click opens the chat. If she
   can't load, an ॐ badge stands in. */
function SaumyaButton({
  onClick,
  hidden,
  waiting = false,
  arriving = false,
}: {
  onClick: () => void;
  hidden: boolean;
  // While the video plays: drawn and ready, but not shown (so nothing has to load when it ends)
  waiting?: boolean;
  // Taking the video's place: she grows into it (see .mv-arriving) and folds her hands, as the video's Shilpa Sharma did
  arriving?: boolean;
}) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const waitingRef = useRef(waiting);
  // Shown after waiting behind the video: her first appearance is a namaste, not the usual nod
  const cameFromVideoRef = useRef(waiting);
  const figRef = useRef<HTMLSpanElement>(null);
  const avatarRef = useRef<RealAvatar | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rising, setRising] = useState(false);

  // Her drawing, brought to life; freed when she goes
  useEffect(() => {
    let cancelled = false;
    let avatar: RealAvatar | null = null;
    const start = async () => {
      try {
        const res = await fetch(AVATAR_SVG);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const svg = await res.text();
        if (cancelled || !figRef.current || !rootRef.current) return;
        figRef.current.innerHTML = svg;
        const fig = figRef.current.querySelector("svg");
        if (!fig) throw new Error("not an SVG");
        avatar = startAvatar(rootRef.current, fig);
        avatarRef.current = avatar;
        setReady(true);
        // She rises with a namaste, once per page load (behind the video she waits: her namaste comes when she appears)
        if (!drawnIntroPlayed && !waitingRef.current) {
          drawnIntroPlayed = true;
          setRising(true);
          void avatar.namaste();
        }
      } catch (error) {
        console.warn("[Shilpa Sharma] avatar unavailable:", error);
        if (!cancelled) setFailed(true);
      }
    };
    // Behind the video: fetched a little later, once the page has settled
    const timer = setTimeout(() => void start(), waitingRef.current ? 2500 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      avatar?.destroy();
      avatarRef.current = null;
    };
  }, []);

  // While the chat is open (or the video still plays) she is hidden and still; back again with a nod — or, the first
  // time after the video, with a namaste
  useEffect(() => {
    waitingRef.current = waiting;
    const avatar = avatarRef.current;
    if (!avatar) return;
    const off = hidden || waiting;
    avatar.setPaused(off);
    if (off) return;
    if (cameFromVideoRef.current) {
      cameFromVideoRef.current = false;
      drawnIntroPlayed = true;
      void avatar.namaste();
    } else avatar.nod();
  }, [hidden, waiting, ready]);

  return (
    // Phones: above the bottom tab bar. Tablets and up: in the corner, left of the social buttons on the right edge.
    <button
      ref={rootRef}
      type="button"
      onClick={() => {
        avatarRef.current?.nod();
        onClick();
      }}
      tabIndex={hidden || waiting ? -1 : 0}
      aria-hidden={hidden || waiting || undefined}
      className={`sv-bot mv-bot ${ready ? "mv-ready" : ""} ${failed ? "mv-failed" : ""} ${rising ? "mv-intro" : ""} ${arriving ? "mv-arriving" : ""} ${hidden || waiting ? "sv-hidden" : ""} ${chatFont.className} right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[45] md:right-2 md:bottom-0`}
      aria-label="Open chat with Shilpa Sharma"
    >
      <span className="mv-stage" aria-hidden>
        <span ref={figRef} className="mv-tilt" />
      </span>
      <span className="mv-fallback" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ width: "0.9em", height: "0.9em" }}>
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
        </svg>
      </span>
    </button>
  );
}

/* Shilpa Sharma (bottom right) opens the chat. She is sent with the page, so she doesn't wait for the chat's code; that
   loads afterwards, when the page is idle, without the visitor noticing. She stays on the page (hidden) while the chat
   is open, so her video isn't loaded again each time. Her ✕ takes her (and the chat) off the page until it is
   reloaded. Opening and closing the chat is announced ("moksha:chat"), so the background music pauses for it. */
export const CHAT_EVENT = "moksha:chat";

export function ChatbotLauncher() {
  const [isOpen, setIsOpen] = useState(false);
  // ✕ pressed: gone for this visit only (back when the page is reloaded)
  const [dismissed, setDismissed] = useState(false);
  const [loadChat, setLoadChat] = useState(false);
  // Clicked before the chat's code had arrived: how to open it once it has
  const [clickedEarly, setClickedEarly] = useState<OpenMode | false>(false);
  // From the admin's Chatbot Manager: no chat at all when it is switched off (its launcher text isn't shown any more)
  const [settings, setSettings] = useState({ enabled: true, label: "" });
  /* Admin → Chatbot Settings → Show on Website: asked before anything is shown, so a hidden chatbot never appears for a
     moment (the chat's own code, which also reads it, loads only seconds later). Shown if the server can't be asked.
     Asked fresh (never the browser's stored copy), and again whenever the visitor comes back to the tab: this launcher
     stays on screen across the site's pages, so a chatbot switched back on shows without a reload. */
  const [shown, setShown] = useState<boolean | null>(null);
  useEffect(() => {
    let controller: AbortController | null = null;
    const check = () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      fetch(`${CHAT_API}/chat/config`, { signal: current.signal, cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => setShown((before) => (body?.data ? body.data.enabled !== false : (before ?? true))))
        .catch(() => {
          if (!current.signal.aborted) setShown((before) => before ?? true);
        });
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      controller?.abort();
    };
  }, []);
  const openChat = useRef<((mode?: OpenMode) => void) | null>(null);
  /* "video": her video (the drawn Shilpa Sharma waits behind it, already drawn); "handover": the video fades into her (both
     on screen for a moment, so it reads as one Shilpa Sharma); "drawn": only her. Said on an earlier page: "drawn" at once. */
  const [stage, setStage] = useState<"video" | "handover" | "drawn">(() => (videoOver ? "drawn" : "video"));
  const handOver = () => {
    setStage((now) => (now === "video" ? "handover" : now));
    window.setTimeout(() => setStage("drawn"), HANDOVER_MS);
  };

  useEffect(() => {
    const load = () => setLoadChat(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(load, 3000);
    return () => clearTimeout(timer);
  }, []);

  const onOpen = (mode: OpenMode) => {
    if (openChat.current) openChat.current(mode);
    else {
      setLoadChat(true);
      setClickedEarly(mode);
    }
  };

  const setOpen = (open: boolean) => {
    setIsOpen(open);
    if (open) setClickedEarly(false);
    window.dispatchEvent(new CustomEvent(CHAT_EVENT, { detail: { open } }));
  };

  if (!shown || !settings.enabled || dismissed) return null;

  return (
    <>
      {stage !== "drawn" && (
        <VideoBot hidden={isOpen} leaving={stage === "handover"} onOpen={onOpen} onDismiss={() => setDismissed(true)} onDone={handOver} />
      )}
      <SaumyaButton onClick={() => onOpen("auto")} hidden={isOpen} waiting={stage === "video"} arriving={stage === "handover"} />
      {stage !== "video" && (
        <>
          {/* "Chat here" stays under her, as under the video */}
          {!isOpen && (
            <div className="mv-actions right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[46] md:right-2 md:bottom-0">
              <button type="button" className={`vb-btn vb-talk ${chatFont.className}`} onClick={() => onOpen("auto")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" />
                </svg>
                Chat here
              </button>
            </div>
          )}
          {!isOpen && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Hide Shilpa Sharma (she comes back when the page is reloaded)"
              title="Hide"
              className="sv-close right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[46] md:right-2 md:bottom-0"
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 3l6 6M9 3l-6 6" />
              </svg>
            </button>
          )}
        </>
      )}
      {loadChat && <Chatbot isOpen={isOpen} setIsOpen={setOpen} openRef={openChat} openAtOnce={clickedEarly} onConfig={setSettings} />}
    </>
  );
}
