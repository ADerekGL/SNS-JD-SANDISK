import { useMemo, useState } from 'react';
import { Calendar, Database, Layers, Mic, Search, TrendingUp } from 'lucide-react';
import { CourseSession, MemorySession, NoteItem, RecordingArtifact, TutorMessage, WeakPointItem } from '../study-data';

interface ArchiveProps {
  session: CourseSession;
  sessions: MemorySession[];
  notes: NoteItem[];
  weakPoints: WeakPointItem[];
  tutorMessages: TutorMessage[];
  recordings: RecordingArtifact[];
  processSourceLabel?: string;
  processingStageInfo?: {
    label: string;
    detail: string;
    progress: number;
  } | null;
}

const storageLayerBase = [
  {
    label: '原始音频',
    color: 'var(--deep-space-blue)',
    description: '保存浏览器真实录音结果，作为后续 ASR 与 Dify 工作流的上游输入。',
  },
  {
    label: '结构化知识',
    color: 'var(--comprehension-mint)',
    description: '从 transcript 中提炼出的笔记、概念、关键词与复习入口。',
  },
  {
    label: 'AI 记忆',
    color: 'var(--focus-amber)',
    description: '记录对话上下文、薄弱点状态与下一轮辅导建议。',
  },
];

const formatDate = (isoDate: string) => {
  const value = new Date(isoDate);
  if (Number.isNaN(value.getTime())) return isoDate;
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')} ${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
};

