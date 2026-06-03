import { AlertCircle, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import { WeakPointItem } from '../study-data';

interface WeakPointsProps {
  weakPoints: WeakPointItem[];
  focusedWeakPointId?: string;
  onStartReview: (weakPointId: string) => void;
  onOpenPath: (weakPointId: string) => void;
  onMarkMastered: (weakPointId: string) => void;
}

const statusMeta = {
  detected: {
    label: '已检测',
    border: 'border-alert-coral',
    badge: 'border-alert-coral text-alert-coral',
    icon: <AlertCircle className="h-5 w-5 text-alert-coral" />,
  },
  reviewing: {
    label: '复习中',
    border: 'border-accent',
    badge: 'border-accent text-accent',
    icon: <Clock className="h-5 w-5 text-accent" />,
  },
  mastered: {
    label: '已掌握',
    border: 'border-comprehension-mint',
    badge: 'border-comprehension-mint text-comprehension-mint',
    icon: <CheckCircle2 className="h-5 w-5 text-comprehension-mint" />,
  },
};

export default function WeakPoints({
  weakPoints,
  focusedWeakPointId,
  onStartReview,
  onOpenPath,
  onMarkMastered,
}: WeakPointsProps) {
  const detectedCount = weakPoints.filter((point) => point.status === 'detected').length;
  const reviewingCount = weakPoints.filter((point) => point.status === 'reviewing').length;
  const masteredCount = weakPoints.filter((point) => point.status === 'mastered').length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">薄弱点分析</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          通过课堂录音、结构化笔记与交互行为，系统会自动定位理解波动最明显的知识点，并生成对应复习入口。
        </p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[24px] border border-alert-coral bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-2 flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-alert-coral" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">已检测</span>
          </div>
          <div className="text-3xl font-bold text-alert-coral">{detectedCount}</div>
        </div>
        <div className="rounded-[24px] border border-accent bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-2 flex items-center gap-3">
            <Clock className="h-6 w-6 text-accent" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">复习中</span>
          </div>
          <div className="text-3xl font-bold text-accent">{reviewingCount}</div>
        </div>
        <div className="rounded-[24px] border border-comprehension-mint bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-2 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-comprehension-mint" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">已掌握</span>
          </div>
          <div className="text-3xl font-bold text-comprehension-mint">{masteredCount + 8}</div>
        </div>
      </div>

      <div className="space-y-4">
        {weakPoints.map((point) => {
          const meta = statusMeta[point.status];
          const isFocused = focusedWeakPointId === point.id;

          return (
            <article
              key={point.id}
              className={`rounded-[28px] border bg-card p-6 ${meta.border} ${isFocused ? 'ring-2 ring-primary/20' : ''}`}
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex min-w-0 gap-4">
                  <div className="mt-1 shrink-0">{meta.icon}</div>
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-semibold text-primary">{point.concept}</h2>
                      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.badge}`}>{meta.label}</span>
                      {isFocused && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">当前聚焦</span>}
                    </div>
                    <p className="text-sm leading-7 text-muted-foreground">{point.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        <span className="font-mono">{point.timestamp}</span>
                      </div>
                      {point.attempts > 0 && <span>已复习 {point.attempts} 次</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    onClick={() => onStartReview(point.id)}
                  >
                    <RotateCcw className="h-4 w-4" />
                    重新学习
                  </button>
                  <button
                    className="rounded-2xl border border-primary px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-background"
                    onClick={() => onMarkMastered(point.id)}
                  >
                    标记掌握
                  </button>
                </div>
              </div>

              {point.status === 'reviewing' && (
                <div className="mt-5 border-t border-border pt-4">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">复习进度</span>
                    <span className="font-semibold text-primary">60%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-accent" style={{ width: '60%' }} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-8 rounded-[28px] border border-primary bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-primary text-primary">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-primary">学习路径建议</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              建议优先复习“红黑树旋转操作”，再处理 B 树分裂与复杂度分析。先固化局部规则，再做抽象推导，效率更高。
            </p>
            <button
              className="mt-4 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              onClick={() => weakPoints[0] && onOpenPath(weakPoints[0].id)}
            >
              聚焦当前重点
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
