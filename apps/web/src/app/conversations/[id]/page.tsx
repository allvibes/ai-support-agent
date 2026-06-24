"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

type Message = {
  id: string;
  conversation_id: string;
  sender: "user" | "ai";
  content: string;
  status: "sent" | "generating" | "done" | "failed";
  request_id?: string;
  created_at?: string;
};

export default function ConversationPage() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : "";

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [fetching, setFetching] = useState(true);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Auto-scroll when new messages stream in
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  // =========================
  // INITIAL INITIALIZATION
  // =========================
  useEffect(() => {
    if (!id) return;

    async function loadMessages() {
      setFetching(true);
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });

      setFetching(false);
      if (error) {
        console.error("Failed parsing message arrays:", error);
        return;
      }
      setMessages((data as Message[]) || []);
    }

    loadMessages();
  }, [id]);

  // =========================
  // BROKER DATA PACKET STREAM
  // =========================
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`chat-room-${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          if (!newMsg || !newMsg.id) return;

          setMessages((prev) => {
            const copy = [...prev];
            
            // FIX: Enforce that sender types match when deduplicating by request_id
            const targetIndex = copy.findIndex((m) => {
              if (m.id === newMsg.id) return true;
              if (
                newMsg.request_id && 
                m.request_id === newMsg.request_id && 
                m.sender === newMsg.sender
              ) {
                return true;
              }
              return false;
            });

            if (targetIndex !== -1) {
              copy[targetIndex] = newMsg;
              return copy;
            } else {
              return [...copy, newMsg];
            }
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  // =========================
  // MESSAGE PIPELINE EXECUTION
  // =========================
  const sendMessage = async () => {
    if (!input.trim() || sending) return;

    const messageContent = input.trim();
    setInput("");
    setSending(true);

    const clientTxToken = crypto.randomUUID();

    // Render local message packet immediately
    const optimisticMessage: Message = {
      id: clientTxToken,
      request_id: clientTxToken,
      conversation_id: id,
      sender: "user",
      content: messageContent,
      status: "sent",
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageContent,
          conversation_id: id,
          request_id: clientTxToken,
        }),
      });

      if (!response.ok) {
        throw new Error("Terminal link returned warning status code.");
      }
    } catch (err) {
      console.error("Data pipeline transmission drop:", err);
      // Mark local message failed if call drops completely
      setMessages((prev) =>
        prev.map((m) =>
          m.id === clientTxToken ? { ...m, status: "failed", content: "⚠️ Message delivery failed." } : m
        )
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col bg-black">
      {/* HEADER METRICS */}
      <div className="border-b border-white/5 bg-zinc-950/60 backdrop-blur-md z-10">
        <div className="max-w-4xl mx-auto w-full px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/conversations" className="text-xs font-mono text-zinc-500 hover:text-green-400 transition">
              ← Back to Main Logs
            </Link>
            <span className="text-zinc-700 font-mono text-xs">/</span>
            <div className="text-xs font-mono text-zinc-400 truncate max-w-[200px]">
              Channel: {id.substring(0, 12)}...
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Linked</span>
          </div>
        </div>
      </div>

      {/* CORE TERMINAL WINDOW */}
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col justify-between overflow-hidden h-[calc(100vh-7rem)]">
        
        {/* SCROLLABLE INTERFACE BUFFER */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 border border-white/5 rounded-2xl bg-zinc-950/20 p-4">
          {fetching ? (
            <div className="h-full flex flex-col items-center justify-center gap-2">
              <div className="w-4 h-4 border border-zinc-800 border-t-green-500 rounded-full animate-spin" />
              <span className="text-[10px] font-mono text-zinc-600 uppercase">Synchronizing Cache...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto p-4 fade-in">
              <div className="w-8 h-8 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400 font-bold mb-3 text-sm">
                O
              </div>
              <h3 className="text-sm font-medium text-white mb-1">Interface Node Initiated</h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                System channels are synchronized. Send a data string down below to execute processing commands.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex w-full ${msg.sender === "user" ? "justify-end" : "justify-start"} fade-in`}
              >
                <div
                  className={`relative px-4 py-3 rounded-xl max-w-[85%] text-xs leading-relaxed transition-all border ${
                    msg.sender === "user"
                      ? "bg-green-500 border-green-400 text-black font-medium rounded-tr-none"
                      : "bg-zinc-900 border-white/5 text-zinc-100 rounded-tl-none"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.sender === "ai" && (
                    <div className="mt-1.5 flex items-center justify-end text-[9px] font-mono opacity-50 tracking-wide">
                      {msg.status === "generating" && (
                        <span className="text-green-400 animate-pulse flex items-center gap-1">
                          Processing...
                        </span>
                      )}
                      {msg.status === "failed" && <span className="text-red-400">Execution Blocked</span>}
                      {msg.status === "done" && <span className="text-zinc-500">Sync Complete</span>}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* LOGISTICS COMMAND INPUT BAR */}
        <div className="bg-zinc-950 border border-white/5 p-2 rounded-2xl">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Inject core command instructions..."
              disabled={sending}
              className="flex-1 bg-transparent text-xs px-4 py-3 text-white outline-none font-mono placeholder:text-zinc-600 disabled:opacity-50"
            />

            <button
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="px-4 py-2 text-xs rounded-xl bg-green-500 text-black font-medium hover:bg-green-400 disabled:opacity-30 transition cursor-pointer flex items-center justify-center min-w-[70px]"
            >
              {sending ? (
                <div className="w-3.5 h-3.5 border border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                "Transmit"
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}