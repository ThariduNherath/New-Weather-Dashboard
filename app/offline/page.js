export const metadata = { title: "Offline · Weather Pro" };

export default function Offline() {
  return (
    <main className="min-h-screen grid place-items-center p-6 text-center text-slate-100" style={{ background: "#050914" }}>
      <div>
        <h1 className="text-2xl font-semibold mb-2">You're offline</h1>
        <p className="opacity-60 mb-5">Weather Pro needs a connection the first time. Reconnect and try again.</p>
        <a href="/" className="inline-block rounded-full border border-white/20 px-5 py-2.5 text-sm">Retry</a>
      </div>
    </main>
  );
}