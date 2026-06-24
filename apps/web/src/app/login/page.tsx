"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  async function handleAuthAction(action: "signin" | "signup") {
    if (!email || !password) {
      setMsg({ text: "Please supply credentials.", isError: true });
      return;
    }

    setLoading(true);
    setMsg(null);

    const { data, error } =
      action === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setMsg({ text: error.message, isError: true });
      return;
    }

    if (action === "signup") {
      setMsg({ text: "Registration complete. Please confirm your email inbox.", isError: false });
    } else if (data?.session) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
      <div className="w-full max-w-[380px] glass-panel p-8 rounded-2xl fade-in shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-green-500/40 to-transparent" />
        
        <div className="mb-6">
          <h1 className="text-xl font-bold text-white tracking-tight">Onero Intelligence</h1>
          <p className="text-xs text-zinc-400 mt-1">Authenticate access to system terminal.</p>
        </div>

        {msg && (
          <div className={`p-3 rounded-lg text-xs font-mono mb-4 border ${
            msg.isError ? "bg-red-950/20 border-red-900/40 text-red-400" : "bg-green-950/20 border-green-900/40 text-green-400"
          }`}>
            {msg.text}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <input
              type="email"
              className="w-full text-sm p-3 rounded-xl bg-zinc-950 border border-white/5 focus:border-green-500/50 focus:outline-none transition font-mono placeholder:text-zinc-600"
              placeholder="System Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <input
              type="password"
              className="w-full text-sm p-3 rounded-xl bg-zinc-950 border border-white/5 focus:border-green-500/50 focus:outline-none transition font-mono placeholder:text-zinc-600"
              placeholder="Security Key"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            onClick={() => handleAuthAction("signin")}
            disabled={loading}
            className="w-full mt-2 bg-green-500 text-black py-2.5 rounded-xl font-medium text-sm hover:bg-green-400 active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? "Authorizing..." : "Access Terminal"}
          </button>

          <div className="relative my-4 flex items-center justify-center">
            <span className="absolute inset-x-0 h-[1px] bg-white/5" />
            <span className="relative bg-[#0a0a0c] px-3 text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Or Register</span>
          </div>

          <button
            onClick={() => handleAuthAction("signup")}
            disabled={loading}
            className="w-full border border-white/5 text-zinc-300 hover:text-white hover:bg-white/5 py-2.5 rounded-xl text-xs font-mono transition cursor-pointer"
          >
            Create System Operator Profile
          </button>
        </div>
      </div>
    </div>
  );
}