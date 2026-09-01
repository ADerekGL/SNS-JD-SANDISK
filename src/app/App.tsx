import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import NotesViewer from './components/NotesViewer';
import AITutor from './components/AITutor';
import WeakPoints from './components/WeakPoints';
import Archive from './components/Archive';
import GeometryLabRevised from './components/GeometryLabRevised';
import AITeacherV3 from './components/AITeacherV3';
import { AudioProcessResult, processRecordedAudio } from './services/audioProcessing';
import { processTranscriptText } from './services/studyProcessing';
import { askTutorModel } from './services/tutorChat';
import {
  courseSession,
  initialNotes,
  initialRecordings,
  initialTutorMessages,
  initialWeakPoints,
  memorySessions as seedMemorySessions,
  CourseSession,
  MemorySession,
  NoteItem,
  RecordingArtifact,
  TutorMessage,
  ViewId,
  WeakPointItem,
} from './study-data';

const APP_STORAGE_KEY = 'smart-note-stick-state-v3';

const viewMeta: Record<ViewId, { title: string; subtitle: string }> = {
  dashboard: { title: '今日课程', subtitle: '录音、转写、结构化笔记与复习入口' },
  notes: { title: '知识笔记', subtitle: '带时间戳的课堂笔记与关键概念' },
  tutor: { title: 'AI 导师', subtitle: '围绕薄弱点进行即时答疑与训练' },
  weakpoints: { title: '薄弱点', subtitle: '自动识别的知识漏洞与复习建议' },
  archive: { title: '记忆档案', subtitle: '原始音频、结构化知识与学习记忆归档' },
  geometry: { title: '几何实验室', subtitle: '空间认知增强训练模块' },
  aiteacher: { title: 'AI 外教', subtitle: '实时语音陪练与自适应反馈（规划中）' },
};

const viewPath: Record<ViewId, string> = {
  dashboard: '/',
  notes: '/notes',
  tutor: '/tutor',
  weakpoints: '/weakpoints',
  archive: '/archive',
  geometry: '/geometry',
  aiteacher: '/aiteacher',
};

const pathToView = (pathname: string): ViewId => {
  const match = (Object.keys(viewPath) as ViewId[]).find((view) => viewPath[view] === pathname);
  return match ?? 'dashboard';
};

const createTutorReply = (question: string, focus: WeakPointItem | undefined) => {
  const lowered = question.toLowerCase();

  if (lowered.includes('左旋') || lowered.includes('右旋') || lowered.includes('rotate')) {
    return '判断旋转方向时，先抓住哪一侧孩子上升。左旋是右孩子上升，右旋是左孩子上升，然后把上升节点内侧的子树挂回原节点。';
  }

  if (lowered.includes('b树') || lowered.includes('btree') || lowered.includes('分裂')) {
    return 'B 树分裂时，关键是把中间关键字提升到父节点，左右两侧关键字分别保留在新节点中。你可以把它理解成从满节点里抽出中轴。';
  }

  return `这个问题会继续围绕“${focus?.concept ?? '当前课程重点'}”展开。建议先回看对应时间戳，再用一句话复述核心规则，我再帮你修正。`;
};

type RecordingState = 'idle' | 'recording' | 'processing';

interface ProcessingStageInfo {
  label: string;
  detail: string;
  progress: number;
}

interface PersistedAppState {
  session: CourseSession;
  notes: NoteItem[];
  weakPoints: WeakPointItem[];
  tutorMessages: TutorMessage[];
  memorySessions: MemorySession[];
  recordings: RecordingArtifact[];
  selectedNoteId: string;
  focusedWeakPointId: string;
  lastPlayedNoteId: string;
  selectedTutorSessionId: string;
}

const defaultState: PersistedAppState = {
  session: courseSession,
  notes: initialNotes,
  weakPoints: initialWeakPoints,
  tutorMessages: initialTutorMessages,
  memorySessions: seedMemorySessions,
  recordings: initialRecordings,
  selectedNoteId: initialNotes[2]?.id ?? initialNotes[0].id,
  focusedWeakPointId: initialWeakPoints[0]?.id ?? '',
  lastPlayedNoteId: initialNotes[2]?.id ?? initialNotes[0].id,
  selectedTutorSessionId: seedMemorySessions[0]?.id ?? '',
};

