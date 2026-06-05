import { useMemo, useState } from 'react';
import { Clock, Search, Tag, Volume2 } from 'lucide-react';
import { MemorySession, NoteItem, RecordingArtifact, WeakPointItem } from '../study-data';

interface NotesViewerProps {
  notes: NoteItem[];
  selectedNoteId: string;
  lastPlayedNoteId: string;
  weakPoints: WeakPointItem[];
  sessions: MemorySession[];
  recordings: RecordingArtifact[];
  onSelectNote: (noteId: string) => void;
  onPlayNote: (noteId: string) => void;
  onReviewNote: (weakPointId: string) => void;
}

const highlightKeywords = (content: string, keywords: string[]) => {
  let result = content;
  keywords.forEach((keyword) => {
    result = result.replaceAll(keyword, `@@${keyword}@@`);
  });

  return result.split('@@').map((part, index) =>
    keywords.includes(part) ? (
      <mark key={`${part}-${index}`} className="rounded bg-accent/20 px-1 text-foreground">
        {part}
      </mark>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    ),
  );
};

export default function NotesViewer({
  notes,
  selectedNoteId,
  lastPlayedNoteId,
  weakPoints,
  sessions,
  recordings,
  onSelectNote,
  onPlayNote,
  onReviewNote,
}: NotesViewerProps) {
  const [search, setSearch] = useState('');
  const [showWeakOnly, setShowWeakOnly] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState('all');

  const getSessionIdForNote = (noteId: string) => recordings.find((item) => item.linkedNoteId === noteId)?.linkedSessionId;
  const getSessionForNote = (noteId: string) => sessions.find((item) => item.id === getSessionIdForNote(noteId));

  const filteredNotes = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return notes.filter((note) => {
      const linkedSessionId = getSessionIdForNote(note.id);
      const matchesSession = selectedSessionId === 'all' || linkedSessionId === selectedSessionId;
      const matchesWeak = !showWeakOnly || note.weak;
      const matchesSearch =
        !keyword ||
        note.title.toLowerCase().includes(keyword) ||
        note.content.toLowerCase().includes(keyword) ||
        note.keywords.some((item) => item.toLowerCase().includes(keyword));

      return matchesSession && matchesWeak && matchesSearch;
    });
  }, [notes, recordings, search, selectedSessionId, showWeakOnly]);

  const selectedNote = filteredNotes.find((note) => note.id === selectedNoteId) ?? notes.find((note) => note.id === selectedNoteId);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8 lg:py-8">
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">结构化笔记</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span>当前共 {notes.length} 条笔记</span>
              <span className="hidden sm:inline">·</span>
              <span>筛选后显示 {filteredNotes.length} 条</span>
            </div>
          </div>

          <div className="mb-6 rounded-[24px] border border-border bg-card p-4" style={{ boxShadow: 'var(--shadow-card)' }}>
            <div className="flex flex-col gap-3 md:flex-row">
              <label className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索概念、关键词或笔记内容"
                  className="w-full rounded-2xl border border-border bg-background py-3 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowWeakOnly((prev) => !prev)}
                className={`rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
                  showWeakOnly ? 'bg-alert-coral text-white' : 'border border-border bg-background text-foreground'
                }`}
              >
                仅看需复习
              </button>
            </div>

            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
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

          {selectedNote && (
            <div className="mb-6 rounded-[24px] border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
              当前聚焦：<span className="font-semibold">{selectedNote.title}</span>
            </div>
          )}

          <div className="space-y-6">
            {filteredNotes.map((note) => {
              const linkedWeakPoint = weakPoints.find((point) => point.linkedNoteId === note.id);
              const linkedSession = getSessionForNote(note.id);
              const isSelected = selectedNoteId === note.id;
              const isPlaying = lastPlayedNoteId === note.id;

              return (
                <article
                  key={note.id}
                  className={`rounded-[24px] border bg-card p-5 transition-colors sm:p-6 ${
                    isSelected ? 'border-primary' : note.weak ? 'border-alert-coral' : 'border-border'
                  }`}
                  style={{ boxShadow: 'var(--shadow-card)' }}
                >
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <button type="button" onClick={() => onSelectNote(note.id)} className="text-left">
                        <h2 className="text-2xl font-semibold text-primary">{note.title}</h2>
                      </button>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {note.weak && <span className="rounded-full border border-alert-coral px-3 py-1 text-xs font-semibold text-alert-coral">需要复习</span>}
                        {isSelected && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">当前选中</span>}
                        {linkedSession && <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">Session: {linkedSession.subject}</span>}
                        <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">知识密度 {(note.density * 100).toFixed(0)}%</span>
                      </div>
                    </div>

                    <button
                      className={`inline-flex items-center gap-2 self-start rounded-xl border px-3 py-2 text-sm transition-colors ${
                        isPlaying ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background text-foreground hover:bg-muted'
                      }`}
                      onClick={() => onPlayNote(note.id)}
                    >
                      <Clock className="h-4 w-4" />
                      <span className="font-mono">{note.time}</span>
                      <Volume2 className="h-4 w-4 text-primary" />
                    </button>
                  </div>

                  <div className="whitespace-pre-wrap text-[15px] leading-7 text-foreground">{highlightKeywords(note.content, note.keywords)}</div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    {note.keywords.map((keyword) => (
                      <span key={keyword} className="rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
                        {keyword}
                      </span>
                    ))}
                  </div>

                  {linkedWeakPoint && (
                    <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-muted-foreground">
                        关联薄弱点：<span className="font-medium text-foreground">{linkedWeakPoint.concept}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReviewNote(linkedWeakPoint.id)}
                        className="rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        进入针对性复习
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:h-fit lg:w-[88px]">
        <div className="rounded-[24px] border border-border bg-card p-4 lg:p-3" style={{ boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground lg:[writing-mode:vertical-rl] lg:rotate-180">
            知识密度
          </div>
          <div className="flex h-12 gap-2 lg:h-[420px] lg:w-10 lg:flex-col">
            {filteredNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onSelectNote(note.id)}
                className={`relative flex-1 overflow-hidden rounded-full bg-muted ${selectedNoteId === note.id ? 'ring-2 ring-primary/30' : ''}`}
                title={note.title}
              >
                <div
                  className={`absolute inset-x-0 bottom-0 rounded-full ${note.weak ? 'bg-alert-coral' : 'bg-primary'}`}
                  style={{ height: `${Math.max(note.density * 100, 16)}%` }}
                />
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
