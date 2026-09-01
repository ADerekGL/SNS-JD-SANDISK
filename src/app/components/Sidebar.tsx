import { useEffect, useState } from 'react';
import {
  Archive,
  AlertCircle,
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  FileAudio,
  Home,
  MessageSquare,
  Mic,
  X,
} from 'lucide-react';
import { ViewId } from '../study-data';

interface SidebarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  isRecording: boolean;
  recordingState: 'idle' | 'recording' | 'processing';
  storageUsed: number;
  onToggleRecording: () => void;
  onUploadAudio: (file: File) => void;
  recordingDurationLabel?: string;
  recordingError?: string;
  latestRecordingLabel?: string;
  processSourceLabel?: string;
  processingStageLabel?: string;
  processingStageDetail?: string;
  processingStageProgress?: number;
}

const HeadsetIcon = ({ className }: { className?: string }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className={className}>
    <path d="M4 9C4 5.686 6.686 3 10 3C13.314 3 16 5.686 16 9V12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 9H5C5.552 9 6 9.448 6 10V13C6 13.552 5.552 14 5 14H4C3.448 14 3 13.552 3 13V10C3 9.448 3.448 9 4 9Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 9H15C14.448 9 14 9.448 14 10V13C14 13.552 14.448 14 15 14H16C16.552 14 17 13.552 17 13V10C17 9.448 16.552 9 16 9Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 14V15C14 15.552 13.552 16 13 16H11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const navItems: Array<{ id: ViewId; label: string; icon: typeof Home | 'wave' }> = [
  { id: 'dashboard', label: '今日课程', icon: Home },
  { id: 'notes', label: '知识笔记', icon: BookOpen },
  { id: 'tutor', label: 'AI 导师', icon: MessageSquare },
  { id: 'weakpoints', label: '薄弱点', icon: AlertCircle },
  { id: 'archive', label: '记忆档案', icon: Archive },
  { id: 'geometry', label: '几何实验室', icon: Box },
  { id: 'aiteacher', label: 'AI 外教 · 规划中', icon: 'wave' },
];

const recordingMeta = {
  idle: {
    label: '开始录音',
    helper: '点击后调用浏览器麦克风，生成真实音频片段。',
  },
  recording: {
    label: '结束录音',
    helper: '再次点击后停止采集，并进入处理阶段。',
  },
  processing: {
    label: '处理中',
    helper: '已拿到真实音频，正在生成结构化学习结果。',
  },
};

