import { MemorySession, NoteItem, RecordingArtifact, TutorMessage, WeakPointItem } from '../study-data';

export interface TutorChatContext {
  session?: MemorySession;
  note?: NoteItem;
  weakPoint?: WeakPointItem;
  recording?: RecordingArtifact;
  messages: TutorMessage[];
}

interface TutorChatResponse {
  success?: boolean;
  answer?: string;
  error?: string;
}

const TUTOR_CHAT_URL = import.meta.env.VITE_TUTOR_CHAT_URL?.trim() || 'http://127.0.0.1:8003/api/tutor/chat';

const buildLocalAnswer = (question: string, context: TutorChatContext) => {
  const topic = context.weakPoint?.concept || context.note?.title || context.session?.subject || '当前课程内容';
  const evidence = context.weakPoint?.description || context.note?.content || context.recording?.transcriptPreview || '';

  return [
    `我会基于「${topic}」回答。`,
    evidence ? `从当前 session 的材料看，关键依据是：${evidence.slice(0, 180)}${evidence.length > 180 ? '...' : ''}` : '',
    `针对你的问题「${question}」，建议先抓住定义和已知条件，再把它拆成 2-3 个可验证的小步骤。如果你愿意，我可以继续按“概念解释 -> 例题 -> 易错点”的顺序带你过一遍。`,
  ]
    .filter(Boolean)
    .join('\n\n');
};

export const askTutorModel = async (question: string, context: TutorChatContext): Promise<string> => {
  try {
    const response = await fetch(TUTOR_CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question,
        context,
        user: 'smart-note-stick-local',
      }),
    });

    const payload = (await response.json()) as TutorChatResponse;
    if (!response.ok || payload.success === false || !payload.answer?.trim()) {
      throw new Error(payload.error || `Tutor chat request failed: ${response.status}`);
    }

    return payload.answer.trim();
  } catch {
    return buildLocalAnswer(question, context);
  }
};
