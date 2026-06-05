import http from 'node:http';

const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || '127.0.0.1';

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
    });

    req.on('end', () => resolve(size));
    req.on('error', reject);
  });

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { ok: true, service: 'audio-process-mock-server' });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/audio/process') {
    const size = await readBody(req);

    sendJson(res, 200, {
      success: true,
      session_id: 2,
      course_id: 1,
      clean_text: `这是本地 mock 服务返回的课堂转写示例。当前已成功接收到音频上传，请求体大小约 ${(size / 1024).toFixed(1)} KB。后续只需要把这里替换成真实 ASR 结果，再将 transcript 送入 Dify 工作流即可。`,
      note: {
        title: '函数的单调性',
        summary: '本次 mock 输出用于验证前端能否正确接收 Dify 风格的结构化结果，并把课堂转写映射为笔记、薄弱点和复习内容。',
        key_points: [
          '前端录音文件已经可以通过 multipart/form-data 上传到后端。',
          '后端只需要返回稳定 JSON，前端即可自动回填笔记和归档。',
          'Dify 输出建议固定为 clean_text、note、weak_points、review 四大块。',
          'review.quiz 可直接转换成复习问答内容。',
        ],
        formulas: ['f(x1) < f(x2) 表示递增', 'f(x1) > f(x2) 表示递减'],
        examples: ['例：y=x² 在不同区间单调性不同', '例：y=1/x 不能把两个区间用并集合并描述单调性'],
        markdown:
          '# 函数的单调性\n\n## Mock 摘要\n- 当前接口已经切到 Dify 风格 JSON。\n- 前端会把该结构转换为笔记、薄弱点和复习问答。\n\n## 关键要点\n- 上传链路已打通\n- 输出结构已固定\n- 可继续接入真实 ASR 与 Dify\n',
      },
      weak_points: [
        {
          topic: '单调区间必须单独描述',
          reason: '学生容易把多个区间的单调性直接合并。',
          evidence: '课堂中常用 y=1/x 作为反例。',
          confidence: 0.82,
          suggestion: '通过具体取值反例说明为什么不能直接合并。',
        },
        {
          topic: '定义法作差判断符号',
          reason: '学生容易在 f(x1)-f(x2) 的符号判断上出错。',
          evidence: '定义法要求先设 x1<x2，再对差式变形。',
          confidence: 0.71,
          suggestion: '多做一次函数和二次函数的定义法练习。',
        },
      ],
      review: {
        summary: '复习时先记住单调性的区间条件，再练习用定义法证明递增或递减。',
        quiz: [
          {
            question: '函数单调性为什么必须指明区间？',
            answer: '因为同一个函数在不同区间上的增减趋势可能不同，不能脱离区间讨论。',
          },
          {
            question: '定义法判断单调性的核心步骤是什么？',
            answer: '任取 x1<x2，计算 f(x1)-f(x2)，再根据差的符号判断递增或递减。',
          },
          {
            question: '为什么 y=1/x 不能说在整个定义域上单调递减？',
            answer: '因为它只在两个分离区间内分别递减，整个定义域不是一个连续区间。',
          },
        ],
      },
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(port, host, () => {
  console.log(`audio-process-mock-server listening on http://${host}:${port}`);
  console.log(`health: http://${host}:${port}/health`);
  console.log(`process: http://${host}:${port}/api/audio/process`);
});
