import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Calendar,
  Eye,
  Heart,
  ListOrdered,
  Plus,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import {
  getWork,
  giveKudos,
  listChaptersMeta,
  toggleBookmark,
  type Work,
  type WorkChapter,
} from '../api/works';
import { getMyReadingProgressForWork, type ReadingProgress } from '../api/readingProgress';
import { resolveMediaUrl } from '../utils/media';
import {
  Button,
  EmptyState,
  ErrorState,
  ListRow,
  LoadingState,
} from '../components/ui';

type ChapterMeta = Pick<WorkChapter, 'number' | 'title' | 'words' | 'createdAt' | 'updatedAt'>;

const RATING_LABELS: Record<Work['rating'], string> = {
  general: 'General Audiences',
  teen: 'Teen & Up',
  mature: 'Mature',
  explicit: 'Explicit',
  notrated: 'Not Rated',
};

export default function WorkOverview() {
  const { workId = '' } = useParams<{ workId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [work, setWork] = useState<Work | null>(null);
  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [kudosBusy, setKudosBusy] = useState(false);
  const [kudosGiven, setKudosGiven] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadStory = async () => {
    if (!workId) return;
    try {
      setLoading(true);
      setError(null);
      const [w, chRes, progRes] = await Promise.all([
        getWork(workId),
        listChaptersMeta(workId).catch(() => ({ chapters: [] as ChapterMeta[] })),
        getMyReadingProgressForWork(workId).catch(() => ({ ok: true as const, progress: null })),
      ]);
      setWork(w);
      const sorted = [...(chRes.chapters || [])].sort((a, b) => a.number - b.number);
      setChapters(sorted);
      setProgress(progRes?.progress || null);
    } catch (err: any) {
      setError(err?.message || 'Could not load this story.');
      setWork(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStory();
  }, [workId]);

  const handleKudos = async () => {
    if (!work || kudosBusy) return;
    try {
      setKudosBusy(true);
      const res = await giveKudos(work._id);
      setKudosGiven(true);
      if (!res.alreadyGiven) {
        setWork((prev) =>
          prev ? { ...prev, kudosCount: (prev.kudosCount || 0) + 1 } : prev
        );
        setFeedback('You left kudos on this story.');
      } else {
        setFeedback('You already left kudos on this story.');
      }
    } catch {
      setFeedback('Could not give kudos right now.');
    } finally {
      setKudosBusy(false);
    }
  };

  const handleBookmark = async () => {
    if (!work || bookmarkBusy) return;
    try {
      setBookmarkBusy(true);
      const res = await toggleBookmark(work._id);
      setBookmarked(res.bookmarked);
      setWork((prev) =>
        prev
          ? {
              ...prev,
              bookmarksCount: Math.max(
                0,
                (prev.bookmarksCount || 0) + (res.bookmarked ? 1 : -1)
              ),
            }
          : prev
      );
      setFeedback(res.bookmarked ? 'Added to bookmarks.' : 'Removed from bookmarks.');
    } catch {
      setFeedback('Could not update bookmark right now.');
    } finally {
      setBookmarkBusy(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto">
          <LoadingState label="Loading story details..." />
        </div>
      </Layout>
    );
  }

  if (error || !work) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto py-8">
          <ErrorState
            message={error || 'Story not found.'}
            onRetry={() => void loadStory()}
          />
        </div>
      </Layout>
    );
  }

  const coverUrl = work.coverImage ? resolveMediaUrl(work.coverImage) : null;
  const authorName = work.author?.username || 'Anonymous';
  const isAuthor = Boolean(user?._id && work.author?._id === user._id);
  const resumeChapter = progress?.lastChapterNumber || 1;
  const hasProgress = Boolean(progress && progress.lastChapterNumber > 0);
  const firstChapter = chapters[0]?.number || 1;
  const ctaChapter = hasProgress ? resumeChapter : firstChapter;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/works')}
            className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={16} />
            Back to Works
          </button>

          {isAuthor && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/works/${work._id}/chapters/${chapters.length || 1}`)}
            >
              <Plus size={15} />
              Manage Chapters
            </Button>
          )}
        </div>

        {/* Hero / Story Overview Card */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6">
          <div className="grid sm:grid-cols-[180px_1fr] gap-6 items-start">
            <div className="w-40 sm:w-full mx-auto aspect-[2/3] rounded-lg overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={work.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl font-bold text-gray-400">
                  {(work.title || 'W')[0]?.toUpperCase()}
                </span>
              )}
            </div>

            <div className="space-y-4 min-w-0">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-tint text-rose text-xs font-semibold">
                    {RATING_LABELS[work.rating] || work.rating}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                    {work.completionStatus === 'complete' ? 'Completed' : 'Ongoing'}
                  </span>
                  {work.language && (
                    <span className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                      {work.language}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
                  {work.title}
                </h1>

                <p className="text-sm text-gray-600">
                  by{' '}
                  {work.author?.username ? (
                    <Link
                      to={`/profile/${work.author.username}`}
                      className="font-semibold text-gray-900 hover:text-rose"
                    >
                      @{work.author.username}
                    </Link>
                  ) : (
                    <span className="font-semibold text-gray-900">{authorName}</span>
                  )}
                </p>
              </div>

              {/* Counts strip */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Eye size={16} className="text-gray-500" />
                  <strong className="text-gray-900">{(work.hitsCount ?? 0).toLocaleString()}</strong> reads
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart size={16} className="text-rose" />
                  <strong className="text-gray-900">{(work.kudosCount ?? 0).toLocaleString()}</strong> kudos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bookmark size={16} className="text-gray-500" />
                  <strong className="text-gray-900">{(work.bookmarksCount ?? 0).toLocaleString()}</strong> bookmarks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ListOrdered size={16} className="text-gray-500" />
                  <strong className="text-gray-900">{work.chaptersCount || chapters.length}</strong>{' '}
                  {(work.chaptersCount || chapters.length) === 1 ? 'part' : 'parts'}
                </span>
                <span>{(work.words || 0).toLocaleString()} words</span>
              </div>

              {hasProgress && (
                <div className="space-y-1.5 max-w-md">
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Reading progress: Chapter {progress!.lastChapterNumber}</span>
                    <span className="font-medium text-gray-900">{progress!.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full bg-rose rounded-full"
                      style={{ width: `${Math.min(100, Math.max(4, progress!.pct))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Primary CTA + Secondary Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  variant="primary"
                  onClick={() => navigate(`/works/${work._id}/chapters/${ctaChapter}`)}
                  disabled={chapters.length === 0}
                >
                  <BookOpen size={17} />
                  {hasProgress ? `Continue Reading (Ch. ${ctaChapter})` : 'Start Reading'}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => void handleKudos()}
                  disabled={kudosBusy}
                >
                  <Heart size={16} className={kudosGiven ? 'text-rose' : undefined} />
                  Kudos ({work.kudosCount ?? 0})
                </Button>

                <Button
                  variant="outline"
                  onClick={() => void handleBookmark()}
                  disabled={bookmarkBusy}
                >
                  <Bookmark size={16} className={bookmarked ? 'text-rose' : undefined} />
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
                </Button>
              </div>

              {feedback && (
                <p className="text-sm text-gray-700">{feedback}</p>
              )}
            </div>
          </div>

          {/* Summary & Metadata Tags */}
          <div className="mt-6 pt-5 border-t border-gray-200 space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-gray-900">Summary</h2>
              <p className="text-base text-gray-800 whitespace-pre-line leading-relaxed">
                {work.summary?.trim() || 'No summary provided by the author.'}
              </p>
            </div>

            {(work.fandoms?.length > 0 ||
              work.relationships?.length > 0 ||
              work.characters?.length > 0 ||
              work.tags?.length > 0 ||
              work.warnings?.length > 0) && (
              <div className="space-y-2.5 pt-1 text-sm">
                {work.fandoms?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-500 font-medium mr-1">Fandoms:</span>
                    {work.fandoms.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => navigate(`/works?fandom=${encodeURIComponent(f)}`)}
                        className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-800 text-xs font-medium hover:text-rose"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}

                {work.relationships?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-500 font-medium mr-1">Ships:</span>
                    {work.relationships.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => navigate(`/works?relationship=${encodeURIComponent(r)}`)}
                        className="px-2.5 py-0.5 rounded-md bg-rose-tint text-rose text-xs font-medium hover:underline"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}

                {work.characters?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-500 font-medium mr-1">Characters:</span>
                    {work.characters.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => navigate(`/works?character=${encodeURIComponent(ch)}`)}
                        className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium hover:text-rose"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                )}

                {work.tags?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-500 font-medium mr-1">Tags:</span>
                    {work.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => navigate(`/works?tags=${encodeURIComponent(t)}`)}
                        className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium hover:text-rose"
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}

                {work.warnings?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-gray-500 font-medium mr-1">Warnings:</span>
                    {work.warnings.map((w) => (
                      <span
                        key={w}
                        className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Chapter List */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <h2 className="text-lg font-semibold text-gray-900">
              Table of Contents ({chapters.length})
            </h2>
            <span className="text-xs text-gray-500 inline-flex items-center gap-1">
              <Calendar size={13} />
              Updated {new Date(work.updatedAt).toLocaleDateString()}
            </span>
          </div>

          {chapters.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={20} />}
              title="No chapters published yet"
              description="This story doesn't have any chapters yet."
            />
          ) : (
            <div className="divide-y divide-gray-200">
              {chapters.map((ch) => {
                const isCurrent = hasProgress && progress?.lastChapterNumber === ch.number;
                return (
                  <ListRow
                    key={ch.number}
                    onClick={() => navigate(`/works/${work._id}/chapters/${ch.number}`)}
                    title={`Chapter ${ch.number}: ${ch.title || `Chapter ${ch.number}`}`}
                    meta={`${(ch.words || 0).toLocaleString()} words · ${new Date(ch.updatedAt || ch.createdAt).toLocaleDateString()}`}
                    trailing={
                      isCurrent ? (
                        <span className="px-2.5 py-1 rounded-md bg-rose-tint text-rose text-xs font-semibold">
                          Continue
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-gray-500">Read</span>
                      )
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}

