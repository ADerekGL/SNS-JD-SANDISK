import { useState } from 'react';
import { CheckCircle, Send, Sparkles, Trophy, XCircle } from 'lucide-react';
import { NoteItem, TutorMessage, WeakPointItem } from '../study-data';

interface AITutorProps {
  messages: TutorMessage[];
  focusedWeakPoint?: WeakPointItem;
  selectedNote?: NoteItem;
  onSubmit: (question: string) => void;
  onQuizAnswer: (messageId: string, optionIndex: number) => void;
  onMarkMastered: () => void;
}

export default function AITutor({
  messages,
  focusedWeakPoint,
  selectedNote,
  onSubmit,
  onQuizAnswer,
  onMarkMastered,
}: AITutorProps) {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;
    const nextInput = input;
    setInput('');
    setIsThinking(true);
    window.setTimeout(() => {
      onSubmit(nextInput);
      setIsThinking(false);
    }, 700);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6 rounded-[28px] border border-border bg-card px-5 py-5 sm:px-6" style={{ boxShadow: 'var(--shadow-card)' }}>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-primary">
          <Sparkles className="h-5 w-5" />
          AI 导师
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">以本次课程转写为上下文，围绕薄弱点即时讲解、出题和追问。</p>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden rounded-[28px] border border-border bg-card" style={{ boxShadow: 'var(--shadow-card)' }}>
        <div className="grid gap-4 border-b border-border px-5 py-5 sm:grid-cols-3 sm:px-6">
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">当前任务</div>
            <div className="mt-2 font-semibold text-primary">{focusedWeakPoint?.concept ?? '讲解核心概念'}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">知识来源</div>
            <div className="mt-2 font-semibold text-primary">{selectedNote?.title ?? '课堂音频 + 结构化笔记'}</div>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">辅导模式</div>
            <div className="mt-2 font-semibold text-primary">解释 + 测验 + 追问</div>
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
                        ? '回答正确。下一步可以继续练习“旋转后子树挂接位置”的变式题。'
                        : `这题答错的位置，正是课堂里被标记为理解波动的部分。建议先回到时间戳 ${focusedWeakPoint?.timestamp ?? '00:34:12'} 复听。`}
                    </div>
                  )}
                </div>
              ) : (
                <div className={`max-w-xl rounded-3xl px-5 py-4 ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground'}`}>
                  <p className="text-[15px] leading-7">{message.content}</p>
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
                  <span className="text-sm text-muted-foreground">AI 正在组织解释…</span>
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
              placeholder="输入你想继续追问的内容…"
              className="flex-1 rounded-2xl border border-border bg-input-background px-4 py-3 outline-none ring-0 transition-colors focus:border-primary"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim()}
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
