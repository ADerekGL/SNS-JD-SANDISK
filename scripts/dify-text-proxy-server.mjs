import http from 'node:http';

const port = Number(process.env.PORT || 8001);
const host = process.env.HOST || '127.0.0.1';
const difyBaseUrl = (process.env.DIFY_BASE_URL || 'http://127.0.0.1').replace(/\/+$/, '');
const difyApiKey = process.env.DIFY_API_KEY;
const difyInputName = process.env.DIFY_WORKFLOW_INPUT || 'transcript';
const defaultCourseId = process.env.DIFY_DEFAULT_COURSE_ID || '1';
const defaultSessionId = process.env.DIFY_DEFAULT_SESSION_ID || '1';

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

  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;

  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
};

const normalizeOutputs = (outputs = {}) => {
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

const runDifyWorkflow = async ({ transcript, user, courseId, extraInputs = {} }) => {
  if (!difyApiKey) {
    throw new Error('DIFY_API_KEY is not configured');
  }

  const inputs = {
    ...extraInputs,
    [difyInputName]: transcript,
    course_id: courseId || defaultCourseId,
    session_id: extraInputs.session_id || extraInputs.sessionId || defaultSessionId,
  };

  const response = await fetch(`${difyBaseUrl}/v1/workflows/run`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${difyApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs,
      response_mode: 'blocking',
      user: user || 'smart-note-stick-local',
    }),
  });

  const text = await response.text();
  const payload = parseMaybeJson(text);

  if (!response.ok) {
    throw new Error(
      `Dify workflow request failed: ${response.status} ${typeof payload === 'string' ? payload : JSON.stringify(payload)}`,
    );
  }

  return payload;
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
      service: 'dify-text-proxy-server',
      difyBaseUrl,
      difyInputName,
      hasDifyApiKey: Boolean(difyApiKey),
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/study/process-text') {
    try {
      const body = await readJson(req);
      const transcript = String(body.transcript || '').trim();

      if (!transcript) {
        sendJson(res, 400, { success: false, error: 'transcript is required' });
        return;
      }

      const difyPayload = await runDifyWorkflow({
        transcript,
        user: body.user || body.userId,
        courseId: body.course_id || body.courseId,
        extraInputs: body.inputs,
      });

      sendJson(res, 200, normalizeOutputs(difyPayload?.data?.outputs));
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
  console.log(`dify-text-proxy-server listening on http://${host}:${port}`);
  console.log(`health: http://${host}:${port}/health`);
  console.log(`process text: http://${host}:${port}/api/study/process-text`);
});