export default function Archive({
  session,
  sessions,
  notes,
  weakPoints,
  tutorMessages,
  recordings,
  processSourceLabel,
  processingStageInfo,
}: ArchiveProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [selectedSessionId, setSelectedSessionId] = useState(sessions[0]?.id ?? '');

  const totalRecordingSize = recordings.reduce((sum, item) => sum + item.sizeBytes, 0);

  const storageLayers = [
    {
      ...storageLayerBase[0],
      size:
        totalRecordingSize / (1024 * 1024) > 1024
          ? `${(totalRecordingSize / (1024 * 1024 * 1024)).toFixed(2)} GB`
          : `${(totalRecordingSize / (1024 * 1024)).toFixed(1)} MB`,
      usage: session.storageUsed,
    },
    {
      ...storageLayerBase[1],
      size: `${(notes.length * 171).toFixed(0)} MB`,
      usage: Math.min(95, 60 + notes.length * 5),
    },
    {
      ...storageLayerBase[2],
      size: `${Math.max(96, tutorMessages.length * 14 + weakPoints.length * 8)} MB`,
      usage: Math.min(96, 52 + tutorMessages.length * 4),
    },
  ];

  const filteredSessions = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return sessions.filter((entry) => {
      const matchStatus = statusFilter === 'all' || entry.status === statusFilter;
      const matchKeyword = !keyword || entry.subject.toLowerCase().includes(keyword) || entry.date.toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });
  }, [search, sessions, statusFilter]);

  const selectedSession =
    filteredSessions.find((entry) => entry.id === selectedSessionId) ??
    sessions.find((entry) => entry.id === selectedSessionId) ??
    sessions[0];

  const selectedRecording = recordings.find((item) => item.linkedSessionId === selectedSession?.id) ?? recordings[0];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">记忆档案</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          这里统一管理真实录音、结构化学习结果和 AI 记忆。现在前端已经能生成可归档的录音会话，后端只需要稳定返回 ASR 与 Dify 结果。
        </p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">总课时</span>
          </div>
          <div className="text-3xl font-bold text-primary">{sessions.length}</div>
          <p className="mt-2 text-sm text-muted-foreground">当前活动会话 {sessions.filter((item) => item.status === 'active').length} 个</p>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <Layers className="h-5 w-5 text-comprehension-mint" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">知识概念</span>
          </div>
          <div className="text-3xl font-bold text-comprehension-mint">{notes.length * 61 + 22}</div>
          <p className="mt-2 text-sm text-muted-foreground">已生成笔记 {notes.length} 条</p>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <Mic className="h-5 w-5 text-alert-coral" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">真实录音</span>
          </div>
          <div className="text-3xl font-bold text-alert-coral">{recordings.length}</div>
          <p className="mt-2 text-sm text-muted-foreground">最近一条 {recordings[0]?.durationLabel ?? '暂无'}</p>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-accent" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">学习效率</span>
          </div>
          <div className="text-3xl font-bold text-accent">+23%</div>
          <p className="mt-2 text-sm text-muted-foreground">相比上月提升</p>
        </div>
      </div>

      <section className="mb-8 rounded-[28px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="mb-6 flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold text-primary">三层记忆存储</h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-center">
          <div className="mx-auto">
            <div className="relative h-[240px] w-[240px]">
              {storageLayers.map((layer, index) => {
                const radius = 100 - index * 28;
                const circumference = 2 * Math.PI * radius;
                const dash = circumference * (layer.usage / 100);

                return (
                  <svg key={layer.label} className="absolute inset-0" width="240" height="240" viewBox="0 0 240 240">
                    <circle cx="120" cy="120" r={radius} fill="none" stroke="var(--muted)" strokeWidth={index === 0 ? 20 : index === 1 ? 16 : 12} />
                    <circle
                      cx="120"
                      cy="120"
                      r={radius}
                      fill="none"
                      stroke={layer.color}
                      strokeWidth={index === 0 ? 20 : index === 1 ? 16 : 12}
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={circumference * 0.25}
                      strokeLinecap="round"
                    />
                  </svg>
                );
              })}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">{session.storageUsed}%</div>
                  <div className="mt-1 text-xs text-muted-foreground">总空间已使用</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {storageLayers.map((layer) => (
              <div key={layer.label} className="rounded-2xl bg-background p-4">
                <div className="mb-2 flex items-center gap-3">
                  <div className="h-3.5 w-3.5 rounded-full" style={{ background: layer.color }} />
                  <div className="flex flex-1 items-center justify-between gap-3">
                    <span className="font-semibold text-primary">{layer.label}</span>
                    <span className="text-sm text-muted-foreground">{layer.size}</span>
                  </div>
                </div>
                <p className="text-sm leading-6 text-muted-foreground">{layer.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mb-8 rounded-[28px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <h2 className="mb-4 text-xl font-semibold text-primary">最新自动分析归档</h2>
        {processSourceLabel && (
          <div className="mb-4 inline-flex rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
            当前处理来源：{processSourceLabel}
          </div>
        )}
        {processingStageInfo && (
          <div className="mb-4 rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between gap-3 text-sm font-semibold text-primary">
              <span>{processingStageInfo.label}</span>
              <span>{processingStageInfo.progress}%</span>
            </div>
            <div className="mt-2 text-sm leading-6 text-muted-foreground">{processingStageInfo.detail}</div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-comprehension-mint via-primary to-accent"
                style={{ width: `${processingStageInfo.progress}%` }}
              />
            </div>
          </div>
        )}
        {recordings.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-2xl bg-background p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-primary">{formatDate(recordings[0].createdAt)}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {recordings[0].mimeType} · {recordings[0].sizeLabel}
                  </div>
                </div>
                <span className="rounded-full border border-accent px-3 py-1 text-xs font-semibold text-accent">
                  {recordings[0].status === 'completed' ? '已完成' : recordings[0].status}
                </span>
              </div>
              <div className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">ASR transcript</div>
              <div className="rounded-2xl border border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
                {recordings[0].transcriptPreview}
              </div>
            </div>
            <div className="rounded-2xl bg-background p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">录音摘要</div>
              <div className="mt-3 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">处理链路</span>
                  <span className="font-semibold text-primary">{processSourceLabel ?? '待处理'}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">时长</span>
                  <span className="font-semibold text-primary">{recordings[0].durationLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">关联笔记</span>
                  <span className="font-semibold text-primary">{recordings[0].linkedNoteId ?? '待生成'}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">关联会话</span>
                  <span className="font-semibold text-primary">{recordings[0].linkedSessionId ?? '待生成'}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">还没有真实录音归档。</div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <div className="mb-4 flex flex-col gap-3 md:flex-row">
            <label className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="搜索课程名称或日期"
                className="w-full rounded-2xl border border-border bg-card py-3 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary"
              />
            </label>
            <div className="flex gap-2">
              {[
                { value: 'all', label: '全部' },
                { value: 'active', label: '进行中' },
                { value: 'completed', label: '已归档' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatusFilter(item.value as typeof statusFilter)}
                  className={`rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
                    statusFilter === item.value ? 'bg-primary text-white' : 'border border-border bg-card text-foreground'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredSessions.map((entry) => (
              <article key={entry.id} className="relative">
                <button
                  type="button"
                  onClick={() => setSelectedSessionId(entry.id)}
                  className={`w-full rounded-[24px] border bg-card p-5 text-left ${
                    entry.id === selectedSessionId ? 'border-primary' : entry.status === 'active' ? 'border-accent' : 'border-border'
                  }`}
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-primary">{entry.subject}</h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <span>{entry.date}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>{entry.duration}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>{entry.concepts} 个概念</span>
                      </div>
                    </div>
                    <span
                      className={`self-start rounded-full border px-3 py-1 text-xs font-semibold ${
                        entry.status === 'active' ? 'border-accent text-accent' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {entry.status === 'active' ? '最新' : '已归档'}
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>

        <aside className="rounded-[24px] border border-border bg-card p-5" style={{ boxShadow: 'var(--shadow-card)' }}>
          <h3 className="text-lg font-semibold text-primary">会话明细</h3>
          {selectedSession ? (
            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-2xl bg-background p-4">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">课程</div>
                <div className="mt-2 font-semibold text-primary">{selectedSession.subject}</div>
              </div>
              <div className="rounded-2xl bg-background p-4">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">时长</div>
                <div className="mt-2 font-semibold text-primary">{selectedSession.duration}</div>
              </div>
              <div className="rounded-2xl bg-background p-4">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">概念数量</div>
                <div className="mt-2 font-semibold text-primary">{selectedSession.concepts}</div>
              </div>
              <div className="rounded-2xl bg-background p-4">
                <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">关联资源</div>
                <div className="mt-2 text-muted-foreground">
                  笔记 {notes.length} 条 · 薄弱点 {weakPoints.length} 条 · 导师消息 {tutorMessages.length} 条
                </div>
              </div>
              {selectedRecording && (
                <div className="rounded-2xl bg-background p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">原始音频</div>
                  <div className="mt-2 text-muted-foreground">
                    {selectedRecording.durationLabel} · {selectedRecording.sizeLabel}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">暂无会话数据。</div>
          )}
        </aside>
      </section>
    </div>
  );
}
