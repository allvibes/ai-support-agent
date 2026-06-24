require("dotenv").config();

const { Worker } = require("bullmq");
const IORedis = require("ioredis");
const { createClient } = require("@supabase/supabase-js");
const OpenAI = require("openai");
const ws = require("ws");

// =========================
// SUPABASE
// =========================
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    realtime: {
      transport: ws,
    },
    auth: {
      persistSession: false,
    },
  }
);

// =========================
// OPENAI
// =========================
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// =========================
// REDIS
// =========================
const connection = new IORedis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
});

console.log("🧠 Phase 7C Worker Stable Mode");

// =========================
// HISTORY
// =========================
async function getHistory(conversation_id) {
  const { data } = await supabase
    .from("messages")
    .select("sender, content")
    .eq("conversation_id", conversation_id)
    .order("created_at", { ascending: true });

  return data || [];
}

// =========================
// ERROR FORMATTER
// =========================
function friendlyError(err) {
  const msg = err?.message || "";

  if (msg.includes("quota") || msg.includes("billing")) {
    return "⚠️ AI quota exceeded.";
  }

  return "⚠️ AI temporarily unavailable.";
}

// =========================
// WORKER
// =========================
const worker = new Worker(
  "ai-jobs",
  async (job) => {
    const { message, conversation_id, request_id } = job.data;

    console.log("📨 Processing:", message);

    let aiId;

    try {
      // =========================
      // CREATE AI PLACEHOLDER
      // =========================
      const { data: aiMsg, error } = await supabase
        .from("messages")
        .insert({
          conversation_id,
          sender: "ai",
          content: "",
          status: "generating",
          request_id,
        })
        .select()
        .single();

      if (error) throw error;

      aiId = aiMsg.id;

      const history = await getHistory(conversation_id);

      const messages = [
        {
          role: "system",
          content: "You are a helpful assistant.",
        },
        ...history.map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.content,
        })),
        {
          role: "user",
          content: message,
        },
      ];

      const stream = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        stream: true,
      });

      let full = "";
      let lastUpdate = 0;

      for await (const chunk of stream) {
        const token = chunk.choices?.[0]?.delta?.content || "";
        full += token;

        const now = Date.now();

        // 🔥 throttle DB writes
        if (now - lastUpdate > 200) {
          lastUpdate = now;

          await supabase
            .from("messages")
            .update({
              content: full,
              status: "generating",
            })
            .eq("id", aiId);
        }
      }

      // FINAL STATE
      await supabase
        .from("messages")
        .update({
          content: full,
          status: "done",
        })
        .eq("id", aiId);

      return full;
    } catch (err) {
      const msg = friendlyError(err);

      if (aiId) {
        await supabase
          .from("messages")
          .update({
            content: msg,
            status: "failed",
          })
          .eq("id", aiId);
      }

      console.error("WORKER ERROR:", err);
      return msg;
    }
  },
  { connection }
);

// =========================
// EVENTS
// =========================
worker.on("completed", (job) => {
  console.log("✅ Done:", job.id);
});

worker.on("failed", (job, err) => {
  console.error("❌ Failed:", err.message);
});