import { useEffect, useMemo, useState } from 'react';
import { Send, Bot, User, Play } from 'lucide-react';
import Layout from '../components/Layout';
import { useNavigate } from 'react-router-dom';
import { searchBLDramas, type TmdbTvResult } from '../api/tmbd';
import { hasGemini, answerWithGemini, recommendTitlesWithGemini } from '../api/gemini';
import { appendAiChatMessage, getAiChatSession } from '../api/aiChat';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  results?: TmdbTvResult[];
};

const WELCOME = `Hi! I’m your BL recommender. Ask me for suggestions (e.g. "Thai school BL", "enemies to lovers", "college romance") or any questions about boys’ love and gay shows.`;

export default function Ships() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: WELCOME },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getAiChatSession();
        if (!mounted) return;
        if (Array.isArray(data?.messages) && data.messages.length > 0) {
          const restored: ChatMessage[] = data.messages.map((m: any) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: typeof m.content === 'string' ? m.content : '',
            results: Array.isArray(m.results) ? m.results : undefined,
          }));
          setMessages(restored);
        }
      } catch {
        // ignore; user might not be logged in yet or backend not reachable
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const cleanAssistantText = (text: string) => {
    const t = String(text || '')
      .replace(/^\s*["“”]|["“”]\s*$/g, '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    return t;
  };

  const contextText = (nextUserMessage?: string) => {
    const tail = nextUserMessage ? [...messages, { role: 'user' as const, content: nextUserMessage }] : messages;
    return tail.slice(-10).map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`).join('\n');
  };

  const lookupTitlesOnTmdb = async (titles: string[]) => {
    const settled = await Promise.allSettled(
      titles.map(async (t) => {
        const data = await searchBLDramas(t, { fallbackDiscover: false });
        const list = (data.results || []).filter(isGayShow);
        return list[0] || null;
      })
    );
    const merged: TmdbTvResult[] = [];
    const seen = new Set<number>();
    for (const r of settled) {
      if (r.status !== 'fulfilled') continue;
      const item = r.value;
      if (!item) continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
    return merged;
  };

  const handleAsk = async () => {
    const q = input.trim();
    if (!q) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: q }]);
    try { await appendAiChatMessage({ role: 'user', content: q }); } catch {}

    setLoading(true);
    try {
      const useGemini = hasGemini();
      const intent = inferIntent(q);
      if (intent.type === 'recommend') {
        if (useGemini) {
          const rec = await recommendTitlesWithGemini(q, contextText());
          const titles = (rec.titles || []).map((t) => t.title).filter(Boolean).slice(0, 8);
          const results = (await lookupTitlesOnTmdb(titles)).slice(0, 8);

          const baseMsg = rec.message ? cleanAssistantText(rec.message) : `Here are some gay/BL picks based on what you described:`;
          const reply = results.length > 0
            ? baseMsg
            : `I have some recommendations in mind, but I couldn’t match them on TMDB. Try adding a country (Thai/Korean/Japanese) or a known title for a better match.`;

          setMessages((m) => [...m, { role: 'assistant', content: reply, results }]);
          try { await appendAiChatMessage({ role: 'assistant', content: reply, results }); } catch {}
        } else {
          const data = await searchBLDramas(intent.query || q);
          const filtered: TmdbTvResult[] = (data.results || []).filter(isGayShow);
          const results: TmdbTvResult[] = filtered.slice(0, 8);
          const reply = results.length > 0
            ? `Here are some gay/BL picks:`
            : `I couldn’t find gay/BL titles for that query on TMDB. Try adding a country (Thai/Korean/Japanese), a trope (enemies to lovers), or a specific title to match.`;
          setMessages((m) => [...m, { role: 'assistant', content: reply, results }]);
          try { await appendAiChatMessage({ role: 'assistant', content: reply, results }); } catch {}
        }
      } else {
        const answer = useGemini ? await answerWithGemini(q, contextText()) : answerFAQ(q);
        const cleaned = cleanAssistantText(answer);
        setMessages((m) => [...m, { role: 'assistant', content: cleaned }]);
        try { await appendAiChatMessage({ role: 'assistant', content: cleaned }); } catch {}
      }
    } catch (e) {
      // Fallback to heuristics if Gemini fails
      try {
        const msg = String((e as any)?.message || '');
        const isRateLimited = msg.includes('429') || msg.toLowerCase().includes('too many requests');
        if (isRateLimited) {
          const reply = 'I’m getting rate-limited by Gemini right now. Please wait a minute and try again.';
          setMessages((m) => [...m, { role: 'assistant', content: reply }]);
          try { await appendAiChatMessage({ role: 'assistant', content: reply }); } catch {}
          return;
        }
        const intent = inferIntent(q);
        if (intent.type === 'recommend') {
          const data = await searchBLDramas(intent.query || q);
          const filtered: TmdbTvResult[] = (data.results || []).filter(isGayShow);
          const results: TmdbTvResult[] = filtered.slice(0, 8);
          const reply = results.length > 0
            ? `Here are some BL picks${intent.tag ? ` for ${intent.tag}` : ''}:`
            : `I couldn’t find gay/BL titles for that query on TMDB. Try adding a country (Thai/Korean/Japanese), a trope (enemies to lovers), or a specific title to match.`;
          setMessages((m) => [...m, { role: 'assistant', content: reply, results }]);
          try { await appendAiChatMessage({ role: 'assistant', content: reply, results }); } catch {}
        } else {
          const answer = answerFAQ(q);
          const cleaned = cleanAssistantText(answer);
          setMessages((m) => [...m, { role: 'assistant', content: cleaned }]);
          try { await appendAiChatMessage({ role: 'assistant', content: cleaned }); } catch {}
        }
      } catch {
        setMessages((m) => [...m, { role: 'assistant', content: 'Sorry, I had trouble fetching results. Please try again.' }]);
      }
    } finally {
      setLoading(false);
    }
  };

  const suggestions = useMemo(
    () => ['thai school', 'college romance', 'office', 'friends to lovers', 'enemies to lovers', '2023', 'historical'],
    []
  );

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-pink-600 to-red-500 bg-clip-text text-transparent">BL Recommender & Q&A</h1>
          <p className="text-gray-600">Get tailored BL show ideas and answers to your questions.</p>
        </div>

        <div className="bg-white rounded-3xl shadow-lg border border-pink-100 overflow-hidden">
          <div className="h-[60vh] overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-4 space-y-3 ${msg.role === 'assistant' ? 'bg-pink-50 text-gray-800' : 'bg-pink-600 text-white'}`}>
                  <div className="flex items-center gap-2 text-sm opacity-80">
                    {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                    <span>{msg.role === 'assistant' ? 'Assistant' : 'You'}</span>
                  </div>
                  <div className="whitespace-pre-wrap">
                    {msg.content}
                  </div>
                  {msg.results && msg.results.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {msg.results.map((r) => {
                        const poster = r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : null;
                        const title = r.name || r.original_name || 'Untitled';
                        const year = r.first_air_date ? new Date(r.first_air_date).getFullYear() : '';
                        return (
                          <div key={r.id} className="flex gap-3 p-3 rounded-xl border border-pink-100 bg-white">
                            {poster && (
                              <img src={poster} alt={title} className="w-20 h-28 rounded-lg object-cover" />
                            )}
                            <div className="flex-1">
                              <div className="font-semibold text-gray-800 line-clamp-2">{title}</div>
                              <div className="text-xs text-gray-500 mb-2">{year}</div>
                              <button
                                onClick={() => navigate(`/bldb/${r.id}`)}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm bg-pink-600 text-white hover:bg-pink-700"
                              >
                                <Play size={14} /> View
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
                <div className="rounded-2xl p-4 bg-pink-50 text-gray-800">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-pink-100 p-3 md:p-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAsk(); }}
                placeholder={`Ask for BL recs or info... try ${suggestions.map((s) => '“' + s + '”').slice(0,3).join(', ')}...`}
                className="flex-1 rounded-full border border-pink-200 px-4 py-3 outline-none focus:ring-2 focus:ring-pink-400"
              />
              <button
                onClick={handleAsk}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-pink-600 to-red-500 text-white font-semibold shadow hover:shadow-md disabled:opacity-60"
              >
                <Send size={18} />
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function inferIntent(q: string): { type: 'recommend' | 'chat'; query?: string; tag?: string } {
  const low = q.toLowerCase();
  const recKeywords = ['recommend', 'suggest', 'list', 'find', 'show me', 'what should i watch', 'what can i watch', 'what are some', 'similar to'];
  const isRec = recKeywords.some((k) => low.includes(k));
  const tags = [
    { key: 'thai', tag: 'Thai' },
    { key: 'korean', tag: 'Korean' },
    { key: 'japanese', tag: 'Japanese' },
    { key: 'chinese', tag: 'Chinese' },
    { key: 'taiwan', tag: 'Taiwanese' },
    { key: 'college', tag: 'college' },
    { key: 'school', tag: 'school' },
    { key: 'office', tag: 'office' },
    { key: 'historical', tag: 'historical' },
    { key: 'enemies', tag: 'enemies to lovers' },
    { key: 'friends', tag: 'friends to lovers' },
  ];
  const hit = tags.find((t) => low.includes(t.key));
  const yearMatch = low.match(/\b(20\d{2}|19\d{2})\b/);
  const extras = [hit?.tag, yearMatch?.[1]].filter(Boolean).join(' ');
  return isRec ? { type: 'recommend', query: extras || q, tag: extras } : { type: 'chat' };
}

function answerFAQ(q: string): string {
  const low = q.toLowerCase();
  if (/(what is|define).*bl|boys'? love/.test(low)) {
    return "BL (Boys’ Love) refers to media focusing on romantic relationships between male characters. It spans multiple countries (Thai, Japanese, Korean, Chinese, Taiwanese, etc.) and covers many genres (school, office, historical, fantasy).";
  }
  if (/where.*watch|stream/.test(low)) {
    return "Availability varies by region/platform. Common services include Viki, iQIYI, WeTV, GagaOOLala, and Netflix. Check regional watch providers on the show’s details page.";
  }
  if (/top|best|popular/.test(low)) {
    return "Some widely loved BLs include: Semantic Error (KR), KinnPorsche (TH), Cherry Magic (JP), I Told Sunset About You (TH), Trapped (TW). Ask for a country/trope/year to get tailored picks!";
  }
  return "I can recommend BL shows—try asking by country (e.g., Thai), trope (e.g., enemies to lovers), setting (e.g., college), or year (e.g., 2023). You can also ask general questions about BL.";
}

function isGayShow(r: TmdbTvResult): boolean {
  const title = `${r.name || ''} ${r.original_name || ''}`.toLowerCase();
  const overview = `${r.overview || ''}`.toLowerCase();
  const text = `${title} ${overview}`;

  const positive = [
    'boys love',
    'boyslove',
    'yaoi',
    'lgbt',
    'lgbtq',
    'gay',
    'same-sex',
    'same sex',
    'homosexual',
    'queer',
    'two men',
    'male couple',
  ];

  return positive.some((k) => text.includes(k));
}