const loadInitialState = (): PersistedAppState => {
  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = window.localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      session: parsed.session ?? defaultState.session,
      notes: parsed.notes ?? defaultState.notes,
      weakPoints: parsed.weakPoints ?? defaultState.weakPoints,
      tutorMessages: parsed.tutorMessages ?? defaultState.tutorMessages,
      memorySessions: parsed.memorySessions ?? defaultState.memorySessions,
      recordings: parsed.recordings ?? defaultState.recordings,
      selectedNoteId: parsed.selectedNoteId ?? defaultState.selectedNoteId,
      focusedWeakPointId: parsed.focusedWeakPointId ?? defaultState.focusedWeakPointId,
      lastPlayedNoteId: parsed.lastPlayedNoteId ?? defaultState.lastPlayedNoteId,
      selectedTutorSessionId: parsed.selectedTutorSessionId ?? defaultState.selectedTutorSessionId,
    };
  } catch {
    return defaultState;
  }
};

const formatDuration = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainSeconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
  }

  return `${minutes.toString().padStart(2, '0')}:${remainSeconds.toString().padStart(2, '0')}`;
};

const formatTimestamp = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')} ${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;

const formatTimecode = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remainSeconds = total % 60;
  return `00:${String(minutes).padStart(2, '0')}:${String(remainSeconds).padStart(2, '0')}`;
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const getAudioDurationSeconds = (file: File) =>
  new Promise<number>((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? Math.max(1, Math.round(audio.duration)) : 60;
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(60);
    };
    audio.src = url;
  });

