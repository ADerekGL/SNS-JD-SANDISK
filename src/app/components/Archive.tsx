import { useMemo, useState } from 'react';
import { Calendar, Database, Layers, Search, TrendingUp } from 'lucide-react';
import { CourseSession, MemorySession, NoteItem, TutorMessage, WeakPointItem } from '../study-data';

interface ArchiveProps {
  session: CourseSession;
  sessions: MemorySession[];
  notes: NoteItem[];
  weakPoints: WeakPointItem[];
  tutorMessages: TutorMessage[];
}

const storageLayerBase = [
  {
    label: '原始音频',
    color: 'var(--deep-space-blue)',
    description: '完整保存课堂录音，支持精确回放定位。',
  },
  {
    label: '结构化知识',
    color: 'var(--comprehension-mint)',
    description: '由转写结果提炼出的笔记、概念、关键词与知识图谱。',
  },
  {
    label: 'AI 记忆',
    color: 'var(--focus-amber)',
    description: '存储对话历史、学习偏好、薄弱点与自适应策略。',
  },
];

export default function Archive({
  session,
  sessions,
  notes,
  weakPoints,
  tutorMessages,
}: ArchiveProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [selectedSessionId, setSelectedSessionId] = useState(sessions[0]?.id ?? '');

  const storageLayers = [
    {
      ...storageLayerBase[0],
      size: '4.2 GB',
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
      const matchKeyword =
        !keyword ||
        entry.subject.toLowerCase().includes(keyword) ||
        entry.date.toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });
  }, [search, sessions, statusFilter]);

  const selectedSession =
    filteredSessions.find((entry) => entry.id === selectedSessionId) ??
    sessions.find((entry) => entry.id === selectedSessionId) ??
    sessions[0];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">记忆档案</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          按赛事大纲的三层存储逻辑，将课堂音频、结构化知识和 AI 记忆统一归档，形成持续可追踪的学习资产。
        </p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <Calendar className="h-5 w-5 text-primary" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">总课时</span>
          </div>
          <div className="text-3xl font-bold text-primary">24</div>
          <p className="mt-2 text-sm text-muted-foreground">本月新增 {sessions.filter((item) => item.status === 'active').length + 5} 课时</p>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <Layers className="h-5 w-5 text-comprehension-mint" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">知识概念</span>
          </div>
          <div className="text-3xl font-bold text-comprehension-mint">{notes.length * 61 + 22}</div>
          <p className="mt-2 text-sm text-muted-foreground">已掌握 {notes.length * 54 + 19} 个</p>
        </div>
        <div className="rounded-[24px] border border-border bg-card p-6" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-3 flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-accent" />
            <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">学习效率</span>
          </div>
          <div className="text-3xl font-bold text-accent">+23%</div>
          <p className="mt-2 text-sm text-muted-foreground">相较上月提升</p>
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
        <h2 className="mb-4 text-xl font-semibold text-primary">AI 记忆摘要</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">对话轮次</div>
            <div className="mt-2 text-2xl font-bold text-primary">{tutorMessages.length}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">薄弱点档案</div>
            <div className="mt-2 text-2xl font-bold text-alert-coral">{weakPoints.length}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">当前课程状态</div>
            <div className="mt-2 text-2xl font-bold text-comprehension-mint">{session.statusLabel}</div>
          </div>
        </div>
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
                        <span className="hidden sm:inline">•</span>
                        <span>{entry.duration}</span>
                        <span className="hidden sm:inline">•</span>
                        <span>{entry.concepts} 个概念</span>
                      </div>
                    </div>
                    <span className={`self-start rounded-full border px-3 py-1 text-xs font-semibold ${entry.status === 'active' ? 'border-accent text-accent' : 'border-border text-muted-foreground'}`}>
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
            </div>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">暂无会话数据。</div>
          )}
        </aside>
      </section>
    </div>
  );
}
