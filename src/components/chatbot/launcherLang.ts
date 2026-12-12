/* Which language Shilpa Sharma's corner video comes in: English the first time, then the language the visitor last talked or
   wrote in on this browser ("hi" for Hindi or Hinglish, else English). It is remembered from their own words only
   (Chatbot.tsx switchLang), never from the chat merely opening. It belongs to their chat: with no chat on this browser
   any more (cleared), she starts in English again. */
export type LauncherLang = "en" | "hi";

const KEY = "ensis_chat_video_lang_v2";
// (the chat this browser has: Chatbot.tsx's SESSION_KEY)
const SESSION_KEY = "mv_chat_session";

export const launcherLang = (): LauncherLang => {
  try {
    if (localStorage.getItem(KEY) !== "hi") return "en";
    // Hindi only while their chat is still there
    if (!localStorage.getItem(SESSION_KEY)) {
      localStorage.removeItem(KEY);
      return "en";
    }
    return "hi";
  } catch {
    return "en";
  }
};

/** The language the visitor's own words were in */
export const rememberLauncherLang = (lang: LauncherLang) => {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // (storage blocked: English next time)
  }
};
