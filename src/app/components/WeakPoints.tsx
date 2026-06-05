import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Flame, Radar } from 'lucide-react';
import { MemorySession, RecordingArtifact, WeakPointItem } from '../study-data';

interface WeakPointsProps {
  weakPoints: WeakPointItem[];
  focusedWeakPointId: string;
  sessions: MemorySession[];
  recordings: RecordingArtifact[];
  onStartReview: (weakPointId: string) => void;
  onOpenPath: (weakPointId: string) => void;
  onMarkMastered: (weakPointId: string) => void;
}

const statusMeta: Record<
  WeakPointItem['status'],
  { label: string; className: string; icon: typeof AlertCircle }
> = {
  detected: {
    label: '待处理',
    className: 'border-alert-coral/30 bg-alert-coral/10 text-alert-coral',
    icon: AlertCircle,
  },
  reviewing: {
    label: '复习中',
    className: 'border-focus-amber/30 bg-focus-amber/10 text-focus-amber',
    icon: Flame,
  },
  mastered: {
    label: '已掌握',
    className: 'border-comprehension-mint/30 bg-comprehension-mint/10 text-comprehension-mint',
    icon: CheckCircle2,
  },
};

const getConfidenceMeta = (confidence: number) => {
  if (confidence >= 0.8) return { label: '高', tone: 'bg-alert-coral' };
  if (confidence >= 0.6) return { label: '中', tone: 'bg-focus-amber' };
  return { label: '低', tone: 'bg-comprehension-mint' };
};

export default function WeakPoints({
  weakPoints,
  focusedWeakPointId,
  sessions,
  recordings,
  onStartReview,
  onOpenPath,
  onMarkMastered,
}: WeakPointsProps) {
  const [selectedSessionId, setSelectedSessionId] = useState('all');

  const getSessionIdForWeakPoint = (item: WeakPointItem) =>
    recordings.find((recording) => recording.linkedNoteId === item.linkedNoteId)?.linkedSessionId;

  const filteredWeakPoints = useMemo(
    () =>
      weakPoints.filter((item) => {
        if (selectedSessionId === 'all') return true;
        return getSessionIdForWeakPoint(item) === selectedSessionId;
      }),
    [recordings, selectedSessionId, weakPoints],
  );

  const detectedCount = filteredWeakPoints.filter((item) => item.status === 'detected').length;
  const reviewingCount = filteredWeakPoints.filter((item) => item.status === 'reviewing').length;
  const masteredCount = filteredWeakPoints.filter((item) => item.status === 'mastered').length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">薄弱点追踪</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          这里按 transcript session 管理 Dify 识别出的风险知识点。你可以切换 session，只查看某次录音/上传对应的薄弱点。
        </p>
      </div>

      <div className="mb-6 rounded-[24px] border border-border bg-card p-4" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="mb-3 text-sm font-semibold text-primary">按 session 筛选</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSessionId('all')}
            className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold transition-colors ${
              selectedSessionId === 'all' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'
            }`}
          >
            全部 session
          </button>
          {sessions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedSessionId(item.id)}
              className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold transition-colors ${
                selectedSessionId === item.id ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'
              }`}
            >
              {item.subject}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">待处理</div>
          <div className="mt-3 text-3xl font-bold text-alert-coral">{detectedCount}</div>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">复习中</div>
          <div className="mt-3 text-3xl font-bold text-focus-amber">{reviewingCount}</div>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">已掌握</div>
          <div className="mt-3 text-3xl font-bold text-comprehension-mint">{masteredCount}</div>
        </div>
      </div>

      <div className="space-y-5">
        {filteredWeakPoints.map((item) => {
          const meta = statusMeta[item.status];
          const StatusIcon = meta.icon;
          const confidenceMeta = getConfidenceMeta(item.confidence);
          const confidencePercent = Math.round(item.confidence * 100);
          const isFocused = item.id === focusedWeakPointId;
          const linkedSession = sessions.find((session) => session.id === getSessionIdForWeakPoint(item));

          return (
            <article
              key={item.id}
              className={`rounded-[28px] border bg-card p-6 transition-colors ${
                isFocused ? 'border-primary' : 'border-border'
              }`}
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className}`}>
                      <StatusIcon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                    {linkedSession && (
                      <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
                        Session: {linkedSession.subject}
                      </span>
                    )}
                    <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
                      时间戳 {item.timestamp}
                    </span>
                    <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
                      复习次数 {item.attempts}
                    </span>
                  </div>

                  <h2 className="text-2xl font-semibold text-primary">{item.concept}</h2>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{item.description}</p>
                </div>

                <div className="w-full rounded-[24px] bg-background p-5 lg:w-[280px]">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                      <Radar className="h-4 w-4" />
                      识别置信度
                    </div>
                    <span className="text-sm font-semibold text-foreground">{confidencePercent}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${confidenceMeta.tone}`} style={{ width: `${confidencePercent}%` }} />
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">等级：{confidenceMeta.label}</div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => onStartReview(item.id)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  开始复习
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPath(item.id)}
                  className="rounded-2xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  聚焦此项
                </button>
                {item.status !== 'mastered' && (
                  <button
                    type="button"
                    onClick={() => onMarkMastered(item.id)}
                    className="rounded-2xl border border-comprehension-mint bg-comprehension-mint/10 px-4 py-2 text-sm font-semibold text-comprehension-mint transition-colors hover:bg-comprehension-mint/20"
                  >
                    标记已掌握
                  </button>
                )}
              </div>
            </article>
          );
        })}

        {filteredWeakPoints.length === 0 && (
          <div className="rounded-[24px] border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
            当前 session 下没有薄弱点。可以上传一段新录音，或切换到其他 session 查看。
          </div>
        )}
      </div>
    </div>
  );
}
