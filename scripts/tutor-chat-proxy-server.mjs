import http from 'node:http';

const port = Number(process.env.PORT || 8003);
const host = process.env.HOST || '127.0.0.1';
const provider = (process.env.TUTOR_PROVIDER || 'openai-compatible').toLowerCase();
const modelBaseUrl = (process.env.TUTOR_MODEL_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
const modelApiKey = process.env.TUTOR_MODEL_API_KEY || process.env.ARK_API_KEY || process.env.OPENAI_API_KEY;
const modelName = process.env.TUTOR_MODEL_NAME || process.env.ARK_MODEL || 'deepseek-v4-flash';
const difyBaseUrl = (process.env.DIFY_BASE_URL || 'http://127.0.0.1').replace(/\/+$/, '');
const difyTutorApiKey = process.env.DIFY_TUTOR_API_KEY;

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
};

const readJson = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });

const parseMaybeJson = (value) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const compact = (value, limit = 1600) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return '';
  return text.length > limit ? `${text.slice(0, limit)}...` : text;
};

const buildContextPrompt = (context = {}) => {
  const session = context.session || {};
  const note = context.note || {};
  const weakPoint = context.weakPoint || {};
  const recording = context.recording || {};
  const recentMessages = Array.isArray(context.messages) ? context.messages.slice(-8) : [];

  return [
    `Session: ${session.subject || 'unknown'} / ${session.date || ''} / ${session.duration || ''}`,
    `Current note title: ${note.title || ''}`,
    `Current note content:\n${compact(note.content, 2200)}`,
    `Focused weak point: ${weakPoint.concept || ''}`,
    `Weak point detail:\n${compact(weakPoint.description, 1200)}`,
    `ASR transcript preview:\n${compact(recording.transcriptPreview, 1800)}`,
    `Recent tutor messages:\n${recentMessages
      .filter((item) => item?.type === 'text' && item?.content)
      .map((item) => `${item.role === 'user' ? 'Student' : 'Tutor'}: ${compact(item.content, 500)}`)
      .join('\n')}`,
  ].join('\n\n');
};

const buildFallbackAnswer = (question, context = {}) => {
  const note = context.note || {};
  const weakPoint = context.weakPoint || {};
  const topic = weakPoint.concept || note.title || context.session?.subject || 'current lesson';
  const basis = weakPoint.description || note.content || context.recording?.transcriptPreview || '';

  return [
    `I will answer around: ${topic}.`,
    basis ? `Most relevant context: ${compact(basis, 240)}` : '',
    `Student question: ${question}. I will identify the core concept first, then answer step by step based on the supplied lesson context.`,
  ]
    .filter(Boolean)
    .join('\n\n');
};

const callOpenAICompatible = async ({ question, context }) => {
  if (!modelApiKey) {
    return {
      answer: buildFallbackAnswer(question, context),
      source: 'local-context-fallback',
    };
  }

  const response = await fetch(`${modelBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${modelApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelName,
      temperature: 0.25,
      messages: [
        {
          role: 'system',
          content:
            'You are the AI tutor for SmartNoteStick. Answer in Chinese. Use only the supplied session context, lesson notes, weak points, ASR transcript preview, and recent dialogue. Be precise, step-by-step, and state uncertainty if context is insufficient.',
        },
        {
          role: 'user',
          content: `Lesson context:\n\n${buildContextPrompt(context)}\n\nStudent question:\n${question}`,
        },
      ],
    }),
  });

  const text = await response.text();
  const payload = parseMaybeJson(text);

  if (!response.ok) {
    throw new Error(`Tutor model request failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`);
  }

  const answer = payload?.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error('Tutor model returned empty answer');
  return { answer, source: 'openai-compatible' };
};

const callDifyChat = async ({ question, context, user }) => {
  if (!difyTutorApiKey) {
    return {
      answer: buildFallbackAnswer(question, context),
      source: 'local-context-fallback',
    };
  }

  const response = await fetch(`${difyBaseUrl}/v1/chat-messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${difyTutorApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: {
        session_context: buildContextPrompt(context),
        session_id: context?.session?.id || '',
        note_title: context?.note?.title || '',
        weak_point: context?.weakPoint?.concept || '',
      },
      query: question,
      response_mode: 'blocking',
      user: user || 'smart-note-stick-local',
    }),
  });

  const text = await response.text();
  const payload = parseMaybeJson(text);

  if (!response.ok) {
    throw new Error(`Dify tutor request failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`);
  }

  const answer = payload?.answer?.trim();
  if (!answer) throw new Error('Dify tutor returned empty answer');
  return { answer, source: 'dify-chat' };
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'tutor-chat-proxy-server',
      provider,
      modelBaseUrl,
      modelName,
      hasModelApiKey: Boolean(modelApiKey),
      hasDifyTutorApiKey: Boolean(difyTutorApiKey),
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/tutor/chat') {
    try {
      const body = await readJson(req);
      const question = String(body.question || '').trim();
      if (!question) {
        sendJson(res, 400, { success: false, error: 'question is required' });
        return;
      }

      const result =
        provider === 'dify'
          ? await callDifyChat({ question, context: body.context, user: body.user || body.userId })
          : await callOpenAICompatible({ question, context: body.context });

      sendJson(res, 200, {
        success: true,
        answer: result.answer,
        source: result.source,
      });
    } catch (error) {
      sendJson(res, 502, {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  sendJson(res, 404, { success: false, error: 'Not found' });
});

server.listen(port, host, () => {
  console.log(`tutor-chat-proxy-server listening on http://${host}:${port}`);
  console.log(`health: http://${host}:${port}/health`);
  console.log(`chat: http://${host}:${port}/api/tutor/chat`);
});
