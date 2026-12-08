/**
 * Ensis bridge: the chatbot (copied from Moksha Voyage) calls `${CHAT_API}/chat/...`. In Moksha Voyage
 * NEXT_PUBLIC_API_URL ended in /api; in Ensis it is the backend's address (https://api.ensis.in), and the API is
 * served on /api and /api/v1 — so /api/v1 is added when the address does not already end in /api or /api/v1.
 */
const raw = (process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const CHAT_API = /\/api(\/v1)?$/.test(raw) ? raw : `${raw}/api/v1`;
