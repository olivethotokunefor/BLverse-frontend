import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { fetchBlWeeklySchedule, type BlWeeklyResponse } from '../api/calendar';
import { CalendarDays, ExternalLink, Heart } from 'lucide-react';

export default function BLCalendar() {
  const [data, setData] = useState<BlWeeklyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetchBlWeeklySchedule();
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError((e as any)?.message || 'Failed to load calendar');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Site starts with Monday → Sunday for better flow ♡
  const dayOrder = useMemo(() => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], []);

  const pastelColors = [
    'bg-pink-100 border-pink-300',
    'bg-purple-100 border-purple-300',
    'bg-blue-100 border-blue-300',
    'bg-indigo-100 border-indigo-300',
    'bg-pink-100 border-pink-300',
    'bg-purple-100 border-purple-300',
    'bg-rose-100 border-rose-300',
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 py-12 px-4">
        <div className="max-w-6xl mx-auto space-y-8">

          {/* Cute Header ♡ */}
          <div className="text-center space-y-4">
            <div className="flex justify-center gap-4">
              <Heart className="w-10 h-10 text-pink-500 animate-pulse" fill="currentColor" />
              <CalendarDays className="w-12 h-12 text-purple-600" />
              <Heart className="w-10 h-10 text-pink-500 animate-pulse" fill="currentColor" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
              Weekly BL Calendar ♡
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Your cute guide to ongoing & upcoming Boys' Love series this week~ ✨
              <br />
              Source:{' '}
              <a
                href="https://boysloveinsider.com/weekly-bl-schedule/"
                target="_blank"
                rel="noreferrer"
                className="text-purple-600 hover:text-pink-600 inline-flex items-center gap-1 transition-colors"
              >
                BoysLove Insider <ExternalLink size={16} />
              </a>
            </p>
          </div>

          {/* Loading / Error */}
          {loading && (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-pink-300 border-t-purple-600"></div>
              <p className="mt-4 text-purple-600 font-medium">Loading your BL schedule... ♡</p>
            </div>
          )}

          {error && (
            <div className="p-6 bg-red-50 border-2 border-red-300 rounded-3xl text-red-700 text-center shadow-lg">
              Oops~ {error}
            </div>
          )}

          {/* Schedule Grid */}
          {data && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {dayOrder.map((day, index) => {
                const items = data.days?.[day] || [];
                const cardColor = pastelColors[index % pastelColors.length];

                return (
                  <div
                    key={day}
                    className={`relative overflow-hidden rounded-3xl border-4 ${cardColor} shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2`}
                  >
                    {/* Cute day header with hearts */}
                    <div className="bg-gradient-to-r from-pink-300 to-purple-300 text-white py-4 px-6 text-center relative">
                      <span className="text-2xl font-bold drop-shadow-md">{day}</span>
                      <Heart className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 opacity-60" fill="white" />
                      <Heart className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 opacity-60" fill="white" />
                    </div>

                    <div className="p-6 space-y-4 min-h-[200px]">
                      {items.length === 0 ? (
                        <p className="text-center text-gray-500 italic py-8">
                          Rest day~ No new episodes ♡ Take a break!
                        </p>
                      ) : (
                        <ul className="space-y-3">
                          {items.map((it, idx) => (
                            <li key={idx} className="group">
                              <div className="flex flex-col bg-white bg-opacity-60 rounded-2xl px-4 py-3 transition-all group-hover:bg-opacity-90 group-hover:scale-105">
                                <span className="font-medium text-gray-800 flex items-center gap-2">
                                  <span className="text-pink-500">✧</span>
                                  {it.title}
                                  <span className="text-pink-500">✧</span>
                                </span>
                                {it.extra && (
                                  <span className="text-sm text-purple-600 mt-1 flex items-center gap-1">
                                    <span>🌸</span> {it.extra}
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer note */}
          {data && (
            <p className="text-center text-sm text-gray-500 mt-12 italic">
              Updated: {data.fetchedAt ? new Date(data.fetchedAt).toLocaleDateString() : 'Recently'} ♡ Enjoy your BL watching!
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
}