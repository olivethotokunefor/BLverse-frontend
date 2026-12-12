import { useEffect, useMemo, useRef, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getWork, getChapter, giveKudos, toggleBookmark, type Work, type WorkChapter } from '../api/works';
import { listChaptersMeta, getEntireWork, addChapter, recordHit, updateChapter, deleteChapter, updateWork, deleteWork } from '../api/works';
import { ApiError } from '../api/client';
import { resolveMediaUrl } from '../utils/media';
import { getMyReadingProgressForWork, upsertReadingProgress } from '../api/readingProgress';
import { createWorkChapterComment, deleteWorkComment, listWorkChapterComments, toggleWorkCommentLike, updateWorkComment, type WorkComment } from '../api/workComments';
import { searchUsers, type UserProfile } from '../api/users';
import { Heart, MessageCircle, Send, CornerDownRight, Sparkles } from 'lucide-react';

type Burst = { id: number; x: number; y: number; kind: 'kudos' | 'comment' };

export default function WorkRead() {
  const { workId = '', chapterNumber = '1' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [work, setWork] = useState<Work | null>(null);
  const [chapter, setChapter] = useState<WorkChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [chaptersMeta, setChaptersMeta] = useState<Array<Pick<WorkChapter, 'number' | 'title' | 'words'>>>([]);
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return typeof saved.fontSize === 'number' ? saved.fontSize : 16;
    } catch { return 16; }
  });
  const [fontFamily, setFontFamily] = useState<'serif' | 'georgia' | 'system'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return saved.fontFamily === 'georgia' || saved.fontFamily === 'system' ? saved.fontFamily : 'serif';
    } catch { return 'serif'; }
  });
  const [lineHeight, setLineHeight] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return typeof saved.lineHeight === 'number' ? saved.lineHeight : 1.75;
    } catch { return 1.75; }
  });
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dim' | 'dark'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return ['light', 'sepia', 'dim', 'dark'].includes(saved.theme) ? saved.theme : 'light';
    } catch { return 'light'; }
  });
  const [dropCaps, setDropCaps] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('blverse_reader_prefs') || '{}');
      return !!saved.dropCaps;
    } catch { return false; }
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
  const [fadeIn, setFadeIn] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [entireMode, setEntireMode] = useState(false);
  const [entireChapters, setEntireChapters] = useState<WorkChapter[] | null>(null);
  const restoringRef = useRef(false);
  const autosaveTimerRef = useRef<number | null>(null);
  const autosaveInFlightRef = useRef(false);
  const lastSavedRef = useRef<{ workId: string; chapter: number; pctRounded: number } | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [comments, setComments] = useState<WorkComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [mentionOpen, setMentionOpen] = useState<'comment' | 'reply' | null>(null);
  const [mentionQuery, setMentionQuery] = useState('');
  const [, setMentionResults] = useState<UserProfile[]>([]);
  const [, setMentionLoading] = useState(false);
  const [, setMentionIndex] = useState(0);
  const mentionTimerRef = useRef<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [postingComment, setPostingComment] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [kudosMessage, setKudosMessage] = useState<string | null>(null);
  const [kudosPulse, setKudosPulse] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const burstIdRef = useRef(1);
  const kudosBtnRef = useRef<HTMLButtonElement | null>(null);
  const commentPostBtnRef = useRef<HTMLButtonElement | null>(null);
  const replyPostBtnRef = useRef<HTMLButtonElement | null>(null);
  const number = Math.max(parseInt(chapterNumber || '1', 10) || 1, 1);
  const totalCh = (work?.chaptersTotal || work?.chaptersCount || 1);
  const progressPct = Math.max(0, Math.min(100, Math.round((number / totalCh) * 100)));

  const storageKey = useMemo(() => `reader:${workId}:${number}`, [workId, number]);
  const pageBg = useMemo(() => {
    if (theme === 'dark') return 'bg-neutral-950';
    if (theme === 'dim') return 'bg-neutral-900';
    if (theme === 'sepia') return 'bg-gradient-to-b from-amber-50 to-orange-50';
    return 'bg-gradient-to-b from-fuchsia-50 to-violet-50';
  }, [theme]);
  const cardBg = useMemo(() => {
    if (theme === 'dark') return 'bg-neutral-900 text-neutral-100';
    if (theme === 'dim') return 'bg-neutral-800 text-neutral-100';
    if (theme === 'sepia') return 'bg-amber-50/90 text-stone-900';
    return 'bg-white text-gray-900';
  }, [theme]);
  const subtleBorder = useMemo(() => (theme === 'light' ? 'border border-white/60' : 'border border-white/10'), [theme]);

  useEffect(() => {
    if (!readerMode) return;
    setShowSettings(false);
    setShowChapterList(false);
    setReaderUi(true);
  }, [readerMode]);

  useEffect(() => {
    if (!readerMode) return;
    if (!readerUi) return;
    const t = window.setTimeout(() => setReaderUi(false), 3500);
    return () => window.clearTimeout(t);
  }, [readerMode, readerUi]);

  // Generate or retrieve an anonymous ID for guests
  const getAnonId = () => {
    try {
      const existing = localStorage.getItem('anon_id');
      if (existing) return existing;
      const rnd = (typeof crypto !== 'undefined' && (crypto as any)?.randomUUID) ? (crypto as any).randomUUID() : `${Math.random().toString(36).slice(2)}${Date.now()}`;
      localStorage.setItem('anon_id', rnd);
      return rnd;
    } catch {
      return undefined;
    }
  };

  const parseMentionAtCaret = (val: string, caret: number) => {
    const left = val.slice(0, caret);
    const at = left.lastIndexOf('@');
    if (at === -1) return null;
    const before = at > 0 ? left[at - 1] : ' ';
    if (before && !/\s/.test(before)) return null;
    const frag = left.slice(at + 1);
    if (!/^[a-zA-Z0-9_]{0,20}$/.test(frag)) return null;
    return { query: frag };
  };

  const onComposerChange = (kind: 'comment' | 'reply', v: string, caret: number) => {
    if (kind === 'comment') setCommentText(v);
    else setReplyText(v);

    const parsed = parseMentionAtCaret(v, caret);
    if (!parsed) {
      setMentionOpen(null);
      setMentionQuery('');
      setMentionResults([]);
      setMentionIndex(0);
      return;
    }
    setMentionOpen(kind);
    setMentionQuery(parsed.query);
    setMentionIndex(0);
  };

  useEffect(() => {
    if (!mentionOpen) return;
    if (!user) return;

    if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
    const q = mentionQuery.trim();
    if (!q) {
      setMentionResults([]);
      setMentionLoading(false);
      return;
    }

    mentionTimerRef.current = window.setTimeout(() => {
      setMentionLoading(true);
      void searchUsers(q)
        .then((res) => setMentionResults(Array.isArray(res) ? res : []))
        .catch(() => setMentionResults([]))
        .finally(() => setMentionLoading(false));
    }, 180);

    return () => {
      if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
    };
  }, [mentionOpen, mentionQuery, user?._id]);

  const startEdit = (c: WorkComment) => {
    if (!user) {
      setActionError('Sign in to edit comments.');
      return;
    }
    setActionError(null);
    setCommentsError(null);
    setEditingId(c._id);
    setEditingText(c.content || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const onSaveEdit = async () => {
    if (!user) {
      setActionError('Sign in to edit comments.');
      return;
    }
    if (!editingId) return;
    if (savingEdit) return;
    if (!editingText.trim()) return;
    setSavingEdit(true);
    setActionError(null);
    try {
      await updateWorkComment(editingId, { content: editingText.trim() });
      cancelEdit();
      await refreshComments();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Failed to edit comment';
      setActionError(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const onDeleteComment = async (commentId: string) => {
    if (!user) {
      setActionError('Sign in to delete comments.');
      return;
    }
    if (deletingId) return;
    setDeletingId(commentId);
    setActionError(null);
    try {
      await deleteWorkComment(commentId);
      if (editingId === commentId) cancelEdit();
      await refreshComments();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Failed to delete comment';
      setActionError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const spawnBurst = (el: HTMLElement | null, kind: Burst['kind']) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2 + window.scrollX;
    const y = rect.top + rect.height / 2 + window.scrollY;
    const id = burstIdRef.current++;
    setBursts((prev) => [...prev, { id, x, y, kind }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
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
      // fetch canonical chapter and navigate if renumbered
      const targetNum = (editChapRenumber !== '' ? Number(editChapRenumber) : chapter.number) || chapter.number;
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
    } catch (e) {
    } finally {
      setSavingChapter(false);
    }
  };

  const onDeleteChapter = async () => {
    if (!work || !chapter) return;
    try {
      await deleteChapter(work._id, chapter.number);
      setConfirmDeleteChapter(false);
      // compute next chapter based on fresh list
      try {
        const meta = await listChaptersMeta(work._id);
        const nums = (meta.chapters as any[]).map((m: any) => m.number).sort((a, b) => a - b);
        if (!nums.length) {
          navigate(`/works/${work._id}`);
        } else {
          // pick nearest existing chapter <= current; fallback to last
          const fallback = nums[nums.length - 1];
          const target = nums.reduce((acc, n) => (n <= number ? n : acc), nums[0] ?? fallback) || fallback;
          navigate(`/works/${work._id}/chapters/${target}`);
        }
      } catch {
        navigate(`/works/${work._id}`);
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
      // fetch canonical work to refresh sidebar/header details
      try {
        const fresh = await getWork(work._id);
        setWork(fresh);
      } catch {}
      setShowEditWork(false);
    } catch (e) {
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
        // Treat missing resource as already deleted
        setConfirmDeleteWork(false);
        navigate('/works');
        return;
      }
      // Optional: surface a message if needed
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const w = await getWork(workId);
        if (!mounted) return;
        setWork(w);
        setFadeIn(false);

        // Load chapter list for dropdown and validate requested chapter before requesting it
        let nums: number[] = [];
        try {
          const meta = await listChaptersMeta(workId);
          if (!mounted) return;
          setChaptersMeta(meta.chapters as any);
          nums = (meta.chapters as any[]).map((m: any) => m.number).sort((a: number, b: number) => a - b);
        } catch {
          nums = [];
        }
        if (nums.length === 0) {
          setChapter(null);
          return;
        }
        const fallback = nums[0] || 1;
        const target = nums.length
          ? (nums.includes(number)
              ? number
              : nums.reduce((acc: number, n: number) => (n <= number ? n : acc), fallback) || fallback)
          : number;

        if (target !== number) {
          navigate(`/works/${workId}/chapters/${target}`, { replace: true });
          return;
        }

        const c = await getChapter(workId, number);
        if (!mounted) return;
        setChapter(c);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          navigate('/works', { replace: true });
          return;
        }
        setWork(null);
        setChapter(null);
      } finally {
        setLoading(false);
        // allow fade-in after content ready
        requestAnimationFrame(() => setFadeIn(true));
      }
    })();
    return () => { mounted = false; };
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
        setCommentsError('Failed to load comments');
      } finally {
        if (mounted) setCommentsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [workId, number, user?._id]);

  // Hide reader UI while scrolling (reader mode only)
  useEffect(() => {
    if (!readerMode) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setReaderUi(false);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true } as any);
    return () => window.removeEventListener('scroll', onScroll as any);
  }, [readerMode]);

  const refreshComments = async () => {
    if (!workId) return;
    setCommentsLoading(true);
    setCommentsError(null);
    setActionError(null);
    try {
      const res = await listWorkChapterComments(workId, number);
      setComments(res.items || []);
    } catch {
      setCommentsError('Failed to load comments');
    } finally {
      setCommentsLoading(false);
    }
  };

  const onPostComment = async () => {
    if (!user) {
      setActionError('Sign in to comment.');
      return;
    }
    if (!workId || postingComment) return;
    if (!commentText.trim()) return;
    setPostingComment(true);
    setActionError(null);
    try {
      await createWorkChapterComment(workId, number, { content: commentText.trim() });
      setCommentText('');
      setMentionOpen(null);
      spawnBurst(commentPostBtnRef.current, 'comment');
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Failed to post comment';
      setCommentsError(msg);
      return;
    } finally {
      setPostingComment(false);
    }

    try {
      await refreshComments();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Posted, but failed to refresh comments';
      setCommentsError(msg);
    }
  };

  const onPostReply = async () => {
    if (!user) {
      setActionError('Sign in to reply.');
      return;
    }
    if (!workId || postingComment) return;
    if (!replyTo || !replyText.trim()) return;
    setPostingComment(true);
    setActionError(null);
    try {
      await createWorkChapterComment(workId, number, { content: replyText.trim(), parentId: replyTo });
      setReplyText('');
      setReplyTo(null);
      setMentionOpen(null);
      spawnBurst(replyPostBtnRef.current, 'comment');
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Failed to post reply';
      setCommentsError(msg);
      return;
    } finally {
      setPostingComment(false);
    }

    try {
      await refreshComments();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Posted, but failed to refresh comments';
      setCommentsError(msg);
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
      setActionError('Failed to toggle like.');
    }
  };

  // Scroll handling: compute read progress within the reading surface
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
        // persist position
        try { localStorage.setItem(storageKey, JSON.stringify({ pct: p })); } catch {}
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
          const target = start + (Math.max(0, end - start)) * Math.min(1, Math.max(0, pct));
          window.scrollTo({ top: target, behavior: 'auto' });
        };
        const id = setTimeout(attempt, 50);
        return () => clearTimeout(id);
      } catch {}
    };

    (async () => {
      // 1) If logged in, try server progress first (may also redirect to last chapter)
      if (user) {
        try {
          const res = await getMyReadingProgressForWork(workId);
          if (cancelled) return;
          const progress = res.progress;
          if (progress?.lastChapterNumber && progress.lastChapterNumber !== number) {
            // Jump to saved chapter; the next mount will restore pct.
            navigate(`/works/${workId}/chapters/${progress.lastChapterNumber}`, { replace: true });
            return;
          }

          if (progress?.pct != null) {
            try { localStorage.setItem(storageKey, JSON.stringify({ pct: progress.pct })); } catch {}
          }
        } catch {
          // ignore and fall back to local
        }
      }

      // 2) Local fallback restore (also used for guests)
      restoreFromLocal();
    })().finally(() => {
      // allow a bit of time for scrollTo to happen before we start autosaving
      window.setTimeout(() => {
        if (!cancelled) restoringRef.current = false;
      }, 350);
    });

    return () => {
      cancelled = true;
      restoringRef.current = false;
    };
  }, [workId, number, user?._id, loading, storageKey]);

  // Autosave reading progress (debounced). Logged in => server, otherwise local only.
  useEffect(() => {
    if (!workId) return;
    if (loading) return;
    if (entireMode) return;
    if (restoringRef.current) return;

    const pct = Math.max(0, Math.min(1, readPct / 100));
    const pctRounded = Math.round(pct * 100);

    // Avoid spam: only save on significant change or chapter switch
    const last = lastSavedRef.current;
    if (last && last.workId === workId && last.chapter === number && Math.abs(last.pctRounded - pctRounded) < 2) {
      return;
    }

    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      if (!user) {
        // guests are already persisted to localStorage in onScroll
        lastSavedRef.current = { workId, chapter: number, pctRounded };
        return;
      }
      if (autosaveInFlightRef.current) return;
      autosaveInFlightRef.current = true;
      void upsertReadingProgress({ workId, chapterNumber: number, pct })
        .then(() => {
          lastSavedRef.current = { workId, chapter: number, pctRounded };
        })
        .catch(() => {
          // silent: keep local fallback only
        })
        .finally(() => {
          autosaveInFlightRef.current = false;
        });
    }, 900);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [readPct, workId, number, user?._id, loading, entireMode]);

  // Lifetime-unique read: dwell trigger
  useEffect(() => {
    if (loading || !work) return;
    const hitKey = `hit:${work._id}`;
    if (localStorage.getItem(hitKey)) return;
    const post = async () => {
      try {
        await recordHit(work._id, getAnonId());
        localStorage.setItem(hitKey, '1');
      } catch {}
    };
    const id = setTimeout(() => { void post(); }, 7000);
    return () => clearTimeout(id);
  }, [loading, work?._id]);

  // Lifetime-unique read: scroll threshold trigger (15%)
  useEffect(() => {
    if (!work) return;
    const hitKey = `hit:${work._id}`;
    if (localStorage.getItem(hitKey)) return;
    if (readPct >= 15) {
      (async () => {
        try {
          await recordHit(work._id, getAnonId());
          localStorage.setItem(hitKey, '1');
        } catch {}
      })();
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
        setKudosMessage('You already gave kudos to this work.');
      } else {
        setKudosMessage('Kudos given.');
        setKudosPulse(true);
        spawnBurst(kudosBtnRef.current, 'kudos');
        setWork((prev) => (prev ? { ...prev, kudosCount: (prev.kudosCount || 0) + 1 } : prev));
      }
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Failed to give kudos.';
      setActionError(msg);
    }
    // AO3 realism: do not auto-refresh counts
  };

  useEffect(() => {
    if (!kudosPulse) return;
    const t = window.setTimeout(() => setKudosPulse(false), 900);
    return () => window.clearTimeout(t);
  }, [kudosPulse]);

  const onBookmark = async () => {
    if (!work) return;
    try { await toggleBookmark(work._id); } catch {}
    // AO3 realism: do not auto-refresh counts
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
    const number = Math.max(1, Number(pubNumber || (work.chaptersCount || 0) + 1));
    const title = pubTitle?.trim() || `Chapter ${number}`;
    const content = pubContent?.trim() || '';
    const words = content ? content.split(/\s+/).filter(Boolean).length : 0;
    const chaptersTotal = pubTotal === '' ? undefined : Number(pubTotal);
    setPublishing(true);
    try {
      const ch = await addChapter(work._id, { number, title, content, words, chaptersTotal });
      setShowPublish(false);
      // refresh chapters meta for dropdown list
      try {
        const meta = await listChaptersMeta(work._id);
        setChaptersMeta(meta.chapters as any);
      } catch {}
      navigate(`/works/${work._id}/chapters/${ch.number}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (e) {
      // swallow
    } finally {
      setPublishing(false);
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

  return (
    <Layout>
      <div className={`min-h-screen ${pageBg} transition-colors relative overflow-hidden`}>
        <div className="pointer-events-none absolute inset-0 bl-sparkle-layer opacity-70" />
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-fuchsia-400/25 blur-3xl bl-float" />
        <div className="pointer-events-none absolute top-40 -right-24 w-80 h-80 rounded-full bg-indigo-400/22 blur-3xl bl-float2" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 w-96 h-96 rounded-full bg-violet-400/18 blur-3xl bl-float3" />

        <div className="relative max-w-4xl mx-auto pt-6 pb-24 px-3 sm:px-4">
        {bursts.map((b) => (
          <div
            key={b.id}
            className={`pointer-events-none fixed left-0 top-0 w-0 h-0 z-50 ${b.kind === 'kudos' ? 'bl-burst-kudos' : 'bl-burst-comment'}`}
            style={{ transform: `translate3d(${b.x}px, ${b.y}px, 0)` }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="bl-burst-p" style={{ ['--i' as any]: i }} />
            ))}
          </div>
        ))}
        {loading ? (
          <div className="py-16 text-center text-gray-500">Loading…</div>
        ) : !work ? (
          <div className="py-16 text-center text-gray-500">Not found</div>
        ) : (
          <>
            {!readerMode && (
            <div className="relative h-56 rounded-3xl overflow-hidden mb-4 bl-hero">
              {work.coverImage ? (
                <img src={resolveMediaUrl(work.coverImage)} alt={work.title} className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-200 to-violet-200" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
              <div className="absolute inset-0 bl-hero-glitter" />
              <div className="absolute top-3 left-3">
                <Link to="/works" className="px-3 py-1.5 rounded-full bg-white/80 backdrop-blur text-gray-800 text-sm shadow hover:bg-white transition-transform hover:-translate-y-0.5 active:translate-y-0">← Back</Link>
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                <div className="min-w-0">
                  <div className="text-white text-2xl font-bold truncate">{work.title}</div>
                  <div className="text-white/90 text-sm truncate">by {work.author?.username || 'Anonymous'}</div>
                </div>
                <div className="flex items-center gap-2">
                  {user && work.author?._id === user._id && (
                    <>
                      <button onClick={openEditWork} className="px-3 py-1.5 rounded-full border text-sm bg-white/80 backdrop-blur hover:bg-white transition-transform hover:-translate-y-0.5 active:translate-y-0">Edit work</button>
                      <button onClick={() => setConfirmDeleteWork(true)} className="px-3 py-1.5 rounded-full border text-sm bg-white/80 backdrop-blur hover:bg-white transition-transform hover:-translate-y-0.5 active:translate-y-0">Delete work</button>
                    </>
                  )}
                  {chapter && (
                    <button onClick={next} className="hidden sm:inline-flex px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white text-sm font-semibold shadow hover:shadow-xl transition-transform hover:-translate-y-0.5 active:translate-y-0">Next chapter</button>
                  )}
                </div>
              </div>
            </div>
            )}

            <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-4">
              <div className="h-full bg-gradient-to-r from-indigo-600 to-fuchsia-600" style={{ width: `${progressPct}%` }} />
            </div>

            {!readerMode && work.summary && (
              <details className="mt-3 rounded-xl border bg-white p-3">
                <summary className="cursor-pointer text-sm font-medium text-gray-800">Summary</summary>
                <div className="mt-1 text-sm text-gray-800 whitespace-pre-wrap">{work.summary}</div>
              </details>
            )}

            <div className="mt-4 border-t pt-4">
              {/* Inline mini header panel (replaces old controls box) */}
              {!readerMode && (
                <div className={`mb-3 rounded-3xl bg-white/80 backdrop-blur border border-white/70 shadow-xl p-3 ${theme === 'dark' || theme === 'dim' ? 'bg-neutral-900/80 text-neutral-100 border-white/10' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{work.title}</div>
                      {chapter ? (
                        <div className="text-xs text-gray-600 truncate">Ch {number}{chapter?.title ? `: ${chapter.title}` : ''}</div>
                      ) : (
                        <div className="text-xs text-gray-600 truncate">No chapters yet</div>
                      )}
                    </div>
                    <button onClick={() => setShowSettings(true)} className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0" aria-label="Reading settings">Aa</button>
                    <button
                      onClick={() => {
                        setReaderMode(true);
                        setReaderUi(true);
                      }}
                      className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                      Reader mode
                    </button>
                    {user && work.author?._id === user._id && (
                      <div className="flex items-center gap-2">
                        <button onClick={openPublish} className="px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white text-sm shadow hover:shadow-xl transition-transform hover:-translate-y-0.5 active:translate-y-0">Publish</button>
                        {chapter && (
                          <>
                            <button onClick={openEditChapter} className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0">Edit ch.</button>
                            <button onClick={() => setConfirmDeleteChapter(true)} className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0">Delete ch.</button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-600">
                    <div className="flex items-center gap-2">
                      <button className="px-2.5 py-1 rounded-full border" onClick={() => setFontSize((s) => Math.max(14, s - 1))}>A-</button>
                      <button className="px-2.5 py-1 rounded-full border" onClick={() => setFontSize((s) => Math.min(22, s + 1))}>A+</button>
                      <button onClick={() => setDropCaps((v)=>!v)} className="px-2.5 py-1 rounded-full border">Drop caps</button>
                    </div>
                    <label className="inline-flex items-center gap-2 select-none">
                      <span>Entire work</span>
                      <input type="checkbox" className="scale-110 accent-fuchsia-600" checked={entireMode} onChange={onToggleEntire} />
                    </label>
                  </div>
                </div>
              )}

              {!readerMode && chapter && (
              <div className="flex items-center justify-between mb-2">
                <div className="text-lg font-semibold">Chapter {chapter.number}: {chapter.title || 'Untitled'}</div>
                <div className="text-xs text-gray-500">Words: {chapter.words}</div>
              </div>
              )}
              {!entireMode ? (
                <div
                  ref={contentRef}
                  onClick={() => {
                    if (!readerMode) return;
                    setReaderUi((v) => !v);
                  }}
                  className={`rounded-2xl shadow ${cardBg} ${subtleBorder} transition-all duration-500 ${fadeIn ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'} ${readerMode ? 'cursor-pointer' : ''}`}
                >
                  <article
                    className={`prose max-w-none whitespace-pre-wrap ${theme === 'light' ? 'prose-neutral' : theme === 'sepia' ? 'prose-stone' : ''}`}
                    style={{ fontSize: `${fontSize}px`, lineHeight, fontFamily: fontFamily === 'system' ? 'ui-sans-serif, system-ui, -apple-system' : fontFamily === 'georgia' ? 'Georgia, Cambria, Times New Roman, Times, serif' : 'ui-serif, Georgia, Cambria, Times New Roman, Times, serif' }}
                  >
                    <div className={`p-5 md:p-6 ${dropCaps ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left first-letter:leading-[0.8]' : ''}`}>
                      {chapter?.content || ''}
                    </div>
                  </article>
                </div>
              ) : (
                <div className="space-y-6">
                  {(entireChapters || []).map((ch) => (
                    <section key={ch._id} className={`rounded-2xl p-4 shadow ${cardBg} ${subtleBorder}`}>
                      <div className="mb-2 text-base font-semibold">Chapter {ch.number}{ch.title ? `: ${ch.title}` : ''}</div>
                      <article className="prose max-w-none whitespace-pre-wrap" style={{ fontSize: `${fontSize}px`, lineHeight, fontFamily: fontFamily === 'system' ? 'ui-sans-serif, system-ui, -apple-system' : fontFamily === 'georgia' ? 'Georgia, Cambria, Times New Roman, Times, serif' : 'ui-serif, Georgia, Cambria, Times New Roman, Times, serif' }}>
                        <div className={`p-4 ${dropCaps ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left first-letter:leading-[0.8]' : ''}`}>
                          {ch.content}
                        </div>
                      </article>
                    </section>
                  ))}
                  {!entireChapters && (
                    <div className="text-sm text-gray-500">Loading entire work…</div>
                  )}
                </div>
              )}
            </div>

            {!readerMode && chapter && (
            <div className="mt-6 flex items-center justify-between">
              <button onClick={prev} className="px-4 py-1.5 rounded-full border disabled:opacity-50" disabled={number <= 1}>« Previous</button>
              <div className="text-xs text-gray-600">{number} / {work.chaptersTotal || work.chaptersCount || 1}</div>
              <button onClick={next} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50" disabled={number >= (work.chaptersTotal || work.chaptersCount || 1)}>Next »</button>
            </div>
            )}

            {!readerMode && (
            <div className="mt-6 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  ref={kudosBtnRef}
                  onClick={onKudos}
                  className={`relative px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow ${kudosPulse ? 'animate-pulse' : ''}`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart size={16} className={kudosPulse ? 'scale-110' : ''} />
                    Give Kudos
                  </span>
                  {kudosPulse && (
                    <span className="pointer-events-none absolute -top-2 -right-2 inline-flex items-center justify-center w-6 h-6 rounded-full bg-pink-500 text-white text-xs font-semibold shadow">
                      +1
                    </span>
                  )}
                </button>
                <button onClick={onBookmark} className="px-4 py-1.5 rounded-full border bg-white hover:bg-gray-50">Bookmark</button>
                <div className="text-xs text-gray-500">(Counts update on refresh)</div>
              </div>

              {(kudosMessage || actionError) && (
                <div className={`text-sm ${actionError ? 'text-red-600' : 'text-emerald-600'}`}>
                  {actionError ? actionError : kudosMessage}
                </div>
              )}
            </div>
            )}

            {!readerMode && (
            <div className="mt-6 text-xs text-gray-600 flex flex-wrap gap-3">
              <span>Words: {work.words}</span>
              <span>Chapters: {work.chaptersCount}/{work.chaptersTotal || work.chaptersCount}</span>
              <span>Kudos: {work.kudosCount}</span>
              <span>Bookmarks: {work.bookmarksCount}</span>
              <span>Hits: {work.hitsCount}</span>
              <span>Updated: {new Date(work.updatedAt).toLocaleDateString()}</span>
            </div>
            )}

            {!readerMode && !entireMode && chapter && (
              <div className="mt-8">
                <div className="relative rounded-3xl p-[2px] bl-candy-border shadow-xl">
                  <div className="relative rounded-3xl bg-white/85 backdrop-blur overflow-hidden bl-glow">
                    <div className="absolute -top-14 -left-14 w-56 h-56 rounded-full bg-fuchsia-400/25 blur-3xl" />
                    <div className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full bg-indigo-400/25 blur-3xl" />
                    <div className="absolute top-10 right-10 w-40 h-40 rounded-full bg-violet-400/20 blur-3xl" />

                    <div className="px-4 py-3 bg-gradient-to-r from-white/70 via-fuchsia-50/80 to-indigo-50/80 border-b border-white/40">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white flex items-center justify-center shadow">
                            <MessageCircle size={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-base font-semibold leading-tight">Comments</div>
                            <div className="text-xs text-gray-500">Chapter {number}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-700 bg-white/80 border border-white/60 rounded-full px-3 py-1 shadow-sm">
                            <Sparkles size={14} />
                            {comments.length}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 relative">
                  {!user ? (
                    <div className="text-sm text-gray-600">Sign in to comment.</div>
                  ) : (
                    <div className="space-y-2">
                      <div className="rounded-2xl border border-white/70 bg-gradient-to-br from-white/70 via-fuchsia-50/70 to-indigo-50/70 p-3 shadow-lg">
                        <textarea
                          value={commentText}
                          onChange={(e) => onComposerChange('comment', e.target.value, e.currentTarget.selectionStart ?? e.target.value.length)}
                          className="w-full bg-transparent outline-none text-sm h-24 resize-none"
                          placeholder="Share your thoughts… (use @username to mention)"
                        />
                        <div className="mt-2 flex items-center justify-between">
                          <div className="text-xs text-gray-600">Be kind. Spoilers: label them.</div>
                          <button
                            ref={commentPostBtnRef}
                            onClick={onPostComment}
                            disabled={postingComment || !commentText.trim()}
                            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50 shadow inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5 active:translate-y-0"
                          >
                            <Send size={16} />
                            {postingComment ? 'Posting…' : 'Post'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {actionError && <div className="mt-3 text-sm text-red-600">{actionError}</div>}
                  {commentsError && <div className="mt-3 text-sm text-red-600">{commentsError}</div>}

                  <div className="mt-3">
                    {commentsLoading ? (
                      <div className="text-sm text-gray-600">Loading…</div>
                    ) : comments.length === 0 ? (
                      <div className="rounded-2xl border bg-gradient-to-b from-white to-gray-50 p-6 text-center">
                        <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-r from-fuchsia-100 to-indigo-100 flex items-center justify-center text-indigo-700">
                          <MessageCircle size={22} />
                        </div>
                        <div className="mt-3 text-sm font-semibold text-gray-900">No comments yet</div>
                        <div className="mt-1 text-sm text-gray-600">Start the conversation for this chapter.</div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-white/60 bg-gradient-to-b from-white/70 to-gray-50/60 p-3 shadow-inner">
                        <div className="space-y-3">
                        {comments.map((c) => (
                          <div key={c._id} className="rounded-2xl border border-white/70 bg-white/85 backdrop-blur p-4 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="flex items-start gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold">
                                {(c.user?.username?.[0] || 'U').toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold truncate">{c.user?.profile?.fullName || c.user?.username || 'Anonymous'}</div>
                                    <div className="text-xs text-gray-500">{new Date(c.createdAt).toLocaleString()}</div>
                                  </div>
                                </div>
                                {editingId === c._id ? (
                                  <div className="mt-2">
                                    <textarea
                                      value={editingText}
                                      onChange={(e) => setEditingText(e.target.value)}
                                      className="w-full rounded-xl border bg-white/80 px-3 py-2 text-sm outline-none h-24 resize-none"
                                    />
                                    <div className="mt-2 flex items-center justify-end gap-2">
                                      <button
                                        onClick={cancelEdit}
                                        className="px-3 py-1.5 rounded-full border bg-white hover:bg-gray-50"
                                        disabled={savingEdit}
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        onClick={() => void onSaveEdit()}
                                        className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50 shadow"
                                        disabled={savingEdit || !editingText.trim()}
                                      >
                                        {savingEdit ? 'Saving…' : 'Save'}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-2 text-sm whitespace-pre-wrap text-gray-800">{c.content}</div>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                  <button
                                    onClick={() => void onToggleLike(c._id)}
                                    className={`px-3 py-1 rounded-full text-xs border transition-all hover:-translate-y-0.5 active:translate-y-0 ${c.likedByMe ? 'bg-pink-50/80 border-pink-200 text-pink-700 shadow-sm' : 'bg-white/80 border-white/70 hover:bg-white shadow-sm'}`}
                                    disabled={!user}
                                  >
                                    {c.likedByMe ? 'Liked' : 'Like'} • {c.likesCount || 0}
                                  </button>
                                  <button
                                    onClick={() => {
                                      setReplyTo(c._id);
                                      setReplyText('');
                                      setMentionOpen(null);
                                    }}
                                    className="px-3 py-1 rounded-full text-xs border border-white/70 bg-white/80 hover:bg-white shadow-sm inline-flex items-center gap-1 transition-transform hover:-translate-y-0.5 active:translate-y-0"
                                    disabled={!user}
                                  >
                                    <CornerDownRight size={14} />
                                    Reply
                                  </button>
                                  {user && c.user?._id === user._id && (
                                    <>
                                      <button
                                        onClick={() => startEdit(c)}
                                        className="px-3 py-1 rounded-full text-xs border border-white/70 bg-white/80 hover:bg-white shadow-sm"
                                        disabled={!!editingId || deletingId === c._id}
                                      >
                                        Edit
                                      </button>
                                      <button
                                        onClick={() => {
                                          if (window.confirm('Delete this comment? Replies will also be deleted.')) void onDeleteComment(c._id);
                                        }}
                                        className="px-3 py-1 rounded-full text-xs border border-red-200 bg-red-50/80 text-red-700 hover:bg-red-100 shadow-sm disabled:opacity-50"
                                        disabled={deletingId === c._id}
                                      >
                                        {deletingId === c._id ? 'Deleting…' : 'Delete'}
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {replyTo === c._id && user && (
                              <div className="mt-4 ml-12 rounded-2xl border border-white/70 bg-gradient-to-br from-white/70 via-fuchsia-50/70 to-indigo-50/70 p-3 shadow-lg">
                                <textarea
                                  value={replyText}
                                  onChange={(e) => onComposerChange('reply', e.target.value, e.currentTarget.selectionStart ?? e.target.value.length)}
                                  className="w-full bg-transparent outline-none text-sm h-20 resize-none"
                                  placeholder="Write a reply…"
                                />
                                <div className="mt-2 flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setReplyTo(null);
                                      setReplyText('');
                                      setMentionOpen(null);
                                    }}
                                    className="px-3 py-1.5 rounded-full border bg-white hover:bg-gray-50"
                                    disabled={postingComment}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    ref={replyPostBtnRef}
                                    onClick={onPostReply}
                                    disabled={postingComment || !replyText.trim()}
                                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50 shadow"
                                  >
                                    {postingComment ? 'Posting…' : 'Post reply'}
                                  </button>
                                </div>
                              </div>
                            )}

                            {c.replies && c.replies.length > 0 && (
                              <div className="mt-4 ml-12 pl-4 border-l-2 border-dashed border-fuchsia-300/70 space-y-2">
                                {c.replies.map((r) => (
                                  <div key={r._id} className="rounded-2xl border border-white/70 bg-white/85 backdrop-blur p-4 shadow-lg hover:shadow-xl transition-shadow">
                                    <div className="flex items-start gap-3">
                                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-slate-500 to-gray-700 flex items-center justify-center text-white text-xs font-semibold">
                                        {(r.user?.username?.[0] || 'U').toUpperCase()}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="min-w-0">
                                            <div className="text-sm font-semibold truncate">{r.user?.profile?.fullName || r.user?.username || 'Anonymous'}</div>
                                            <div className="text-xs text-gray-500">{new Date(r.createdAt).toLocaleString()}</div>
                                          </div>
                                        </div>
                                        {editingId === r._id ? (
                                          <div className="mt-2">
                                            <textarea
                                              value={editingText}
                                              onChange={(e) => setEditingText(e.target.value)}
                                              className="w-full rounded-xl border bg-white/80 px-3 py-2 text-sm outline-none h-20 resize-none"
                                            />
                                            <div className="mt-2 flex items-center justify-end gap-2">
                                              <button
                                                onClick={cancelEdit}
                                                className="px-3 py-1.5 rounded-full border bg-white hover:bg-gray-50"
                                                disabled={savingEdit}
                                              >
                                                Cancel
                                              </button>
                                              <button
                                                onClick={() => void onSaveEdit()}
                                                className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50 shadow"
                                                disabled={savingEdit || !editingText.trim()}
                                              >
                                                {savingEdit ? 'Saving…' : 'Save'}
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="mt-2 text-sm whitespace-pre-wrap text-gray-800">{r.content}</div>
                                        )}

                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                          <button
                                            onClick={() => void onToggleLike(r._id)}
                                            className={`px-3 py-1 rounded-full text-xs border transition-all hover:-translate-y-0.5 active:translate-y-0 ${r.likedByMe ? 'bg-pink-50/80 border-pink-200 text-pink-700 shadow-sm' : 'bg-white/80 border-white/70 hover:bg-white shadow-sm'}`}
                                            disabled={!user}
                                          >
                                            {r.likedByMe ? 'Liked' : 'Like'} • {r.likesCount || 0}
                                          </button>
                                          <button
                                            onClick={() => {
                                              setReplyTo(r._id);
                                              setReplyText('');
                                            }}
                                            className="px-3 py-1 rounded-full text-xs border border-white/70 bg-white/80 hover:bg-white shadow-sm inline-flex items-center gap-1 transition-transform hover:-translate-y-0.5 active:translate-y-0"
                                            disabled={!user}
                                          >
                                            <CornerDownRight size={14} />
                                            Reply
                                          </button>
                                          {user && r.user?._id === user._id && (
                                            <>
                                              <button
                                                onClick={() => startEdit(r)}
                                                className="px-3 py-1 rounded-full text-xs border border-white/70 bg-white/80 hover:bg-white shadow-sm"
                                                disabled={!!editingId || deletingId === r._id}
                                              >
                                                Edit
                                              </button>
                                              <button
                                                onClick={() => {
                                                  if (window.confirm('Delete this reply?')) void onDeleteComment(r._id);
                                                }}
                                                className="px-3 py-1 rounded-full text-xs border border-red-200 bg-red-50/80 text-red-700 hover:bg-red-100 shadow-sm disabled:opacity-50"
                                                disabled={deletingId === r._id}
                                              >
                                                {deletingId === r._id ? 'Deleting…' : 'Delete'}
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                        </div>
                      </div>
                    )}
                  </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selection highlight styling */}
            <style>{`
              .prose ::selection { background: rgba(168,85,247,0.25); }
              @keyframes blCandyShift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
              .bl-candy-border { background: linear-gradient(90deg, rgba(236,72,153,.75), rgba(99,102,241,.75), rgba(168,85,247,.75), rgba(236,72,153,.75)); background-size: 300% 300%; animation: blCandyShift 6s ease-in-out infinite; }
              .bl-glow { box-shadow: 0 10px 30px rgba(236,72,153,.18), 0 10px 35px rgba(99,102,241,.12); }
              @keyframes blFloat { 0% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-14px,0); } 100% { transform: translate3d(0,0,0); } }
              @keyframes blFloat2 { 0% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-20px,0); } 100% { transform: translate3d(0,0,0); } }
              @keyframes blFloat3 { 0% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-10px,0); } 100% { transform: translate3d(0,0,0); } }
              .bl-float { animation: blFloat 8s ease-in-out infinite; }
              .bl-float2 { animation: blFloat2 10s ease-in-out infinite; }
              .bl-float3 { animation: blFloat3 7s ease-in-out infinite; }
              @keyframes blTwinkle { 0% { opacity: .35; transform: translate3d(0,0,0) scale(1); } 50% { opacity: .7; transform: translate3d(6px,-8px,0) scale(1.03); } 100% { opacity: .35; transform: translate3d(0,0,0) scale(1); } }
              .bl-sparkle-layer { background-image: radial-gradient(circle at 20% 30%, rgba(255,255,255,.55) 0 1px, transparent 2px), radial-gradient(circle at 70% 20%, rgba(255,255,255,.45) 0 1px, transparent 2px), radial-gradient(circle at 40% 80%, rgba(255,255,255,.4) 0 1px, transparent 2px), radial-gradient(circle at 85% 70%, rgba(255,255,255,.35) 0 1px, transparent 2px); background-size: 260px 260px; animation: blTwinkle 9s ease-in-out infinite; mix-blend-mode: soft-light; }
              .bl-hero { box-shadow: 0 20px 60px rgba(236,72,153,.22), 0 18px 55px rgba(99,102,241,.18); }
              @keyframes blGlitter { 0% { opacity: .2; } 50% { opacity: .55; } 100% { opacity: .2; } }
              .bl-hero-glitter { background-image: radial-gradient(circle at 20% 20%, rgba(255,255,255,.55), transparent 35%), radial-gradient(circle at 80% 30%, rgba(255,255,255,.35), transparent 40%), radial-gradient(circle at 60% 85%, rgba(255,255,255,.25), transparent 40%); animation: blGlitter 6s ease-in-out infinite; mix-blend-mode: screen; }

              @keyframes blBurstP {
                0% { opacity: 0; transform: translate3d(0,0,0) scale(.6); filter: blur(0px); }
                10% { opacity: 1; }
                100% { opacity: 0; transform: translate3d(calc(cos(var(--a)) * var(--d)), calc(sin(var(--a)) * var(--d)), 0) scale(1.15); filter: blur(0.2px); }
              }
              .bl-burst-p {
                position: absolute;
                left: 0;
                top: 0;
                width: 10px;
                height: 10px;
                border-radius: 9999px;
                --a: calc((var(--i) * 30deg));
                --d: 54px;
                animation: blBurstP 900ms ease-out forwards;
              }
              .bl-burst-kudos .bl-burst-p {
                background: radial-gradient(circle at 30% 30%, rgba(255,255,255,.95), rgba(236,72,153,.95));
                box-shadow: 0 6px 18px rgba(236,72,153,.35);
              }
              .bl-burst-comment .bl-burst-p {
                background: radial-gradient(circle at 30% 30%, rgba(255,255,255,.95), rgba(99,102,241,.95));
                box-shadow: 0 6px 18px rgba(99,102,241,.28);
              }
            `}</style>

            {/* Reader mode: mobile tap zones + overlay controls */}
            {readerMode && (
              <>
                <div className="sm:hidden fixed inset-0 z-40 pointer-events-none">
                  <div className="absolute inset-y-0 left-0 w-[20%] pointer-events-auto" onClick={prev} />
                  <div className="absolute inset-y-0 right-0 w-[20%] pointer-events-auto" onClick={next} />
                </div>

                <div className={`fixed left-3 right-3 bottom-4 z-50 transition-all duration-300 ${readerUi ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
                  <div className="rounded-3xl p-[2px] bl-candy-border shadow-xl">
                    <div className="rounded-3xl bg-white/80 backdrop-blur border border-white/70 px-3 py-2 bl-glow">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setReaderMode(false)}
                          className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm"
                        >
                          Exit
                        </button>
                        <div className="text-xs text-gray-700 truncate">Ch {number}{chapter?.title ? `: ${chapter.title}` : ''}</div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setShowSettings(true)} className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm">Aa</button>
                          <button onClick={prev} className="px-3 py-1.5 rounded-full border border-white/70 bg-white/70 hover:bg-white text-sm shadow-sm">Prev</button>
                          <button onClick={next} className="px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white text-sm shadow">Next</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
        </div>

        {/* Floating settings panel */}
        {showSettings && (
          <div className="fixed right-3 md:right-6 bottom-24 z-50 w-[92vw] max-w-sm rounded-2xl bg-white shadow-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Reading settings</div>
              <button onClick={() => setShowSettings(false)} className="text-sm px-2 py-0.5 rounded-full border">Close</button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <div className="flex items-center justify-between"><span>Font size</span><span className="tabular-nums">{fontSize}px</span></div>
                <input type="range" min={14} max={22} value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10))} className="w-full accent-fuchsia-600" />
              </div>
              <div>
                <div className="flex items-center justify-between"><span>Line height</span><span>{lineHeight.toFixed(2)}</span></div>
                <input type="range" min={1.4} max={2.0} step={0.05} value={lineHeight} onChange={(e) => setLineHeight(parseFloat(e.target.value))} className="w-full accent-fuchsia-600" />
              </div>
              <div>
                <label className="block mb-1">Font family</label>
                <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value as any)} className="w-full border rounded-lg px-2 py-1">
                  <option value="serif">Serif (Reader)</option>
                  <option value="georgia">Georgia</option>
                  <option value="system">System</option>
                </select>
              </div>
              <div>
                <label className="block mb-1">Theme</label>
                <div className="grid grid-cols-4 gap-2">
                  <button onClick={() => setTheme('light')} className={`px-3 py-1.5 rounded-lg border ${theme === 'light' ? 'ring-2 ring-fuchsia-500 bg-gradient-to-r from-fuchsia-100 to-violet-100' : ''}`}>Light</button>
                  <button onClick={() => setTheme('sepia')} className={`px-3 py-1.5 rounded-lg border ${theme === 'sepia' ? 'ring-2 ring-fuchsia-500 bg-amber-100 text-stone-900' : ''}`}>Sepia</button>
                  <button onClick={() => setTheme('dim')} className={`px-3 py-1.5 rounded-lg border ${theme === 'dim' ? 'ring-2 ring-fuchsia-500 bg-neutral-800 text-white' : ''}`}>Dim</button>
                  <button onClick={() => setTheme('dark')} className={`px-3 py-1.5 rounded-lg border ${theme === 'dark' ? 'ring-2 ring-fuchsia-500 bg-black text-white' : ''}`}>Dark</button>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 select-none">
                <input type="checkbox" className="accent-fuchsia-600" checked={dropCaps} onChange={(e) => setDropCaps(e.target.checked)} />
                <span>Enable drop caps</span>
              </label>
            </div>
          </div>
        )}

        {/* Side tap navigation zones */}
        {!loading && work && !entireMode && !readerMode && (
          <>
            <button aria-label="Previous" onClick={prev} className="fixed inset-y-16 md:inset-y-20 left-0 w-1/5 max-w-[160px] bg-black/0 hover:bg-black/5 transition-colors" />
            <button aria-label="Next" onClick={next} className="fixed inset-y-16 md:inset-y-20 right-0 w-1/5 max-w-[160px] bg-black/0 hover:bg-black/5 transition-colors" />
          </>
        )}

        {/* Sticky bottom navigation */}
        {!loading && work && !readerMode && (
          <div className="fixed bottom-0 left-0 right-0 z-40">
            <div className="mx-auto max-w-4xl px-3 pb-4">
              <div className="rounded-2xl bg-white/90 backdrop-blur border shadow flex items-center justify-between px-2 py-1">
                <button onClick={prev} disabled={number <= 1} className="px-3 py-1.5 rounded-full border disabled:opacity-50">Prev</button>
                <div className="text-xs text-gray-700">Ch {number} • {readPct}% read</div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowChapterList((v) => !v)} className="px-3 py-1.5 rounded-full border">Chapters</button>
                  <button onClick={next} disabled={number >= (work.chaptersTotal || work.chaptersCount || 1)} className="px-3 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white disabled:opacity-50">Next</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chapter list popover */}
        {showChapterList && (
          <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setShowChapterList(false)}>
            <div className="absolute bottom-0 left-0 right-0 mx-auto max-w-4xl bg-white rounded-t-2xl p-3 shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold">Chapters</div>
                <button onClick={() => setShowChapterList(false)} className="px-2 py-0.5 rounded-full border text-sm">Close</button>
              </div>
              <div className="max-h-[45vh] overflow-y-auto divide-y">
                {chaptersMeta.map((m) => (
                  <button key={m.number} onClick={() => { setShowChapterList(false); navigate(`/works/${work!._id}/chapters/${m.number}`); }} className="w-full text-left px-2 py-2 hover:bg-fuchsia-50 rounded">
                    <div className="text-sm font-medium">Chapter {m.number}{m.title ? `: ${m.title}` : ''}</div>
                    {m.words ? <div className="text-xs text-gray-500">{m.words} words</div> : null}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Publish chapter modal (for authors) */}
        {showPublish && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => !publishing && setShowPublish(false)}>
            <div className="w-full max-w-lg bg-white rounded-t-2xl md:rounded-2xl shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-lg font-semibold">Publish new chapter</div>
                <button disabled={publishing} onClick={() => setShowPublish(false)} className="px-2 py-0.5 rounded-full border text-sm">Close</button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <label className="text-sm">
                  <span className="block mb-1">Chapter number</span>
                  <input type="number" min={1} value={pubNumber ?? ''} onChange={(e) => setPubNumber(e.target.value ? parseInt(e.target.value, 10) : null)} className="w-full border rounded-lg px-3 py-2" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Title</span>
                  <input type="text" value={pubTitle} onChange={(e) => setPubTitle(e.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="Optional title" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Content</span>
                  <textarea value={pubContent} onChange={(e) => setPubContent(e.target.value)} className="w-full border rounded-lg px-3 py-2 h-40" placeholder="Write or paste your chapter content here..." />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Total chapters (optional)</span>
                  <input type="number" min={1} value={pubTotal} onChange={(e) => setPubTotal(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1))} className="w-full border rounded-lg px-3 py-2" />
                </label>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button disabled={publishing} onClick={() => setShowPublish(false)} className="px-3 py-1.5 rounded-full border">Cancel</button>
                <button disabled={publishing} onClick={onPublish} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white">{publishing ? 'Publishing…' : 'Publish'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Edit chapter modal */}
        {showEditChapter && chapter && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => !savingChapter && setShowEditChapter(false)}>
            <div className="w-full max-w-lg bg-white rounded-t-2xl md:rounded-2xl shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-lg font-semibold">Edit chapter</div>
                <button disabled={savingChapter} onClick={() => setShowEditChapter(false)} className="px-2 py-0.5 rounded-full border text-sm">Close</button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <label className="text-sm">
                  <span className="block mb-1">Chapter number</span>
                  <input type="number" min={1} value={editChapRenumber === '' ? '' : Number(editChapRenumber)} onChange={(e) => setEditChapRenumber(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1))} className="w-full border rounded-lg px-3 py-2" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Title</span>
                  <input type="text" value={editChapTitle} onChange={(e) => setEditChapTitle(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Content</span>
                  <textarea value={editChapContent} onChange={(e) => setEditChapContent(e.target.value)} className="w-full border rounded-lg px-3 py-2 h-48" />
                </label>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button disabled={savingChapter} onClick={() => setShowEditChapter(false)} className="px-3 py-1.5 rounded-full border">Cancel</button>
                <button disabled={savingChapter} onClick={onSaveChapter} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white">{savingChapter ? 'Saving…' : 'Save'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm delete chapter */}
        {confirmDeleteChapter && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => setConfirmDeleteChapter(false)}>
            <div className="w-full max-w-md bg-white rounded-t-2xl md:rounded-2xl shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="text-lg font-semibold mb-2">Delete this chapter?</div>
              <div className="text-sm text-gray-600">This action cannot be undone.</div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button onClick={() => setConfirmDeleteChapter(false)} className="px-3 py-1.5 rounded-full border">Cancel</button>
                <button onClick={onDeleteChapter} className="px-4 py-1.5 rounded-full bg-red-600 text-white">Delete</button>
              </div>
            </div>
          </div>
        )}

        {/* Edit work modal */}
        {showEditWork && work && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => !savingWork && setShowEditWork(false)}>
            <div className="w-full max-w-lg bg-white rounded-t-2xl md:rounded-2xl shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-lg font-semibold">Edit work</div>
                <button disabled={savingWork} onClick={() => setShowEditWork(false)} className="px-2 py-0.5 rounded-full border text-sm">Close</button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <label className="text-sm">
                  <span className="block mb-1">Title</span>
                  <input type="text" value={editWorkTitle} onChange={(e) => setEditWorkTitle(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Summary</span>
                  <textarea value={editWorkSummary} onChange={(e) => setEditWorkSummary(e.target.value)} className="w-full border rounded-lg px-3 py-2 h-40" />
                </label>
                <label className="text-sm">
                  <span className="block mb-1">Total chapters (optional)</span>
                  <input type="number" min={1} value={editWorkTotal} onChange={(e) => setEditWorkTotal(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1))} className="w-full border rounded-lg px-3 py-2" />
                </label>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button disabled={savingWork} onClick={() => setShowEditWork(false)} className="px-3 py-1.5 rounded-full border">Cancel</button>
                <button disabled={savingWork} onClick={onSaveWork} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white">{savingWork ? 'Saving…' : 'Save'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm delete work */}
        {confirmDeleteWork && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => setConfirmDeleteWork(false)}>
            <div className="w-full max-w-md bg-white rounded-t-2xl md:rounded-2xl shadow-2xl p-4" onClick={(e) => e.stopPropagation()}>
              <div className="text-lg font-semibold mb-2">Delete this work?</div>
              <div className="text-sm text-gray-600">All chapters will be removed. This action cannot be undone.</div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button onClick={() => setConfirmDeleteWork(false)} className="px-3 py-1.5 rounded-full border">Cancel</button>
                <button onClick={onDeleteWork} className="px-4 py-1.5 rounded-full bg-red-600 text-white">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
