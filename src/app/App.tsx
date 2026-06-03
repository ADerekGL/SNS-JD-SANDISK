import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import NotesViewer from './components/NotesViewer';
import AITutor from './components/AITutor';
import WeakPoints from './components/WeakPoints';
import Archive from './components/Archive';
import GeometryLabRevised from './components/GeometryLabRevised';
import AITeacherV3 from './components/AITeacherV3';
import {
  courseSession,
  initialNotes,
  initialTutorMessages,
  initialWeakPoints,
  memorySessions as seedMemorySessions,
  NoteItem,
  TutorMessage,
  ViewId,
  WeakPointItem,
  CourseSession,
  MemorySession,
} from './study-data';

const viewMeta: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: { title: '今日课程', subtitle: '录音、转写、结构化笔记与辅导闭环' },
  notes: { title: '知识库', subtitle: '带时间戳的课堂笔记与关键概念' },
  tutor: { title: 'AI 导师', subtitle: '围绕薄弱点的即时答疑与练习' },
  weakpoints: { title: '薄弱点', subtitle: '自动检测的知识漏洞与复习建议' },
  archive: { title: '记忆档案', subtitle: '原始音频、结构化知识与 AI 记忆三层归档' },
  geometry: { title: '几何实验室', subtitle: '空间认知增强的差异化演示模块' },
  aiteacher: { title: 'AI 外教', subtitle: '实时互动与自适应语言训练' },
};

const createTutorReply = (question: string, focus: WeakPointItem | undefined) => {
  const lowered = question.toLowerCase();
  if (lowered.includes('左旋') || lowered.includes('右旋') || lowered.includes('rotate')) {
    return '判断旋转方向时，先抓住“哪一侧孩子上升”。左旋就是右孩子上升，右旋就是左孩子上升，然后把升上去节点内侧的子树挂回原节点。';
  }
  if (lowered.includes('b 树') || lowered.includes('btree') || lowered.includes('分裂')) {
    return 'B 树分裂时，关键是把中间关键字提升到父节点，左右两侧关键字分别保留在新节点中。可以把它理解为“从满节点里抽出中轴”。';
  }
  return `这个问题会继续围绕“${focus?.concept ?? '当前课程重点'}”展开。建议先回看对应时间戳，再用一句话复述核心规则，我再帮你修正。`;
};

