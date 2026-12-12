import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { listWorks, type Work, fetchWorksFacets, type WorksFacets } from '../api/works';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveMediaUrl } from '../utils/media';

export default function WorksList() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState<Work[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [facets, setFacets] = useState<WorksFacets | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchTag, setSearchTag] = useState('');
  const [aestheticMode] = useState<boolean>(() => {
    try { return (localStorage.getItem('aestheticMode') ?? '1') !== '0'; } catch { return true; }
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filterOpenInternal, setFilterOpenInternal] = useState(false);
  const openFilter = () => {
    setIsFilterOpen(true);
    requestAnimationFrame(() => setFilterOpenInternal(true));
  };
  const closeFilter = () => {
    setFilterOpenInternal(false);
    setTimeout(() => setIsFilterOpen(false), 220);
  };

  const params = useMemo(() => {
    const p: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      p[k] = v;
    });
    return p;
  }, [searchParams]);

  useEffect(() => {
    setMounted(true);
    try { localStorage.setItem('aestheticMode', aestheticMode ? '1' : '0'); } catch {}
  }, [aestheticMode]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'matchMedia' in window) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReducedMotion(mq.matches);
      update();
      const anyMq: any = mq as any;
      if (anyMq.addEventListener) anyMq.addEventListener('change', update); else if (anyMq.addListener) anyMq.addListener(update);
      return () => { if (anyMq.removeEventListener) anyMq.removeEventListener('change', update); else if (anyMq.removeListener) anyMq.removeListener(update); };
    }
  }, []);

  const animated = useMemo(() => aestheticMode && !reducedMotion, [aestheticMode, reducedMotion]);

  useEffect(() => {
    const p = parseInt(params.page || '1', 10) || 1;
    setPage(p);
    (async () => {
      setLoading(true);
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
        setItems([]);
        setTotal(0);
        setPages(1);
      } finally {
        setLoading(false);
      }
    })();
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

  const tagsList = useMemo(() => facets?.tags?.map((t) => t._id.toLowerCase()) || [], [facets]);
  const tagSuggestions = useMemo(() => {
    const q = searchTag.trim().toLowerCase();
    if (!q) return [] as string[];
    return (tagsList || []).filter((t) => t.includes(q)).slice(0, 8);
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
  }, [params.sort, params.rating, params.language, params.status, params.wordsMin, params.wordsMax, params.fandom, params.relationship, params.character, params.tags, params.includeTags, params.excludeTags]);

  const applyFilters = (resetPage = true) => {
    const next = new URLSearchParams();
    const setIf = (k: string, v?: string) => { if (v && v.trim()) next.set(k, v.trim()); };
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

  const addTagFromSearch = (value: string) => {
    if (!value.trim()) return;
    appendCsvParam('tags', value.trim());
    setSearchTag('');
  };

  const removeFromCsvParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.get(key) || '';
    const list = current ? current.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const filtered = list.filter((v) => v.toLowerCase() !== value.toLowerCase());
    if (filtered.length) next.set(key, filtered.join(',')); else next.delete(key);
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
    const push = (n: number | '…') => { nums.push(n); };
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

  const appendCsvParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.get(key) || '';
    const set = new Set<string>(current ? current.split(',').map((s) => s.trim()).filter(Boolean) : []);
    set.add(value);
    next.set(key, Array.from(set).join(','));
    next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto py-6">
        <div className="mb-6">
          <div className="rounded-2xl p-[1px] bg-gradient-to-r from-fuchsia-500 via-rose-500 to-violet-600">
            <div className="rounded-2xl bg-white/90 backdrop-blur-sm p-5 sm:p-7 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-600 to-violet-700 bg-clip-text text-transparent">Stories</h1>
                <p className="text-sm text-gray-600 mt-1">Discover and read stories with a warm, book-like vibe.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden md:block">
                  <div className="relative">
                    <input
                      className="w-72 border rounded-full p-2 pr-10 text-sm shadow-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Search tags (e.g. angst, fluff)"
                      value={searchTag}
                      onChange={(e) => setSearchTag(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTagFromSearch(searchTag); } }}
                    />
                    <button className="absolute right-1 top-1.5 px-2 py-1 text-xs rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200" onClick={() => addTagFromSearch(searchTag)}>Add</button>
                    {tagSuggestions.length > 0 && (
                      <div className="absolute z-10 mt-1 w-full bg-white border rounded-md shadow">
                        {tagSuggestions.map((s) => (
                          <button key={s} className="block w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => addTagFromSearch(s)}>
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button className={`px-3 py-2 rounded-lg border ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={openFilter}>Filter & Sort</button>
                <Link to="/works/new" className={`px-4 py-2 rounded-lg text-white font-medium bg-gradient-to-r from-indigo-600 to-fuchsia-600 shadow ${animated ? 'transition-transform hover:scale-105' : ''}`}>
                  Create a Work
                </Link>
              </div>
            </div>
          </div>
        </div>

        {isFilterOpen && (
          <div className="fixed inset-0 z-40">
            <div className={`absolute inset-0 bg-black/30 ${animated ? `transition-opacity duration-200 ${filterOpenInternal ? 'opacity-100' : 'opacity-0'}` : ''}`} onClick={closeFilter} />
            <div className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl p-5 overflow-y-auto ${animated ? `transform-gpu transition-all duration-200 ${filterOpenInternal ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}` : ''}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-lg font-semibold">Filter & Sort</div>
                <button className="text-sm" onClick={closeFilter}>Close</button>
              </div>
              <div className="grid gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Sort by</label>
                  <select className="w-full border rounded p-2" value={form.sort} onChange={(e) => setForm((f) => ({ ...f, sort: e.target.value }))}>
                    <option value="updated">Date Updated</option>
                    <option value="posted">Date Posted</option>
                    <option value="words">Word Count</option>
                    <option value="kudos">Kudos</option>
                    <option value="hits">Hits</option>
                    <option value="bookmarks">Bookmarks</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">Rating</label>
                    <select className="w-full border rounded p-2" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}>
                      <option value="">Any</option>
                      <option value="general">General</option>
                      <option value="teen">Teen</option>
                      <option value="mature">Mature</option>
                      <option value="explicit">Explicit</option>
                      <option value="notrated">Not Rated</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">Status</label>
                    <select className="w-full border rounded p-2" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                      <option value="">Any</option>
                      <option value="complete">Complete</option>
                      <option value="in_progress">In Progress</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Language</label>
                  <input className="w-full border rounded p-2" value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Word count range</label>
                  <div className="flex items-center gap-2">
                    <input type="number" className="w-24 border rounded p-2" placeholder="Min" value={form.wordsMin} onChange={(e) => setForm((f) => ({ ...f, wordsMin: e.target.value }))} />
                    <span className="text-gray-500">–</span>
                    <input type="number" className="w-24 border rounded p-2" placeholder="Max" value={form.wordsMax} onChange={(e) => setForm((f) => ({ ...f, wordsMax: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Fandom</label>
                  <input className="w-full border rounded p-2" value={form.fandom} onChange={(e) => setForm((f) => ({ ...f, fandom: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Relationship</label>
                  <input className="w-full border rounded p-2" value={form.relationship} onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Character</label>
                  <input className="w-full border rounded p-2" value={form.character} onChange={(e) => setForm((f) => ({ ...f, character: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Tag chips</label>
                  <div className="flex flex-wrap gap-2">
                    {(params.tags ? params.tags.split(',').filter(Boolean) : []).map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-200 text-xs">
                        {t}
                        <button className="text-fuchsia-700" onClick={() => removeFromCsvParam('tags', t)}>×</button>
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 text-xs text-gray-600">Use the header search to add tags quickly.</div>
                </div>
                <div className="flex items-center gap-2">
                  <button className={`px-4 py-2 rounded-lg text-white font-medium bg-gradient-to-r from-indigo-600 to-fuchsia-600 ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={() => { applyFilters(true); closeFilter(); }}>Apply</button>
                  <button className={`px-4 py-2 rounded-lg border border-gray-300 ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={() => { setForm({ sort: 'updated', rating: '', language: '', status: '', wordsMin: '', wordsMax: '', fandom: '', relationship: '', character: '', tags: '', includeTags: '', excludeTags: '' }); setSearchParams(new URLSearchParams({ page: '1', sort: 'updated' })); }}>Clear</button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="text-sm text-gray-600 mb-3">{total} works found</div>

        {facets && (
          <div className={`rounded-2xl p-[1px] bg-gradient-to-r from-fuchsia-500 via-rose-500 to-violet-600 mb-6`}>
            <div className="rounded-2xl bg-white p-4">
              <div className="text-sm font-semibold mb-2 bg-gradient-to-r from-rose-600 to-violet-700 bg-clip-text text-transparent">Discover popular filters</div>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-gray-700 mb-1">Fandoms</div>
                  <div className="flex flex-wrap gap-2">
                    {facets.fandoms?.slice(0, 10).map((f) => (
                      <button key={f._id} className={`px-2 py-1 border rounded-full hover:bg-indigo-50 border-indigo-200 text-indigo-700 ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={() => appendCsvParam('fandom', f._id)}>
                        {f._id} ({f.count})
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-gray-700 mb-1">Tags</div>
                  <div className="flex flex-wrap gap-2">
                    {facets.tags?.slice(0, 10).map((t) => (
                      <button key={t._id} className={`px-2 py-1 border rounded-full hover:bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700 ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={() => appendCsvParam('tags', t._id)}>
                        {t._id} ({t.count})
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-gray-700 mb-1">Relationships</div>
                  <div className="flex flex-wrap gap-2">
                    {facets.relationships?.slice(0, 10).map((r) => (
                      <button key={r._id} className={`px-2 py-1 border rounded-full hover:bg-violet-50 border-violet-200 text-violet-700 ${animated ? 'transition-transform hover:scale-105' : ''}`} onClick={() => appendCsvParam('relationship', r._id)}>
                        {r._id} ({r.count})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl p-[1px] bg-gradient-to-r from-rose-200/40 via-fuchsia-200/40 to-violet-200/40">
                <div className="rounded-2xl bg-white p-4 h-full animate-pulse">
                  <div className="flex gap-4">
                    <div className="h-28 w-20 bg-gray-200 rounded" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-gray-200 rounded w-2/3" />
                      <div className="h-4 bg-gray-200 rounded w-1/3" />
                      <div className="h-4 bg-gray-200 rounded w-full" />
                      <div className="h-4 bg-gray-200 rounded w-5/6" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={`grid gap-4 md:grid-cols-2 ${animated ? `${mounted ? 'opacity-100' : 'opacity-0'} transition-opacity duration-700` : ''}`}>
            {items.map((w, idx) => (
              <div
                key={w._id}
                className={`group rounded-2xl overflow-hidden bg-white shadow ${animated ? `${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'} transform-gpu transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl` : ''}`}
                style={animated ? { transitionDelay: `${idx * 35}ms` } : undefined}
              >
                <div className="relative h-56 bg-gradient-to-br from-fuchsia-200 to-violet-200">
                  {w.coverImage ? (
                    <img src={resolveMediaUrl(w.coverImage)} alt={w.title} className={`w-full h-full object-cover ${animated ? 'transition-transform duration-500 group-hover:scale-105' : ''}`} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-white">{(w.title || 'W')[0]}</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between">
                    <div className="min-w-0">
                      <div className="text-white text-lg font-semibold truncate">{w.title}</div>
                      <div className="text-white/90 text-sm truncate">by {w.author?.username || 'Anonymous'}</div>
                    </div>
                    <Link to={`/works/${w._id}/chapters/1`} className="ml-3 shrink-0 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white text-sm font-semibold shadow hover:shadow-lg">Read</Link>
                  </div>
                </div>
                <div className="p-4">
                  {w.summary && (
                    <p className="text-sm text-gray-700 line-clamp-3">{w.summary}</p>
                  )}
                  <div className="mt-3 text-xs text-gray-600 flex flex-wrap gap-2">
                    {w.tags?.slice(0, 3).map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">{t}</span>
                    ))}
                  </div>
                  <div className="mt-3 text-xs text-gray-700 flex items-center justify-between">
                    <div className="flex gap-3">
                      <span>Words: {w.words}</span>
                      <span>Ch: {w.chaptersCount}</span>
                    </div>
                    <div className="flex items-center gap-4 text-gray-600">
                      <span title="Views">👁️ {w.hitsCount}</span>
                      <span title="Updated">🕒 {new Date(w.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button disabled={page <= 1} onClick={() => gotoPage(page - 1)} className={`px-3 py-1 border rounded ${page <= 1 ? 'opacity-50 cursor-not-allowed' : ''} ${animated ? 'transition-transform hover:scale-105' : ''}`}>Prev</button>
          <div className="flex items-center gap-1">
            {buildPageNumbers().map((n, idx) => n === '…' ? (
              <span key={`el-${idx}`} className="px-2 text-gray-500">…</span>
            ) : (
              <button
                key={n}
                onClick={() => gotoPage(n as number)}
                className={`px-3 py-1 rounded border ${animated ? 'transition-transform hover:scale-105' : ''} ${n === page ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white border-transparent ring-2 ring-indigo-400/40' : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
          <button disabled={page >= pages} onClick={() => gotoPage(page + 1)} className={`px-3 py-1 border rounded ${page >= pages ? 'opacity-50 cursor-not-allowed' : ''} ${animated ? 'transition-transform hover:scale-105' : ''}`}>Next</button>
        </div>
      </div>
    </Layout>
  );
}