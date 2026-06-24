require("dotenv").config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  throw new Error("Missing Supabase env vars");
}

// =========================
// SAFE FETCH (handles ECONNRESET + retries)
// =========================
async function safeFetch(url, options = {}, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const text = await res.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }

      if (!res.ok) {
        throw new Error(typeof data === "string" ? data : JSON.stringify(data));
      }

      return data;
    } catch (err) {
      console.warn(`Supabase fetch retry ${i + 1}:`, err.message);

      if (i === retries - 1) {
        throw err;
      }
    }
  }
}

// =========================
// INSERT MESSAGE
// =========================
async function insertMessage(payload) {
  return safeFetch(`${SUPABASE_URL}/rest/v1/messages`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });
}

// =========================
// GET MESSAGES (HISTORY)
// =========================
async function getMessages(conversation_id) {
  return safeFetch(
    `${SUPABASE_URL}/rest/v1/messages?conversation_id=eq.${conversation_id}&order=created_at.asc`,
    {
      method: "GET",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
    }
  );
}

// =========================
// EXPORTS
// =========================
module.exports = {
  insertMessage,
  getMessages,
};