export type Vec3 = { x: number; y: number; z: number };

/**
 * 几何体定义：顶点 + 面（每个面是顶点索引数组）+ 边（可选）。
 *
 * 渲染约定（见 GeometryLabRevised）：
 *  - 每个 face 是一个凸多边形（三角面或四边形面），按顶点环绕顺序排列；
 *  - 曲面体（圆柱/圆锥/球体）通过足够多的分段（segment）程序化生成三角形网格，
 *    从而呈现光滑的曲面而非棱角分明的多面体；
 *  - 底面（正圆）由中心点 + 圆周点构成的扇形三角面组成。
 */
export interface GeometryShape {
  id: string;
  label: string;
  /** 是否曲面体（用于 UI 提示与渲染差异） */
  kind: 'polyhedron' | 'surface';
  vertices: Vec3[];
  /** 每个面由顶点索引构成，用于按面绘制 + 深度排序 */
  faces: number[][];
  /** 显式边（顶点索引对）。若省略，则按 faces 的邻接边去重生成。 */
  edges?: number[][];
}

// ---------------------------------------------------------------------------
// 程序化曲面生成工具
// ---------------------------------------------------------------------------

/** 圆周采样：返回给定高度 y、半径 r 上的 n 个等分点（绕 Y 轴）。 */
function ringPoints(y: number, r: number, segments: number, phase = 0): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i < segments; i += 1) {
    const theta = (Math.PI * 2 * i) / segments + phase;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return points;
}

/** 由上下两圈等分点构建圆柱（含上/下底面正圆）。 */
function buildCylinder(radius: number, halfHeight: number, segments: number): GeometryShape {
  const top = halfHeight;
  const bottom = -halfHeight;
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const edges: number[][] = [];

  // 顶部圆心 + 底部圆心
  const topCenterIdx = vertices.length;
  vertices.push({ x: 0, y: top, z: 0 });
  const bottomCenterIdx = vertices.length;
  vertices.push({ x: 0, y: bottom, z: 0 });

  // 上圆周 + 下圆周（各 segments 个点）
  const topRingStart = vertices.length;
  vertices.push(...ringPoints(top, radius, segments));
  const bottomRingStart = vertices.length;
  vertices.push(...ringPoints(bottom, radius, segments));

  // 顶面（扇形三角）
  for (let i = 0; i < segments; i += 1) {
    const a = topRingStart + i;
    const b = topRingStart + ((i + 1) % segments);
    faces.push([topCenterIdx, a, b]);
  }
  // 底面（扇形三角，注意环绕方向使其外法线朝下）
  for (let i = 0; i < segments; i += 1) {
    const a = bottomRingStart + i;
    const b = bottomRingStart + ((i + 1) % segments);
    faces.push([bottomCenterIdx, b, a]);
  }
  // 侧面（四边形拆成两个三角）
  for (let i = 0; i < segments; i += 1) {
    const t0 = topRingStart + i;
    const t1 = topRingStart + ((i + 1) % segments);
    const b0 = bottomRingStart + i;
    const b1 = bottomRingStart + ((i + 1) % segments);
    faces.push([t0, b0, b1]);
    faces.push([t0, b1, t1]);
  }

  // 边：上下圆、侧棱
  for (let i = 0; i < segments; i += 1) {
    const t0 = topRingStart + i;
    const t1 = topRingStart + ((i + 1) % segments);
    const b0 = bottomRingStart + i;
    edges.push([t0, t1], [b0, bottomRingStart + ((i + 1) % segments)], [t0, b0]);
  }

  return { id: 'cylinder', label: '圆柱', kind: 'surface', vertices, faces, edges };
}

/** 由顶点 + 底面圆周构建圆锥（含正圆底面）。 */
function buildCone(radius: number, apexY: number, baseY: number, segments: number): GeometryShape {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const edges: number[][] = [];

  const apexIdx = vertices.length;
  vertices.push({ x: 0, y: apexY, z: 0 });
  const baseCenterIdx = vertices.length;
  vertices.push({ x: 0, y: baseY, z: 0 });
  const baseRingStart = vertices.length;
  vertices.push(...ringPoints(baseY, radius, segments));

  // 侧面三角
  for (let i = 0; i < segments; i += 1) {
    const a = baseRingStart + i;
    const b = baseRingStart + ((i + 1) % segments);
    faces.push([apexIdx, a, b]);
  }
  // 底面扇形
  for (let i = 0; i < segments; i += 1) {
    const a = baseRingStart + i;
    const b = baseRingStart + ((i + 1) % segments);
    faces.push([baseCenterIdx, b, a]);
  }

  for (let i = 0; i < segments; i += 1) {
    const a = baseRingStart + i;
    const b = baseRingStart + ((i + 1) % segments);
    edges.push([apexIdx, a], [a, b]);
  }

  return { id: 'cone', label: '圆锥', kind: 'surface', vertices, faces, edges };
}

