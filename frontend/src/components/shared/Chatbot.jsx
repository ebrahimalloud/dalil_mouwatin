import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { chatbotAPI } from '../../services/api';
import { Send, X, MessageCircle, Bot } from 'lucide-react';

export default function Chatbot() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', text: t('chatbot.welcome') },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const canUse = user && user.pack !== 'free';

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const { data } = await chatbotAPI.message({ message: userMsg, lang: 'fr' });
      setMessages((m) => [...m, { role: 'bot', text: data.response }]);
    } catch (err) {
      const msg = err.response?.data?.detail || t('common.error');
      setMessages((m) => [...m, { role: 'bot', text: `⚠️ ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button className="chatbot-fab" onClick={() => setOpen(!open)} title="Assistant Dalil">
        {open ? <X size={26} /> : <MessageCircle size={26} />}
      </button>

      {open && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div style={{ width: 36, height: 36, background: 'rgba(255,255,255,.2)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bot size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{t('chatbot.title')}</div>
              <div style={{ fontSize: '.72rem', opacity: .8 }}>Toujours disponible</div>
            </div>
            <button onClick={() => setOpen(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          <div className="chatbot-messages">
            {!canUse && (
              <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 12, padding: '0.75rem 1rem', fontSize: '.8rem', color: '#92400e' }}>
                🔒 {t('chatbot.premium_required')}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>{m.text}</div>
            ))}
            {loading && (
              <div className="chat-msg bot" style={{ display: 'flex', gap: 4 }}>
                <span style={{ animation: 'pulse 1s infinite' }}>●</span>
                <span style={{ animation: 'pulse 1s .2s infinite' }}>●</span>
                <span style={{ animation: 'pulse 1s .4s infinite' }}>●</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="chatbot-input">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={canUse ? t('chatbot.placeholder') : 'Abonnez-vous pour utiliser le chatbot'}
              disabled={!canUse || loading}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <button className="btn btn-primary btn-sm" onClick={send} disabled={!canUse || loading || !input.trim()}>
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
