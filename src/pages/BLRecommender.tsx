import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Sparkles, Star } from 'lucide-react';
import Layout from '../components/Layout';
import { recommendDramas, type PickItem } from '../api/picks';
import { Button, LoadingState, PosterTile } from '../components/ui';

type ChatTurn = {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  items?: PickItem[];
};

const QUICK_PROMPTS = [
  { label: 'Thai Enemies to Lovers', query: 'thai enemies to lovers' },
  { label: 'Cozy Slice of Life', query: 'cozy slice of life' },
  { label: 'Korean Slow Burn', query: 'korean slow burn' },
  { label: 'Japanese Workplace', query: 'japanese workplace' },
  { label: 'School & Youth', query: 'school youth' },
  { label: 'Mystery / Thriller', query: 'thriller mystery' },
  { label: 'Beginner Starters', query: 'beginner starter' },
  { label: 'Historical / Period', query: 'historical period' },
];

export default function BLRecommender() {
  const navigate = useNavigate();
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Tell me what kind of BL drama you are in the mood for (country, trope, or vibe), or tap a quick mood below—I will match picks excluding shows already in your Watchlist.',
    },
  ]);
  const [input, setInput] = useState('');
  const [excludeWatchlist, setExcludeWatchlist] = useState(true);
  const [loading, setLoading] = useState(false);

  const runMatch = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const res = await recommendDramas({
        query: clean,
        excludeWatchlist,
      });

      const botTurn: ChatTurn = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: res.usedFallback
          ? `I couldn't find an exact keyword match for "${clean}", so here are top-rated picks from Editor's Picks:`
          : `Here are top matches for "${clean}":`,
        items: res.items || [],
      };
      setTurns((prev) => [...prev, botTurn]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `b-err-${Date.now()}`,
          sender: 'bot',
          text: 'Could not load recommendations right now. Try again or browse Editor’s Picks.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Load initial personalized recommendations on first visit based on user prefs
    void (async () => {
      try {
        const res = await recommendDramas({ excludeWatchlist: true });
        if (res.items?.length) {
          setTurns((prev) => [
            ...prev,
            {
              id: 'initial-picks',
              sender: 'bot',
              text: 'Top picks tailored to your Watchlist & saved preferences:',
              items: res.items,
            },
          ]);
        }
      } catch {}
    })();
  }, []);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto w-full h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-5rem)] min-h-[460px] flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Header */}
        <header className="px-4 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-rose-tint text-rose flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-gray-900 leading-tight truncate">
                Mood &amp; Trope Matcher
              </h1>
              <p className="text-xs text-gray-600 truncate">
                Instant BL recommendations from curated lists &amp; TMDB
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={excludeWatchlist}
                onChange={(e) => setExcludeWatchlist(e.target.checked)}
                className="w-4 h-4 accent-[#C2255C] rounded border-gray-300"
              />
              Hide Watchlist shows
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/editors-picks')}
            >
              <Star size={14} />
              Editor&apos;s Picks
            </Button>
          </div>
        </header>

        {/* Quick Mood Chips */}
        <div className="px-4 py-2.5 border-b border-gray-200 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.query}
              type="button"
              disabled={loading}
              onClick={() => void runMatch(q.query)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:border-rose hover:text-rose text-xs font-medium text-gray-800 whitespace-nowrap shrink-0 transition-colors"
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-gray-50">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex flex-col ${
                turn.sender === 'user' ? 'items-end' : 'items-start'
              } space-y-3`}
            >
              <div
                className={`max-w-lg rounded-2xl px-4 py-3 text-sm sm:text-base leading-relaxed ${
                  turn.sender === 'user'
                    ? 'bg-gray-900 text-white rounded-br-sm'
                    : 'bg-white border border-gray-200 text-gray-900 rounded-tl-sm'
                }`}
              >
                {turn.text}
              </div>

              {turn.items && turn.items.length > 0 && (
                <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {turn.items.map((item, idx) => (
                    <div key={`${turn.id}-${item.title}-${idx}`} className="space-y-1">
                      <PosterTile
                        title={item.title}
                        imageUrl={item.image || null}
                        subtitle={item.reasons?.[0] || item.year || undefined}
                        badge={item.rating ? `${item.rating.toFixed(1)}` : undefined}
                        onClick={() =>
                          item.tmdbId
                            ? navigate(`/bldb/${item.tmdbId}`)
                            : navigate(`/bldb?q=${encodeURIComponent(item.title)}&auto=1`)
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && <LoadingState label="Matching dramas..." />}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runMatch(input);
          }}
          className="p-2.5 sm:p-3 border-t border-gray-200 bg-white flex items-center gap-2 shrink-0 w-full"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Mood or trope (e.g. thai enemies, cozy)..."
            className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-base rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:border-rose"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={loading || !input.trim()}
            aria-label="Send mood search"
            className="shrink-0"
          >
            <Send size={16} />
            <span>Send</span>
          </Button>
        </form>
      </div>
    </Layout>
  );
}