/** 经纬球：rings 条纬线 × segments 条经线，生成三角形网格的实心球。 */
function buildSphere(radius: number, rings: number, segments: number): GeometryShape {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const edges: number[][] = [];

  // 北极点
  const northIdx = vertices.length;
  vertices.push({ x: 0, y: radius, z: 0 });
  // 中间纬线（rings-1 条，不含两极）
  const ringStartIdx: number[] = [];
  for (let r = 1; r < rings; r += 1) {
    const phi = (Math.PI * r) / rings;
    const y = Math.cos(phi) * radius;
    const rr = Math.sin(phi) * radius;
    ringStartIdx.push(vertices.length);
    vertices.push(...ringPoints(y, rr, segments));
  }
  // 南极点
  const southIdx = vertices.length;
  vertices.push({ x: 0, y: -radius, z: 0 });

  // 北极冠三角
  const firstRingStart = ringStartIdx[0];
  for (let i = 0; i < segments; i += 1) {
    const a = firstRingStart + i;
    const b = firstRingStart + ((i + 1) % segments);
    faces.push([northIdx, a, b]);
  }

  // 中间条带（相邻纬线间的四边形拆三角）
  for (let r = 0; r < ringStartIdx.length - 1; r += 1) {
    const topStart = ringStartIdx[r];
    const botStart = ringStartIdx[r + 1];
    for (let i = 0; i < segments; i += 1) {
      const t0 = topStart + i;
      const t1 = topStart + ((i + 1) % segments);
      const b0 = botStart + i;
      const b1 = botStart + ((i + 1) % segments);
      faces.push([t0, b0, b1]);
      faces.push([t0, b1, t1]);
    }
  }

  // 南极冠三角
  const lastRingStart = ringStartIdx[ringStartIdx.length - 1];
  for (let i = 0; i < segments; i += 1) {
    const a = lastRingStart + i;
    const b = lastRingStart + ((i + 1) % segments);
    faces.push([southIdx, b, a]);
  }

  // 边：经线 + 纬线（用于线框提示）
  for (let i = 0; i < segments; i += 1) {
    edges.push([northIdx, firstRingStart + i]);
    edges.push([southIdx, lastRingStart + i]);
    for (let r = 0; r < ringStartIdx.length - 1; r += 1) {
      edges.push([ringStartIdx[r] + i, ringStartIdx[r + 1] + i]);
    }
  }
  for (let r = 0; r < ringStartIdx.length; r += 1) {
    for (let i = 0; i < segments; i += 1) {
      edges.push([ringStartIdx[r] + i, ringStartIdx[r] + ((i + 1) % segments)]);
    }
  }

  return { id: 'sphere', label: '球体', kind: 'surface', vertices, faces, edges };
}

// ---------------------------------------------------------------------------
// 几何体清单
// ---------------------------------------------------------------------------

const SURFACE_SEGMENTS = 32;

export const geometryShapes: GeometryShape[] = [
  {
    id: 'tetrahedron',
    label: '四面体',
    kind: 'polyhedron',
    vertices: [
      { x: 0, y: 1.2, z: 0 },
      { x: 0, y: -0.35, z: 1.1 },
      { x: -1.05, y: -0.35, z: -0.65 },
      { x: 1.05, y: -0.35, z: -0.65 },
    ],
    faces: [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [2, 3],
      [3, 1],
    ],
  },
  {
    id: 'cube',
    label: '立方体',
    kind: 'polyhedron',
    vertices: [
      { x: -0.85, y: -0.85, z: -0.85 },
      { x: 0.85, y: -0.85, z: -0.85 },
      { x: 0.85, y: 0.85, z: -0.85 },
      { x: -0.85, y: 0.85, z: -0.85 },
      { x: -0.85, y: -0.85, z: 0.85 },
      { x: 0.85, y: -0.85, z: 0.85 },
      { x: 0.85, y: 0.85, z: 0.85 },
      { x: -0.85, y: 0.85, z: 0.85 },
    ],
    faces: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 3, 7, 4],
      [1, 2, 6, 5],
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ],
  },
  {
    id: 'prism',
    label: '棱锥',
    kind: 'polyhedron',
    vertices: [
      { x: 0, y: 1.25, z: 0 },
      { x: -1.05, y: -0.5, z: -0.6 },
      { x: 1.05, y: -0.5, z: -0.6 },
      { x: 1.0, y: -0.5, z: 0.75 },
      { x: -1.0, y: -0.5, z: 0.75 },
    ],
    faces: [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 4],
      [0, 4, 1],
      [1, 2, 3, 4],
    ],
    edges: [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
    ],
  },
  buildCylinder(0.95, 0.85, SURFACE_SEGMENTS),
  buildCone(0.95, 1.15, -0.75, SURFACE_SEGMENTS),
  buildSphere(1.05, 8, 16),
];

