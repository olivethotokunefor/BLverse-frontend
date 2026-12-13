import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Droplets,
  Flame,
  Heart,
  List,
  Maximize2,
  MessageCircle,
  Minimize2,
  Moon,
  Plus,
  Send,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import StoryProse from '../components/StoryProse';
import { useAuth } from '../contexts/AuthContext';
import {
  addChapter,
  deleteChapter,
  deleteWork,
  getChapter,
  getEntireWork,
  getParagraphReactions,
  getWork,
  giveKudos,
  listChaptersMeta,
  recordHit,
  toggleBookmark,
  toggleParagraphReaction,
  updateChapter,
  updateWork,
  type ParagraphReactionMap,
  type ParagraphReactionType,
  type Work,
  type WorkChapter,
} from '../api/works';
import { ApiError } from '../api/client';
import { resolveMediaUrl } from '../utils/media';
import { getMyReadingProgressForWork, upsertReadingProgress } from '../api/readingProgress';
import {
  createWorkChapterComment,
  deleteWorkComment,
  listWorkChapterComments,
  toggleWorkCommentLike,
  updateWorkComment,
  type WorkComment,
} from '../api/workComments';
import { Button, EmptyState, ErrorState, Input, LoadingState, Textarea } from '../components/ui';

export default function WorkRead() {
  const { workId = '', chapterNumber = '1' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [work, setWork] = useState<Work | null>(null);
  const [chapter, setChapter] = useState<WorkChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chaptersMeta, setChaptersMeta] = useState<
    Array<Pick<WorkChapter, 'number' | 'title' | 'words'>>
  >([]);

  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return typeof saved.fontSize === 'number' ? Math.max(14, Math.min(24, saved.fontSize)) : 18;
    } catch {
      return 18;
    }
  });
  const [fontFamily, setFontFamily] = useState<'sans' | 'serif'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return saved.fontFamily === 'serif' || saved.fontFamily === 'georgia' ? 'serif' : 'sans';
    } catch {
      return 'sans';
    }
  });
  const [lineHeight, setLineHeight] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return typeof saved.lineHeight === 'number' ? saved.lineHeight : 1.75;
    } catch {
      return 1.75;
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return saved.theme === 'dark' || saved.theme === 'dim' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [dropCaps, setDropCaps] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return !!saved.dropCaps;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        'blverse_reader_prefs',
        JSON.stringify({ fontSize, fontFamily, lineHeight, theme, dropCaps })
      );
    } catch {}
  }, [fontSize, fontFamily, lineHeight, theme, dropCaps]);

  const [showSettings, setShowSettings] = useState(false);
  const [showChapterList, setShowChapterList] = useState(false);
  const [readerMode, setReaderMode] = useState(false);
  const [readerUi, setReaderUi] = useState(true);

  // Author publish / edit modals
  const [showPublish, setShowPublish] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubContent, setPubContent] = useState('');
  const [pubNumber, setPubNumber] = useState<number | null>(null);
  const [pubTotal, setPubTotal] = useState<number | ''>('');
  const [publishing, setPublishing] = useState(false);

  const [showEditChapter, setShowEditChapter] = useState(false);
  const [editChapTitle, setEditChapTitle] = useState('');
  const [editChapContent, setEditChapContent] = useState('');
  const [editChapRenumber, setEditChapRenumber] = useState<number | ''>('');
  const [savingChapter, setSavingChapter] = useState(false);
  const [confirmDeleteChapter, setConfirmDeleteChapter] = useState(false);

  const [showEditWork, setShowEditWork] = useState(false);
  const [editWorkTitle, setEditWorkTitle] = useState('');
  const [editWorkSummary, setEditWorkSummary] = useState('');
  const [editWorkTotal, setEditWorkTotal] = useState<number | ''>('');
  const [savingWork, setSavingWork] = useState(false);
  const [confirmDeleteWork, setConfirmDeleteWork] = useState(false);

  const [readPct, setReadPct] = useState(0);
  const [savedServerChapter, setSavedServerChapter] = useState<number | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [entireMode, setEntireMode] = useState(false);
  const [entireChapters, setEntireChapters] = useState<WorkChapter[] | null>(null);
  const restoringRef = useRef(false);
  const autosaveTimerRef = useRef<number | null>(null);
  const autosaveInFlightRef = useRef(false);
  const lastSavedRef = useRef<{ workId: string; chapter: number; pctRounded: number } | null>(null);

  // Comments state
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [comments, setComments] = useState<WorkComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [postingComment, setPostingComment] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [kudosMessage, setKudosMessage] = useState<string | null>(null);
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);
  const [paraReactions, setParaReactions] = useState<ParagraphReactionMap>({});
  const [openParaPicker, setOpenParaPicker] = useState<number | null>(null);

  const number = Math.max(parseInt(chapterNumber || '1', 10) || 1, 1);
  const totalCh = work?.chaptersTotal || work?.chaptersCount || 1;
  const progressPct = Math.max(0, Math.min(100, Math.round((number / totalCh) * 100)));
  const isDark = theme === 'dark';

  const storageKey = useMemo(() => `reader:${workId}:${number}`, [workId, number]);

  useEffect(() => {
    if (!readerMode) return;
    setShowSettings(false);
    setShowChapterList(false);
    setReaderUi(true);
  }, [readerMode]);

  useEffect(() => {
    if (!readerMode || !readerUi) return;
    const t = window.setTimeout(() => setReaderUi(false), 3500);
    return () => window.clearTimeout(t);
  }, [readerMode, readerUi]);

  const getAnonId = () => {
    try {
      const existing = localStorage.getItem('anon_id');
      if (existing) return existing;
      const rnd =
        typeof crypto !== 'undefined' && (crypto as any)?.randomUUID
          ? (crypto as any).randomUUID()
          : `${Math.random().toString(36).slice(2)}${Date.now()}`;
      localStorage.setItem('anon_id', rnd);
      return rnd;
    } catch {
      return undefined;
    }
  };

  const loadWorkAndChapter = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const w = await getWork(workId);
      setWork(w);

      let nums: number[] = [];
      try {
        const meta = await listChaptersMeta(workId);
        setChaptersMeta(meta.chapters as any);
        nums = (meta.chapters as any[]).map((m: any) => m.number).sort((a, b) => a - b);
      } catch {
        nums = [];
      }

      if (nums.length === 0) {
        setChapter(null);
        return;
      }

      const fallback = nums[0] || 1;
      const target = nums.includes(number)
        ? number
        : nums.reduce((acc, n) => (n <= number ? n : acc), fallback) || fallback;

      if (target !== number) {
        navigate(`/works/${workId}/chapters/${target}`, { replace: true });
        return;
      }

      const c = await getChapter(workId, number);
      setChapter(c);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        navigate('/works', { replace: true });
        return;
      }
      setLoadError('Could not load this story. Please try again.');
      setWork(null);
      setChapter(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkAndChapter();
  }, [workId, number]);

  useEffect(() => {
    let mounted = true;
    if (!workId || !number) return;
    (async () => {
      setCommentsLoading(true);
      setCommentsError(null);
      try {
        const res = await listWorkChapterComments(workId, number);
        if (!mounted) return;
        setComments(res.items || []);
      } catch {
        if (!mounted) return;
        setComments([]);
        setCommentsError('Failed to load comments.');
      } finally {
        if (mounted) setCommentsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
    void (async () => {
      try {
        if (!workId || !number) return;
        const r = await getParagraphReactions(workId, number);
        setParaReactions(r.byParagraph || {});
      } catch {
        setParaReactions({});
      }
    })();
  }, [workId, number, user?._id]);

  const refreshComments = async () => {
    if (!workId) return;
    setCommentsLoading(true);
    setCommentsError(null);
    setActionError(null);
    try {
      const res = await listWorkChapterComments(workId, number);
      setComments(res.items || []);
    } catch {
      setCommentsError('Failed to load comments.');
    } finally {
      setCommentsLoading(false);
    }
  };

  const onPostComment = async () => {
    if (!user) {
      setActionError('Sign in to comment.');
      return;
    }
    if (!workId || postingComment || !commentText.trim()) return;
    setPostingComment(true);
    setActionError(null);
    try {
      await createWorkChapterComment(workId, number, { content: commentText.trim() });
      setCommentText('');
      await refreshComments();
    } catch (e) {
      setCommentsError(e instanceof ApiError ? e.message : 'Failed to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const onPostReply = async () => {
    if (!user) {
      setActionError('Sign in to reply.');
      return;
    }
    if (!workId || postingComment || !replyTo || !replyText.trim()) return;
    setPostingComment(true);
    setActionError(null);
    try {
      await createWorkChapterComment(workId, number, {
        content: replyText.trim(),
        parentId: replyTo,
      });
      setReplyText('');
      setReplyTo(null);
      await refreshComments();
    } catch (e) {
      setCommentsError(e instanceof ApiError ? e.message : 'Failed to post reply.');
    } finally {
      setPostingComment(false);
    }
  };

  const onToggleLike = async (commentId: string) => {
    if (!user) {
      setActionError('Sign in to like comments.');
      return;
    }
    setActionError(null);
    try {
      const res = await toggleWorkCommentLike(commentId);
      const apply = (items: WorkComment[]): WorkComment[] =>
        items.map((c) => {
          if (c._id === commentId) {
            return { ...c, likedByMe: res.liked, likesCount: res.likesCount };
          }
          if (c.replies && c.replies.length) {
            return { ...c, replies: apply(c.replies) };
          }
          return c;
        });
      setComments((prev) => apply(prev));
    } catch {
      setActionError('Failed to update like.');
    }
  };

  const startEdit = (c: WorkComment) => {
    if (!user) {
      setActionError('Sign in to edit comments.');
      return;
    }
    setActionError(null);
    setEditingId(c._id);
    setEditingText(c.content || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const onSaveEdit = async () => {
    if (!user || !editingId || savingEdit || !editingText.trim()) return;
    setSavingEdit(true);
    setActionError(null);
    try {
      await updateWorkComment(editingId, { content: editingText.trim() });
      cancelEdit();
      await refreshComments();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : 'Failed to edit comment.');
    } finally {
      setSavingEdit(false);
    }
  };

  const onDeleteComment = async (commentId: string) => {
    if (!user || deletingId) return;
    setDeletingId(commentId);
    setActionError(null);
    try {
      await deleteWorkComment(commentId);
      if (editingId === commentId) cancelEdit();
      await refreshComments();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : 'Failed to delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  // Scroll tracking
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const el = contentRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const start = rect.top + window.scrollY;
        const end = start + el.offsetHeight - window.innerHeight;
        const denom = Math.max(1, end - start);
        const p = Math.min(1, Math.max(0, (y - start) / denom));
        setReadPct(Math.round(p * 100));
        try {
          localStorage.setItem(storageKey, JSON.stringify({ pct: p }));
        } catch {}
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true } as any);
    onScroll();
    return () => window.removeEventListener('scroll', onScroll as any);
  }, [storageKey]);

  // Restore reading position
  useEffect(() => {
    if (!workId) return;
    restoringRef.current = true;
    let cancelled = false;

    const restoreFromLocal = () => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;
        const { pct } = JSON.parse(saved || '{}');
        if (pct == null) return;
        const attempt = () => {
          const el = contentRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const start = rect.top + window.scrollY;
          const end = start + el.offsetHeight - window.innerHeight;
          const target = start + Math.max(0, end - start) * Math.min(1, Math.max(0, pct));
          window.scrollTo({ top: target, behavior: 'auto' });
        };
        setTimeout(attempt, 50);
      } catch {}
    };

    (async () => {
      if (user) {
        try {
          const res = await getMyReadingProgressForWork(workId);
          if (cancelled) return;
          const progress = res.progress;
          if (progress?.lastChapterNumber) {
            setSavedServerChapter(progress.lastChapterNumber);
          }
          if (progress?.lastChapterNumber && progress.lastChapterNumber !== number) {
            navigate(`/works/${workId}/chapters/${progress.lastChapterNumber}`, { replace: true });
            return;
          }
          if (progress?.pct != null) {
            try {
              localStorage.setItem(storageKey, JSON.stringify({ pct: progress.pct }));
            } catch {}
          }
        } catch {}
      }
      restoreFromLocal();
    })().finally(() => {
      window.setTimeout(() => {
        if (!cancelled) restoringRef.current = false;
      }, 350);
    });

    return () => {
      cancelled = true;
      restoringRef.current = false;
    };
  }, [workId, number, user?._id, loading, storageKey]);

  // Autosave progress
  useEffect(() => {
    if (!workId || loading || entireMode || restoringRef.current) return;

    const pct = Math.max(0, Math.min(1, readPct / 100));
    const pctRounded = Math.round(pct * 100);
    const last = lastSavedRef.current;
    if (last && last.workId === workId && last.chapter === number && Math.abs(last.pctRounded - pctRounded) < 2) {
      return;
    }

    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      if (!user) {
        lastSavedRef.current = { workId, chapter: number, pctRounded };
        return;
      }
      if (autosaveInFlightRef.current) return;
      autosaveInFlightRef.current = true;
      void upsertReadingProgress({ workId, chapterNumber: number, pct })
        .then(() => {
          lastSavedRef.current = { workId, chapter: number, pctRounded };
        })
        .catch(() => {})
        .finally(() => {
          autosaveInFlightRef.current = false;
        });
    }, 900);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [readPct, workId, number, user?._id, loading, entireMode]);

  // Record read hit
  useEffect(() => {
    if (loading || !work) return;
    const hitKey = `hit:${work._id}`;
    if (localStorage.getItem(hitKey)) return;
    const id = setTimeout(() => {
      void recordHit(work._id, getAnonId())
        .then(() => localStorage.setItem(hitKey, '1'))
        .catch(() => {});
    }, 7000);
    return () => clearTimeout(id);
  }, [loading, work?._id]);

  useEffect(() => {
    if (!work) return;
    const hitKey = `hit:${work._id}`;
    if (localStorage.getItem(hitKey)) return;
    if (readPct >= 15) {
      void recordHit(work._id, getAnonId())
        .then(() => localStorage.setItem(hitKey, '1'))
        .catch(() => {});
    }
  }, [readPct, work]);

  const prev = () => {
    if (!work) return;
    const n = Math.max(1, number - 1);
    if (n === number) return;
    navigate(`/works/${work._id}/chapters/${n}`);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  const next = () => {
    if (!work) return;
    const total = work.chaptersTotal || work.chaptersCount || 1;
    const n = Math.min(total, number + 1);
    if (n === number) return;
    navigate(`/works/${work._id}/chapters/${n}`);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  const onKudos = async () => {
    if (!work) return;
    if (!user) {
      setActionError('Sign in to give kudos.');
      return;
    }
    setActionError(null);
    setKudosMessage(null);
    try {
      const res = await giveKudos(work._id);
      if (res.alreadyGiven) {
        setKudosMessage('You already liked this story.');
      } else {
        setKudosMessage('Liked!');
        setWork((prevW) => (prevW ? { ...prevW, kudosCount: (prevW.kudosCount || 0) + 1 } : prevW));
      }
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : 'Failed to like story.');
    }
  };

  const onBookmark = async () => {
    if (!work) return;
    try {
      await toggleBookmark(work._id);
      setBookmarkMessage('Bookmark updated.');
      setTimeout(() => setBookmarkMessage(null), 2500);
    } catch {}
  };

  const openPublish = () => {
    if (!work) return;
    setPubTitle('');
    setPubContent('');
    setPubNumber((work.chaptersCount || 0) + 1);
    setPubTotal(work.chaptersTotal || work.chaptersCount || undefined as any);
    setShowPublish(true);
  };

  const onPublish = async () => {
    if (!work || publishing) return;
    const targetNum = Math.max(1, Number(pubNumber || (work.chaptersCount || 0) + 1));
    const chTitle = pubTitle?.trim() || `Chapter ${targetNum}`;
    const content = pubContent?.trim() || '';
    const words = content ? content.split(/\s+/).filter(Boolean).length : 0;
    const chaptersTotal = pubTotal === '' ? undefined : Number(pubTotal);
    setPublishing(true);
    try {
      const ch = await addChapter(work._id, {
        number: targetNum,
        title: chTitle,
        content,
        words,
        chaptersTotal,
      });
      setShowPublish(false);
      try {
        const meta = await listChaptersMeta(work._id);
        setChaptersMeta(meta.chapters as any);
      } catch {}
      navigate(`/works/${work._id}/chapters/${ch.number}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
    } finally {
      setPublishing(false);
    }
  };

  const openEditChapter = () => {
    if (!chapter) return;
    setEditChapTitle(chapter.title || '');
    setEditChapContent(chapter.content || '');
    setEditChapRenumber(chapter.number);
    setShowEditChapter(true);
  };

  const onSaveChapter = async () => {
    if (!work || !chapter || savingChapter) return;
    setSavingChapter(true);
    try {
      const body: any = {
        title: editChapTitle,
        content: editChapContent,
        words: (editChapContent || '').split(/\s+/).filter(Boolean).length,
      };
      if (editChapRenumber !== '' && editChapRenumber !== chapter.number) {
        body.renumberTo = Number(editChapRenumber);
      }
      await updateChapter(work._id, chapter.number, body);
      const targetNum =
        (editChapRenumber !== '' ? Number(editChapRenumber) : chapter.number) || chapter.number;
      try {
        const fresh = await getChapter(work._id, targetNum);
        if (targetNum !== number) {
          navigate(`/works/${work._id}/chapters/${targetNum}`);
        } else {
          setChapter(fresh);
        }
      } catch {}
      try {
        const meta = await listChaptersMeta(work._id);
        setChaptersMeta(meta.chapters as any);
      } catch {}
      setShowEditChapter(false);
    } catch {
    } finally {
      setSavingChapter(false);
    }
  };

  const onDeleteChapter = async () => {
    if (!work || !chapter) return;
    try {
      await deleteChapter(work._id, chapter.number);
      setConfirmDeleteChapter(false);
      try {
        const meta = await listChaptersMeta(work._id);
        const nums = (meta.chapters as any[]).map((m: any) => m.number).sort((a, b) => a - b);
        if (!nums.length) {
          navigate(`/works/${work._id}/chapters/1`);
        } else {
          const fallback = nums[nums.length - 1];
          const target = nums.reduce((acc, n) => (n <= number ? n : acc), nums[0] ?? fallback) || fallback;
          navigate(`/works/${work._id}/chapters/${target}`);
        }
      } catch {
        navigate('/works');
      }
    } catch {}
  };

  const openEditWork = () => {
    if (!work) return;
    setEditWorkTitle(work.title || '');
    setEditWorkSummary(work.summary || '');
    setEditWorkTotal(work.chaptersTotal || work.chaptersCount || '');
    setShowEditWork(true);
  };

  const onSaveWork = async () => {
    if (!work || savingWork) return;
    setSavingWork(true);
    try {
      await updateWork(work._id, {
        title: editWorkTitle,
        summary: editWorkSummary,
        chaptersTotal: editWorkTotal === '' ? undefined : Number(editWorkTotal),
      });
      try {
        const fresh = await getWork(work._id);
        setWork(fresh);
      } catch {}
      setShowEditWork(false);
    } catch {
    } finally {
      setSavingWork(false);
    }
  };

  const onDeleteWork = async () => {
    if (!work) return;
    try {
      await deleteWork(work._id);
      setConfirmDeleteWork(false);
      navigate('/works');
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setConfirmDeleteWork(false);
        navigate('/works');
      }
    }
  };

  const onToggleEntire = async () => {
    if (!work) return;
    if (!entireMode) {
      try {
        const res = await getEntireWork(work._id);
        setEntireChapters(res.chapters);
        setEntireMode(true);
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      } catch {}
    } else {
      setEntireMode(false);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  };

  const isAuthor = !!(user && work?.author?._id === user._id);
  const coverUrl = work?.coverImage ? resolveMediaUrl(work.coverImage) : null;
  const authorName = work?.author?.username || 'Anonymous';
  const maxChapters = work?.chaptersTotal || work?.chaptersCount || 1;
  const isContinue = (savedServerChapter && savedServerChapter > 1) || number > 1;

  const scrollToReader = () => {
    document.getElementById('chapter-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Layout hideHeader={readerMode}>
      <div
        className={`min-h-screen transition-colors ${
          isDark ? 'bg-gray-950 text-gray-100' : 'bg-white text-gray-900'
        }`}
      >
        <div className="max-w-3xl mx-auto px-3 sm:px-4 pb-24 space-y-6">
          {loading ? (
            <LoadingState label="Loading story..." />
          ) : loadError ? (
            <ErrorState message={loadError} onRetry={() => void loadWorkAndChapter()} />
          ) : !work ? (
            <EmptyState
              title="Story not found"
              description="This work may have been removed."
              actionLabel="Browse works"
              onAction={() => navigate('/works')}
            />
          ) : (
            <>
              {/* Story Overview Section (Wattpad Story Header) */}
              {!readerMode && (
                <section className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/works/${work._id}`}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-sm font-medium ${
                        isDark
                          ? 'border-gray-700 text-gray-200 hover:bg-gray-900'
                          : 'border-gray-300 text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <ArrowLeft size={16} /> Story Overview
                    </Link>

                    {isAuthor && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="sm" onClick={openPublish}>
                          <Plus size={15} /> Add chapter
                        </Button>
                        <Button variant="outline" size="sm" onClick={openEditWork}>
                          Edit story
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setConfirmDeleteWork(true)}
                        >
                          Delete story
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Large Cover, Title, Summary, Start/Continue Reading, Chapter List */}
                  <div
                    className={`border rounded-xl p-5 sm:p-6 ${
                      isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                      <div className="w-36 sm:w-44 aspect-[2/3] rounded-lg overflow-hidden border border-gray-200 bg-gray-100 shrink-0 mx-auto sm:mx-0 flex items-center justify-center">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={work.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl font-bold text-gray-400">
                            {(work.title || 'W')[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <h1
                            className={`text-2xl sm:text-3xl font-bold leading-tight ${
                              isDark ? 'text-white' : 'text-gray-900'
                            }`}
                          >
                            {work.title}
                          </h1>
                          <p
                            className={`text-sm mt-1 ${
                              isDark ? 'text-gray-300' : 'text-gray-600'
                            }`}
                          >
                            by {authorName}
                          </p>
                        </div>

                        <div
                          className={`flex flex-wrap gap-4 text-xs sm:text-sm tabular-nums ${
                            isDark ? 'text-gray-300' : 'text-gray-600'
                          }`}
                        >
                          <span>{work.hitsCount ?? 0} reads</span>
                          <span>{work.kudosCount ?? 0} likes</span>
                          <span>
                            {work.chaptersCount} / {maxChapters} parts
                          </span>
                          <span>{(work.words || 0).toLocaleString()} words</span>
                        </div>

                        {work.summary && (
                          <p
                            className={`text-base leading-relaxed whitespace-pre-wrap ${
                              isDark ? 'text-gray-200' : 'text-gray-700'
                            }`}
                          >
                            {work.summary}
                          </p>
                        )}

                        {work.tags && work.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {work.tags.slice(0, 6).map((t) => (
                              <span
                                key={t}
                                className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                                  isDark
                                    ? 'bg-gray-800 text-gray-200'
                                    : 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <Button variant="primary" onClick={scrollToReader}>
                            {isContinue ? `Continue reading (Ch. ${number})` : 'Start reading'}
                          </Button>
                          <Button variant="outline" onClick={() => setShowChapterList(true)}>
                            <List size={16} /> Chapter list ({chaptersMeta.length || 1})
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Progress Bar */}
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className="h-full bg-rose" style={{ width: `${progressPct}%` }} />
              </div>

              {/* Reader Controls Toolbar */}
              {!readerMode && (
                <div
                  className={`border rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
                    isDark ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.max(14, s - 1))}
                      aria-label="Decrease text size"
                      className={`min-w-[44px] min-h-[44px] px-3 rounded-lg border text-sm font-semibold ${
                        isDark
                          ? 'border-gray-700 bg-gray-800 text-gray-100'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    >
                      A-
                    </button>
                    <span className="text-xs font-medium tabular-nums px-1">{fontSize}px</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                      aria-label="Increase text size"
                      className={`min-w-[44px] min-h-[44px] px-3 rounded-lg border text-sm font-semibold ${
                        isDark
                          ? 'border-gray-700 bg-gray-800 text-gray-100'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    >
                      A+
                    </button>

                    <button
                      type="button"
                      onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                      aria-label={isDark ? 'Switch to light reading mode' : 'Switch to dark reading mode'}
                      className={`min-h-[44px] px-3 rounded-lg border inline-flex items-center gap-1.5 text-sm font-medium ${
                        isDark
                          ? 'border-gray-700 bg-gray-800 text-gray-100'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    >
                      {isDark ? <Sun size={16} /> : <Moon size={16} />}
                      <span>{isDark ? 'Light' : 'Dark'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowSettings(true)}
                      className={`min-h-[44px] px-3 rounded-lg border inline-flex items-center gap-1.5 text-sm font-medium ${
                        isDark
                          ? 'border-gray-700 bg-gray-800 text-gray-100'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    >
                      <SlidersHorizontal size={15} /> Display
                    </button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setReaderMode(true);
                        setReaderUi(true);
                      }}
                      className={`min-h-[44px] px-3 rounded-lg border inline-flex items-center gap-1.5 text-sm font-medium ${
                        isDark
                          ? 'border-gray-700 bg-gray-800 text-gray-100'
                          : 'border-gray-300 bg-white text-gray-900'
                      }`}
                    >
                      <Maximize2 size={15} /> Focus mode
                    </button>

                    <label className="min-h-[44px] px-2 inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        className="accent-rose w-4 h-4"
                        checked={entireMode}
                        onChange={onToggleEntire}
                      />
                      <span>Entire work</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Narrow Reading Column */}
              <div id="chapter-body" className="max-w-2xl mx-auto pt-2">
                {chapter && !entireMode && (
                  <div
                    className={`flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-6 border-b ${
                      isDark ? 'border-gray-800' : 'border-gray-200'
                    }`}
                  >
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold">
                        Chapter {chapter.number}
                        {chapter.title ? `: ${chapter.title}` : ''}
                      </h2>
                      <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {chapter.words.toLocaleString()} words
                      </p>
                    </div>

                    {isAuthor && !readerMode && (
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={openEditChapter}>
                          Edit chapter
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setConfirmDeleteChapter(true)}
                        >
                          Delete chapter
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {!entireMode ? (
                  <div
                    ref={contentRef}
                    onClick={() => {
                      if (!readerMode) return;
                      setReaderUi((v) => !v);
                    }}
                    className={readerMode ? 'cursor-pointer py-6' : ''}
                  >
                    {chapter ? (
                      <article
                        style={{
                          fontSize: `${fontSize}px`,
                          lineHeight,
                          fontFamily:
                            fontFamily === 'serif'
                              ? 'Georgia, Cambria, "Times New Roman", serif'
                              : 'Inter, ui-sans-serif, system-ui, sans-serif',
                        }}
                      >
                        <StoryProse
                          content={chapter.content || ''}
                          isDark={isDark}
                          dropCaps={dropCaps}
                          renderParagraphFooter={(pIdx) => {
                            if (readerMode || !work) return null;
                            const entry = paraReactions[String(pIdx)];
                            const counts = entry?.counts || {};
                            const mine = entry?.mine || [];
                            const options: Array<{
                              type: ParagraphReactionType;
                              label: string;
                              Icon: typeof Heart;
                            }> = [
                              { type: 'love', label: 'Love', Icon: Heart },
                              { type: 'swoon', label: 'Swoon', Icon: Flame },
                              { type: 'angst', label: 'Angst', Icon: Droplets },
                              { type: 'funny', label: 'Funny', Icon: Smile },
                              { type: 'gasp', label: 'Gasp', Icon: Sparkles },
                            ];
                            const activeEntries = options.filter((o) => (counts[o.type] || 0) > 0);
                            const pickerOpen = openParaPicker === pIdx;

                            const handleReact = async (reactionType: ParagraphReactionType) => {
                              try {
                                const res = await toggleParagraphReaction(
                                  work._id,
                                  number,
                                  pIdx,
                                  reactionType
                                );
                                setParaReactions((prev) => ({
                                  ...prev,
                                  [String(pIdx)]: { counts: res.counts, mine: res.mine },
                                }));
                                setOpenParaPicker(null);
                              } catch {}
                            };

                            return (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-sans text-xs">
                                {activeEntries.map(({ type, label, Icon }) => {
                                  const reacted = mine.includes(type);
                                  return (
                                    <button
                                      key={type}
                                      type="button"
                                      onClick={() => void handleReact(type)}
                                      title={label}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-colors ${
                                        reacted
                                          ? 'bg-rose-tint border-rose text-rose font-semibold'
                                          : isDark
                                          ? 'bg-gray-900 border-gray-700 text-gray-300 hover:border-rose'
                                          : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-rose'
                                      }`}
                                    >
                                      <Icon size={11} />
                                      <span>{counts[type]}</span>
                                    </button>
                                  );
                                })}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenParaPicker((cur) => (cur === pIdx ? null : pIdx))
                                  }
                                  aria-label="React to paragraph"
                                  className={`opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-opacity ${
                                    isDark
                                      ? 'border-gray-700 text-gray-400 hover:text-white'
                                      : 'border-gray-200 text-gray-500 hover:text-rose'
                                  }`}
                                >
                                  <Smile size={11} />
                                  <span>React</span>
                                </button>

                                {pickerOpen && (
                                  <div
                                    className={`inline-flex items-center gap-1 p-1 rounded-lg border ${
                                      isDark
                                        ? 'bg-gray-900 border-gray-700'
                                        : 'bg-white border-gray-200'
                                    }`}
                                  >
                                    {options.map(({ type, label, Icon }) => {
                                      const reacted = mine.includes(type);
                                      return (
                                        <button
                                          key={type}
                                          type="button"
                                          onClick={() => void handleReact(type)}
                                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                            reacted
                                              ? 'bg-rose text-white font-semibold'
                                              : isDark
                                              ? 'text-gray-200 hover:bg-gray-800'
                                              : 'text-gray-700 hover:bg-gray-100'
                                          }`}
                                        >
                                          <Icon size={12} />
                                          {label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          }}
                        />
                      </article>
                    ) : (
                      <EmptyState
                        title="No chapters published yet"
                        description="Check back soon or add Chapter 1 if you are the author."
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-10">
                    {(entireChapters || []).map((ch) => (
                      <section
                        key={ch._id}
                        className={`pb-8 border-b ${
                          isDark ? 'border-gray-800' : 'border-gray-200'
                        }`}
                      >
                        <h2 className="text-xl font-bold mb-4">
                          Chapter {ch.number}
                          {ch.title ? `: ${ch.title}` : ''}
                        </h2>
                        <article
                          style={{
                            fontSize: `${fontSize}px`,
                            lineHeight,
                            fontFamily:
                              fontFamily === 'serif'
                                ? 'Georgia, Cambria, "Times New Roman", serif'
                                : 'Inter, ui-sans-serif, system-ui, sans-serif',
                          }}
                        >
                          <StoryProse
                            content={ch.content || ''}
                            isDark={isDark}
                            dropCaps={dropCaps}
                          />
                        </article>
                      </section>
                    ))}
                    {!entireChapters && <LoadingState label="Loading all chapters..." />}
                  </div>
                )}

                {/* Chapter Navigation + Kudos & Bookmark */}
                {!readerMode && chapter && (
                  <div
                    className={`mt-10 pt-6 border-t space-y-5 ${
                      isDark ? 'border-gray-800' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Button variant="outline" onClick={prev} disabled={number <= 1}>
                        <ChevronLeft size={16} /> Previous
                      </Button>

                      <span className="text-sm text-gray-500 tabular-nums">
                        {number} / {maxChapters}
                      </span>

                      <Button variant="primary" onClick={next} disabled={number >= maxChapters}>
                        Next chapter <ChevronRight size={16} />
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <Button variant="primary" onClick={onKudos}>
                        <Heart size={16} />
                        Give kudos ({work.kudosCount ?? 0})
                      </Button>
                      <Button variant="outline" onClick={onBookmark}>
                        <Bookmark size={16} />
                        Bookmark ({work.bookmarksCount ?? 0})
                      </Button>
                    </div>

                    {(kudosMessage || bookmarkMessage || actionError) && (
                      <div
                        className={`text-sm font-medium ${
                          actionError ? 'text-rose' : isDark ? 'text-gray-200' : 'text-gray-800'
                        }`}
                      >
                        {actionError || kudosMessage || bookmarkMessage}
                      </div>
                    )}
                  </div>
                )}

                {/* Comments at the end */}
                {!readerMode && !entireMode && chapter && (
                  <section
                    id="chapter-comments"
                    className={`mt-10 pt-6 border-t space-y-5 ${
                      isDark ? 'border-gray-800' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold flex items-center gap-2">
                        <MessageCircle size={18} className="text-rose" />
                        Comments ({comments.length})
                      </h2>
                    </div>

                    {!user ? (
                      <p className="text-sm text-gray-500">Sign in to leave a comment.</p>
                    ) : (
                      <div className="space-y-2.5">
                        <Textarea
                          label="Leave a comment"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          rows={3}
                          placeholder="Share your thoughts on this chapter..."
                          className={isDark ? 'bg-gray-900 border-gray-700 text-gray-100' : ''}
                        />
                        <div className="flex justify-end">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={onPostComment}
                            disabled={postingComment || !commentText.trim()}
                          >
                            <Send size={15} />
                            {postingComment ? 'Posting...' : 'Post comment'}
                          </Button>
                        </div>
                      </div>
                    )}

                    {commentsError && <p className="text-sm text-rose">{commentsError}</p>}

                    {commentsLoading ? (
                      <LoadingState label="Loading comments..." />
                    ) : comments.length === 0 ? (
                      <EmptyState
                        icon={<MessageCircle size={20} />}
                        title="No comments on this chapter yet"
                        description="Be the first to share what you thought."
                      />
                    ) : (
                      <div
                        className={`divide-y border-t ${
                          isDark ? 'divide-gray-800 border-gray-800' : 'divide-gray-200 border-gray-200'
                        }`}
                      >
                        {comments.map((c) => (
                          <div key={c._id} className="py-4 space-y-2.5">
                            <div className="flex items-start gap-3">
                              <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                                {(c.user?.username?.[0] || 'U').toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                  <span className="text-sm font-semibold">
                                    {c.user?.profile?.fullName || c.user?.username || 'Reader'}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {new Date(c.createdAt).toLocaleDateString()}
                                  </span>
                                </div>

                                {editingId === c._id ? (
                                  <div className="mt-2 space-y-2">
                                    <Textarea
                                      label="Edit comment"
                                      hideLabel
                                      value={editingText}
                                      onChange={(e) => setEditingText(e.target.value)}
                                      rows={3}
                                    />
                                    <div className="flex gap-2">
                                      <Button
                                        size="sm"
                                        variant="primary"
                                        onClick={() => void onSaveEdit()}
                                        disabled={savingEdit || !editingText.trim()}
                                      >
                                        {savingEdit ? 'Saving...' : 'Save'}
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={cancelEdit}
                                        disabled={savingEdit}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-1 text-base whitespace-pre-wrap">{c.content}</p>
                                )}

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void onToggleLike(c._id)}
                                    disabled={!user}
                                    className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                                      c.likedByMe
                                        ? 'border-rose text-rose bg-rose-tint'
                                        : isDark
                                        ? 'border-gray-700 text-gray-300'
                                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                                    }`}
                                  >
                                    <Heart size={13} fill={c.likedByMe ? 'currentColor' : 'none'} />
                                    <span>{c.likesCount || 0}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyTo(c._id);
                                      setReplyText('');
                                    }}
                                    disabled={!user}
                                    className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                                      isDark
                                        ? 'border-gray-700 text-gray-300'
                                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                                    }`}
                                  >
                                    <CornerDownRight size={13} /> Reply
                                  </button>

                                  {user && c.user?._id === user._id && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => startEdit(c)}
                                        disabled={!!editingId || deletingId === c._id}
                                        className="min-h-[36px] px-2.5 text-xs text-gray-500 hover:text-gray-900"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (window.confirm('Delete this comment?')) {
                                            void onDeleteComment(c._id);
                                          }
                                        }}
                                        disabled={deletingId === c._id}
                                        className="min-h-[36px] px-2.5 text-xs text-rose hover:underline"
                                      >
                                        Delete
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {replyTo === c._id && user && (
                              <div className="ml-10 space-y-2 pt-1">
                                <Textarea
                                  label="Write a reply"
                                  hideLabel
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  rows={2}
                                  placeholder="Write a reply..."
                                />
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    variant="primary"
                                    onClick={onPostReply}
                                    disabled={postingComment || !replyText.trim()}
                                  >
                                    {postingComment ? 'Posting...' : 'Post reply'}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setReplyTo(null);
                                      setReplyText('');
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            )}

                            {c.replies && c.replies.length > 0 && (
                              <div className="ml-10 pl-4 border-l-2 border-gray-200 space-y-3 pt-1">
                                {c.replies.map((r) => (
                                  <div key={r._id} className="space-y-1">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="text-sm font-semibold">
                                        {r.user?.profile?.fullName || r.user?.username || 'Reader'}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {new Date(r.createdAt).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <p className="text-sm whitespace-pre-wrap">{r.content}</p>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => void onToggleLike(r._id)}
                                        disabled={!user}
                                        className={`min-h-[32px] px-2 rounded border text-xs inline-flex items-center gap-1 ${
                                          r.likedByMe ? 'border-rose text-rose' : 'border-gray-200 text-gray-600'
                                        }`}
                                      >
                                        <Heart size={12} fill={r.likedByMe ? 'currentColor' : 'none'} />
                                        {r.likesCount || 0}
                                      </button>
                                      {user && r.user?._id === user._id && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (window.confirm('Delete this reply?')) {
                                              void onDeleteComment(r._id);
                                            }
                                          }}
                                          className="min-h-[32px] px-2 text-xs text-rose hover:underline"
                                        >
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Bottom Reader Bar (Normal Mode) */}
        {!loading && work && !readerMode && (
          <div
            className={`fixed bottom-14 md:bottom-0 left-0 right-0 md:left-64 z-30 border-t px-4 py-2 ${
              isDark ? 'bg-gray-900 border-gray-800 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
            }`}
          >
            <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
              <Button variant="outline" size="sm" onClick={prev} disabled={number <= 1}>
                Prev
              </Button>
              <button
                type="button"
                onClick={() => setShowChapterList(true)}
                className="min-h-[44px] px-3 text-sm font-medium hover:text-rose"
              >
                Ch {number} / {maxChapters} · {readPct}%
              </button>
              <Button variant="primary" size="sm" onClick={next} disabled={number >= maxChapters}>
                Next
              </Button>
            </div>
          </div>
        )}

        {/* Focus / Reader Mode Overlay Bar */}
        {readerMode && (
          <div
            className={`fixed inset-x-0 bottom-4 z-50 px-4 transition-opacity duration-200 ${
              readerUi ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              className={`max-w-xl mx-auto border rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${
                isDark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
              }`}
            >
              <Button variant="outline" size="sm" onClick={() => setReaderMode(false)}>
                <Minimize2 size={15} /> Exit
              </Button>
              <span className="text-xs truncate">
                Ch {number}
                {chapter?.title ? `: ${chapter.title}` : ''}
              </span>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setShowSettings(true)}>
                  Aa
                </Button>
                <Button variant="outline" size="sm" onClick={prev} disabled={number <= 1}>
                  Prev
                </Button>
                <Button variant="primary" size="sm" onClick={next} disabled={number >= maxChapters}>
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Display Settings Popup */}
        {showSettings && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reading settings"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => setShowSettings(false)}
          >
            <div
              className="bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-sm p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 className="text-base font-semibold">Reading Settings</h2>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  aria-label="Close settings"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span>Text size</span>
                    <span>{fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={24}
                    value={fontSize}
                    onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                    className="w-full accent-rose"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span>Line spacing</span>
                    <span>{lineHeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={1.4}
                    max={2.0}
                    step={0.05}
                    value={lineHeight}
                    onChange={(e) => setLineHeight(parseFloat(e.target.value))}
                    className="w-full accent-rose"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block font-medium">Reading mode</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTheme('light')}
                      className={`min-h-[44px] rounded-lg border font-medium ${
                        theme === 'light'
                          ? 'bg-rose-tint text-rose border-rose'
                          : 'bg-white text-gray-800 border-gray-200'
                      }`}
                    >
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme('dark')}
                      className={`min-h-[44px] rounded-lg border font-medium ${
                        theme === 'dark'
                          ? 'bg-gray-900 text-white border-gray-900'
                          : 'bg-white text-gray-800 border-gray-200'
                      }`}
                    >
                      Dark
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-medium">Typeface</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFontFamily('sans')}
                      className={`min-h-[44px] rounded-lg border font-medium ${
                        fontFamily === 'sans'
                          ? 'bg-rose-tint text-rose border-rose'
                          : 'bg-white text-gray-800 border-gray-200'
                      }`}
                    >
                      Inter (Clean)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontFamily('serif')}
                      className={`min-h-[44px] rounded-lg border font-medium ${
                        fontFamily === 'serif'
                          ? 'bg-rose-tint text-rose border-rose'
                          : 'bg-white text-gray-800 border-gray-200'
                      }`}
                    >
                      Serif
                    </button>
                  </div>
                </div>

                <label className="min-h-[44px] inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-rose w-4 h-4"
                    checked={dropCaps}
                    onChange={(e) => setDropCaps(e.target.checked)}
                  />
                  <span>Drop cap on first paragraph</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Chapter List Drawer / Popup */}
        {showChapterList && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chapter list"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => setShowChapterList(false)}
          >
            <div
              className="bg-white text-gray-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-gray-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-base font-semibold">Chapters</h2>
                <button
                  type="button"
                  onClick={() => setShowChapterList(false)}
                  aria-label="Close chapters"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="max-h-[55vh] overflow-y-auto divide-y divide-gray-100">
                {chaptersMeta.map((m) => (
                  <button
                    key={m.number}
                    type="button"
                    onClick={() => {
                      setShowChapterList(false);
                      navigate(`/works/${work!._id}/chapters/${m.number}`);
                    }}
                    className={`w-full min-h-[44px] text-left px-4 py-3 hover:bg-gray-50 flex items-center justify-between gap-2 ${
                      m.number === number ? 'bg-rose-tint text-rose font-semibold' : ''
                    }`}
                  >
                    <span className="text-sm truncate">
                      Chapter {m.number}
                      {m.title ? `: ${m.title}` : ''}
                    </span>
                    {m.words ? (
                      <span className="text-xs text-gray-500 shrink-0">{m.words} words</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Publish Chapter Modal */}
        {showPublish && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add new chapter"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => !publishing && setShowPublish(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 className="text-lg font-semibold">Add Chapter</h2>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => setShowPublish(false)}
                  aria-label="Close"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>
              <Input
                label="Chapter number"
                type="number"
                min={1}
                value={pubNumber ?? ''}
                onChange={(e) => setPubNumber(e.target.value ? parseInt(e.target.value, 10) : null)}
              />
              <Input
                label="Title (optional)"
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                placeholder="Chapter title"
              />
              <Textarea
                label="Chapter text"
                value={pubContent}
                onChange={(e) => setPubContent(e.target.value)}
                rows={8}
                placeholder="Write or paste your chapter..."
              />
              <Input
                label="Planned total chapters (optional)"
                type="number"
                min={1}
                value={pubTotal}
                onChange={(e) =>
                  setPubTotal(
                    e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1)
                  )
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" disabled={publishing} onClick={() => setShowPublish(false)}>
                  Cancel
                </Button>
                <Button variant="primary" disabled={publishing} onClick={onPublish}>
                  {publishing ? 'Publishing...' : 'Publish chapter'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Chapter Modal */}
        {showEditChapter && chapter && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit chapter"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => !savingChapter && setShowEditChapter(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 className="text-lg font-semibold">Edit Chapter</h2>
                <button
                  type="button"
                  disabled={savingChapter}
                  onClick={() => setShowEditChapter(false)}
                  aria-label="Close"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>
              <Input
                label="Chapter number"
                type="number"
                min={1}
                value={editChapRenumber === '' ? '' : Number(editChapRenumber)}
                onChange={(e) =>
                  setEditChapRenumber(
                    e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1)
                  )
                }
              />
              <Input
                label="Title"
                value={editChapTitle}
                onChange={(e) => setEditChapTitle(e.target.value)}
              />
              <Textarea
                label="Content"
                value={editChapContent}
                onChange={(e) => setEditChapContent(e.target.value)}
                rows={10}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" disabled={savingChapter} onClick={() => setShowEditChapter(false)}>
                  Cancel
                </Button>
                <Button variant="primary" disabled={savingChapter} onClick={onSaveChapter}>
                  {savingChapter ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm Delete Chapter */}
        {confirmDeleteChapter && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete chapter"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => setConfirmDeleteChapter(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-semibold">Delete this chapter?</h2>
              <p className="text-base text-gray-600">This action cannot be undone.</p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirmDeleteChapter(false)}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={onDeleteChapter}>
                  Delete chapter
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Work Modal */}
        {showEditWork && work && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit story"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => !savingWork && setShowEditWork(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 className="text-lg font-semibold">Edit Story</h2>
                <button
                  type="button"
                  disabled={savingWork}
                  onClick={() => setShowEditWork(false)}
                  aria-label="Close"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
                >
                  <X size={18} />
                </button>
              </div>
              <Input
                label="Title"
                value={editWorkTitle}
                onChange={(e) => setEditWorkTitle(e.target.value)}
              />
              <Textarea
                label="Summary"
                value={editWorkSummary}
                onChange={(e) => setEditWorkSummary(e.target.value)}
                rows={5}
              />
              <Input
                label="Total chapters (optional)"
                type="number"
                min={1}
                value={editWorkTotal}
                onChange={(e) =>
                  setEditWorkTotal(
                    e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1)
                  )
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" disabled={savingWork} onClick={() => setShowEditWork(false)}>
                  Cancel
                </Button>
                <Button variant="primary" disabled={savingWork} onClick={onSaveWork}>
                  {savingWork ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm Delete Work */}
        {confirmDeleteWork && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete story"
            className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
            onClick={() => setConfirmDeleteWork(false)}
          >
            <div
              className="w-full sm:max-w-md bg-white text-gray-900 border border-gray-200 rounded-t-2xl sm:rounded-xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-semibold">Delete this story?</h2>
              <p className="text-base text-gray-600">
                All chapters will be permanently removed.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirmDeleteWork(false)}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={onDeleteWork}>
                  Delete story
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