type RecordingState = 'idle' | 'recording' | 'processing';

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [session, setSession] = useState<CourseSession>(courseSession);
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [weakPoints, setWeakPoints] = useState<WeakPointItem[]>(initialWeakPoints);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>(initialTutorMessages);
  const [memorySessions, setMemorySessions] = useState<MemorySession[]>(seedMemorySessions);
  const [selectedNoteId, setSelectedNoteId] = useState(initialNotes[2]?.id ?? initialNotes[0].id);
  const [focusedWeakPointId, setFocusedWeakPointId] = useState(initialWeakPoints[0]?.id ?? '');
  const [lastPlayedNoteId, setLastPlayedNoteId] = useState(initialNotes[2]?.id ?? initialNotes[0].id);

  useEffect(() => {
    if (recordingState !== 'processing') return;
    const timer = window.setTimeout(() => {
      const newNote: NoteItem = {
        id: 'note-geometry-20260602',
        title: '二面角与空间展开',
        time: '00:08:16',
        content: '新录入的立体几何片段已经完成转写。系统识别出二面角、交线、垂线构造与空间展开四个关键概念，并自动生成几何实验室的关联热点。',
        keywords: ['二面角', '交线', '垂线构造', '空间展开'],
        density: 0.78,
        weak: true,
      };
      const newWeakPoint: WeakPointItem = {
        id: 'weak-geometry-angle',
        concept: '二面角空间想象',
        description: '系统检测到你在“交线垂线法”与“展开法”之间切换时出现停顿，说明空间表征仍需加强。',
        timestamp: newNote.time,
        status: 'detected',
        attempts: 0,
        linkedNoteId: newNote.id,
      };
      const newMemorySession: MemorySession = {
        id: 'session-geometry-20260602',
        date: '2026-06-02',
        subject: '立体几何',
        duration: '0h 18m',
        concepts: 4,
        status: 'active',
      };
      setNotes((prev) => [newNote, ...prev.filter((item) => item.id !== newNote.id)]);
      setWeakPoints((prev) => [newWeakPoint, ...prev.filter((item) => item.id !== newWeakPoint.id)]);
      setMemorySessions((prev) => [newMemorySession, ...prev.map((item, index) => (index === 0 ? { ...item, status: 'completed' } : item))]);
      setTutorMessages((prev) => [
        ...prev,
        {
          id: `ai-geometry-${Date.now()}`,
          role: 'ai',
          content: '检测到新的课堂片段“二面角与空间展开”。我已为你生成配套的几何实验室热点和一条新的薄弱点记录，可以直接进入空间推理训练。',
          type: 'text',
        },
      ]);
      setSession((prev) => ({
        ...prev,
        title: '立体几何',
        dateLabel: '2026年6月2日 16:10',
        durationLabel: '18分钟',
        statusLabel: '新转写已同步到知识库',
        storageUsed: 81,
        progress: 76,
      }));
      setFocusedWeakPointId(newWeakPoint.id);
      setSelectedNoteId(newNote.id);
      setLastPlayedNoteId(newNote.id);
      setRecordingState('idle');
      setActiveView('dashboard');
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [recordingState]);

  const selectedNote = useMemo(() => notes.find((note) => note.id === selectedNoteId) ?? notes[0], [notes, selectedNoteId]);
  const focusedWeakPoint = useMemo(() => weakPoints.find((point) => point.id === focusedWeakPointId) ?? weakPoints[0], [focusedWeakPointId, weakPoints]);

  const stats = useMemo(() => {
    const weakDetected = weakPoints.filter((point) => point.status === 'detected').length;
    const weakReviewing = weakPoints.filter((point) => point.status === 'reviewing').length;
    const weakMastered = weakPoints.filter((point) => point.status === 'mastered').length;
    return { weakDetected, weakReviewing, weakMastered, noteCount: notes.length, weakCount: weakPoints.length };
  }, [notes.length, weakPoints]);

  const handleNavigate = (view: ViewId) => {
    setActiveView(view);
    setMobileNavOpen(false);
  };

  const handleRecordingToggle = () => {
    setRecordingState((prev) => {
      if (prev === 'idle') return 'recording';
      if (prev === 'recording') return 'processing';
      return prev;
    });
  };

  const handleOpenNote = (noteId: string) => {
    if (!noteId) return;
    setSelectedNoteId(noteId);
    const linkedWeakPoint = weakPoints.find((point) => point.linkedNoteId === noteId);
    if (linkedWeakPoint) setFocusedWeakPointId(linkedWeakPoint.id);
    handleNavigate('notes');
  };

  const handlePlayNote = (noteId: string) => {
    setLastPlayedNoteId(noteId);
    setSelectedNoteId(noteId);
  };

  const updateWeakPointStatus = (weakPointId: string, nextStatus: WeakPointItem['status'], incrementAttempt = false) => {
    setWeakPoints((prev) =>
      prev.map((item) =>
        item.id === weakPointId
          ? { ...item, status: nextStatus, attempts: incrementAttempt ? item.attempts + 1 : item.attempts }
          : item,
      ),
    );
  };

  const handleStartReview = (weakPointId: string) => {
    const point = weakPoints.find((item) => item.id === weakPointId);
    if (!point) return;
    updateWeakPointStatus(weakPointId, 'reviewing', true);
    setFocusedWeakPointId(weakPointId);
    setSelectedNoteId(point.linkedNoteId);
    setActiveView('tutor');
  };

  const handleTutorSubmit = (question: string) => {
    const userMessage: TutorMessage = { id: `user-${Date.now()}`, role: 'user', content: question, type: 'text' };
    const aiMessage: TutorMessage = { id: `ai-${Date.now() + 1}`, role: 'ai', content: createTutorReply(question, focusedWeakPoint), type: 'text' };
    setTutorMessages((prev) => [...prev, userMessage, aiMessage]);
  };

  const handleTutorQuizAnswer = (messageId: string, optionIndex: number) => {
    let answeredCorrectly = false;
    setTutorMessages((prev) =>
      prev.map((message) => {
        if (message.id === messageId && message.quiz) {
          answeredCorrectly = message.quiz.correct === optionIndex;
          return { ...message, quiz: { ...message.quiz, selected: optionIndex } };
        }
        return message;
      }),
    );
    if (focusedWeakPointId) {
      updateWeakPointStatus(focusedWeakPointId, answeredCorrectly ? 'mastered' : 'reviewing');
      if (answeredCorrectly) {
        setSession((prev) => ({ ...prev, progress: Math.min(100, prev.progress + 4) }));
      }
    }
  };

  const handleOpenPath = (weakPointId: string) => {
    setFocusedWeakPointId(weakPointId);
    setActiveView('weakpoints');
  };

  const handleMarkWeakPointMastered = (weakPointId: string) => {
    updateWeakPointStatus(weakPointId, 'mastered');
    setSession((prev) => ({ ...prev, progress: Math.min(100, prev.progress + 3) }));
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard session={session} stats={stats} weakPoints={weakPoints} onNavigate={handleNavigate} onOpenNote={handleOpenNote} onStartReview={handleStartReview} />;
      case 'notes':
        return <NotesViewer notes={notes} selectedNoteId={selectedNoteId} lastPlayedNoteId={lastPlayedNoteId} onSelectNote={setSelectedNoteId} onPlayNote={handlePlayNote} onReviewNote={handleStartReview} weakPoints={weakPoints} />;
      case 'tutor':
        return <AITutor messages={tutorMessages} focusedWeakPoint={focusedWeakPoint} selectedNote={selectedNote} onSubmit={handleTutorSubmit} onQuizAnswer={handleTutorQuizAnswer} onMarkMastered={() => focusedWeakPointId && handleMarkWeakPointMastered(focusedWeakPointId)} />;
      case 'weakpoints':
        return <WeakPoints weakPoints={weakPoints} focusedWeakPointId={focusedWeakPointId} onStartReview={handleStartReview} onOpenPath={handleOpenPath} onMarkMastered={handleMarkWeakPointMastered} />;
      case 'archive':
        return <Archive session={session} sessions={memorySessions} notes={notes} weakPoints={weakPoints} tutorMessages={tutorMessages} />;
      case 'geometry':
        return <GeometryLabRevised sessionTitle={session.title} focusedWeakPoint={focusedWeakPoint?.concept} relatedNoteTime={selectedNote?.time} />;
      case 'aiteacher':
        return <AITeacherV3 sessionTitle={session.title} focusedWeakPoint={focusedWeakPoint?.concept} sourceNoteTitle={selectedNote?.title} />;
      default:
        return null;
    }
  };

  const meta = viewMeta[activeView];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <Sidebar
          activeView={activeView}
          onNavigate={handleNavigate}
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
          isRecording={recordingState === 'recording'}
          recordingState={recordingState}
          storageUsed={session.storageUsed}
          onToggleRecording={handleRecordingToggle}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur md:hidden">
            <div className="flex items-center justify-between px-4 py-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-primary"
                aria-label="打开导航"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 text-right">
                <div className="truncate text-sm font-semibold text-primary">{meta.title}</div>
                <div className="truncate text-xs text-muted-foreground">{meta.subtitle}</div>
              </div>
            </div>
          </header>
          <main className="min-w-0 flex-1 overflow-x-hidden">{renderView()}</main>
        </div>
      </div>
    </div>
  );
}
