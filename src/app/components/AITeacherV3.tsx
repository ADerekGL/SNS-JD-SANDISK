import { Clock, Mic, Sparkles, Wand2 } from 'lucide-react';

interface AITeacherV3Props {
  sessionTitle?: string;
  focusedWeakPoint?: string;
  sourceNoteTitle?: string;
}

/**
 * AI 外教 —— 规划中占位卡片。
 *
 * 原实现为 SVG 卡通头像 + 假录音 / 假反馈的纯前端模拟，为对齐「AI 能力接入前先占位」
 * 的决策，此处移除虚拟形象与模拟交互，改为统一风格的 Coming Soon 卡片。
 */
export default function AITeacherV3({
  sessionTitle = '高级数据结构',
  focusedWeakPoint = '算法术语表达',
  sourceNoteTitle = '结构化笔记',
}: AITeacherV3Props) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F0F4F8] px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl">
        <div className="overflow-hidden rounded-[32px] border border-border bg-white shadow-sm">
          <div className="relative overflow-hidden border-b border-border bg-[#0A2540] px-8 py-10 text-white">
            <div
              className="absolute inset-0 opacity-60"
              style={{ background: 'radial-gradient(circle at 30% 40%, rgba(0, 201, 167, 0.25) 0%, transparent 55%)' }}
            />
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide">
                <Clock className="h-3.5 w-3.5" />
                规划中 · Coming Soon
              </div>
              <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">AI 外教</h1>
              <p className="mt-2 max-w-lg text-sm leading-7 text-white/75">
                实时语音陪练与自适应反馈模块。当前暂未接入 AI 能力，待模型就绪后启用。
              </p>
            </div>
          </div>

          <div className="space-y-6 p-8">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-background p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-comprehension-mint/10 text-comprehension-mint">
                  <Mic className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-primary">语音陪练</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  围绕薄弱点进行口语发音跟读与即时纠音反馈。
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Wand2 className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-primary">自适应反馈</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  依据学生课堂表现动态调整语速、词汇难度与练习序列。
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-white p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
                <Sparkles className="h-4 w-4 text-accent" />
                当前关联上下文
              </div>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="text-foreground">课程：</span>
                  <span>{sessionTitle}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-foreground">薄弱点：</span>
                  <span>{focusedWeakPoint}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-foreground">来源笔记：</span>
                  <span>{sourceNoteTitle}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-border bg-background px-5 py-4 text-center text-xs leading-6 text-muted-foreground">
              该模块将在接入语音识别与语言模型后开放，敬请期待。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