export default function Sidebar({
  activeView,
  onNavigate,
  mobileOpen = false,
  onMobileClose,
  isRecording,
  recordingState,
  storageUsed,
  onToggleRecording,
  onUploadAudio,
  recordingDurationLabel,
  recordingError,
  latestRecordingLabel,
  processSourceLabel,
  processingStageLabel,
  processingStageDetail,
  processingStageProgress,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!mobileOpen) {
      setCollapsed(false);
    }
  }, [mobileOpen]);

  const currentRecordingMeta = recordingMeta[recordingState];

  const content = (
    <div
      className={`flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ${
        collapsed ? 'w-[80px]' : 'w-[272px]'
      }`}
    >
      <div className="border-b border-sidebar-border p-4">
        <div className="mb-4 flex items-center justify-between">
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
                <BookOpen className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-lg font-semibold text-sidebar-foreground">SmartNote Stick</div>
                <div className="text-xs text-muted-foreground">从真实录音到学习结果的最小闭环</div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden rounded-lg p-1.5 text-sidebar-foreground transition-colors hover:bg-sidebar-accent md:inline-flex"
              aria-label={collapsed ? '展开导航' : '收起导航'}
            >
              {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onMobileClose}
              className="inline-flex rounded-lg p-1.5 text-sidebar-foreground transition-colors hover:bg-sidebar-accent md:hidden"
              aria-label="关闭导航"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!collapsed ? (
          <div className="rounded-2xl border border-sidebar-border bg-background p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">存储空间</span>
              <span className="text-sm font-semibold text-foreground">{storageUsed}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${storageUsed}%` }} />
            </div>
            <button
              type="button"
              onClick={onToggleRecording}
              disabled={recordingState === 'processing'}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                isRecording
                  ? 'bg-accent text-accent-foreground'
                  : recordingState === 'processing'
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
              }`}
            >
              <Mic className={`h-4 w-4 ${isRecording ? 'animate-pulse' : ''}`} />
              <span>{currentRecordingMeta.label}</span>
            </button>
            <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
              <FileAudio className="h-4 w-4 text-primary" />
              <span>导入音频</span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    onUploadAudio(file);
                  }
                  event.currentTarget.value = '';
                }}
              />
            </label>
            <div className="mt-3 text-xs leading-5 text-muted-foreground">{currentRecordingMeta.helper}</div>
            {recordingDurationLabel && (
              <div className="mt-3 rounded-xl bg-primary/5 px-3 py-2 text-xs font-semibold text-primary">
                当前录音时长：{recordingDurationLabel}
              </div>
            )}
            {latestRecordingLabel && (
              <div className="mt-3 rounded-xl bg-background px-3 py-2 text-xs text-muted-foreground">
                最近一次录音：{latestRecordingLabel}
              </div>
            )}
            {processSourceLabel && (
              <div className="mt-3 rounded-xl bg-comprehension-mint/10 px-3 py-2 text-xs font-semibold text-comprehension-mint">
                当前处理来源：{processSourceLabel}
              </div>
            )}
            {processingStageLabel && (
              <div className="mt-3 rounded-xl border border-border bg-card px-3 py-3">
                <div className="flex items-center justify-between gap-3 text-xs font-semibold text-primary">
                  <span>{processingStageLabel}</span>
                  <span>{processingStageProgress ?? 0}%</span>
                </div>
                {processingStageDetail && <div className="mt-2 text-xs leading-5 text-muted-foreground">{processingStageDetail}</div>}
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-comprehension-mint via-primary to-accent"
                    style={{ width: `${processingStageProgress ?? 0}%` }}
                  />
                </div>
              </div>
            )}
            {recordingError && (
              <div className="mt-3 rounded-xl border border-alert-coral/40 bg-alert-coral/10 px-3 py-2 text-xs text-alert-coral">
                {recordingError}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 pt-1">
            <div className="h-12 w-12 rounded-2xl border border-sidebar-border bg-background p-2">
              <div className="h-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${storageUsed}%` }} />
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleRecording}
              disabled={recordingState === 'processing'}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-all ${
                isRecording
                  ? 'bg-accent text-accent-foreground'
                  : recordingState === 'processing'
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
              }`}
              aria-label={currentRecordingMeta.label}
            >
              <Mic className={`h-5 w-5 ${isRecording ? 'animate-pulse' : ''}`} />
            </button>
            <label className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-sidebar-border bg-background text-primary transition-colors hover:bg-muted">
              <FileAudio className="h-5 w-5" />
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    onUploadAudio(file);
                  }
                  event.currentTarget.value = '';
                }}
              />
            </label>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                isActive
                  ? 'border-l-4 border-accent bg-sidebar-primary text-sidebar-primary-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              {Icon === 'wave' ? (
                <HeadsetIcon className="h-5 w-5 shrink-0" />
              ) : (
                <Icon className="h-5 w-5 shrink-0" strokeWidth={item.id === 'geometry' ? 2.5 : 2} />
              )}
              {!collapsed && <span className="truncate text-sm font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="border-t border-sidebar-border p-4">
          <div className="rounded-2xl bg-primary px-4 py-4 text-primary-foreground">
            <div className="text-sm font-semibold">当前已完成</div>
            <div className="mt-1 text-xs text-primary-foreground/80">真实录音、归档与结构化结果回填</div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen md:block">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/35"
            onClick={onMobileClose}
            aria-label="关闭侧边栏遮罩"
          />
          <div className="relative h-full max-w-[88vw]">{content}</div>
        </div>
      )}
    </>
  );
}