export default function App() {
  const initialState = useMemo(loadInitialState, []);
  const location = useLocation();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<ViewId>(() => pathToView(location.pathname));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [session, setSession] = useState<CourseSession>(initialState.session);
  const [notes, setNotes] = useState<NoteItem[]>(initialState.notes);
  const [weakPoints, setWeakPoints] = useState<WeakPointItem[]>(initialState.weakPoints);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>(initialState.tutorMessages);
  const [memorySessions, setMemorySessions] = useState<MemorySession[]>(initialState.memorySessions);
  const [recordings, setRecordings] = useState<RecordingArtifact[]>(initialState.recordings);
  const [selectedNoteId, setSelectedNoteId] = useState(initialState.selectedNoteId);
  const [focusedWeakPointId, setFocusedWeakPointId] = useState(initialState.focusedWeakPointId);
  const [lastPlayedNoteId, setLastPlayedNoteId] = useState(initialState.lastPlayedNoteId);
  const [selectedTutorSessionId, setSelectedTutorSessionId] = useState(initialState.selectedTutorSessionId);
  const [recordingDurationSeconds, setRecordingDurationSeconds] = useState(0);
  const [recordingError, setRecordingError] = useState('');
  const [processSourceLabel, setProcessSourceLabel] = useState('本地回退');
  const [processingStageInfo, setProcessingStageInfo] = useState<ProcessingStageInfo | null>(null);
  const [transcriptProcessing, setTranscriptProcessing] = useState(false);
  const [tutorThinking, setTutorThinking] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartedAtRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const stateToPersist: PersistedAppState = {
      session,
      notes,
      weakPoints,
      tutorMessages,
      memorySessions,
      recordings,
      selectedNoteId,
      focusedWeakPointId,
      lastPlayedNoteId,
      selectedTutorSessionId,
    };

    window.localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(stateToPersist));
  }, [focusedWeakPointId, lastPlayedNoteId, memorySessions, notes, recordings, selectedNoteId, selectedTutorSessionId, session, tutorMessages, weakPoints]);

  useEffect(() => {
    if (recordingState !== 'recording') return;

    const timer = window.setInterval(() => {
      setRecordingDurationSeconds(Math.floor((Date.now() - recordingStartedAtRef.current) / 1000));
    }, 250);

    return () => window.clearInterval(timer);
  }, [recordingState]);

  useEffect(() => {
    return () => {
      mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const selectedNote = useMemo(() => notes.find((note) => note.id === selectedNoteId) ?? notes[0], [notes, selectedNoteId]);
  const focusedWeakPoint = useMemo(() => weakPoints.find((point) => point.id === focusedWeakPointId) ?? weakPoints[0], [focusedWeakPointId, weakPoints]);

  const stats = useMemo(() => {
    const weakDetected = weakPoints.filter((point) => point.status === 'detected').length;
    const weakReviewing = weakPoints.filter((point) => point.status === 'reviewing').length;
    const weakMastered = weakPoints.filter((point) => point.status === 'mastered').length;
    return { weakDetected, weakReviewing, weakMastered, noteCount: notes.length, weakCount: weakPoints.length };
  }, [notes.length, weakPoints]);

  const latestRecording = recordings[0];
  const activeTutorSessionId = selectedTutorSessionId || memorySessions[0]?.id || '';
  const activeTutorSession = useMemo(
    () => memorySessions.find((item) => item.id === activeTutorSessionId) ?? memorySessions[0],
    [activeTutorSessionId, memorySessions],
  );
  const activeTutorRecording = useMemo(
    () => recordings.find((item) => item.linkedSessionId === activeTutorSessionId) ?? latestRecording,
    [activeTutorSessionId, latestRecording, recordings],
  );
  const activeTutorNote = useMemo(
    () => notes.find((item) => item.id === activeTutorRecording?.linkedNoteId) ?? selectedNote,
    [activeTutorRecording?.linkedNoteId, notes, selectedNote],
  );
  const activeTutorWeakPoint = useMemo(
    () => weakPoints.find((item) => item.linkedNoteId === activeTutorNote?.id) ?? focusedWeakPoint,
    [activeTutorNote?.id, focusedWeakPoint, weakPoints],
  );
  const activeTutorMessages = useMemo(
    () =>
      tutorMessages.filter((message) => {
        if (message.sessionId) return message.sessionId === activeTutorSessionId;
        return activeTutorSessionId === defaultState.selectedTutorSessionId;
      }),
    [activeTutorSessionId, tutorMessages],
  );

  const handleNavigate = (view: ViewId) => {
    setActiveView(view);
    setMobileNavOpen(false);
    navigate(viewPath[view]);
  };

  const handleRevealReviewCard = (messageId: string) => {
    setTutorMessages((prev) =>
      prev.map((message) =>
        message.id === messageId && message.reviewCard
          ? { ...message, reviewCard: { ...message.reviewCard, revealed: !message.reviewCard.revealed } }
          : message,
      ),
    );
  };

  const finalizeProcessing = async (blob: Blob, durationSeconds: number) => {
    const now = new Date();
    const idSuffix = `${now.getTime()}`;

    setProcessingStageInfo({
      label: '准备处理',
      detail: '正在整理音频元数据与会话信息。',
      progress: 15,
    });
    await wait(250);

    setProcessingStageInfo({
      label: '生成转写输入',
      detail: '音频片段已就绪，准备送入后续处理链路。',
      progress: 45,
    });

    let processed: AudioProcessResult;
    try {
      processed = await processRecordedAudio({ blob, durationSeconds, createdAt: now });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setRecordingError(`远程音频处理失败：${message}`);
      setProcessingStageInfo({
        label: '远程处理失败',
        detail: message,
        progress: 100,
      });
      setRecordingState('idle');
      window.setTimeout(() => {
        setProcessingStageInfo(null);
      }, 5000);
      return;
    }

    setProcessingStageInfo({
      label: processed.processMode === 'remote' ? '远程结果回填' : '本地结果回填',
      detail: '正在把 transcript、笔记、薄弱点和复习内容写回当前界面。',
      progress: 78,
    });
    await wait(250);

    setProcessSourceLabel(processed.sourceLabel ?? (processed.processMode === 'remote' ? '火山 ASR + Dify 自动分析' : '本地回退'));

    const noteId = `note-live-${idSuffix}`;
    const sessionId = `session-live-${idSuffix}`;
    const recordingId = `recording-live-${idSuffix}`;
    const timecode = formatTimecode(Math.max(8, Math.min(durationSeconds, 90)));

    const newNote: NoteItem = {
      id: noteId,
      title: processed.noteTitle,
      time: timecode,
      content: processed.noteContent,
      keywords: processed.noteKeywords,
      density: 0.81,
      weak: true,
    };

    const generatedWeakPoints: WeakPointItem[] = processed.weakPoints.map((item, index) => ({
      id: `weak-live-${idSuffix}-${index}`,
      concept: item.concept,
      description: item.description,
      timestamp: timecode,
      confidence: item.confidence,
      status: index === 0 ? 'detected' : 'reviewing',
      attempts: 0,
      linkedNoteId: noteId,
    }));

    const primaryWeakPoint: WeakPointItem =
      generatedWeakPoints[0] ?? {
        id: `weak-live-${idSuffix}-0`,
        concept: processed.weakPointConcept,
        description: processed.weakPointDescription,
        timestamp: timecode,
        confidence: 0.65,
        status: 'detected',
        attempts: 0,
        linkedNoteId: noteId,
      };

    const newMemorySession: MemorySession = {
      id: sessionId,
      date: now.toISOString().slice(0, 10),
      subject: processed.subject,
      duration: formatDuration(durationSeconds),
      concepts: processed.conceptCount,
      status: 'active',
    };

    const newRecording: RecordingArtifact = {
      id: recordingId,
      createdAt: now.toISOString(),
      durationSeconds,
      durationLabel: formatDuration(durationSeconds),
      mimeType: blob.type || 'audio/webm',
      sizeBytes: blob.size,
      sizeLabel: formatBytes(blob.size),
      status: 'completed',
      transcriptPreview: processed.transcriptPreview,
      linkedSessionId: sessionId,
      linkedNoteId: noteId,
    };

    setNotes((prev) => [newNote, ...prev.filter((item) => item.id !== noteId)]);
    setWeakPoints((prev) => [
      ...generatedWeakPoints,
      ...prev.filter((item) => !generatedWeakPoints.some((nextItem) => nextItem.id === item.id)),
    ]);
    setMemorySessions((prev) => [newMemorySession, ...prev.map((item, index) => (index === 0 ? { ...item, status: 'completed' } : item))]);
    setRecordings((prev) => [newRecording, ...prev]);

    const reviewMessages: TutorMessage[] = processed.reviewQuiz.map((item, index) => ({
      id: `review-live-${idSuffix}-${index}`,
      sessionId,
      role: 'ai',
      content: '',
      type: 'review',
      reviewCard: {
        question: item.question,
        answer: item.answer,
        revealed: false,
      },
    }));

    setTutorMessages((prev) => [
      ...prev,
      {
        id: `ai-live-${idSuffix}`,
        sessionId,
        role: 'ai',
        content: processed.tutorSummary,
        type: 'text',
      },
      ...reviewMessages,
    ]);

    setSession((prev) => ({
      ...prev,
      title: processed.subject,
      dateLabel: formatTimestamp(now),
      durationLabel: formatDuration(durationSeconds),
      statusLabel: processed.processMode === 'remote' ? '音频已完成 ASR + Dify 自动分析' : '真实录音已归档，本地回退结果',
      storageUsed: Math.min(97, prev.storageUsed + Math.max(1, Math.round(blob.size / (1024 * 1024 * 6)))),
      progress: Math.min(100, prev.progress + 3),
    }));

    setFocusedWeakPointId(primaryWeakPoint.id);
    setSelectedNoteId(noteId);
    setLastPlayedNoteId(noteId);
    setSelectedTutorSessionId(sessionId);
    setProcessingStageInfo({
      label: '处理完成',
      detail: '本次音频已归档，可以继续查看笔记、薄弱点和导师建议。',
      progress: 100,
    });
    setRecordingDurationSeconds(0);
    setRecordingState('idle');
    handleNavigate('archive');
    window.setTimeout(() => {
      setProcessingStageInfo(null);
    }, 1800);
  };

  const startRecording = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setRecordingError('当前环境不支持浏览器录音。');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setRecordingError('当前浏览器不支持 MediaRecorder。');
      return;
    }

    try {
      setRecordingError('');
      recordedChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordingStartedAtRef.current = Date.now();
      setRecordingDurationSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const durationSeconds = Math.max(1, Math.floor((Date.now() - recordingStartedAtRef.current) / 1000));
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setRecordingState('processing');
        setProcessingStageInfo({
          label: '音频采集完成',
          detail: '浏览器录音已停止，正在准备处理本次音频。',
          progress: 8,
        });

        window.setTimeout(() => {
          void finalizeProcessing(blob, durationSeconds);
        }, 1500);
      };

      recorder.start();
      setRecordingState('recording');
    } catch {
      setRecordingError('麦克风权限未授予，无法开始录音。');
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current) return;
    if (mediaRecorderRef.current.state === 'inactive') return;
    mediaRecorderRef.current.stop();
  };

  const handleRecordingToggle = async () => {
    if (recordingState === 'processing') return;
    if (recordingState === 'idle') {
      await startRecording();
      return;
    }
    if (recordingState === 'recording') {
      stopRecording();
    }
  };

  const handleUploadAudio = async (file: File) => {
    if (recordingState === 'recording') {
      setRecordingError('录音进行中，请先结束当前录音再导入音频。');
      return;
    }

    if (!file.type.startsWith('audio/')) {
      setRecordingError('请选择可识别的音频文件。');
      return;
    }

    setRecordingError('');
    setRecordingState('processing');
    setProcessSourceLabel('本地上传');
    setProcessingStageInfo({
      label: '文件导入完成',
      detail: `已接收音频文件 ${file.name}，正在读取时长与基础信息。`,
      progress: 12,
    });

    const durationSeconds = await getAudioDurationSeconds(file);
    window.setTimeout(() => {
      void finalizeProcessing(file, durationSeconds);
    }, 400);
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
    const linkedSessionId = recordings.find((item) => item.linkedNoteId === point.linkedNoteId)?.linkedSessionId;
    if (linkedSessionId) {
      setSelectedTutorSessionId(linkedSessionId);
    }
    handleNavigate('tutor');
  };

  const handleTutorSubmit = async (question: string) => {
    if (tutorThinking) return;

    const sessionId = activeTutorSessionId;
    const userMessage: TutorMessage = { id: `user-${Date.now()}`, sessionId, role: 'user', content: question, type: 'text' };
    const messagesWithQuestion = [...activeTutorMessages, userMessage];
    setTutorMessages((prev) => [...prev, userMessage]);
    setTutorThinking(true);

    const answer = await askTutorModel(question, {
      session: activeTutorSession,
      note: activeTutorNote,
      weakPoint: activeTutorWeakPoint,
      recording: activeTutorRecording,
      messages: messagesWithQuestion,
    });

    const aiMessage: TutorMessage = { id: `ai-${Date.now() + 1}`, sessionId, role: 'ai', content: answer, type: 'text' };
    setTutorMessages((prev) => [...prev, aiMessage]);
    setTutorThinking(false);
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
    handleNavigate('weakpoints');
  };

  const handleMarkWeakPointMastered = (weakPointId: string) => {
    updateWeakPointStatus(weakPointId, 'mastered');
    setSession((prev) => ({ ...prev, progress: Math.min(100, prev.progress + 3) }));
  };

  const handleAddWeakPoint = (concept: string, description: string) => {
    const now = new Date();
    const idSuffix = `${now.getTime()}`;
    const exists = weakPoints.some((item) => item.concept === concept);
    if (exists) return;
    const newWeakPoint: WeakPointItem = {
      id: `weak-geo-${idSuffix}`,
      concept,
      description,
      timestamp: selectedNote?.time ?? '00:08:16',
      confidence: 0.7,
      status: 'detected',
      attempts: 0,
      linkedNoteId: selectedNoteId,
    };
    setWeakPoints((prev) => [newWeakPoint, ...prev]);
    setFocusedWeakPointId(newWeakPoint.id);
  };

  const handleResetData = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(APP_STORAGE_KEY);
    }
    setSession(defaultState.session);
    setNotes(defaultState.notes);
    setWeakPoints(defaultState.weakPoints);
    setTutorMessages(defaultState.tutorMessages);
    setMemorySessions(defaultState.memorySessions);
    setRecordings(defaultState.recordings);
    setSelectedNoteId(defaultState.selectedNoteId);
    setFocusedWeakPointId(defaultState.focusedWeakPointId);
    setLastPlayedNoteId(defaultState.lastPlayedNoteId);
    setSelectedTutorSessionId(defaultState.selectedTutorSessionId);
    setRecordingError('');
    setProcessSourceLabel('本地回退');
    setProcessingStageInfo(null);
    handleNavigate('dashboard');
  };

  const applyStudyResult = (
    processed: AudioProcessResult,
    options: {
      now: Date;
      durationSeconds: number;
      sourceLabel: string;
      artifactMimeType: string;
      artifactSizeBytes: number;
      statusLabel: string;
    },
  ) => {
    const idSuffix = `${options.now.getTime()}`;
    const noteId = `note-live-${idSuffix}`;
    const sessionId = `session-live-${idSuffix}`;
    const recordingId = `recording-live-${idSuffix}`;
    const timecode = formatTimecode(Math.max(8, Math.min(options.durationSeconds, 90)));

    const newNote: NoteItem = {
      id: noteId,
      title: processed.noteTitle,
      time: timecode,
      content: processed.noteContent,
      keywords: processed.noteKeywords,
      density: 0.81,
      weak: true,
    };

    const generatedWeakPoints: WeakPointItem[] = processed.weakPoints.map((item, index) => ({
      id: `weak-live-${idSuffix}-${index}`,
      concept: item.concept,
      description: item.description,
      timestamp: timecode,
      confidence: item.confidence,
      status: index === 0 ? 'detected' : 'reviewing',
      attempts: 0,
      linkedNoteId: noteId,
    }));

    const primaryWeakPoint: WeakPointItem =
      generatedWeakPoints[0] ?? {
        id: `weak-live-${idSuffix}-0`,
        concept: processed.weakPointConcept,
        description: processed.weakPointDescription,
        timestamp: timecode,
        confidence: 0.65,
        status: 'detected',
        attempts: 0,
        linkedNoteId: noteId,
      };

    const newMemorySession: MemorySession = {
      id: sessionId,
      date: options.now.toISOString().slice(0, 10),
      subject: processed.subject,
      duration: formatDuration(options.durationSeconds),
      concepts: processed.conceptCount,
      status: 'active',
    };

    const newRecording: RecordingArtifact = {
      id: recordingId,
      createdAt: options.now.toISOString(),
      durationSeconds: options.durationSeconds,
      durationLabel: formatDuration(options.durationSeconds),
      mimeType: options.artifactMimeType,
      sizeBytes: options.artifactSizeBytes,
      sizeLabel: formatBytes(options.artifactSizeBytes),
      status: 'completed',
      transcriptPreview: processed.transcriptPreview,
      linkedSessionId: sessionId,
      linkedNoteId: noteId,
    };

    const reviewMessages: TutorMessage[] = processed.reviewQuiz.map((item, index) => ({
      id: `review-live-${idSuffix}-${index}`,
      sessionId,
      role: 'ai',
      content: '',
      type: 'review',
      reviewCard: {
        question: item.question,
        answer: item.answer,
        revealed: false,
      },
    }));

    setProcessSourceLabel(options.sourceLabel);
    setNotes((prev) => [newNote, ...prev.filter((item) => item.id !== noteId)]);
    setWeakPoints((prev) => [
      ...generatedWeakPoints,
      ...prev.filter((item) => !generatedWeakPoints.some((nextItem) => nextItem.id === item.id)),
    ]);
    setMemorySessions((prev) => [newMemorySession, ...prev.map((item, index) => (index === 0 ? { ...item, status: 'completed' } : item))]);
    setRecordings((prev) => [newRecording, ...prev]);
    setTutorMessages((prev) => [
      ...prev,
      {
        id: `ai-live-${idSuffix}`,
        sessionId,
        role: 'ai',
        content: processed.tutorSummary,
        type: 'text',
      },
      ...reviewMessages,
    ]);
    setSession((prev) => ({
      ...prev,
      title: processed.subject,
      dateLabel: formatTimestamp(options.now),
      durationLabel: formatDuration(options.durationSeconds),
      statusLabel: options.statusLabel,
      storageUsed: Math.min(97, prev.storageUsed + Math.max(1, Math.round(options.artifactSizeBytes / (1024 * 1024 * 6)))),
      progress: Math.min(100, prev.progress + 3),
    }));
    setFocusedWeakPointId(primaryWeakPoint.id);
    setSelectedNoteId(noteId);
    setLastPlayedNoteId(noteId);
    setSelectedTutorSessionId(sessionId);
  };

  const handleProcessTranscript = async (transcript: string) => {
    if (transcriptProcessing) return;

    const now = new Date();
    const durationSeconds = Math.max(30, Math.round(transcript.length / 16));
    setTranscriptProcessing(true);
    setRecordingError('');
    setProcessingStageInfo({
      label: 'Dify 文本处理中',
      detail: '正在把 transcript 发送到本地后端代理，再由后端调用 Dify Workflow。',
      progress: 30,
    });

    const processed = await processTranscriptText(transcript);

    setProcessingStageInfo({
      label: processed.processMode === 'remote' ? 'Dify 结果回填' : '文本本地回退',
      detail: '正在把结构化笔记、薄弱点和复习卡片写入当前学习档案。',
      progress: 82,
    });
    await wait(250);

    applyStudyResult(processed, {
      now,
      durationSeconds,
      sourceLabel: processed.processMode === 'remote' ? 'Dify 文本工作流' : '文本本地回退',
      artifactMimeType: 'text/plain',
      artifactSizeBytes: new Blob([transcript]).size,
      statusLabel: processed.processMode === 'remote' ? 'Dify 文本工作流已回填' : '文本已导入，等待 Dify 连通',
    });

    setProcessingStageInfo({
      label: '文本处理完成',
      detail: 'Transcript 已生成学习档案，可以查看笔记、薄弱点、导师复习卡和归档记录。',
      progress: 100,
    });
    setTranscriptProcessing(false);
    handleNavigate('archive');
    window.setTimeout(() => {
      setProcessingStageInfo(null);
    }, 1800);
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard session={session} stats={stats} weakPoints={weakPoints} onNavigate={handleNavigate} onOpenNote={handleOpenNote} onStartReview={handleStartReview} onProcessTranscript={handleProcessTranscript} onResetData={handleResetData} transcriptProcessing={transcriptProcessing} />;
      case 'notes':
        return <NotesViewer notes={notes} selectedNoteId={selectedNoteId} lastPlayedNoteId={lastPlayedNoteId} onSelectNote={setSelectedNoteId} onPlayNote={handlePlayNote} onReviewNote={handleStartReview} weakPoints={weakPoints} sessions={memorySessions} recordings={recordings} />;
      case 'tutor':
        return <AITutor sessions={memorySessions} selectedSessionId={activeTutorSessionId} messages={activeTutorMessages} focusedWeakPoint={activeTutorWeakPoint} selectedNote={activeTutorNote} onSelectSession={setSelectedTutorSessionId} onSubmit={handleTutorSubmit} onQuizAnswer={handleTutorQuizAnswer} onMarkMastered={() => activeTutorWeakPoint?.id && handleMarkWeakPointMastered(activeTutorWeakPoint.id)} onRevealReviewCard={handleRevealReviewCard} isThinking={tutorThinking} />;
      case 'weakpoints':
        return <WeakPoints weakPoints={weakPoints} focusedWeakPointId={focusedWeakPointId} onStartReview={handleStartReview} onOpenPath={handleOpenPath} onMarkMastered={handleMarkWeakPointMastered} sessions={memorySessions} recordings={recordings} />;
      case 'archive':
        return <Archive session={session} sessions={memorySessions} notes={notes} weakPoints={weakPoints} tutorMessages={tutorMessages} recordings={recordings} processSourceLabel={processSourceLabel} processingStageInfo={processingStageInfo} />;
      case 'geometry':
        return <GeometryLabRevised sessionTitle={session.title} focusedWeakPoint={focusedWeakPoint?.concept} relatedNoteTime={selectedNote?.time} weakPointConcepts={weakPoints.map((item) => item.concept)} onAddWeakPoint={handleAddWeakPoint} onNavigateToWeakPoints={() => handleNavigate('weakpoints')} />;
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
          onUploadAudio={handleUploadAudio}
          recordingDurationLabel={recordingState === 'recording' ? formatDuration(recordingDurationSeconds) : undefined}
          recordingError={recordingError}
          latestRecordingLabel={latestRecording ? `${latestRecording.durationLabel} · ${latestRecording.sizeLabel}` : undefined}
          processSourceLabel={processSourceLabel}
          processingStageLabel={processingStageInfo?.label}
          processingStageDetail={processingStageInfo?.detail}
          processingStageProgress={processingStageInfo?.progress}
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
