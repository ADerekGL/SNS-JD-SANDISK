import http from 'node:http';
import { randomUUID } from 'node:crypto';

const port = Number(process.env.PORT || 8002);
const host = process.env.HOST || '127.0.0.1';

const difyBaseUrl = (process.env.DIFY_BASE_URL || 'http://127.0.0.1').replace(/\/+$/, '');
const difyApiKey = process.env.DIFY_API_KEY;
const difyInputName = process.env.DIFY_WORKFLOW_INPUT || 'transcript';
const defaultCourseId = process.env.DIFY_DEFAULT_COURSE_ID || '1';
const defaultSessionId = process.env.DIFY_DEFAULT_SESSION_ID || '1';

const volcMode = process.env.VOLCENGINE_ASR_MODE || 'standard';
const volcFlashEndpoint =
  process.env.VOLCENGINE_ASR_FLASH_ENDPOINT ||
  'https://openspeech.bytedance.com/api/v3/auc/bigmodel/recognize/flash';
const volcSubmitEndpoint =
  process.env.VOLCENGINE_ASR_SUBMIT_ENDPOINT ||
  'https://openspeech.bytedance.com/api/v3/auc/bigmodel/submit';
const volcQueryEndpoint =
  process.env.VOLCENGINE_ASR_QUERY_ENDPOINT ||
  'https://openspeech.bytedance.com/api/v3/auc/bigmodel/query';
const volcAppId = process.env.VOLCENGINE_ASR_APP_ID;
const volcAccessKey = process.env.VOLCENGINE_ASR_ACCESS_KEY;
const volcApiKey = process.env.VOLCENGINE_ASR_API_KEY;
const volcResourceId =
  process.env.VOLCENGINE_ASR_RESOURCE_ID ||
  (volcMode === 'flash' ? 'volc.bigasr.auc_turbo' : 'volc.bigasr.auc');
const volcQueryIntervalMs = Number(process.env.VOLCENGINE_ASR_QUERY_INTERVAL_MS || 2000);
const volcQueryTimeoutMs = Number(process.env.VOLCENGINE_ASR_QUERY_TIMEOUT_MS || 180000);

