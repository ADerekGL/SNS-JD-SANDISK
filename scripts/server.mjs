import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * SmartNote Stick —— 统一后端服务（轻量化）
 *
 * 将原先 4 个独立脚本整合为单一 Node 入口，提供：
 *   1. SQLite 持久化：session / note / weakpoint / recording / tutor message
 *   2. 录音文件落盘到本地 storage/ 目录
 *   3. 音频处理：火山引擎 ASR（flash/standard）+ Dify Workflow
 *   4. 文本处理：Dify Workflow
 *   5. AI 导师：Dify Chat 或 OpenAI-compatible 模型（DeepSeek / 豆包）
 *   6. 几何出题：OpenAI-compatible 模型
 *
 * 零 npm 依赖（仅 Node 22+ 内置 node:sqlite / node:http）。
 * 启动：node scripts/server.mjs
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || '127.0.0.1';
const storageDir = resolve(rootDir, process.env.STORAGE_DIR || 'storage');
const dbPath = join(storageDir, 'smart-note-stick.db');

// ---- SQLite 初始化 ----
mkdirSync(storageDir, { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    subject TEXT NOT NULL,
    duration TEXT NOT NULL,
    concepts INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    time TEXT NOT NULL,
    content TEXT NOT NULL,
    keywords TEXT NOT NULL DEFAULT '[]',
    density REAL NOT NULL DEFAULT 0,
    weak INTEGER NOT NULL DEFAULT 0,
    linked_session_id TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS weakpoints (
    id TEXT PRIMARY KEY,
    concept TEXT NOT NULL,
    description TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 0.5,
    status TEXT NOT NULL DEFAULT 'detected',
    attempts INTEGER NOT NULL DEFAULT 0,
    linked_note_id TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS recordings (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    duration_label TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    size_label TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'completed',
    transcript_preview TEXT NOT NULL DEFAULT '',
    linked_session_id TEXT,
    linked_note_id TEXT,
    file_path TEXT
  );
  CREATE TABLE IF NOT EXISTS tutor_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT,
    role TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'text',
    payload TEXT,
    created_at TEXT NOT NULL
  );
`);

const nowIso = () => new Date().toISOString();

// ---- HTTP 工具 ----
const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
};

const readBody = (req, maxBytes = 100 * 1024 * 1024) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes + 1024 * 1024) {
        reject(new Error('Request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const readJson = async (req) => {
  const body = await readBody(req, 5 * 1024 * 1024);
  if (!body.length) return {};
  return JSON.parse(body.toString('utf8'));
};

const parseMaybeJson = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
};

const parseMultipart = (body, contentType) => {
  const boundary = contentType.match(/boundary=([^;]+)/i)?.[1]?.replace(/^"|"$/g, '');
  if (!boundary) throw new Error('multipart boundary is missing');
  const delimiter = Buffer.from(`--${boundary}`);
  const fields = {};
  const files = {};
  let cursor = body.indexOf(delimiter);
  while (cursor !== -1) {
    const next = body.indexOf(delimiter, cursor + delimiter.length);
    if (next === -1) break;
    let part = body.subarray(cursor + delimiter.length, next);
    cursor = next;
    if (part.length >= 2 && part[0] === 45 && part[1] === 45) continue;
    if (part.subarray(0, 2).toString() === '\r\n') part = part.subarray(2);
    if (part.subarray(-2).toString() === '\r\n') part = part.subarray(0, -2);
    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) continue;
    const rawHeaders = part.subarray(0, headerEnd).toString('utf8');
    const content = part.subarray(headerEnd + 4);
    const disposition = rawHeaders.match(/content-disposition:\s*([^\r\n]+)/i)?.[1] || '';
    const name = disposition.match(/name="([^"]+)"/i)?.[1];
    const filename = disposition.match(/filename="([^"]*)"/i)?.[1];
    const mimeType = rawHeaders.match(/content-type:\s*([^\r\n]+)/i)?.[1]?.trim() || 'application/octet-stream';
    if (!name) continue;
    if (filename !== undefined) files[name] = { filename, mimeType, buffer: content };
    else fields[name] = content.toString('utf8');
  }
  return { fields, files };
};

// ---- 第三方服务配置 ----
const difyBaseUrl = (process.env.DIFY_BASE_URL || 'http://127.0.0.1').replace(/\/+$/, '');
const difyApiKey = process.env.DIFY_API_KEY;
const difyInputName = process.env.DIFY_WORKFLOW_INPUT || 'transcript';
const difyTutorApiKey = process.env.DIFY_TUTOR_API_KEY;

const modelProvider = (process.env.TUTOR_PROVIDER || 'openai-compatible').toLowerCase();
const modelBaseUrl = (process.env.TUTOR_MODEL_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
const modelApiKey = process.env.TUTOR_MODEL_API_KEY || process.env.ARK_API_KEY || process.env.OPENAI_API_KEY;
const modelName = process.env.TUTOR_MODEL_NAME || process.env.ARK_MODEL || 'deepseek-v4-flash';

const volcMode = process.env.VOLCENGINE_ASR_MODE || 'standard';
const volcFlashEndpoint = process.env.VOLCENGINE_ASR_FLASH_ENDPOINT || 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/recognize/flash';
const volcSubmitEndpoint = process.env.VOLCENGINE_ASR_SUBMIT_ENDPOINT || 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/submit';
const volcQueryEndpoint = process.env.VOLCENGINE_ASR_QUERY_ENDPOINT || 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/query';
const volcAppId = process.env.VOLCENGINE_ASR_APP_ID;
const volcAccessKey = process.env.VOLCENGINE_ASR_ACCESS_KEY;
const volcApiKey = process.env.VOLCENGINE_ASR_API_KEY;
const volcResourceId = process.env.VOLCENGINE_ASR_RESOURCE_ID || (volcMode === 'flash' ? 'volc.bigasr.auc_turbo' : 'volc.bigasr.auc');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- 火山引擎 ASR ----
const buildVolcHeaders = (requestId = randomUUID()) => {
  const headers = {
    'Content-Type': 'application/json',
    'X-Api-Resource-Id': volcResourceId,
    'X-Api-Request-Id': requestId,
    'X-Api-Sequence': '-1',
  };
  if (volcApiKey) {
    headers['X-Api-Key'] = volcApiKey;
    return headers;
  }
  if (!volcAccessKey) throw new Error('VOLCENGINE_ASR_ACCESS_KEY or VOLCENGINE_ASR_API_KEY is required');
  headers['X-Api-App-Key'] = volcAppId;
  headers['X-Api-Access-Key'] = volcAccessKey;
  return headers;
};

const buildVolcBody = (file) =>
  JSON.stringify({
    user: { uid: volcApiKey || volcAppId },
    audio: { data: file.buffer.toString('base64') },
    request: {
      model_name: 'bigmodel',
      enable_itn: true,
      enable_punc: true,
      enable_ddc: true,
      show_utterances: true,
    },
  });

const parseVolcResponse = async (response, stage) => {
  const text = await response.text();
  const payload = parseMaybeJson(text);
  return {
    payload,
    statusCode: response.headers.get('X-Api-Status-Code'),
    message: response.headers.get('X-Api-Message'),
    logId: response.headers.get('X-Tt-Logid'),
    httpStatus: response.status,
    stage,
  };
};

const extractTranscript = (payload) => {
  const result = payload?.result;
  if (!result) return '';
  if (typeof result?.text === 'string') return result.text.trim();
  if (Array.isArray(result)) return result.map((item) => item?.text).filter(Boolean).join('\n').trim();
  return '';
};

const assertVolcSuccess = (result) => {
  if (result.httpStatus >= 400 || (result.statusCode && !['20000000', '20000001', '20000002'].includes(result.statusCode))) {
    throw new Error(`Volcengine ASR ${result.stage} failed: http=${result.httpStatus}, code=${result.statusCode ?? 'unknown'}, message=${result.message ?? ''}`);
  }
};

const transcribeWithVolc = async (file) => {
  if (!file?.buffer?.length) throw new Error('audio file is required');

  if (volcMode === 'flash') {
    const response = await fetch(volcFlashEndpoint, { method: 'POST', headers: buildVolcHeaders(), body: buildVolcBody(file) });
    const result = await parseVolcResponse(response, 'flash');
    if (!response.ok || result.statusCode !== '20000000') assertVolcSuccess(result);
    const transcript = extractTranscript(result.payload);
    if (!transcript) throw new Error('Volcengine ASR returned empty transcript');
    return { transcript, logId: result.logId };
  }

  const taskId = randomUUID();
  const submitResponse = await fetch(volcSubmitEndpoint, { method: 'POST', headers: buildVolcHeaders(taskId), body: buildVolcBody(file) });
  const submitResult = await parseVolcResponse(submitResponse, 'submit');
  if (!submitResponse.ok || submitResult.statusCode !== '20000000') assertVolcSuccess(submitResult);

  const startedAt = Date.now();
  const queryTimeoutMs = Number(process.env.VOLCENGINE_ASR_QUERY_TIMEOUT_MS || 180000);
  const queryIntervalMs = Number(process.env.VOLCENGINE_ASR_QUERY_INTERVAL_MS || 2000);
  while (Date.now() - startedAt < queryTimeoutMs) {
    await sleep(queryIntervalMs);
    const queryResponse = await fetch(volcQueryEndpoint, { method: 'POST', headers: buildVolcHeaders(taskId), body: '{}' });
    const queryResult = await parseVolcResponse(queryResponse, 'query');
    if (queryResult.statusCode === '20000000') {
      const transcript = extractTranscript(queryResult.payload);
      if (!transcript) throw new Error('Volcengine ASR returned empty transcript');
      return { transcript, logId: queryResult.logId || submitResult.logId, taskId };
    }
    if (queryResult.statusCode === '20000001' || queryResult.statusCode === '20000002') continue;
    assertVolcSuccess(queryResult);
  }
  throw new Error(`Volcengine ASR query timed out: taskId=${taskId}`);
};

// ---- Dify ----
const normalizeDifyOutputs = (outputs = {}) => {
  const parsedOutputs = Object.fromEntries(Object.entries(outputs).map(([key, value]) => [key, parseMaybeJson(value)]));
  const combined =
    typeof parsedOutputs.result === 'object' && parsedOutputs.result !== null
      ? parsedOutputs.result
      : typeof parsedOutputs.output === 'object' && parsedOutputs.output !== null
        ? parsedOutputs.output
        : parsedOutputs;
  return {
    success: true,
    clean_text: combined.clean_text ?? combined.clean_transcript ?? combined.transcriptPreview ?? '',
    subject: combined.subject ?? combined.note?.title ?? combined.notes?.title ?? '',
    transcriptPreview: combined.transcriptPreview ?? combined.clean_text ?? combined.clean_transcript ?? '',
    note: combined.note ?? combined.notes ?? null,
    notes: combined.notes,
    weak_points: combined.weak_points ?? combined.weakPoints ?? [],
    review: combined.review ?? null,
    conceptCount: combined.conceptCount ?? combined.concept_count,
  };
};

const runDifyWorkflow = async ({ transcript, courseId, sessionId, user }) => {
  if (!difyApiKey) throw new Error('DIFY_API_KEY is not configured');
  const response = await fetch(`${difyBaseUrl}/v1/workflows/run`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${difyApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      inputs: {
        [difyInputName]: transcript,
        course_id: courseId || '1',
        session_id: sessionId || '1',
      },
      response_mode: 'blocking',
      user: user || 'smart-note-stick-local',
    }),
  });
  const text = await response.text();
  const payload = parseMaybeJson(text);
  if (!response.ok) throw new Error(`Dify workflow failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`);
  return normalizeDifyOutputs(payload?.data?.outputs);
};

// ---- AI 模型（OpenAI-compatible / Dify Chat）----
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
    `Recent tutor messages:\n${recentMessages.filter((item) => item?.type === 'text' && item?.content).map((item) => `${item.role === 'user' ? 'Student' : 'Tutor'}: ${compact(item.content, 500)}`).join('\n')}`,
  ].join('\n\n');
};

const callOpenAICompatible = async (messages, systemPrompt) => {
  if (!modelApiKey) throw new Error('No model API key configured');
  const response = await fetch(`${modelBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${modelApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modelName, temperature: 0.25, messages: [{ role: 'system', content: systemPrompt }, ...messages] }),
  });
  const text = await response.text();
  const payload = parseMaybeJson(text);
  if (!response.ok) throw new Error(`Model request failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`);
  const content = payload?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Model returned empty answer');
  return content;
};

