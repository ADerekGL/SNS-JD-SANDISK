export interface AudioProcessResult {
  subject: string;
  transcriptPreview: string;
  noteTitle: string;
  noteContent: string;
  noteKeywords: string[];
  weakPointConcept: string;
  weakPointDescription: string;
  weakPoints: Array<{
    concept: string;
    description: string;
    confidence: number;
  }>;
  tutorSummary: string;
  conceptCount: number;
  reviewQuiz: Array<{
    question: string;
    answer: string;
  }>;
  processMode: 'mock' | 'remote';
  sourceLabel?: string;
}

interface ProcessAudioOptions {
  blob: Blob;
  durationSeconds: number;
  createdAt: Date;
}

interface DifyNotePayload {
  title?: string;
  summary?: string;
  key_points?: string[];
  formulas?: string[];
  examples?: string[];
  markdown?: string;
}

interface DifyWeakPointPayload {
  topic?: string;
  reason?: string;
  evidence?: string;
  confidence?: number;
  suggestion?: string;
  concept?: string;
  description?: string;
}

interface RemoteAudioProcessResponse {
  success?: boolean;
  session_id?: number;
  course_id?: number;
  /** 规范字段：清洗后的转写文本。旧字段 clean_text 保留兼容。 */
  clean_text?: string;
  clean_transcript?: string;
  subject?: string;
  transcript?: string;
  transcriptPreview?: string;
  note?: DifyNotePayload;
  notes?: {
    title?: string;
    content?: string;
    keywords?: string[];
  };
  weak_points?: DifyWeakPointPayload[];
  review?: {
    summary?: string;
    quiz?: Array<{
      question?: string;
      answer?: string;
    }>;
  };
  conceptCount?: number;
  asr?: {
    provider?: string;
    logId?: string;
  };
}

const API_URL = import.meta.env.VITE_AUDIO_PROCESS_URL?.trim();
const API_MODE = import.meta.env.VITE_AUDIO_PROCESS_MODE?.trim()?.toLowerCase();

const formatTimestamp = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')} ${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;

const compactLines = (values: Array<string | undefined>) =>
  values
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));

const buildMockWeakPoints = () => [
  {
    concept: '转写后的重点提取',
    description: '建议先验证 ASR 输出是否稳定，再把清洗后的 transcript 送入 Dify 做结构化整理。',
    confidence: 0.83,
  },
  {
    concept: 'Dify 字段映射一致性',
    description: '重点确认 note、weak_points、review 的字段名与前端约定完全一致，避免页面回填不完整。',
    confidence: 0.72,
  },
];

const buildMockResult = ({ durationSeconds, createdAt }: Omit<ProcessAudioOptions, 'blob'>): AudioProcessResult => {
  const minute = Math.max(1, Math.round(durationSeconds / 60));
  const subject = minute >= 10 ? '实时录音课堂片段' : '短时课堂录音';
  const weakPoints = buildMockWeakPoints();

  return {
    subject,
    transcriptPreview: `本次录音时长约 ${minute} 分钟，浏览器侧已完成采集。当前结果作为本地回退示例，可继续替换为 ASR 与 Dify 的真实输出。`,
    noteTitle: `录音转写片段 ${formatTimestamp(createdAt)}`,
    noteContent: '这段录音已经完成浏览器采集，并生成了可继续送入 ASR 与 Dify 的中间结果。当前前端先使用本地回退内容填充笔记、薄弱点和复习摘要。',
    noteKeywords: ['录音采集', '转写入口', 'Dify 工作流', '结构化笔记'],
    weakPointConcept: weakPoints[0].concept,
    weakPointDescription: weakPoints[0].description,
    weakPoints,
    tutorSummary: '检测到一段新的真实录音。当前已完成前端采集与本地归档，下一步可以把 transcript 送入 Dify，继续生成 notes、weak_points 和 review。',
    conceptCount: 4,
    reviewQuiz: [
      {
        question: '为什么录音转写后还要做结构化整理？',
        answer: '因为结构化结果更适合前端展示、复习抽取和薄弱点诊断。',
      },
      {
        question: '前端接 Dify 输出最关键的约束是什么？',
        answer: '返回 JSON 的字段名和结构必须稳定，否则回填逻辑会失效。',
      },
    ],
    processMode: 'mock',
    sourceLabel: '本地回退',
  };
};

const buildNoteContentFromDify = (note: DifyNotePayload) => {
  if (note.markdown?.trim()) {
    return note.markdown.trim();
  }

  const sections = compactLines([
    note.summary,
    note.key_points?.length ? `要点：\n${note.key_points.map((item) => `- ${item}`).join('\n')}` : undefined,
    note.formulas?.length ? `公式：\n${note.formulas.map((item) => `- ${item}`).join('\n')}` : undefined,
    note.examples?.length ? `例子：\n${note.examples.map((item) => `- ${item}`).join('\n')}` : undefined,
  ]);

  return sections.join('\n\n');
};

