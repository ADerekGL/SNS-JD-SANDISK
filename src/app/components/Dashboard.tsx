import { Activity, AlertCircle, BookOpen, Clock, MessageSquare, Mic, Sparkles } from 'lucide-react';
import { CourseSession, ViewId, WeakPointItem } from '../study-data';

interface DashboardProps {
  session: CourseSession;
  stats: {
    weakDetected: number;
    weakReviewing: number;
    weakMastered: number;
    noteCount: number;
    weakCount: number;
  };
  weakPoints: WeakPointItem[];
  onNavigate: (view: ViewId) => void;
  onOpenNote: (noteId: string) => void;
  onStartReview: (weakPointId: string) => void;
}

const waveformHeights = [38, 42, 36, 32, 58, 64, 60, 28, 31, 27, 48, 50, 51, 52, 64, 63, 58, 36, 60, 62, 31, 54, 52, 55, 26, 50, 61, 59, 64, 26, 38, 40, 48, 45, 52, 47, 39, 44, 61, 26, 64, 64, 63, 38, 55, 53, 60, 41, 35, 47, 49, 34, 36, 37, 61, 59, 35, 33, 44, 46, 42, 54, 39, 46, 51, 33, 58, 41, 30, 49, 34, 57, 42, 31, 48, 33];

export default function Dashboard({
  session,
  stats,
  weakPoints,
  onNavigate,
  onOpenNote,
  onStartReview,
}: DashboardProps) {
  const primaryWeakPoint = weakPoints[0];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-comprehension-mint/30 bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
            <Sparkles className="h-3.5 w-3.5" />
            SmartNote Stick MVP
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            已捕获课程：{session.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>{session.dateLabel}</span>
            </div>
            <span className="hidden sm:inline">•</span>
            <span>时长：{session.durationLabel}</span>
            <span className="hidden sm:inline">•</span>
            <span>设备状态：{session.statusLabel}</span>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-2xl bg-accent/10 px-4 py-2 text-sm font-semibold text-accent-foreground">
          <div className="h-2.5 w-2.5 rounded-full bg-accent animate-pulse" />
          刚刚完成
        </div>
      </div>

      <div className="mb-8 rounded-[28px] border border-border bg-card p-5 sm:p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="mb-5 flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-primary">音频波形</h2>
        </div>
        <div className="flex h-28 items-end gap-1 overflow-hidden sm:h-32">
          {waveformHeights.map((height, index) => (
            <div
              key={index}
              className="flex-1 rounded-t-full bg-gradient-to-t from-primary via-primary/75 to-comprehension-mint"
              style={{
                height: `${height}%`,
                opacity: 0.72 + (index % 5) * 0.05,
              }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenNote(primaryWeakPoint?.linkedNoteId ?? '')}
          className="group rounded-[28px] border border-border bg-card p-6 text-left transition-all hover:-translate-y-0.5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-comprehension-mint/10 text-comprehension-mint transition-colors group-hover:bg-comprehension-mint/20">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-primary">结构化笔记</h3>
              <p className="mt-1 text-sm text-muted-foreground">自动提取概念、公式与时间戳</p>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            {['红黑树', 'AVL树', 'B树', '复杂度分析'].map((tag) => (
              <span key={tag} className="rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
                {tag}
              </span>
            ))}
          </div>
          <div className="rounded-2xl bg-background p-4 text-sm leading-6 text-muted-foreground">
            已生成 {stats.noteCount} 个课堂知识片段，支持回放对应录音和关键词高亮。
          </div>
          <div className="mt-5 border-t border-border pt-4 text-sm font-semibold text-primary">查看详情 →</div>
        </button>

        <button
          type="button"
          onClick={() => primaryWeakPoint && onStartReview(primaryWeakPoint.id)}
          className="group rounded-[28px] border border-alert-coral bg-card p-6 text-left transition-all hover:-translate-y-0.5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-alert-coral text-alert-coral">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-primary">检测到 {stats.weakCount} 个薄弱点</h3>
              <p className="mt-1 text-sm text-muted-foreground">AI 根据课堂理解密度自动生成复习入口</p>
            </div>
          </div>
          <ul className="space-y-3 text-sm text-foreground">
            {weakPoints.slice(0, 3).map((point) => (
              <li key={point.id}>{point.concept}</li>
            ))}
          </ul>
          <div className="mt-5 border-t border-border pt-4 text-sm font-semibold text-primary">开始复习 →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tutor')}
          className="group rounded-[28px] border border-border bg-card p-6 text-left transition-all hover:-translate-y-0.5"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-primary">AI 导师就绪</h3>
              <p className="mt-1 text-sm text-muted-foreground">围绕本节内容发起一对一讲解与测验</p>
            </div>
          </div>
          <div className="mb-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-background p-4">
              <div className="flex items-center gap-2 text-primary">
                <Mic className="h-4 w-4" />
                课堂转写
              </div>
              <div className="mt-2 font-semibold text-foreground">100% 对齐当前课程</div>
            </div>
            <div className="rounded-2xl bg-background p-4">
              <div className="text-primary">推荐模式</div>
              <div className="mt-2 font-semibold text-foreground">讲解 + 随堂题</div>
            </div>
          </div>
          <div className="rounded-2xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
            开始对话
          </div>
        </button>
      </div>

      <div className="mt-8 rounded-[28px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-primary">学习进度</h2>
            <p className="mt-1 text-sm text-muted-foreground">围绕本节知识图谱自动计算掌握度</p>
          </div>
          <div className="text-3xl font-bold text-primary">{session.progress}%</div>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-comprehension-mint via-primary/70 to-primary"
            style={{ width: `${session.progress}%` }}
          />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-background p-5 text-center">
            <div className="text-3xl font-bold text-comprehension-mint">127</div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">已掌握概念</div>
          </div>
          <div className="rounded-2xl bg-background p-5 text-center">
            <div className="text-3xl font-bold text-accent">{stats.weakReviewing + 47}</div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">学习中</div>
          </div>
          <div className="rounded-2xl bg-background p-5 text-center">
            <div className="text-3xl font-bold text-alert-coral">{stats.weakDetected}</div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">需要复习</div>
          </div>
        </div>
      </div>
    </div>
  );
}
