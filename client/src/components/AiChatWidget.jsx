import React, { useState, useRef, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import FormattedText from './FormattedText';

export default function AiChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  const defaultPrompts =
    user?.role === 'admin'
      ? ['Give me a daily summary', 'Which providers need verification?', 'What should I prioritize next?']
      : user?.role === 'provider'
        ? ['Check my provider stats', 'How do I get verified?', 'How does pricing work?']
        : ['What services are available?', 'How does pricing work?', 'How do I book a service?'];

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I'm the **Fixora AI Assistant**. Ask me **anything** in **English, Urdu (اردو), Roman Urdu, Arabic (العربية)**, or any other language!",
      suggestions: defaultPrompts,
    },
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async (override) => {
    const text = (override ?? input).trim();
    if (!text || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setLoading(true);
    try {
      const data = await api.post('/assistant', { message: text });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply, suggestions: data.suggestions || [] },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Sorry, could not reach the assistant: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const lastSuggestions = [...messages].reverse().find((m) => m.role === 'assistant')?.suggestions || defaultPrompts;

  return (
    <div className="ai-fab-wrap">
      {open && (
        <div className="ai-widget-panel">
          <div className="chat-header">
            <div>
              <strong>🤖 Fixora AI Helper</strong>
              <div style={{ fontSize: 11.5, opacity: 0.85 }}>
                {user?.role ? `${user.role.toUpperCase()} Assistant` : 'Smart Service Guide'}
              </div>
            </div>
            <button
              className="hist-btn"
              style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: 'none' }}
              onClick={() => setOpen(false)}
              aria-label="Close AI Helper"
            >
              ✕
            </button>
          </div>

          <div className="chat-messages" style={{ padding: 14 }}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role}`} style={{ fontSize: 13 }}>
                <FormattedText text={m.text} />
              </div>
            ))}
            {loading && <div className="chat-bubble assistant" style={{ fontSize: 13 }}>Thinking...</div>}
            <div ref={endRef} />
          </div>

          <div className="chat-suggestions">
            {lastSuggestions.slice(0, 3).map((q) => (
              <button key={q} className="chip" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>

          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              className="input"
              style={{ padding: '9px 12px', fontSize: 13 }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, اردو, العربية, or any language..."
            />
            <button className="btn btn-sm" type="submit" disabled={loading}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        className="ai-fab-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle Fixora AI Helper"
        title="Ask Fixora AI Helper"
      >
        <span>{open ? '✕' : '🤖'}</span>
        {!open && <span className="ai-fab-label">AI Help</span>}
      </button>
    </div>
  );
}