const buildKeywordsFromDify = (note: DifyNotePayload) => {
  const merged = [...(note.key_points ?? []), ...(note.formulas ?? []), ...(note.examples ?? [])]
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set(merged)).slice(0, 8);
};

const normalizeConfidence = (value: number | undefined, fallback = 0.65) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(1, Math.max(0, value));
};

const buildWeakPointDescription = (weakPoint: DifyWeakPointPayload | undefined, fallback: string) => {
  if (!weakPoint) return fallback;

  const description = compactLines([
    weakPoint.description,
    weakPoint.reason,
    weakPoint.evidence ? `依据：${weakPoint.evidence}` : undefined,
    weakPoint.suggestion ? `建议：${weakPoint.suggestion}` : undefined,
  ]).join('\n');

  return description || fallback;
};

const normalizeRemoteResult = (
  payload: RemoteAudioProcessResponse,
  fallback: AudioProcessResult,
): AudioProcessResult => {
  const noteTitle = payload.note?.title?.trim() || payload.notes?.title?.trim() || fallback.noteTitle;
  const noteContent = payload.note ? buildNoteContentFromDify(payload.note) : payload.notes?.content?.trim() || '';
  const noteKeywords = payload.note
    ? buildKeywordsFromDify(payload.note)
    : payload.notes?.keywords?.map((item) => item.trim()).filter(Boolean) || [];
  const reviewQuiz =
    payload.review?.quiz
      ?.map((item) => ({
        question: item.question?.trim() ?? '',
        answer: item.answer?.trim() ?? '',
      }))
      .filter((item) => item.question && item.answer) ?? [];
  const normalizedWeakPoints =
    payload.weak_points
      ?.map((item) => ({
        concept: item.topic?.trim() || item.concept?.trim() || '',
        description: buildWeakPointDescription(item, ''),
        confidence: normalizeConfidence(item.confidence),
      }))
      .filter((item) => item.concept && item.description) ?? [];
  const primaryWeakPoint = normalizedWeakPoints[0] ?? {
    concept: fallback.weakPointConcept,
    description: fallback.weakPointDescription,
    confidence: 0.65,
  };

  return {
    subject: payload.subject?.trim() || noteTitle || fallback.subject,
    transcriptPreview:
      payload.clean_text?.trim() ||
      payload.clean_transcript?.trim() ||
      payload.transcriptPreview?.trim() ||
      payload.transcript?.trim() ||
      fallback.transcriptPreview,
    noteTitle,
    noteContent: noteContent || fallback.noteContent,
    noteKeywords: noteKeywords.length ? noteKeywords : fallback.noteKeywords,
    weakPointConcept: primaryWeakPoint.concept,
    weakPointDescription: primaryWeakPoint.description,
    weakPoints: normalizedWeakPoints.length ? normalizedWeakPoints : fallback.weakPoints,
    tutorSummary: payload.review?.summary?.trim() || fallback.tutorSummary,
    conceptCount: payload.conceptCount ?? payload.note?.key_points?.length ?? noteKeywords.length ?? fallback.conceptCount,
    reviewQuiz: reviewQuiz.length ? reviewQuiz : fallback.reviewQuiz,
    processMode: 'remote',
    sourceLabel: payload.asr?.provider === 'volcengine' ? '火山 ASR + Dify 自动分析' : '远程 ASR + Dify 自动分析',
  };
};

const processAudioRemotely = async (
  options: ProcessAudioOptions,
  fallback: AudioProcessResult,
): Promise<AudioProcessResult> => {
  if (!API_URL) {
    throw new Error('VITE_AUDIO_PROCESS_URL is not configured');
  }

  const formData = new FormData();
  formData.append('file', options.blob, `recording-${options.createdAt.getTime()}.webm`);
  formData.append('duration_seconds', String(options.durationSeconds));
  formData.append('created_at', options.createdAt.toISOString());

  const response = await fetch(API_URL, {
    method: 'POST',
    body: formData,
  });

  const payload = (await response.json()) as RemoteAudioProcessResponse & { error?: string };

  if (!response.ok) {
    throw new Error(payload.error || `Audio process request failed: ${response.status}`);
  }

  if (payload.success === false) {
    throw new Error(payload.error || 'Audio process request failed');
  }

  return normalizeRemoteResult(payload, fallback);
};

export const processRecordedAudio = async (options: ProcessAudioOptions): Promise<AudioProcessResult> => {
  const fallback = buildMockResult(options);

  if (API_MODE === 'mock') {
    return fallback;
  }

  if (!API_URL) {
    return fallback;
  }

  try {
    return await processAudioRemotely(options, fallback);
  } catch (error) {
    if (API_MODE === 'remote') {
      throw error;
    }
    return fallback;
  }
};