const tutorChat = async ({ question, context, user }) => {
  if (modelProvider === 'dify') {
    if (!difyTutorApiKey) return { answer: `（本地回退）关于「${question}」，请先查看对应笔记与薄弱点，再逐步拆解。`, source: 'local-context-fallback' };
    const response = await fetch(`${difyBaseUrl}/v1/chat-messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${difyTutorApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inputs: { session_context: buildContextPrompt(context), session_id: context?.session?.id || '', note_title: context?.note?.title || '', weak_point: context?.weakPoint?.concept || '' },
        query: question,
        response_mode: 'blocking',
        user: user || 'smart-note-stick-local',
      }),
    });
    const text = await response.text();
    const payload = parseMaybeJson(text);
    if (!response.ok || !payload?.answer?.trim()) throw new Error('Dify tutor returned empty answer');
    return { answer: payload.answer.trim(), source: 'dify-chat' };
  }

  const answer = await callOpenAICompatible(
    [{ role: 'user', content: `Lesson context:\n\n${buildContextPrompt(context)}\n\nStudent question:\n${question}` }],
    'You are the AI tutor for SmartNoteStick. Answer in Chinese. Use only the supplied session context, lesson notes, weak points, ASR transcript preview, and recent dialogue. Be precise, step-by-step, and state uncertainty if context is insufficient.',
  );
  return { answer, source: 'openai-compatible' };
};

const generateQuiz = async ({ topic }) => {
  const content = await callOpenAICompatible(
    [{ role: 'user', content: `Topic: ${topic}` }],
    'You are a math teacher generating geometry quiz questions for Chinese middle/high school students. Output STRICT JSON only, no markdown fences, with this shape: {"question":"...","options":["A","B","C","D"],"correct":0,"explanation":"..."}. correct is the 0-based index of the right option. 4 options. Questions must be about the given topic.',
  );
  let parsed = parseMaybeJson(content);
  if (typeof parsed === 'string') {
    const match = parsed.match(/\{[\s\S]*\}/);
    if (match) parsed = JSON.parse(match[0]);
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.question || !Array.isArray(parsed.options)) {
    throw new Error('Quiz model returned malformed JSON');
  }
  return {
    success: true,
    question: String(parsed.question),
    options: parsed.options.map((item) => String(item)),
    correct: Number(parsed.correct) || 0,
    explanation: parsed.explanation ? String(parsed.explanation) : '',
  };
};

// ---- 持久化辅助（SQLite 读写）----
const rowToSession = (row) => ({ id: row.id, date: row.date, subject: row.subject, duration: row.duration, concepts: row.concepts, status: row.status });
const rowToNote = (row) => ({ id: row.id, title: row.title, time: row.time, content: row.content, keywords: JSON.parse(row.keywords || '[]'), density: row.density, weak: Boolean(row.weak), linkedSessionId: row.linked_session_id });
const rowToWeakPoint = (row) => ({ id: row.id, concept: row.concept, description: row.description, timestamp: row.timestamp, confidence: row.confidence, status: row.status, attempts: row.attempts, linkedNoteId: row.linked_note_id });
const rowToRecording = (row) => ({ id: row.id, createdAt: row.created_at, durationSeconds: row.duration_seconds, durationLabel: row.duration_label, mimeType: row.mime_type, sizeBytes: row.size_bytes, sizeLabel: row.size_label, status: row.status, transcriptPreview: row.transcript_preview, linkedSessionId: row.linked_session_id, linkedNoteId: row.linked_note_id });

const getAll = (sql) => db.prepare(sql).all();

// ---- 路由处理 ----
const routes = {
  '/api/sessions': {
    GET: () => {
      const sessions = getAll('SELECT * FROM sessions ORDER BY created_at DESC');
      return { success: true, sessions: sessions.map(rowToSession) };
    },
  },
  '/api/notes': {
    GET: () => {
      const notes = getAll('SELECT * FROM notes ORDER BY created_at DESC');
      return { success: true, notes: notes.map(rowToNote) };
    },
  },
  '/api/weakpoints': {
    GET: () => {
      const weakPoints = getAll('SELECT * FROM weakpoints ORDER BY created_at DESC');
      return { success: true, weakPoints: weakPoints.map(rowToWeakPoint) };
    },
  },
  '/api/recordings': {
    GET: () => {
      const recordings = getAll('SELECT * FROM recordings ORDER BY created_at DESC');
      return { success: true, recordings: recordings.map(rowToRecording) };
    },
  },
};

// ---- HTTP server ----
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${host}:${port}`);
  const path = url.pathname;

  // 请求日志（便于排查 404）
  console.log(`[${new Date().toISOString()}] ${req.method} ${path}`);

  // 根路径：友好欢迎页（避免裸访问后端端口时看到 404）
  if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8" /><title>SmartNote Stick · 后端服务</title>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:80px auto;padding:0 24px;color:#0A2540;background:#F0F4F8;line-height:1.7}
  h1{font-size:28px;margin-bottom:8px} .ok{color:#00C9A7;font-weight:700}
  .card{background:#fff;border-radius:16px;padding:24px;margin-top:20px;box-shadow:0 1px 4px rgba(10,37,64,.08)}
  code{background:#0A2540;color:#fff;padding:2px 8px;border-radius:6px;font-size:13px}
  a{color:#0A6CF5;text-decoration:none} ul{padding-left:20px} li{margin:6px 0}
</style></head>
<body>
  <h1>SmartNote Stick 后端服务 <span class="ok">运行中</span></h1>
  <p>这是 SmartNote Stick 的统一后端（API 服务），请在浏览器打开前端页面：<br/><a href="http://localhost:5173">http://localhost:5173</a></p>
  <div class="card">
    <strong>可用接口</strong>
    <ul>
      <li>健康检查：<code>GET /health</code></li>
      <li>查询会话：<code>GET /api/sessions</code></li>
      <li>查询笔记：<code>GET /api/notes</code></li>
      <li>查询薄弱点：<code>GET /api/weakpoints</code></li>
      <li>查询录音：<code>GET /api/recordings</code></li>
      <li>音频处理：<code>POST /api/audio/process</code></li>
      <li>文本结构化：<code>POST /api/study/process-text</code></li>
      <li>AI 导师：<code>POST /api/tutor/chat</code></li>
      <li>几何出题：<code>POST /api/tutor/quiz</code></li>
    </ul>
  </div>
</body></html>`);
    return;
  }

  // 健康检查
  if (req.method === 'GET' && path === '/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'smart-note-stick-server',
      hasDifyApiKey: Boolean(difyApiKey),
      hasDifyTutorApiKey: Boolean(difyTutorApiKey),
      modelProvider,
      modelName,
      hasModelApiKey: Boolean(modelApiKey),
      volcMode,
      hasVolcCredential: Boolean(volcApiKey || volcAccessKey),
    });
    return;
  }

  // 数据查询路由
  if (req.method === 'GET' && routes[path]) {
    try {
      sendJson(res, 200, routes[path].GET());
    } catch (error) {
      sendJson(res, 500, { success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  // 音频处理（录音上传 → ASR → Dify）
  if (req.method === 'POST' && path === '/api/audio/process') {
    try {
      const contentType = req.headers['content-type'] || '';
      if (!contentType.includes('multipart/form-data')) {
        sendJson(res, 415, { success: false, error: 'multipart/form-data is required' });
        return;
      }
      const body = await readBody(req);
      const { fields, files } = parseMultipart(body, contentType);
      const file = files.file;
      if (!file) {
        sendJson(res, 400, { success: false, error: 'file is required' });
        return;
      }

      // 录音落盘
      const recordingId = `recording-${Date.now()}`;
      const ext = (file.mimeType || '').includes('webm') ? 'webm' : (file.mimeType || '').includes('mp3') ? 'mp3' : 'bin';
      const filePath = join(storageDir, `${recordingId}.${ext}`);
      writeFileSync(filePath, file.buffer);

      const asrResult = await transcribeWithVolc(file);
      const difyResult = await runDifyWorkflow({
        transcript: asrResult.transcript,
        courseId: fields.course_id || fields.courseId,
        sessionId: fields.session_id || fields.sessionId,
        user: fields.user || fields.userId,
      });

      sendJson(res, 200, {
        ...difyResult,
        transcript: asrResult.transcript,
        clean_text: difyResult.clean_text || asrResult.transcript,
        transcriptPreview: difyResult.transcriptPreview || asrResult.transcript,
        asr: { provider: 'volcengine', logId: asrResult.logId, filename: file.filename, mimeType: file.mimeType, sizeBytes: file.buffer.length },
      });
    } catch (error) {
      sendJson(res, 502, { success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  // 文本处理（transcript → Dify）
  if (req.method === 'POST' && path === '/api/study/process-text') {
    try {
      const body = await readJson(req);
      const transcript = String(body.transcript || '').trim();
      if (!transcript) {
        sendJson(res, 400, { success: false, error: 'transcript is required' });
        return;
      }
      const difyPayload = await runDifyWorkflow({ transcript, user: body.user || body.userId, courseId: body.course_id || body.courseId, sessionId: body.session_id || body.sessionId });
      sendJson(res, 200, normalizeDifyOutputs(difyPayload?.data?.outputs));
    } catch (error) {
      sendJson(res, 502, { success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  // AI 导师对话
  if (req.method === 'POST' && path === '/api/tutor/chat') {
    try {
      const body = await readJson(req);
      const question = String(body.question || '').trim();
      if (!question) {
        sendJson(res, 400, { success: false, error: 'question is required' });
        return;
      }
      const result = await tutorChat({ question, context: body.context, user: body.user || body.userId });
      sendJson(res, 200, { success: true, answer: result.answer, source: result.source });
    } catch (error) {
      sendJson(res, 502, { success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  // 几何出题
  if (req.method === 'POST' && path === '/api/tutor/quiz') {
    try {
      const body = await readJson(req);
      const topic = String(body.topic || body.keyword || '').trim();
      if (!topic) {
        sendJson(res, 400, { success: false, error: 'topic is required' });
        return;
      }
      const result = await generateQuiz({ topic });
      sendJson(res, result.success ? 200 : 502, result);
    } catch (error) {
      sendJson(res, 502, { success: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  sendJson(res, 404, { success: false, error: 'Not found' });
});

server.listen(port, host, () => {
  console.log(`smart-note-stick-server listening on http://${host}:${port}`);
  console.log(`health: http://${host}:${port}/health`);
  console.log(`sessions: http://${host}:${port}/api/sessions`);
  console.log(`storage: ${storageDir}`);
});
