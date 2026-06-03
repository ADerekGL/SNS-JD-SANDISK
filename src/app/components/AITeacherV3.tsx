import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Keyboard, Mic, Sparkles } from 'lucide-react';

interface Message {
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
}

interface AITeacherV3Props {
  sessionTitle?: string;
  focusedWeakPoint?: string;
  sourceNoteTitle?: string;
}

type AvatarState = 'idle' | 'speaking' | 'thinking' | 'encouragement';
type InputState = 'default' | 'recording' | 'processing';
type MouthState = 'closed' | 'half' | 'open';

const practicePrompts = [
  { english: 'Recursion solves a problem by solving smaller subproblems.', chinese: '递归通过求解更小的子问题来解决问题。' },
  { english: 'A base case stops the recursive call chain.', chinese: '基本情形会终止递归调用链。' },
  { english: 'The tree stays balanced after rotation.', chinese: '旋转之后，树仍保持平衡。' },
];

export default function AITeacherV3({
  sessionTitle = '高级数据结构',
  focusedWeakPoint = '算法术语表达',
  sourceNoteTitle = '结构化笔记',
}: AITeacherV3Props) {
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [inputState, setInputState] = useState<InputState>('default');
  const [mouthState, setMouthState] = useState<MouthState>('closed');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'ai',
      content: `Hello. Based on your current lesson "${sessionTitle}", I noticed your pronunciation of key terms needs more practice. Let us work on recursion first.`,
      timestamp: '14:30',
    },
  ]);
  const [showNotification, setShowNotification] = useState(false);
  const [blinkEyes, setBlinkEyes] = useState(true);
  const [borderRotation, setBorderRotation] = useState(0);
  const [verticalBob, setVerticalBob] = useState(0);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceDone, setPracticeDone] = useState(false);

  useEffect(() => {
    const blinkInterval = window.setInterval(() => {
      setBlinkEyes(false);
      window.setTimeout(() => setBlinkEyes(true), 160);
    }, 3600);
    return () => window.clearInterval(blinkInterval);
  }, []);

  useEffect(() => {
    const bobInterval = window.setInterval(() => setVerticalBob((prev) => (prev + 1) % 360), 50);
    return () => window.clearInterval(bobInterval);
  }, []);

  useEffect(() => {
    const rotateInterval = window.setInterval(() => setBorderRotation((prev) => (prev + 1) % 360), 50);
    return () => window.clearInterval(rotateInterval);
  }, []);

  useEffect(() => {
    if (avatarState !== 'speaking') {
      setMouthState('closed');
      return;
    }
    const mouthInterval = window.setInterval(() => {
      setMouthState((prev) => (prev === 'closed' ? 'half' : prev === 'half' ? 'open' : 'closed'));
    }, 200);
    return () => window.clearInterval(mouthInterval);
  }, [avatarState]);

  const handleMicPress = () => {
    setInputState('recording');
    setAvatarState('idle');
    window.setTimeout(() => {
      setInputState('processing');
      setAvatarState('thinking');
      setMessages((prev) => [
        ...prev,
        {
          role: 'user',
          content: practicePrompts[practiceIndex].english,
          timestamp: '14:32',
        },
      ]);

      window.setTimeout(() => {
        setInputState('default');
        setAvatarState('speaking');
        setShowNotification(true);
        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            content: `Good attempt. Focus on "${focusedWeakPoint}". Stress the words "recursive" and "base case" more clearly.`,
            timestamp: '14:32',
          },
        ]);
        window.setTimeout(() => {
          setAvatarState('encouragement');
          window.setTimeout(() => {
            setAvatarState('idle');
            setShowNotification(false);
          }, 1800);
        }, 2800);
      }, 2200);
    }, 1800);
  };

  const handleNextPractice = () => {
    setPracticeDone(false);
    setPracticeIndex((prev) => (prev + 1) % practicePrompts.length);
  };

  const handleMarkPracticeDone = () => {
    setPracticeDone(true);
    setMessages((prev) => [
      ...prev,
      {
        role: 'ai',
        content: 'Nice. This practice sentence is now marked completed. Move to the next sentence when ready.',
        timestamp: '14:35',
      },
    ]);
  };

  const bobOffset = Math.sin((verticalBob * Math.PI) / 180) * 4;

  const headline = useMemo(() => `当前关联：${sessionTitle} · ${focusedWeakPoint}`, [focusedWeakPoint, sessionTitle]);
  const currentPractice = practicePrompts[practiceIndex];

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-hidden bg-[#0A2540]">
      <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] lg:px-8 lg:py-8">
        <div className="absolute inset-0 overflow-hidden rounded-[32px] lg:rounded-[40px]">
          {Array.from({ length: 50 }).map((_, index) => (
            <div
              key={index}
              className="absolute h-1 w-1 rounded-full bg-white/10"
              style={{ left: `${(index * 17) % 100}%`, top: `${(index * 29) % 100}%` }}
            />
          ))}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 32% 45%, rgba(0, 201, 167, 0.08) 0%, transparent 48%)' }} />
        </div>

        <section className="relative flex min-h-[620px] flex-col items-center justify-center overflow-hidden rounded-[32px] border border-white/10 bg-white/5 px-4 py-8 backdrop-blur-sm">
          <div className="relative" style={{ transform: `translateY(${bobOffset}px)`, transition: 'transform 0.1s ease-out' }}>
            <div className="relative h-[280px] w-[280px] sm:h-[320px] sm:w-[320px]">
              <svg width="100%" height="100%" viewBox="0 0 320 320" className="absolute inset-0" style={{ transform: `rotate(${borderRotation}deg)` }}>
                <defs>
                  <linearGradient id="teacherBorderGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00C9A7" />
                    <stop offset="50%" stopColor="#0A2540" />
                    <stop offset="100%" stopColor="#FFB800" />
                  </linearGradient>
                </defs>
                <circle cx="160" cy="160" r="158" fill="none" stroke="url(#teacherBorderGradient)" strokeWidth="2" />
              </svg>

              <div className="absolute inset-[2px] rounded-full bg-comprehension-mint/10" />
              <div className="absolute inset-[2px] rounded-full" style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, transparent 1px, transparent 10px)' }} />

              <div className="absolute inset-0 flex items-center justify-center">
                <svg width="280" height="320" viewBox="0 0 280 320">
                  <ellipse cx="140" cy="120" rx="65" ry="75" fill="#F4C6A8" />
                  <path d="M 75 90 Q 75 40, 140 35 Q 205 40, 205 90 Q 205 80, 200 75 L 200 110 Q 190 85, 180 80 L 180 110 Q 170 90, 160 85 L 160 110 Q 150 95, 140 90 L 140 110 Q 130 95, 120 90 L 120 110 Q 110 90, 100 85 L 100 110 Q 90 85, 80 80 L 80 110 Z" fill="#2D2D2D" />
                  <ellipse cx="110" cy="110" rx="24" ry="20" fill="rgba(255,255,255,0.1)" stroke="#000000" strokeWidth="3" />
                  <ellipse cx="170" cy="110" rx="24" ry="20" fill="rgba(255,255,255,0.1)" stroke="#000000" strokeWidth="3" />
                  <line x1="134" y1="110" x2="146" y2="110" stroke="#000000" strokeWidth="3" />
                  <line x1="86" y1="110" x2="75" y2="115" stroke="#000000" strokeWidth="2.5" />
                  <line x1="194" y1="110" x2="205" y2="115" stroke="#000000" strokeWidth="2.5" />
                  <ellipse cx="110" cy="110" rx="6" ry={blinkEyes ? '8' : '1'} fill="#2D2D2D" />
                  <ellipse cx="170" cy="110" rx="6" ry={blinkEyes ? (avatarState === 'thinking' ? '4' : '8') : '1'} fill="#2D2D2D" />
                  {mouthState === 'closed' && <path d={avatarState === 'encouragement' ? 'M 115 145 Q 140 155, 165 145' : 'M 115 145 Q 140 150, 165 145'} fill="none" stroke="#8B5E3C" strokeWidth="2.5" strokeLinecap="round" />}
                  {mouthState === 'half' && <ellipse cx="140" cy="150" rx="15" ry="8" fill="#8B5E3C" />}
                  {mouthState === 'open' && <ellipse cx="140" cy="152" rx="18" ry="12" fill="#8B5E3C" />}
                  <rect x="120" y="190" width="40" height="30" fill="#2D2D2D" rx="5" />
                  <path d="M 80 220 L 100 200 L 120 220 L 120 300 L 80 300 Z" fill="#4A90D9" stroke="#3A7AC8" strokeWidth="2" />
                  <path d="M 200 220 L 180 200 L 160 220 L 160 300 L 200 300 Z" fill="#4A90D9" stroke="#3A7AC8" strokeWidth="2" />
                  <rect x="120" y="220" width="40" height="80" fill="#0A2540" />
                  <polygon points="103,235 111,240 107,248 99,248 95,240" fill="#00C9A7" />
                  <ellipse cx="90" cy="230" rx="30" ry="15" fill="#4A90D9" />
                  <ellipse cx="190" cy="230" rx="30" ry="15" fill="#4A90D9" />
                </svg>
              </div>

              {avatarState === 'thinking' && (
                <>
                  <div className="absolute inset-0 rounded-full border-2 border-accent animate-spin [animation-duration:2.2s]" />
                  <div className="absolute left-1/2 top-[20%] -translate-x-1/2 text-[10px] font-medium text-accent/80">Analyzing pronunciation...</div>
                </>
              )}

              {avatarState === 'speaking' && <div className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/60 animate-ping" />}
            </div>
          </div>

          <div className="mt-8 text-center">
            <div className="text-sm font-semibold uppercase tracking-[0.24em] text-white/70">AI 外教</div>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">实时语音陪练与自适应反馈</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/70">对接学生课堂内容和薄弱点数据，演示赛事大纲中的语言训练差异化模块。</p>
          </div>

          <div className="mt-5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white/80">{headline}</div>

          <div className="mt-6 w-full max-w-xl rounded-[24px] border border-white/10 bg-white/10 p-4 text-white">
            <div className="text-xs uppercase tracking-[0.2em] text-white/60">当前练习句</div>
            <div className="mt-2 text-lg font-semibold">{currentPractice.english}</div>
            <div className="mt-2 text-sm text-white/70">{currentPractice.chinese}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleMarkPracticeDone}
                disabled={practiceDone}
                className="inline-flex items-center gap-2 rounded-2xl bg-comprehension-mint px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                标记完成
              </button>
              <button
                type="button"
                onClick={handleNextPractice}
                className="rounded-2xl border border-white/15 px-4 py-2 text-sm font-semibold text-white"
              >
                下一句
              </button>
            </div>
          </div>

          <div className="mt-8">
            <div className={`flex h-14 items-center justify-center gap-3 rounded-full border border-white/15 bg-white/10 px-5 backdrop-blur ${inputState === 'default' ? 'w-[220px]' : 'w-[300px]'}`}>
              {inputState === 'default' && (
                <>
                  <button onClick={handleMicPress} className="rounded-full p-2 transition-colors hover:bg-white/10">
                    <Mic className="h-5 w-5 text-white/70" />
                  </button>
                  <span className="text-sm text-white/60">点击说话</span>
                  <button className="rounded-full p-2 transition-colors hover:bg-white/10">
                    <Keyboard className="h-4 w-4 text-white/70" />
                  </button>
                </>
              )}
              {inputState === 'recording' && (
                <>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 10 }).map((_, index) => (
                      <div key={index} className="w-1 rounded-full bg-comprehension-mint animate-pulse" style={{ height: `${10 + ((index * 7) % 18)}px` }} />
                    ))}
                  </div>
                  <span className="text-sm text-white">正在收音…</span>
                </>
              )}
              {inputState === 'processing' && (
                <>
                  <div className="relative h-1 w-32 overflow-hidden rounded-full bg-white/15">
                    <div className="absolute inset-y-0 left-0 w-2/5 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-comprehension-mint to-accent" />
                  </div>
                  <span className="text-sm text-accent">生成回答中…</span>
                </>
              )}
            </div>
          </div>
        </section>

        <aside className="relative flex min-h-[620px] flex-col overflow-hidden rounded-[32px] border border-border bg-white">
          <div className="border-b border-border p-6">
            <h2 className="text-lg font-semibold text-primary">实时对话 · 数据结构英语</h2>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-primary">
              <span>基于薄弱点：{focusedWeakPoint}</span>
            </div>
            <div className="mt-3 text-sm text-muted-foreground">来源笔记：<span className="font-medium text-primary">{sourceNoteTitle}</span></div>
          </div>

          {showNotification && (
            <div className="mx-6 mt-4 rounded-2xl border-l-2 border-accent bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 text-accent" />
                <p className="text-sm leading-6 text-primary">AI 已调整当前语速和词汇难度。下一步将进入 “recursion” 与 “base case” 的发音纠正。</p>
              </div>
            </div>
          )}

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.map((message, index) => (
              <div key={index} className={`flex items-start gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role === 'ai' && <div className="mt-1 h-6 w-6 shrink-0 rounded-full bg-gradient-to-br from-[#4A90D9] to-[#00C9A7]" />}
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${message.role === 'user' ? 'bg-[#F6F9FC] text-primary' : 'bg-[#E8F4FD] text-primary'}`}>
                  <p className="text-sm leading-6">{message.content}</p>
                </div>
                <span className="mt-2 shrink-0 text-[11px] text-[#415A77]">{message.timestamp}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-border p-6">
            <button className="mb-4 flex w-full items-center justify-between text-sm font-semibold text-primary">
              <span>学习指标</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: '流利度', value: practiceDone ? 82 : 75, color: '#00C9A7' },
                { label: '准确度', value: practiceDone ? 68 : 60, color: '#FFB800' },
                { label: '自信度', value: practiceDone ? 86 : 80, color: '#00C9A7' },
              ].map((metric) => (
                <div key={metric.label} className="text-center">
                  <div className="relative mx-auto mb-2 h-12 w-12 rounded-full border-2" style={{ borderColor: metric.color }}>
                    <svg className="absolute inset-0 -rotate-90" width="48" height="48">
                      <circle cx="24" cy="24" r="20" fill="none" stroke="#E8ECF0" strokeWidth="3" />
                      <circle cx="24" cy="24" r="20" fill="none" stroke={metric.color} strokeWidth="3" strokeDasharray={`${(metric.value / 100) * 125.6} 125.6`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold" style={{ color: metric.color }}>{metric.value}%</div>
                  </div>
                  <div className="text-xs text-muted-foreground">{metric.label}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
