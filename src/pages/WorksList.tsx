import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Eye, Heart, Plus, SlidersHorizontal, X } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchWorksFacets, listWorks, type Work, type WorksFacets } from '../api/works';
import { resolveMediaUrl } from '../utils/media';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Select,
} from '../components/ui';

export default function WorksList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [items, setItems] = useState<Work[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [facets, setFacets] = useState<WorksFacets | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchTag, setSearchTag] = useState('');
  const tagSearchId = useId();
  const filterTitleId = useId();

  const params = useMemo(() => {
    const p: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      p[k] = v;
    });
    return p;
  }, [searchParams]);

  const loadWorks = async () => {
    const p = parseInt(params.page || '1', 10) || 1;
    setPage(p);
    setLoading(true);
    setError(null);
    try {
      const res = await listWorks({
        page: p,
        limit: 20,
        sort: (params.sort as any) || 'updated',
        rating: params.rating,
        language: params.language,
        status: params.status as any,
        wordsMin: params.wordsMin ? parseInt(params.wordsMin, 10) : undefined,
        wordsMax: params.wordsMax ? parseInt(params.wordsMax, 10) : undefined,
        tags: params.tags,
        includeTags: params.includeTags,
        excludeTags: params.excludeTags,
        fandom: params.fandom,
        relationship: params.relationship,
        character: params.character,
      });
      setItems(res.items);
      setTotal(res.total);
      setPages(res.pages);
    } catch {
      setError('Could not load works right now. Please try again.');
      setItems([]);
      setTotal(0);
      setPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorks();
  }, [params]);

  useEffect(() => {
    (async () => {
      try {
        const f = await fetchWorksFacets(15);
        setFacets(f);
      } catch {
        setFacets(null);
      }
    })();
  }, []);

  const tagsList = useMemo(
    () => facets?.tags?.map((t) => t._id.toLowerCase()) || [],
    [facets]
  );

  const tagSuggestions = useMemo(() => {
    const q = searchTag.trim().toLowerCase();
    if (!q) return [] as string[];
    return tagsList.filter((t) => t.includes(q)).slice(0, 8);
  }, [searchTag, tagsList]);

  const [form, setForm] = useState({
    sort: 'updated',
    rating: '',
    language: '',
    status: '',
    wordsMin: '',
    wordsMax: '',
    fandom: '',
    relationship: '',
    character: '',
    tags: '',
    includeTags: '',
    excludeTags: '',
  });

  useEffect(() => {
    setForm({
      sort: params.sort || 'updated',
      rating: params.rating || '',
      language: params.language || '',
      status: params.status || '',
      wordsMin: params.wordsMin || '',
      wordsMax: params.wordsMax || '',
      fandom: params.fandom || '',
      relationship: params.relationship || '',
      character: params.character || '',
      tags: params.tags || '',
      includeTags: params.includeTags || '',
      excludeTags: params.excludeTags || '',
    });
  }, [
    params.sort,
    params.rating,
    params.language,
    params.status,
    params.wordsMin,
    params.wordsMax,
    params.fandom,
    params.relationship,
    params.character,
    params.tags,
    params.includeTags,
    params.excludeTags,
  ]);

  const applyFilters = (resetPage = true) => {
    const next = new URLSearchParams();
    const setIf = (k: string, v?: string) => {
      if (v && v.trim()) next.set(k, v.trim());
    };
    setIf('sort', form.sort);
    setIf('rating', form.rating);
    setIf('language', form.language);
    setIf('status', form.status);
    setIf('wordsMin', form.wordsMin);
    setIf('wordsMax', form.wordsMax);
    setIf('fandom', form.fandom);
    setIf('relationship', form.relationship);
    setIf('character', form.character);
    setIf('tags', form.tags);
    setIf('includeTags', form.includeTags);
    setIf('excludeTags', form.excludeTags);
    next.set('page', String(resetPage ? 1 : page));
    setSearchParams(next);
  };

  const appendCsvParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.get(key) || '';
    const set = new Set<string>(
      current
        ? current
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
        : []
    );
    set.add(value);
    next.set(key, Array.from(set).join(','));
    next.set('page', '1');
    setSearchParams(next);
  };

  const addTagFromSearch = (value: string) => {
    if (!value.trim()) return;
    appendCsvParam('tags', value.trim());
    setSearchTag('');
  };

  const removeFromCsvParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.get(key) || '';
    const list = current
      ? current
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      : [];
    const filtered = list.filter((v) => v.toLowerCase() !== value.toLowerCase());
    if (filtered.length) next.set(key, filtered.join(','));
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const gotoPage = (p: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(p));
    setSearchParams(next);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  const buildPageNumbers = () => {
    const totalPages = pages;
    const current = page;
    const nums: (number | '…')[] = [];
    const push = (n: number | '…') => nums.push(n);
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) push(i);
    } else {
      push(1);
      if (current > 4) push('…');
      const start = Math.max(2, current - 1);
      const end = Math.min(totalPages - 1, current + 1);
      for (let i = start; i <= end; i++) push(i);
      if (current < totalPages - 3) push('…');
      push(totalPages);
    }
    return nums;
  };

  const activeTags = params.tags ? params.tags.split(',').filter(Boolean) : [];
  const activeFandoms = params.fandom ? params.fandom.split(',').filter(Boolean) : [];
  const activeShips = params.relationship ? params.relationship.split(',').filter(Boolean) : [];
  const hasFilters =
    activeTags.length > 0 ||
    activeFandoms.length > 0 ||
    activeShips.length > 0 ||
    !!params.rating ||
    !!params.status ||
    !!params.language ||
    !!params.character;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Fanfiction & Works"
          subtitle="Read multi-chapter stories, filter by fandom or trope, or write your own."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => navigate('/currently-reading')}>
                Currently reading
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/works/new')}>
                <Plus size={16} /> Write story
              </Button>
            </>
          }
        />

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <label htmlFor={tagSearchId} className="sr-only">
              Search by tag
            </label>
            <input
              id={tagSearchId}
              className="w-full min-h-[44px] px-3.5 pr-20 py-2.5 text-base bg-white border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:border-rose"
              placeholder="Filter by tag (e.g. angst, slow burn, fluff)..."
              value={searchTag}
              onChange={(e) => setSearchTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTagFromSearch(searchTag);
                }
              }}
            />
            {searchTag.trim() && (
              <button
                type="button"
                onClick={() => addTagFromSearch(searchTag)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] px-3 rounded-md bg-rose text-white text-xs font-semibold"
              >
                Add tag
              </button>
            )}
            {tagSuggestions.length > 0 && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
                {tagSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="w-full min-h-[44px] text-left px-3.5 py-2 text-base text-gray-800 hover:bg-gray-50"
                    onClick={() => addTagFromSearch(s)}
                  >
                    #{s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button variant="outline" onClick={() => setIsFilterOpen(true)}>
            <SlidersHorizontal size={16} /> Filter &amp; sort
          </Button>
        </div>

        {/* Active Filter Chips */}
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2">
            {activeFandoms.map((f) => (
              <button
                key={`f-${f}`}
                type="button"
                onClick={() => removeFromCsvParam('fandom', f)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-tint text-rose text-xs font-semibold border border-rose/25"
              >
                <span>Fandom: {f}</span>
                <X size={13} />
              </button>
            ))}
            {activeTags.map((t) => (
              <button
                key={`t-${t}`}
                type="button"
                onClick={() => removeFromCsvParam('tags', t)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-tint text-rose text-xs font-semibold border border-rose/25"
              >
                <span>#{t}</span>
                <X size={13} />
              </button>
            ))}
            {activeShips.map((r) => (
              <button
                key={`r-${r}`}
                type="button"
                onClick={() => removeFromCsvParam('relationship', r)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-tint text-rose text-xs font-semibold border border-rose/25"
              >
                <span>Ship: {r}</span>
                <X size={13} />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams({ page: '1', sort: 'updated' }))}
              className="min-h-[36px] px-2.5 text-xs font-semibold text-gray-600 hover:text-rose underline"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Popular Facets */}
        {facets && (
          <details className="border border-gray-200 rounded-xl bg-gray-50 p-4">
            <summary className="min-h-[32px] cursor-pointer text-sm font-semibold text-gray-900">
              Browse popular fandoms, tags, and ships
            </summary>
            <div className="grid md:grid-cols-3 gap-5 pt-4 text-sm">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Fandoms
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {facets.fandoms?.slice(0, 8).map((f) => (
                    <button
                      key={f._id}
                      type="button"
                      onClick={() => appendCsvParam('fandom', f._id)}
                      className="min-h-[36px] px-2.5 py-1 rounded-md border border-gray-200 bg-white text-xs text-gray-800 hover:border-rose hover:text-rose"
                    >
                      {f._id} ({f.count})
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Tags
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {facets.tags?.slice(0, 8).map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => appendCsvParam('tags', t._id)}
                      className="min-h-[36px] px-2.5 py-1 rounded-md border border-gray-200 bg-white text-xs text-gray-800 hover:border-rose hover:text-rose"
                    >
                      #{t._id} ({t.count})
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Ships
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {facets.relationships?.slice(0, 8).map((r) => (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => appendCsvParam('relationship', r._id)}
                      className="min-h-[36px] px-2.5 py-1 rounded-md border border-gray-200 bg-white text-xs text-gray-800 hover:border-rose hover:text-rose"
                    >
                      {r._id} ({r.count})
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </details>
        )}

        <div className="text-sm text-gray-600 tabular-nums">
          {total} {total === 1 ? 'story' : 'stories'} found
        </div>

        {/* Wattpad-style Story List: cover, title, author, short summary, tags, reads and likes */}
        {loading ? (
          <LoadingState label="Loading stories..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadWorks()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={20} />}
            title="No stories match your filters"
            description="Try removing a tag or write the first story for this fandom."
            actionLabel="Write a story"
            onAction={() => navigate('/works/new')}
          />
        ) : (
          <div className="divide-y divide-gray-200 border-y border-gray-200 bg-white">
            {items.map((w) => {
              const cover = w.coverImage ? resolveMediaUrl(w.coverImage) : null;
              const author = w.author?.username || 'Anonymous';
              return (
                <article
                  key={w._id}
                  className="py-5 px-2 flex gap-4 sm:gap-5 hover:bg-gray-50 transition-colors"
                >
                  <Link
                    to={`/works/${w._id}`}
                    className="w-24 sm:w-28 aspect-[2/3] rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center"
                  >
                    {cover ? (
                      <img src={cover} alt={w.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-gray-400">
                        {(w.title || 'W')[0]?.toUpperCase()}
                      </span>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2.5">
                    <div className="space-y-1">
                      <Link
                        to={`/works/${w._id}`}
                        className="text-lg font-bold text-gray-900 hover:text-rose leading-snug block"
                      >
                        {w.title}
                      </Link>
                      <p className="text-sm text-gray-600">by {author}</p>
                    </div>

                    {w.summary && (
                      <p className="text-sm sm:text-base text-gray-700 line-clamp-2 leading-relaxed">
                        {w.summary}
                      </p>
                    )}

                    {w.tags && w.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {w.tags.slice(0, 4).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => appendCsvParam('tags', t)}
                            className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium hover:text-rose"
                          >
                            #{t}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs sm:text-sm text-gray-600">
                      <div className="flex flex-wrap items-center gap-4 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Eye size={15} className="text-gray-500" />
                          {w.hitsCount ?? 0} reads
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart size={15} className="text-rose" />
                          {w.kudosCount ?? 0} likes
                        </span>
                        <span>
                          {w.chaptersCount} {w.chaptersCount === 1 ? 'part' : 'parts'}
                        </span>
                        <span>{(w.words || 0).toLocaleString()} words</span>
                      </div>

                      <Link
                        to={`/works/${w._id}`}
                        className="min-h-[44px] inline-flex items-center px-3.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:border-rose hover:text-rose transition-colors"
                      >
                        Read
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => gotoPage(page - 1)}
            >
              Previous
            </Button>

            <div className="flex items-center gap-1">
              {buildPageNumbers().map((n, idx) =>
                n === '…' ? (
                  <span key={`el-${idx}`} className="px-2 text-gray-500">
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    onClick={() => gotoPage(n as number)}
                    className={`min-w-[44px] min-h-[44px] px-3 rounded-lg border text-sm font-medium ${n === page
                      ? 'bg-rose text-white border-rose font-semibold'
                      : 'bg-white text-gray-800 border-gray-200 hover:bg-gray-50'
                      }`}
                  >
                    {n}
                  </button>
                )
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={page >= pages}
              onClick={() => gotoPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Filter Drawer */}
      {isFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={filterTitleId}
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={() => setIsFilterOpen(false)}
        >
          <div
            className="w-full max-w-md h-full bg-white border-l border-gray-200 p-5 overflow-y-auto flex flex-col justify-between gap-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 id={filterTitleId} className="text-lg font-semibold text-gray-900">
                  Filter &amp; Sort Stories
                </h2>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  aria-label="Close filters"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>

              <Select
                label="Sort by"
                value={form.sort}
                onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))}
              >
                <option value="updated">Date updated</option>
                <option value="posted">Date posted</option>
                <option value="words">Word count</option>
                <option value="kudos">Likes (Kudos)</option>
                <option value="hits">Reads (Hits)</option>
                <option value="bookmarks">Bookmarks</option>
              </Select>

              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Rating"
                  value={form.rating}
                  onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
                >
                  <option value="">Any</option>
                  <option value="general">General</option>
                  <option value="teen">Teen</option>
                  <option value="mature">Mature</option>
                  <option value="explicit">Explicit</option>
                  <option value="notrated">Not rated</option>
                </Select>

                <Select
                  label="Status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="">Any</option>
                  <option value="complete">Complete</option>
                  <option value="in_progress">In progress</option>
                </Select>
              </div>

              <Input
                label="Language"
                value={form.language}
                onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                placeholder="e.g. English, Thai..."
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Min words"
                  type="number"
                  value={form.wordsMin}
                  onChange={(e) => setForm((f) => ({ ...f, wordsMin: e.target.value }))}
                  placeholder="0"
                />
                <Input
                  label="Max words"
                  type="number"
                  value={form.wordsMax}
                  onChange={(e) => setForm((f) => ({ ...f, wordsMax: e.target.value }))}
                  placeholder="Any"
                />
              </div>

              <Input
                label="Fandom"
                value={form.fandom}
                onChange={(e) => setForm((f) => ({ ...f, fandom: e.target.value }))}
              />

              <Input
                label="Ship / Relationship"
                value={form.relationship}
                onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
              />

              <Input
                label="Character"
                value={form.character}
                onChange={(e) => setForm((f) => ({ ...f, character: e.target.value }))}
              />
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
              <Button
                variant="outline"
                fullWidth
                onClick={() => {
                  setForm({
                    sort: 'updated',
                    rating: '',
                    language: '',
                    status: '',
                    wordsMin: '',
                    wordsMax: '',
                    fandom: '',
                    relationship: '',
                    character: '',
                    tags: '',
                    includeTags: '',
                    excludeTags: '',
                  });
                  setSearchParams(new URLSearchParams({ page: '1', sort: 'updated' }));
                  setIsFilterOpen(false);
                }}
              >
                Clear
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={() => {
                  applyFilters(true);
                  setIsFilterOpen(false);
                }}
              >
                Apply filters
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
