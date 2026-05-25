import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

function seededRng(seed) {
  let s = Math.abs(seed % 2147483647) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashId(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) & 0x7fffffff;
  }
  return h || 1;
}

const PALETTE = [
  "#f8f4ff", "#ffe8f2", "#e6f4ff", "#fff4e6",
  "#e6fff4", "#f4ffe6", "#fff0e6", "#e6eeff",
  "#ffeef8", "#eef8ff"
];

function MessageCloud({ messages }) {
  const [hovered, setHovered] = useState(null);

  const styled = messages.map((msg) => {
    const rng = seededRng(hashId(msg.id));
    const fontSize = 12 + Math.floor(rng() * 17);
    const opacity = 0.45 + rng() * 0.55;
    const rotate = (rng() - 0.5) * 12;
    const color = PALETTE[Math.floor(rng() * PALETTE.length)];
    const weight = rng() > 0.65 ? 500 : 300;
    const mt = Math.floor(rng() * 10);
    const ml = Math.floor(rng() * 8);
    return { ...msg, fontSize, opacity, rotate, color, weight, mt, ml };
  });

  return (
    <div style={{
      display: "flex",
      flexWrap: "wrap",
      gap: "14px 22px",
      padding: "3rem 2.5rem 2rem",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "320px"
    }}>
      {styled.map(msg => (
        <span
          key={msg.id}
          style={{
            display: "inline-block",
            fontSize: `${msg.fontSize}px`,
            color: msg.color,
            opacity: hovered === msg.id ? 1 : msg.opacity,
            transform: `rotate(${msg.rotate}deg) scale(${hovered === msg.id ? 1.06 : 1})`,
            fontWeight: msg.weight,
            lineHeight: 1.35,
            maxWidth: "320px",
            wordBreak: "break-word",
            cursor: "default",
            transition: "opacity 0.4s ease, transform 0.3s ease",
            marginTop: `${msg.mt}px`,
            marginLeft: `${msg.ml}px`,
            letterSpacing: msg.fontSize > 20 ? "0.02em" : "0.01em",
            fontFamily: "'Georgia', 'Times New Roman', serif",
            textShadow: hovered === msg.id ? `0 0 20px ${msg.color}55` : "none",
          }}
          onMouseEnter={() => setHovered(msg.id)}
          onMouseLeave={() => setHovered(null)}
        >
          {msg.text}
        </span>
      ))}
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);

  const loadMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("id, text")
      .order("created_at", { ascending: true });

    if (!error && data) setMessages(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMessages();

    const channel = supabase
      .channel("messages_realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          setMessages(prev => [...prev, { id: payload.new.id, text: payload.new.text }]);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [loadMessages]);

  const handleSubmit = async () => {
    const text = input.trim();
    if (!text || sending) return;
    if (text.length > 400) {
      setStatus({ type: "error", msg: "Máximo de 400 caracteres." });
      return;
    }
    setSending(true);
    setStatus(null);

    const { error } = await supabase.from("messages").insert({ text });

    if (error) {
      setStatus({ type: "error", msg: "Erro ao enviar. Tente de novo." });
    } else {
      setInput("");
      setStatus({ type: "ok" });
      setTimeout(() => setStatus(null), 3000);
    }
    setSending(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080810",
      display: "flex",
      flexDirection: "column",
      color: "white",
      boxSizing: "border-box"
    }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080810; }
        ::placeholder { color: rgba(255,255,255,0.2) !important; }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }
        .dot-pulse { animation: pulse 1.8s ease infinite; }
      `}</style>

      <header style={{
        padding: "2.5rem 2rem 1.5rem",
        textAlign: "center",
        borderBottom: "1px solid rgba(255,255,255,0.05)"
      }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", marginBottom: "0.6rem" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(180,160,255,0.6)", display: "inline-block" }} className="dot-pulse" />
          <h1 style={{ fontSize: "0.85rem", fontWeight: 300, letterSpacing: "0.35em", color: "rgba(255,255,255,0.35)", fontFamily: "'Georgia', serif", textTransform: "uppercase" }}>
            nuvem anônima
          </h1>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(180,160,255,0.6)", display: "inline-block" }} className="dot-pulse" />
        </div>
        <p style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.18)", letterSpacing: "0.08em", fontFamily: "'Georgia', serif" }}>
          escreva o que quiser · ninguém sabe quem você é
          {messages.length > 0 && ` · ${messages.length} ${messages.length === 1 ? "voz" : "vozes"} na nuvem`}
        </p>
      </header>

      <main style={{ flex: 1, overflowY: "auto" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "300px" }}>
            <p style={{ color: "rgba(255,255,255,0.15)", fontSize: "0.85rem", fontStyle: "italic", letterSpacing: "0.15em", fontFamily: "'Georgia', serif" }}>
              carregando a nuvem...
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "300px" }}>
            <p style={{ color: "rgba(255,255,255,0.12)", fontSize: "1rem", textAlign: "center", lineHeight: 1.8, fontFamily: "'Georgia', serif", fontStyle: "italic", maxWidth: "280px" }}>
              a nuvem está vazia.<br />seja o primeiro a soltar algo aqui.
            </p>
          </div>
        ) : (
          <MessageCloud messages={messages} />
        )}
      </main>

      <div style={{ height: "1px", background: "linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent)" }} />

      <footer style={{ padding: "1.5rem 2rem 2rem", maxWidth: "580px", margin: "0 auto", width: "100%" }}>
        <div style={{ position: "relative" }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="o que você quer soltar no mundo?"
            maxLength={400}
            rows={3}
            style={{
              width: "100%",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.09)",
              borderRadius: "10px",
              color: "rgba(255,255,255,0.8)",
              fontSize: "0.9rem",
              padding: "0.9rem 1rem 2rem",
              resize: "none",
              fontFamily: "'Georgia', 'Times New Roman', serif",
              lineHeight: 1.65,
              transition: "border-color 0.25s, background 0.25s",
              display: "block"
            }}
            onFocus={e => { e.target.style.borderColor = "rgba(180,160,255,0.25)"; e.target.style.background = "rgba(255,255,255,0.05)"; }}
            onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.09)"; e.target.style.background = "rgba(255,255,255,0.03)"; }}
          />
          <span style={{ position: "absolute", bottom: "10px", right: "12px", fontSize: "11px", color: input.length > 350 ? "rgba(255,160,100,0.6)" : "rgba(255,255,255,0.15)", fontFamily: "'Georgia', serif", pointerEvents: "none" }}>
            {input.length}/400
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.75rem", gap: "1rem" }}>
          <span style={{
            fontSize: "0.72rem",
            letterSpacing: "0.06em",
            fontFamily: "'Georgia', serif",
            color: status?.type === "error" ? "rgba(255,130,100,0.8)" : status?.type === "ok" ? "rgba(120,255,180,0.7)" : "rgba(255,255,255,0.14)",
            flex: 1
          }}>
            {status?.type === "error" ? `⚠ ${status.msg}` : status?.type === "ok" ? "✦ sua voz entrou na nuvem" : "anônimo · sem login · sem rastreamento"}
          </span>

          <button
            onClick={handleSubmit}
            disabled={sending || !input.trim()}
            style={{
              background: status?.type === "ok" ? "rgba(100,255,160,0.07)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${status?.type === "ok" ? "rgba(100,255,160,0.2)" : "rgba(255,255,255,0.12)"}`,
              color: status?.type === "ok" ? "rgba(120,255,180,0.85)" : "rgba(255,255,255,0.65)",
              padding: "0.5rem 1.4rem",
              borderRadius: "7px",
              cursor: sending || !input.trim() ? "not-allowed" : "pointer",
              fontSize: "0.8rem",
              letterSpacing: "0.08em",
              transition: "all 0.25s",
              fontFamily: "'Georgia', serif",
              opacity: !input.trim() ? 0.35 : 1,
              whiteSpace: "nowrap",
              flexShrink: 0
            }}
          >
            {sending ? "soltando..." : "soltar na nuvem →"}
          </button>
        </div>
      </footer>
    </div>
  );
}
