import "./globals.css";
import { AuthProvider } from "@/context/AuthProvider"; // Adjust this path if necessary

export const metadata = {
  title: "Onero AI",
  description: "Your intelligent support assistant",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-black text-slate-100 antialiased selection:bg-green-500/30 selection:text-green-300">
        <AuthProvider>
          {/* GLOBAL HEADER */}
          <header className="fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-6 border-b border-white/5 bg-black/40 backdrop-blur-md z-50">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="font-semibold tracking-wider text-sm text-white uppercase">Onero AI</span>
            </div>
            <div className="text-[11px] font-mono tracking-widest text-zinc-500 uppercase">
              Core Engine v2.0
            </div>
          </header>

          {/* APPLICATION CONTAINER */}
          <main className="pt-14 min-h-screen flex flex-col">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}