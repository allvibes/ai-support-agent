import { supabaseAdmin } from "@/lib/supabaseAdmin";
import IORedis from "ioredis";
import { Queue } from "bullmq";

const connection = new IORedis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
});

const aiQueue = new Queue("ai-jobs", { connection });

export async function POST(req) {
  try {
    const { message, conversation_id, request_id } = await req.json();

    if (!message || !conversation_id || !request_id) {
      return Response.json({ error: "Missing fields" }, { status: 400 });
    }

    // 🔍 CHECK IF USER MESSAGE ALREADY EXISTS (REAL DEDUPE)
    const { data: existing } = await supabaseAdmin
      .from("messages")
      .select("id")
      .eq("request_id", request_id)
      .maybeSingle();

    if (existing) {
      return Response.json({
        success: true,
        message: "Duplicate ignored",
      });
    }

    // 1. INSERT USER MESSAGE
    const { data: userMsg, error } = await supabaseAdmin
      .from("messages")
      .insert({
        conversation_id,
        sender: "user",
        content: message,
        status: "sent",
        request_id,
      })
      .select()
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    // 2. QUEUE AI JOB
    await aiQueue.add(
      "chat",
      {
        conversation_id,
        message,
        request_id,
        user_message_id: userMsg.id,
      },
      {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: true,
      }
    );

    return Response.json({
      success: true,
      user_message_id: userMsg.id,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}