// ---------------------------------------------------------------------------
// 内置几何题库
// ---------------------------------------------------------------------------

export interface GeometryQuestion {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  keyword: string;
}

export const geometryQuestionBank: GeometryQuestion[] = [
  {
    id: 'geo-q-1',
    question: '四面体（三棱锥）共有多少个面？',
    options: ['3 个', '4 个', '5 个', '6 个'],
    correct: 1,
    explanation: '四面体由 4 个三角形面围成，是最简单的多面体。',
    keyword: '四面体',
  },
  {
    id: 'geo-q-2',
    question: '立方体共有多少条棱？',
    options: ['8 条', '10 条', '12 条', '16 条'],
    correct: 2,
    explanation: '立方体有 12 条棱：上下底面各 4 条，加 4 条侧棱。',
    keyword: '立方体',
  },
  {
    id: 'geo-q-3',
    question: '两个平面相交，其交线是下列哪种图形？',
    options: ['一个点', '一条直线', '一个平面', '不一定存在'],
    correct: 1,
    explanation: '两个不重合的相交平面，交线是一条直线。',
    keyword: '二面角',
  },
  {
    id: 'geo-q-4',
    question: '正三棱锥的底面是什么形状？',
    options: ['正方形', '正三角形', '正五边形', '圆'],
    correct: 1,
    explanation: '正三棱锥的底面是正三角形，且顶点在底面中心的正上方。',
    keyword: '棱锥',
  },
  {
    id: 'geo-q-5',
    question: '圆柱的侧面展开后是什么形状？',
    options: ['圆形', '三角形', '矩形', '梯形'],
    correct: 2,
    explanation: '圆柱侧面展开是矩形，其长为底面周长、宽为圆柱高。',
    keyword: '圆柱',
  },
  {
    id: 'geo-q-6',
    question: '圆锥的侧面展开后是什么形状？',
    options: ['扇形', '半圆', '矩形', '三角形'],
    correct: 0,
    explanation: '圆锥侧面展开是一个扇形，半径为母线长、弧长为底面周长。',
    keyword: '圆锥',
  },
  {
    id: 'geo-q-7',
    question: '球面上任意一点到球心的距离与半径的关系是？',
    options: ['小于半径', '等于半径', '大于半径', '无法确定'],
    correct: 1,
    explanation: '球面定义为到球心距离等于半径的所有点的集合。',
    keyword: '球体',
  },
];

/**
 * AI 动态出题：复用 tutor 的 openai-compatible 模型链路。
 * 返回结构化选择题；失败时回退到内置题库按关键词匹配。
 */
export interface GeneratedGeometryQuestion {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  source: 'ai' | 'builtin';
}

const GEO_QUIZ_URL = import.meta.env.VITE_GEOMETRY_QUIZ_URL?.trim() || 'http://127.0.0.1:8000/api/tutor/quiz';

const pickFromBank = (keyword: string, usedIds: string[]): GeneratedGeometryQuestion | null => {
  const candidates = geometryQuestionBank.filter((item) => !usedIds.includes(item.id) && item.keyword === keyword);
  const pool = candidates.length ? candidates : geometryQuestionBank.filter((item) => !usedIds.includes(item.id));
  if (!pool.length) return null;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return {
    question: chosen.question,
    options: chosen.options,
    correct: chosen.correct,
    explanation: chosen.explanation,
    source: 'builtin',
  };
};

export const generateGeometryQuestion = async (keyword: string, usedIds: string[]): Promise<GeneratedGeometryQuestion | null> => {
  try {
    const response = await fetch(GEO_QUIZ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: keyword, user: 'smart-note-stick-local' }),
    });

    const payload = (await response.json()) as {
      success?: boolean;
      question?: string;
      options?: string[];
      correct?: number;
      explanation?: string;
    };

    if (response.ok && payload.success && payload.question?.trim() && Array.isArray(payload.options) && payload.options.length >= 2) {
      return {
        question: payload.question.trim(),
        options: payload.options,
        correct: typeof payload.correct === 'number' ? payload.correct : 0,
        explanation: payload.explanation?.trim() || '',
        source: 'ai',
      };
    }

    return pickFromBank(keyword, usedIds);
  } catch {
    return pickFromBank(keyword, usedIds);
  }
};
