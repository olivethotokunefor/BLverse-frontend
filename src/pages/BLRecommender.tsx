import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Bot, User, Play, Sparkles, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import {
  askAiChat,
  clearAiChatSession,
  getAiChatSession,
  type AiChatMessage,
} from '../api/aiChat';

const WELCOME = `Hi! I’m BLVerse AI, your personalized BL recommender. Ask me for suggestions tailored to your taste (e.g. "Thai college enemies to lovers", "dark mafia BL like KinnPorsche", or "fluffy Korean office romance")!`;

export default function BLRecommender() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<AiChatMessage[]>([
    { role: 'assistant', content: WELCOME },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getAiChatSession();
        if (!mounted) return;
        if (Array.isArray(data?.messages) && data.messages.length > 0) {
          setMessages(data.messages);
        }
      } catch {
        // Ignore if session doesn't exist yet
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendPrompt = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setLoading(true);

    try {
      const res = await askAiChat(q);
      if (Array.isArray(res?.messages) && res.messages.length > 0) {
        setMessages(res.messages);
      } else if (res?.assistantMessage) {
        setMessages((prev) => [...prev, res.assistantMessage]);
      }
    } catch (err: any) {
      const msg = err?.message || 'Sorry, I had trouble reaching BLVerse AI. Please try again.';
      setMessages((prev) => [...prev, { role: 'assistant', content: msg }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      await clearAiChatSession();
    } catch {}
    setMessages([{ role: 'assistant', content: WELCOME }]);
  };

  const suggestions = useMemo(
    () => [
      'Recommend Thai enemies-to-lovers BL',
      'Shows like Semantic Error',
      'Best cozy Japanese BL',
      'Where can I stream Thai BLs?',
      'Top historical danmei adaptations',
    ],
    []
  );

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold mb-1.5">
              <Sparkles size={13} /> Powered by BLVerse AI
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 bg-clip-text text-transparent">
              BL Recommender & Q&A
            </h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Tailored drama picks based on your preferences and watch mood.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleClear()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:text-rose-600 hover:border-rose-200 transition self-start sm:self-auto"
          >
            <Trash2 size={14} /> Clear Chat
          </button>
        </div>

        {/* Quick prompt chips */}
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loading}
              onClick={() => void sendPrompt(s)}
              className="px-3.5 py-1.5 rounded-full bg-white border border-purple-100 hover:border-pink-300 hover:bg-pink-50/60 text-xs font-medium text-gray-700 shadow-xs transition disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-purple-100 overflow-hidden">
          <div className="h-[58vh] overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[88%] md:max-w-[75%] rounded-2xl p-4 space-y-3 ${
                    msg.role === 'assistant'
                      ? 'bg-gradient-to-br from-purple-50 to-pink-50 text-gray-800 border border-purple-100'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold opacity-75">
                    {msg.role === 'assistant' ? <Bot size={15} /> : <User size={15} />}
                    <span>{msg.role === 'assistant' ? 'BLVerse AI' : 'You'}</span>
                  </div>
                  <div className="whitespace-pre-wrap text-sm md:text-base leading-relaxed">
                    {msg.content}
                  </div>
                  {msg.results && msg.results.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      {msg.results.map((r) => {
                        const poster = r.poster_path ? `https://image.tmdb.org/t/p/w342${r.poster_path}` : null;
                        const title = r.name || r.original_name || 'Untitled';
                        const year = r.first_air_date ? new Date(r.first_air_date).getFullYear() : '';
                        return (
                          <div key={r.id} className="flex gap-3 p-3 rounded-2xl border border-purple-100 bg-white shadow-xs">
                            {poster && (
                              <img src={poster} alt={title} className="w-16 h-24 rounded-xl object-cover shrink-0" />
                            )}
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="font-bold text-sm text-gray-900 line-clamp-2">{title}</div>
                                {year && <div className="text-xs text-gray-500">{year}</div>}
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate(`/bldb/${r.id}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-600 to-pink-500 text-white hover:opacity-90 self-start mt-2"
                              >
                                <Play size={12} fill="currentColor" /> View Drama
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-purple-50 text-purple-800 text-sm font-medium border border-purple-100">
                  Finding the best BL picks for you...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-purple-100 p-3 md:p-4 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void sendPrompt(input);
                }}
                placeholder="Ask for BL recs by country, trope, mood, or show..."
                className="flex-1 rounded-full border border-purple-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-purple-400"
              />
              <button
                type="button"
                onClick={() => void sendPrompt(input)}
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-60 transition"
              >
                <Send size={16} />
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

