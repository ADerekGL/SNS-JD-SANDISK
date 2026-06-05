import { AudioProcessResult } from './audioProcessing';

interface StudyProcessResponse {
  success?: boolean;
  clean_text?: string;
  clean_transcript?: string;
  subject?: string;
  transcriptPreview?: string;
  note?: {
    title?: string;
    summary?: string;
    key_points?: string[];
    formulas?: string[];
    examples?: string[];
    markdown?: string;
  };
  notes?: {
    title?: string;
    content?: string;
    keywords?: string[];
  };
  weak_points?: Array<{
    topic?: string;
    concept?: string;
    reason?: string;
    evidence?: string;
    suggestion?: string;
    description?: string;
    confidence?: number;
  }>;
  review?: {
    summary?: string;
    quiz?: Array<{
      question?: string;
      answer?: string;
    }>;
  };
  conceptCount?: number;
  error?: string;
}

const STUDY_PROCESS_URL = import.meta.env.VITE_STUDY_PROCESS_URL?.trim() || 'http://127.0.0.1:8001/api/study/process-text';

const compactLines = (values: Array<string | undefined>) =>
  values
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));

const normalizeConfidence = (value: number | undefined, fallback = 0.7) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(1, Math.max(0, value));
};

const noteContentFromResponse = (payload: StudyProcessResponse) => {
  if (payload.note?.markdown?.trim()) return payload.note.markdown.trim();
  if (payload.notes?.content?.trim()) return payload.notes.content.trim();

  return compactLines([
    payload.note?.summary,
    payload.note?.key_points?.length ? `Key points:\n${payload.note.key_points.map((item) => `- ${item}`).join('\n')}` : undefined,
    payload.note?.formulas?.length ? `Formulas:\n${payload.note.formulas.map((item) => `- ${item}`).join('\n')}` : undefined,
    payload.note?.examples?.length ? `Examples:\n${payload.note.examples.map((item) => `- ${item}`).join('\n')}` : undefined,
  ]).join('\n\n');
};

const keywordsFromResponse = (payload: StudyProcessResponse) => {
  const values = [
    ...(payload.notes?.keywords ?? []),
    ...(payload.note?.key_points ?? []),
    ...(payload.note?.formulas ?? []),
    ...(payload.note?.examples ?? []),
  ]
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set(values)).slice(0, 8);
};

const weakPointDescription = (item: NonNullable<StudyProcessResponse['weak_points']>[number]) =>
  compactLines([
    item.description,
    item.reason,
    item.evidence ? `Evidence: ${item.evidence}` : undefined,
    item.suggestion ? `Suggestion: ${item.suggestion}` : undefined,
  ]).join('\n');

const buildFallbackResult = (transcript: string): AudioProcessResult => ({
  subject: 'Transcript import',
  transcriptPreview: transcript.slice(0, 260),
  noteTitle: 'Imported transcript notes',
  noteContent: transcript,
  noteKeywords: ['transcript', 'Dify pending'],
  weakPointConcept: 'Dify workflow unavailable',
  weakPointDescription: 'The local proxy or Dify workflow did not return a usable result. The transcript was still captured locally.',
  weakPoints: [
    {
      concept: 'Dify workflow unavailable',
      description: 'The local proxy or Dify workflow did not return a usable result. Check the proxy server, API key, workflow publishing status, and output field names.',
      confidence: 0.6,
    },
  ],
  tutorSummary: 'Transcript was imported locally. Re-run after the Dify workflow endpoint is available to generate structured notes and review cards.',
  conceptCount: 1,
  reviewQuiz: [
    {
      question: 'What is the first integration checkpoint?',
      answer: 'Verify that the transcript reaches the Dify workflow and returns stable JSON outputs.',
    },
  ],
  processMode: 'mock',
});

const normalizeStudyResult = (payload: StudyProcessResponse, transcript: string): AudioProcessResult => {
  const fallback = buildFallbackResult(transcript);
  const noteTitle = payload.note?.title?.trim() || payload.notes?.title?.trim() || payload.subject?.trim() || fallback.noteTitle;
  const weakPoints =
    payload.weak_points
      ?.map((item) => ({
        concept: item.topic?.trim() || item.concept?.trim() || '',
        description: weakPointDescription(item),
        confidence: normalizeConfidence(item.confidence),
      }))
      .filter((item) => item.concept && item.description) ?? [];
  const primaryWeakPoint = weakPoints[0] ?? fallback.weakPoints[0];
  const reviewQuiz =
    payload.review?.quiz
      ?.map((item) => ({
        question: item.question?.trim() ?? '',
        answer: item.answer?.trim() ?? '',
      }))
      .filter((item) => item.question && item.answer) ?? [];
  const keywords = keywordsFromResponse(payload);

  return {
    subject: payload.subject?.trim() || noteTitle,
    transcriptPreview: payload.clean_text?.trim() || payload.clean_transcript?.trim() || payload.transcriptPreview?.trim() || fallback.transcriptPreview,
    noteTitle,
    noteContent: noteContentFromResponse(payload) || fallback.noteContent,
    noteKeywords: keywords.length ? keywords : fallback.noteKeywords,
    weakPointConcept: primaryWeakPoint.concept,
    weakPointDescription: primaryWeakPoint.description,
    weakPoints: weakPoints.length ? weakPoints : fallback.weakPoints,
    tutorSummary: payload.review?.summary?.trim() || fallback.tutorSummary,
    conceptCount: payload.conceptCount ?? keywords.length ?? fallback.conceptCount,
    reviewQuiz: reviewQuiz.length ? reviewQuiz : fallback.reviewQuiz,
    processMode: 'remote',
  };
};

export const processTranscriptText = async (transcript: string): Promise<AudioProcessResult> => {
  const fallback = buildFallbackResult(transcript);

  try {
    const response = await fetch(STUDY_PROCESS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transcript,
        user: 'smart-note-stick-local',
      }),
    });

    const payload = (await response.json()) as StudyProcessResponse;
    if (!response.ok || payload.success === false) {
      throw new Error(payload.error || `Study process request failed: ${response.status}`);
    }

    return normalizeStudyResult(payload, transcript);
  } catch {
    return fallback;
  }
};
