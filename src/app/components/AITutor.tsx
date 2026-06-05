import { useState } from 'react';
import { CheckCircle, Eye, EyeOff, Send, Sparkles, Trophy, XCircle } from 'lucide-react';
import { MemorySession, NoteItem, TutorMessage, WeakPointItem } from '../study-data';

interface AITutorProps {
  sessions: MemorySession[];
  selectedSessionId: string;
  messages: TutorMessage[];
  focusedWeakPoint?: WeakPointItem;
  selectedNote?: NoteItem;
  onSelectSession: (sessionId: string) => void;
  onSubmit: (question: string) => void | Promise<void>;
  onQuizAnswer: (messageId: string, optionIndex: number) => void;
  onMarkMastered: () => void;
  onRevealReviewCard: (messageId: string) => void;
  isThinking?: boolean;
}

export default function AITutor({
  sessions,
  selectedSessionId,
  messages,
  focusedWeakPoint,
  selectedNote,
  onSelectSession,
  onSubmit,
  onQuizAnswer,
  onMarkMastered,
  onRevealReviewCard,
  isThinking = false,
}: AITutorProps) {
  const [input, setInput] = useState('');
  const selectedSession = sessions.find((item) => item.id === selectedSessionId) ?? sessions[0];

  const handleSend = () => {
    if (!input.trim() || isThinking) return;
    const nextInput = input;
    setInput('');
    void onSubmit(nextInput);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 rounded-[28px] border border-border bg-card px-5 py-5 sm:px-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-primary">
          <Sparkles className="h-5 w-5" />
          AI 导师 Session
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          一个 session 对应一次 transcript 提交。切换 session 后，导师只显示该次提交生成的总结、复习卡和后续追问。
        </p>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {sessions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSession(item.id)}
              className={`shrink-0 rounded-2xl border px-4 py-2 text-left text-sm transition-colors ${
                item.id === selectedSessionId ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary'
              }`}
            >
              <div className="font-semibold">{item.subject}</div>
              <div className={`mt-1 text-xs ${item.id === selectedSessionId ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>
                {item.date} · {item.duration}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden rounded-[28px] border border-border bg-card" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="grid gap-4 border-b border-border px-5 py-5 sm:grid-cols-3 sm:px-6">
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">当前 session</div>
            <div className="mt-2 font-semibold text-primary">{selectedSession?.subject ?? '未选择 session'}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">知识来源</div>
            <div className="mt-2 font-semibold text-primary">{selectedNote?.title ?? 'Transcript + structured notes'}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">辅导模式</div>
            <div className="mt-2 font-semibold text-primary">解释 + 测验 + 复习卡片</div>
          </div>
        </div>

        {focusedWeakPoint && (
          <div className="border-b border-border bg-background/70 px-5 py-4 sm:px-6">
            <div className="text-sm text-muted-foreground">
              当前薄弱点：<span className="font-medium text-foreground">{focusedWeakPoint.description}</span>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {messages.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border bg-background px-5 py-6 text-sm leading-6 text-muted-foreground">
              当前 session 还没有导师消息。先在 Dashboard 提交一次 transcript，或切换到已有 session。
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.type === 'quiz' && message.quiz ? (
                <div className="w-full max-w-xl rounded-3xl border border-border bg-background p-5">
                  <div className="mb-4 flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-5 w-5 text-primary" />
                    <p className="font-medium text-foreground">{message.quiz.question}</p>
                  </div>
                  <div className="space-y-2.5">
                    {message.quiz.options.map((option, optionIndex) => {
                      const isSelected = message.quiz?.selected === optionIndex;
                      const isCorrect = message.quiz?.correct === optionIndex;
                      const showResult = message.quiz?.selected !== undefined;

                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => onQuizAnswer(message.id, optionIndex)}
                          disabled={showResult}
                          className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                            showResult
                              ? isSelected
                                ? isCorrect
                                  ? 'border-comprehension-mint bg-comprehension-mint/10'
                                  : 'border-alert-coral bg-alert-coral/10'
                                : isCorrect
                                  ? 'border-comprehension-mint bg-comprehension-mint/10'
                                  : 'border-border bg-card'
                              : 'border-border bg-card hover:border-primary hover:bg-primary/5'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-foreground">{option}</span>
                            {showResult && (isSelected || isCorrect) && (isCorrect ? <CheckCircle className="h-5 w-5 text-comprehension-mint" /> : <XCircle className="h-5 w-5 text-alert-coral" />)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {message.quiz.selected !== undefined && (
                    <div
                      className={`mt-4 rounded-2xl border-l-4 px-4 py-3 text-sm font-medium ${
                        message.quiz.selected === message.quiz.correct
                          ? 'border-comprehension-mint bg-comprehension-mint/10 text-comprehension-mint'
                          : 'border-alert-coral bg-alert-coral/10 text-alert-coral'
                      }`}
                    >
                      {message.quiz.selected === message.quiz.correct
                        ? '回答正确。下一步可以继续练习同类变式题。'
                        : `这题错点对应当前薄弱点，建议回到时间戳 ${focusedWeakPoint?.timestamp ?? '00:34:12'} 复听。`}
                    </div>
                  )}
                </div>
              ) : message.type === 'review' && message.reviewCard ? (
                <div className="w-full max-w-xl rounded-3xl border border-border bg-background p-5">
                  <div className="mb-3 flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-5 w-5 text-primary" />
                    <p className="font-medium text-foreground">{message.reviewCard.question}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRevealReviewCard(message.id)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
                  >
                    {message.reviewCard.revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {message.reviewCard.revealed ? '隐藏答案' : '显示答案'}
                  </button>
                  <div className="mt-3 rounded-2xl bg-primary/5 px-4 py-3 text-sm leading-7 text-foreground">
                    {message.reviewCard.revealed ? message.reviewCard.answer : '先自己思考，再点击上方按钮查看答案。'}
                  </div>
                </div>
              ) : (
                <div className={`max-w-xl rounded-3xl px-5 py-4 ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>
                  <p className="whitespace-pre-wrap text-[15px] leading-7">{message.content}</p>
                </div>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="flex justify-start">
              <div className="rounded-3xl border border-border bg-background px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-comprehension-mint" />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-comprehension-mint [animation-delay:120ms]" />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-comprehension-mint [animation-delay:240ms]" />
                  </div>
                  <span className="text-sm text-muted-foreground">AI 正在组织解释...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border px-5 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onMarkMastered}
              className="inline-flex items-center gap-2 rounded-2xl border border-comprehension-mint bg-comprehension-mint/10 px-4 py-2 text-sm font-semibold text-comprehension-mint transition-colors hover:bg-comprehension-mint/20"
            >
              <Trophy className="h-4 w-4" />
              标记本轮已掌握
            </button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleSend();
              }}
              placeholder="输入你想继续追问的内容"
              className="flex-1 rounded-2xl border border-border bg-input-background px-4 py-3 outline-none ring-0 transition-colors focus:border-primary"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || isThinking}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              发送
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
