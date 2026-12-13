import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronRight, ExternalLink } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchBlWeeklySchedule, type BlWeeklyResponse } from '../api/calendar';
import { EmptyState, ErrorState, ListRow, LoadingState, PageHeader } from '../components/ui';

const WEEK_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function BLCalendar() {
  const [data, setData] = useState<BlWeeklyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadSchedule = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBlWeeklySchedule();
      setData(res);
    } catch (e) {
      setError((e as any)?.message || 'Failed to load weekly calendar.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSchedule();
  }, []);

  const cleanTitle = (t: string) =>
    t
      .replace(/\(.*?\)/g, ' ')
      .replace(/\[.*?\]/g, ' ')
      .replace(/\bEP\s*\d+\b/gi, ' ')
      .replace(/\bEpisode\s*\d+\b/gi, ' ')
      .replace(/\bS(?:eason)?\s*\d+\b/gi, ' ')
      .replace(/\s+-\s*Episode.*$/i, ' ')
      .replace(/\b(TH|KR|JP|TW|CN|PH)\b/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const openCalendarItem = (title: string) => {
    const q = encodeURIComponent(cleanTitle(title));
    navigate(`/bldb?q=${q}&auto=1`);
  };

  // Group starting with Today first, followed by the rest of the week in order
  const orderedDays = useMemo(() => {
    const todayIdx = new Date().getDay();
    const out: { day: string; isToday: boolean }[] = [];
    for (let i = 0; i < 7; i++) {
      const day = WEEK_DAYS[(todayIdx + i) % 7];
      out.push({ day, isToday: i === 0 });
    }
    return out;
  }, []);

  const hasAnyItems = useMemo(() => {
    if (!data?.days) return false;
    return Object.values(data.days).some((arr) => Array.isArray(arr) && arr.length > 0);
  }, [data]);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Airing Calendar"
          subtitle="Ongoing weekly Boys' Love schedule, starting with today."
          actions={
            <a
              href="https://boysloveinsider.com/weekly-bl-schedule/"
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              <span>Source</span>
              <ExternalLink size={15} />
            </a>
          }
        />

        {loading ? (
          <LoadingState label="Loading weekly schedule..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadSchedule()} />
        ) : !data || !hasAnyItems ? (
          <EmptyState
            icon={<CalendarDays size={20} />}
            title="No schedule data available"
            description="Check back soon for updated airing episodes."
          />
        ) : (
          <div className="space-y-6">
            {orderedDays.map(({ day, isToday }) => {
              const items = data.days?.[day] || [];
              return (
                <section
                  key={day}
                  className={`border rounded-xl overflow-hidden bg-white ${
                    isToday ? 'border-rose' : 'border-gray-200'
                  }`}
                >
                  <div
                    className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
                      isToday ? 'bg-rose-tint border-rose/20' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-bold text-gray-900">{day}</h2>
                      {isToday && (
                        <span className="px-2 py-0.5 rounded-md bg-rose text-white text-xs font-semibold">
                          Today
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-gray-600 tabular-nums">
                      {items.length} {items.length === 1 ? 'show' : 'shows'}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="px-4 py-4 text-sm text-gray-500">
                      No episodes scheduled for {day}.
                    </p>
                  ) : (
                    <div>
                      {items.map((it, idx) => (
                        <ListRow
                          key={`${day}-${idx}`}
                          onClick={() => openCalendarItem(it.title)}
                          title={it.title}
                          subtitle={it.extra || undefined}
                          trailing={<ChevronRight size={18} className="text-gray-400" />}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            <p className="text-sm text-gray-500 text-center">
              Updated {data.fetchedAt ? new Date(data.fetchedAt).toLocaleDateString() : 'recently'}.
              Tap any title to look it up in BLDB.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
