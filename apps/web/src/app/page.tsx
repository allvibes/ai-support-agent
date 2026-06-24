"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthProvider";

export default function Home() {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (session) {
        router.replace("/conversations");
      } else {
        router.replace("/login");
      }
    }
  }, [session, loading, router]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-3">
        <div className="w-5 h-5 border-2 border-zinc-800 border-t-green-500 rounded-full animate-spin" />
        <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
          Establishing Secure Link...
        </span>
      </div>
    </div>
  );
}