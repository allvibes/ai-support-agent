"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getConversations } from "@/lib/conversations";
import { useAuth } from "@/context/AuthProvider";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const { session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const data = await getConversations();
        setConversations(data || []);
      } catch (err) {
        console.error("Failed to query records:", err);
      } finally {
        setLoadingChats(false);
      }
    }
    load();
  }, []);

  const startNewChat = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    
    try {
      const newId = crypto.randomUUID();
      // Inject standard template placeholder inside data records
      const { error } = await supabase
        .from("conversations")
        .insert({
          id: newId,
          user_id: session?.user?.id,
          title: "New AI Inquest",
        });

      if (error) throw error;
      router.push(`/conversations/${newId}`);
    } catch (err: any) {
      alert("Error generating dialogue space: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] text-zinc-200 flex flex-col">
      {/* LOCAL BAR CONSOLE */}
      <div className="border-b border-white/5 bg-zinc-950/40 backdrop-blur-sm sticky top-14 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-base font-semibold text-white tracking-tight">Operator Dashboard</h1>
            <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
              Identity ID: <span className="text-zinc-500 font-normal">{session?.user?.email || "Resolving Auth Token..."}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {conversations.length > 0 && (
              <button
                onClick={startNewChat}
                disabled={actionLoading}
                className="px-3.5 py-1.5 rounded-xl bg-green-500 text-black text-xs font-medium hover:bg-green-400 disabled:opacity-40 transition cursor-pointer"
              >
                {actionLoading ? "Initializing..." : "New Transmission"}
              </button>
            )}
            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-xl border border-white/5 text-zinc-400 hover:text-white hover:bg-red-950/20 hover:border-red-900/30 text-xs font-mono transition cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>

      {/* CORE FRAMEWORK INTERFACE */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col justify-start">
        {loadingChats ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2">
            <div className="w-4 h-4 border border-zinc-700 border-t-green-500 rounded-full animate-spin" />
            <p className="text-xs font-mono text-zinc-500 uppercase tracking-wider">Accessing Logs...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-20 fade-in border border-dashed border-white/5 rounded-2xl p-8 bg-zinc-950/20">
            <div className="text-3xl mb-3">⚡</div>
            <h2 className="text-base font-medium text-white mb-1">Dialogues Offline</h2>
            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              No active operations linked to your identity. Initialize a live interaction stream to sync.
            </p>
            <button
              onClick={startNewChat}
              disabled={actionLoading}
              className="px-5 py-2.5 rounded-xl bg-green-500 text-black font-medium text-xs hover:bg-green-400 disabled:opacity-40 transition cursor-pointer"
            >
              {actionLoading ? "Allocating Arrays..." : "Initialize First Chat"}
            </button>
          </div>
        ) : (
          <div className="fade-in">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-4">Active Dialogue Interfaces</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {conversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/conversations/${conv.id}`}
                  className="block p-5 rounded-xl glass-card relative overflow-hidden group"
                >
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 text-green-400 text-xs transition-all duration-200">
                    →
                  </div>
                  <div className="text-sm font-medium text-zinc-200 group-hover:text-white transition">
                    {conv.title || "Standard Log Channel"}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 mt-2 flex items-center gap-3">
                    <span>ID: {conv.id.substring(0, 8)}...</span>
                    {conv.created_at && (
                      <span>• {new Date(conv.created_at).toLocaleDateString()}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}