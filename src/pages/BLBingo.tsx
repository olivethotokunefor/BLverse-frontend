import React, { useEffect, useState } from 'react';
import { Check, Copy, Grid3X3, Plus, Shuffle, Trash2, Trophy } from 'lucide-react';
import Layout from '../components/Layout';
import {
  createBingoCard,
  deleteBingoCard,
  listBingoCards,
  toggleBingoCell,
  type BingoCard,
} from '../api/bingo';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
} from '../components/ui';

export default function BLBingo() {
  const [cards, setCards] = useState<BingoCard[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dramaTitle, setDramaTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [togglingIdx, setTogglingIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const loadCards = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await listBingoCards();
      const list = res.items || [];
      setCards(list);
      if (list.length > 0 && !list.some((c) => c._id === activeId)) {
        setActiveId(list[0]._id);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not load your BL Bingo cards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCards();
  }, []);

  const activeCard = cards.find((c) => c._id === activeId) || cards[0] || null;

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (creating) return;
    try {
      setCreating(true);
      setError(null);
      const res = await createBingoCard(dramaTitle.trim() || undefined);
      setCards((prev) => [res.card, ...prev]);
      setActiveId(res.card._id);
      setDramaTitle('');
    } catch (err: any) {
      setError(err?.message || 'Could not generate a bingo card.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleCell = async (idx: number) => {
    if (!activeCard || togglingIdx !== null) return;
    const target = activeCard.cells[idx];
    if (!target || target.isFree) return;

    try {
      setTogglingIdx(idx);
      const res = await toggleBingoCell(activeCard._id, idx);
      setCards((prev) => prev.map((c) => (c._id === res.card._id ? res.card : c)));
    } catch {
      // ignore transient toggle error
    } finally {
      setTogglingIdx(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteBingoCard(id);
      const next = cards.filter((c) => c._id !== id);
      setCards(next);
      if (activeId === id) {
        setActiveId(next[0]?._id || null);
      }
    } catch {}
  };

  const handleShareCopy = async () => {
    if (!activeCard) return;
    const checkedCount = activeCard.cells.filter((c) => c.checked).length;
    const rows = [0, 1, 2, 3, 4]
      .map((r) =>
        [0, 1, 2, 3, 4]
          .map((c) => (activeCard.cells[r * 5 + c]?.checked ? '[X]' : '[ ]'))
          .join(' ')
      )
      .join('\n');
    const summary = `BLverse Trope Bingo — ${activeCard.dramaTitle}\nChecked: ${checkedCount}/25 · Bingo Lines: ${activeCard.bingoLinesCount}\n${rows}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="BL Trope Bingo"
          subtitle="Generate a randomized 5x5 trope board for any drama and check tropes off as you watch."
        />

        {/* Create New Card Form */}
        <form
          onSubmit={handleCreate}
          className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[220px]">
            <Input
              label="Drama or marathon title"
              value={dramaTitle}
              onChange={(e) => setDramaTitle(e.target.value)}
              placeholder="e.g. Bad Buddy Rewatch, Winter 2026 BLs"
            />
          </div>
          <Button type="submit" variant="primary" disabled={creating}>
            <Shuffle size={16} />
            {creating ? 'Generating...' : 'New 5x5 Bingo Card'}
          </Button>
        </form>

        {loading ? (
          <LoadingState label="Loading your bingo cards..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadCards()} />
        ) : !activeCard ? (
          <EmptyState
            icon={<Grid3X3 size={22} />}
            title="No bingo cards yet"
            description="Generate your first randomized BL Trope Bingo card above to start playing."
            actionLabel="Generate my first card"
            onAction={() => void handleCreate()}
          />
        ) : (
          <div className="grid lg:grid-cols-[240px_1fr] gap-6 items-start">
            {/* Saved Cards List */}
            <aside className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 px-1 pb-2 border-b border-gray-200">
                Your Cards ({cards.length})
              </div>
              <div className="space-y-1.5">
                {cards.map((c) => {
                  const selected = c._id === activeCard._id;
                  const checkedCount = c.cells.filter((cell) => cell.checked).length;
                  return (
                    <div
                      key={c._id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                        selected
                          ? 'bg-rose-tint border-rose text-rose'
                          : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(c._id)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-sm font-semibold truncate">{c.dramaTitle}</div>
                        <div className="text-xs opacity-75">
                          {checkedCount}/25 · {c.bingoLinesCount} {c.bingoLinesCount === 1 ? 'line' : 'lines'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(c._id)}
                        aria-label={`Delete ${c.dramaTitle}`}
                        className="p-1.5 rounded text-gray-400 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* 5x5 Interactive Board */}
            <section className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{activeCard.dramaTitle}</h2>
                  <p className="text-sm text-gray-600">
                    {activeCard.cells.filter((c) => c.checked).length} of 25 tropes spotted
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeCard.bingoLinesCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose text-white text-sm font-bold">
                      <Trophy size={15} />
                      BINGO! ({activeCard.bingoLinesCount})
                    </span>
                  )}
                  <Button variant="outline" size="sm" onClick={handleShareCopy}>
                    {copied ? <Check size={15} className="text-rose" /> : <Copy size={15} />}
                    {copied ? 'Copied Board' : 'Copy Board'}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
                {activeCard.cells.map((cell) => {
                  const checked = cell.checked;
                  return (
                    <button
                      key={cell.index}
                      type="button"
                      disabled={cell.isFree || togglingIdx === cell.index}
                      onClick={() => void handleToggleCell(cell.index)}
                      aria-pressed={checked}
                      className={`aspect-square p-1.5 sm:p-2.5 rounded-lg border text-center flex flex-col items-center justify-center gap-1 transition-colors ${
                        cell.isFree
                          ? 'bg-gray-900 text-white border-gray-900 cursor-default'
                          : checked
                          ? 'bg-rose text-white border-rose font-semibold'
                          : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-white hover:border-rose'
                      }`}
                    >
                      <span className="text-[11px] sm:text-xs leading-tight line-clamp-4 break-words">
                        {cell.text}
                      </span>
                      {checked && !cell.isFree && <Check size={14} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                <span>Tap any square when it happens on screen.</span>
                <button
                  type="button"
                  onClick={() => void handleCreate()}
                  className="inline-flex items-center gap-1 font-medium text-rose hover:underline"
                >
                  <Plus size={13} />
                  Generate fresh board
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}