const MAX_AUDIO_BYTES = 100 * 1024 * 1024;

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES + 1024 * 1024) {
        reject(new Error('Request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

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
    if (filename !== undefined) {
      files[name] = { filename, mimeType, buffer: content };
    } else {
      fields[name] = content.toString('utf8');
    }
  }

  return { fields, files };
};

const buildDifyHeaders = () => {
  if (!difyApiKey) throw new Error('DIFY_API_KEY is not configured');
  return {
    Authorization: `Bearer ${difyApiKey}`,
    'Content-Type': 'application/json',
  };
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

  if (!volcAccessKey) {
    throw new Error('VOLCENGINE_ASR_ACCESS_KEY or VOLCENGINE_ASR_API_KEY is required');
  }

  headers['X-Api-App-Key'] = volcAppId;
  headers['X-Api-Access-Key'] = volcAccessKey;
  return headers;
};

const buildVolcBody = (file) =>
  JSON.stringify({
    user: {
      uid: volcApiKey || volcAppId,
    },
    audio: {
      data: file.buffer.toString('base64'),
    },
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
  const statusCode = response.headers.get('X-Api-Status-Code');
  const message = response.headers.get('X-Api-Message');
  const logId = response.headers.get('X-Tt-Logid');

  return { payload, statusCode, message, logId, httpStatus: response.status, stage };
};

const assertVolcSuccess = (result) => {
  if (result.httpStatus >= 400 || (result.statusCode && !['20000000', '20000001', '20000002'].includes(result.statusCode))) {
    throw new Error(
      `Volcengine ASR ${result.stage} failed: http=${result.httpStatus}, code=${result.statusCode ?? 'unknown'}, message=${result.message ?? ''}, logid=${result.logId ?? ''}, body=${typeof result.payload === 'string' ? result.payload : JSON.stringify(result.payload)}`,
    );
  }
};

const extractTranscript = (payload) => {
  const result = payload?.result;
  if (!result) return '';
  if (typeof result?.text === 'string') return result.text.trim();
  if (Array.isArray(result)) {
    return result
      .map((item) => item?.text)
      .filter(Boolean)
      .join('\n')
      .trim();
  }
  return '';
};

const transcribeWithVolcFlash = async (file) => {
  const response = await fetch(volcFlashEndpoint, {
    method: 'POST',
    headers: buildVolcHeaders(),
    body: buildVolcBody(file),
  });

  const result = await parseVolcResponse(response, 'flash');
  if (!response.ok || result.statusCode !== '20000000') assertVolcSuccess(result);

  const transcript = extractTranscript(result.payload);
  if (!transcript) {
    throw new Error(`Volcengine ASR returned empty transcript: ${typeof result.payload === 'string' ? result.payload : JSON.stringify(result.payload)}`);
  }

  return {
    transcript,
    raw: result.payload,
    logId: result.logId,
  };
};

const transcribeWithVolcStandard = async (file) => {
  const taskId = randomUUID();
  const submitResponse = await fetch(volcSubmitEndpoint, {
    method: 'POST',
    headers: buildVolcHeaders(taskId),
    body: buildVolcBody(file),
  });
  const submitResult = await parseVolcResponse(submitResponse, 'submit');
  if (!submitResponse.ok || submitResult.statusCode !== '20000000') assertVolcSuccess(submitResult);

  const startedAt = Date.now();
  let lastQueryResult = null;

  while (Date.now() - startedAt < volcQueryTimeoutMs) {
    await sleep(volcQueryIntervalMs);

    const queryResponse = await fetch(volcQueryEndpoint, {
      method: 'POST',
      headers: buildVolcHeaders(taskId),
      body: '{}',
    });
    const queryResult = await parseVolcResponse(queryResponse, 'query');
    lastQueryResult = queryResult;

    if (queryResult.statusCode === '20000000') {
      const transcript = extractTranscript(queryResult.payload);
      if (!transcript) {
        throw new Error(`Volcengine ASR returned empty transcript: ${typeof queryResult.payload === 'string' ? queryResult.payload : JSON.stringify(queryResult.payload)}`);
      }
      return {
        transcript,
        raw: queryResult.payload,
        logId: queryResult.logId || submitResult.logId,
        taskId,
      };
    }

    if (queryResult.statusCode === '20000001' || queryResult.statusCode === '20000002') {
      continue;
    }

    assertVolcSuccess(queryResult);
  }

  throw new Error(
    `Volcengine ASR query timed out: taskId=${taskId}, last=${lastQueryResult ? JSON.stringify({ code: lastQueryResult.statusCode, message: lastQueryResult.message, body: lastQueryResult.payload }) : 'none'}`,
  );
};

const transcribeWithVolc = async (file) => {
  if (!file?.buffer?.length) throw new Error('audio file is required');
  if (file.buffer.length > MAX_AUDIO_BYTES) throw new Error('audio file is larger than 100MB');

  if (volcMode === 'flash') {
    return transcribeWithVolcFlash(file);
  }

  return transcribeWithVolcStandard(file);
};

const normalizeDifyOutputs = (outputs = {}) => {
  const parsedOutputs = Object.fromEntries(
    Object.entries(outputs).map(([key, value]) => [key, parseMaybeJson(value)]),
  );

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
    raw_outputs: parsedOutputs,
  };
};

const runDifyWorkflow = async ({ transcript, courseId, sessionId, user }) => {
  const response = await fetch(`${difyBaseUrl}/v1/workflows/run`, {
    method: 'POST',
    headers: buildDifyHeaders(),
    body: JSON.stringify({
      inputs: {
        [difyInputName]: transcript,
        course_id: courseId || defaultCourseId,
        session_id: sessionId || defaultSessionId,
      },
      response_mode: 'blocking',
      user: user || 'smart-note-stick-local',
    }),
  });

  const text = await response.text();
  const payload = parseMaybeJson(text);

  if (!response.ok) {
    throw new Error(`Dify workflow failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`);
  }

  return normalizeDifyOutputs(payload?.data?.outputs);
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
      service: 'audio-dify-proxy-server',
      difyBaseUrl,
      difyInputName,
      hasDifyApiKey: Boolean(difyApiKey),
      volcMode,
      volcEndpoint: volcMode === 'flash' ? volcFlashEndpoint : volcSubmitEndpoint,
      volcQueryEndpoint: volcMode === 'flash' ? null : volcQueryEndpoint,
      volcAppId,
      volcResourceId,
      volcAuthMode: volcApiKey ? 'x-api-key' : 'app-id-access-key',
      hasVolcCredential: Boolean(volcApiKey || volcAccessKey),
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/audio/process') {
    try {
      const contentType = req.headers['content-type'] || '';
      if (!contentType.includes('multipart/form-data')) {
        sendJson(res, 415, { success: false, error: 'multipart/form-data is required' });
        return;
      }

      const body = await readBody(req);
      const { fields, files } = parseMultipart(body, contentType);
      const file = files.file;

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
        asr: {
          provider: 'volcengine',
          logId: asrResult.logId,
          filename: file.filename,
          mimeType: file.mimeType,
          sizeBytes: file.buffer.length,
        },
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
  console.log(`audio-dify-proxy-server listening on http://${host}:${port}`);
  console.log(`health: http://${host}:${port}/health`);
  console.log(`audio process: http://${host}:${port}/api/audio/process`);
});
