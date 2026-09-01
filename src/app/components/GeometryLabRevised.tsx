import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  GeneratedGeometryQuestion,
  generateGeometryQuestion,
  geometryQuestionBank,
  geometryShapes,
} from '../geometry-data';

type Vec3 = { x: number; y: number; z: number };
type Vec2 = { x: number; y: number };

interface Hotspot {
  id: string;
  label: string;
  term: string;
  summary: string;
  anchor: 'A' | 'B' | 'C' | 'D' | 'BC' | 'BD' | 'BCD_CENTER';
  isWeakPoint?: boolean;
  fromLecture?: boolean;
  timestamp?: string;
  keyword: string;
  content: {
    definition: string;
    steps: string[];
    spatialHint: string;
  };
}

interface GeometryLabRevisedProps {
  sessionTitle?: string;
  focusedWeakPoint?: string;
  relatedNoteTime?: string;
  /** 全局薄弱点清单，用于「添加到薄弱点」与热点联动 */
  weakPointConcepts?: string[];
  onAddWeakPoint?: (concept: string, description: string) => void;
  onNavigateToWeakPoints?: () => void;
}

const VIEWBOX_SIZE = 500;
const CENTER = VIEWBOX_SIZE / 2;
const SCALE = 165;
const CAMERA_DISTANCE = 4.6;

/** 四面体（三棱锥）的基础顶点，作为默认演示与知识热点锚点 */
const basePoints: Record<'A' | 'B' | 'C' | 'D', Vec3> = {
  A: { x: 0, y: 1.35, z: 0 },
  B: { x: 0, y: -0.25, z: 1.15 },
  C: { x: -1.05, y: -0.25, z: -0.7 },
  D: { x: 1.05, y: -0.25, z: -0.7 },
};

const hotspots: Hotspot[] = [
  {
    id: '1',
    label: 'VERTEX A',
    term: '顶点 A',
    summary: '三棱锥的公共顶点，是理解空间结构的起点。',
    anchor: 'A',
    fromLecture: true,
    timestamp: '00:34:12',
    keyword: '四面体',
    content: {
      definition: '顶点 A 是三棱锥所有侧面的公共顶点。从该点出发的三条棱构成立体结构的主轮廓，是空间想象中的第一定位点。',
      steps: ['识别顶点 A 在空间中的位置', '观察从 A 发出的三条棱方向', '分析 A 到底面的垂直关系', '判断 A 与底面中心的投影联系'],
      spatialHint: '可把顶点 A 看作底面 BCD 正上方的控制点，所有侧面都围绕它展开。',
    },
  },
  {
    id: '2',
    label: 'DIHEDRAL ANGLE',
    term: '二面角 A-BC-D',
    summary: '两个平面间的夹角，是当前课程的空间薄弱点。',
    anchor: 'BC',
    isWeakPoint: true,
    keyword: '二面角',
    content: {
      definition: '由平面 ABC 和平面 BCD 形成的二面角，是衡量立体图形空间关系的关键参数。它直接影响立体的开合程度与推理路径。',
      steps: ['找到两个平面的交线 BC', '在平面 ABC 内作垂直于 BC 的射线', '在平面 BCD 内作垂直于 BC 的射线', '两条射线的夹角即为二面角'],
      spatialHint: '如果难以想象，可先把两个平面“展开”为同一视图，再观察它们绕 BC 的开合。',
    },
  },
  {
    id: '3',
    label: 'EDGE BD',
    term: '棱 BD',
    summary: '底面的对角辅助线，常用于建立证明路径。',
    anchor: 'BD',
    fromLecture: true,
    timestamp: '00:38:20',
    keyword: '四面体',
    content: {
      definition: '棱 BD 连接底面两个顶点，常作为拆解空间关系的辅助线。它能帮助学生把复杂立体分解为更容易观察的平面组合。',
      steps: ['确认 BD 在底面中的位置', '分析 BD 与侧面的关系', '利用 BD 建立辅助三角形'],
      spatialHint: '把 BD 想成底面中的“骨架线”，很多垂直或夹角推理都可以围绕它展开。',
    },
  },
  {
    id: '4',
    label: 'FACE BCD',
    term: '底面 BCD',
    summary: '正三角形底面，是立体结构的基础面。',
    anchor: 'BCD_CENTER',
    fromLecture: true,
    timestamp: '00:23:45',
    keyword: '棱锥',
    content: {
      definition: '底面 BCD 是三棱锥的基础面。它的边长、中心点与对称性决定了后续空间推理的参照系。',
      steps: ['确认底面为正三角形', '判断中心位置', '建立底面与顶点的投影关系'],
      spatialHint: '先稳住底面，再处理上方顶点与侧面，空间图形会容易很多。',
    },
  },
];

function rotatePoint(point: Vec3, rotX: number, rotY: number): Vec3 {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = point.x * cosY + point.z * sinY;
  const z1 = -point.x * sinY + point.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = point.y * cosX - z1 * sinX;
  const z2 = point.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function projectPoint(point: Vec3): Vec2 {
  const perspective = CAMERA_DISTANCE / (CAMERA_DISTANCE - point.z);
  return {
    x: CENTER + point.x * SCALE * perspective,
    y: CENTER - point.y * SCALE * perspective,
  };
}

function midpoint(a: Vec3, b: Vec3): Vec3 {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  };
}

function centroid(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  return {
    x: (a.x + b.x + c.x) / 3,
    y: (a.y + b.y + c.y) / 3,
    z: (a.z + b.z + c.z) / 3,
  };
}

export default function GeometryLabRevised({
  sessionTitle = '立体几何',
  focusedWeakPoint = '二面角空间想象',
  relatedNoteTime = '00:08:16',
  weakPointConcepts = [],
  onAddWeakPoint,
  onNavigateToWeakPoints,
}: GeometryLabRevisedProps) {
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(hotspots[1]);
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);
  const [rotation, setRotation] = useState({ x: -0.42, y: 0.62 });
  const [showLabels, setShowLabels] = useState(true);
  const [showHiddenEdges, setShowHiddenEdges] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeShapeId, setActiveShapeId] = useState<string>('tetrahedron');
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  // 练习题相关状态
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quiz, setQuiz] = useState<GeneratedGeometryQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | undefined>(undefined);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [quizSource, setQuizSource] = useState<'ai' | 'builtin' | ''>('');

  // 添加到薄弱点反馈
  const [addFeedback, setAddFeedback] = useState<'added' | 'exists' | ''>('');

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 100);
    return () => window.clearTimeout(timer);
  }, []);

  // 选中形状变化时重置视角，保持演示连贯
  useEffect(() => {
    setRotation({ x: -0.42, y: 0.62 });
    setSelectedHotspot(null);
    setQuizOpen(false);
    setQuiz(null);
    setSelectedOption(undefined);
    setAddFeedback('');
  }, [activeShapeId]);

  const activeShape = useMemo(
    () => geometryShapes.find((shape) => shape.id === activeShapeId) ?? geometryShapes[0],
    [activeShapeId],
  );

  const isTetrahedron = activeShape.id === 'tetrahedron';
  const isSurface = activeShape.kind === 'surface';

  // 通用几何体渲染（按顶点 + 面 + 边）
  const shapeGeometry = useMemo(() => {
    const rotated = activeShape.vertices.map((point) => rotatePoint(point, rotation.x, rotation.y));
    const projected = rotated.map((point) => projectPoint(point));

    const faces = activeShape.faces
      .map((face) => {
        const pts = face.map((index) => rotated[index]);
        const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
        return {
          path: face.map((index) => {
            const p = projected[index];
            return `${p.x},${p.y}`;
          }).join(' '),
          avgZ: cz,
          // 简易光照：用面法线近似（中心与原点方向）做明暗
          nx: cx,
          ny: cy,
          nz: cz,
        };
      })
      .sort((a, b) => a.avgZ - b.avgZ);

    const edges = (activeShape.edges ?? []).map(([from, to]) => ({
      from: projected[from],
      to: projected[to],
    }));

    return { faces, edges };
  }, [activeShape, rotation.x, rotation.y]);

  // 四面体专属：知识热点锚点投影
  const tetraGeometry = useMemo(() => {
    if (!isTetrahedron) return null;
    const rotated = {
      A: rotatePoint(basePoints.A, rotation.x, rotation.y),
      B: rotatePoint(basePoints.B, rotation.x, rotation.y),
      C: rotatePoint(basePoints.C, rotation.x, rotation.y),
      D: rotatePoint(basePoints.D, rotation.x, rotation.y),
    };
    const projected = {
      A: projectPoint(rotated.A),
      B: projectPoint(rotated.B),
      C: projectPoint(rotated.C),
      D: projectPoint(rotated.D),
      BC: projectPoint(midpoint(rotated.B, rotated.C)),
      BD: projectPoint(midpoint(rotated.B, rotated.D)),
      BCD_CENTER: projectPoint(centroid(rotated.B, rotated.C, rotated.D)),
    };
    const hiddenLines = [
      { from: projected.B, to: projected.D },
      { from: projected.A, to: projected.BCD_CENTER },
    ];
    return { rotated, projected, hiddenLines };
  }, [isTetrahedron, rotation.x, rotation.y]);

  const selectedContext = useMemo(
    () => selectedHotspot?.content.steps.slice(0, 2).join(' · ') ?? '',
    [selectedHotspot],
  );

  const handleRotateStep = () => {
    setRotation((prev) => ({ ...prev, y: prev.y + Math.PI / 6 }));
  };

  const handleResetView = () => {
    setRotation({ x: -0.42, y: 0.62 });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const deltaX = event.clientX - dragRef.current.x;
    const deltaY = event.clientY - dragRef.current.y;
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
    setRotation((prev) => ({
      x: Math.max(-1.1, Math.min(0.8, prev.x + deltaY * 0.008)),
      y: prev.y + deltaX * 0.01,
    }));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  // 练习题：AI 动态出题
  const handleOpenQuiz = async () => {
    setQuizOpen(true);
    setQuizLoading(true);
    setSelectedOption(undefined);
    setQuizSource('');

    const keyword = selectedHotspot?.keyword ?? activeShape.label;
    const question = await generateGeometryQuestion(keyword, usedQuestionIds);
    setQuizLoading(false);

    if (question) {
      setQuiz(question);
      setQuizSource(question.source);
    } else {
      setQuiz(null);
      setQuizSource('builtin');
    }
  };

  const handleAnswer = (optionIndex: number) => {
    if (selectedOption !== undefined || !quiz) return;
    setSelectedOption(optionIndex);
  };

  const handleNextQuestion = async () => {
    if (!quiz) return;
    // 记录当前题对应的内置题 id（避免重复），AI 题则不重复记录
    const bankMatch = geometryQuestionBankForId(quiz);
    const nextUsed = bankMatch ? [...usedQuestionIds, bankMatch] : usedQuestionIds;
    if (bankMatch) setUsedQuestionIds(nextUsed);
    setSelectedOption(undefined);
    setQuizLoading(true);
    const keyword = selectedHotspot?.keyword ?? activeShape.label;
    const next = await generateGeometryQuestion(keyword, nextUsed);
    setQuizLoading(false);
    if (next) {
      setQuiz(next);
      setQuizSource(next.source);
    } else {
      setQuiz(null);
      setQuizSource('builtin');
    }
  };

  // 添加到薄弱点
  const handleAddWeakPoint = () => {
    if (!selectedHotspot || !onAddWeakPoint) return;
    const concept = selectedHotspot.term;
    const alreadyExists = weakPointConcepts.some((item) => item === concept);
    if (alreadyExists) {
      setAddFeedback('exists');
      window.setTimeout(() => setAddFeedback(''), 2000);
      return;
    }
    onAddWeakPoint(concept, `${concept} 相关空间概念需要加强，建议结合三维模型反复观察。`);
    setAddFeedback('added');
    window.setTimeout(() => setAddFeedback(''), 2000);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-[#F0F4F8]">
      <div className="sticky top-0 z-10 border-b border-border bg-white/80 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
          <button onClick={handleRotateStep} className="rounded-xl bg-white px-3 py-2 shadow-sm transition-colors hover:bg-background">
            <RotateCw className="h-5 w-5 text-primary" />
          </button>
          <button className="rounded-xl bg-white px-3 py-2 shadow-sm transition-colors hover:bg-background" title="拖拽模型即可移动视角">
            <Move className="h-5 w-5 text-primary" />
          </button>
          <button onClick={handleResetView} className="rounded-xl bg-white px-3 py-2 shadow-sm transition-colors hover:bg-background">
            <RotateCcw className="h-5 w-5 text-muted-foreground" />
          </button>
          <div className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <button
            onClick={() => setShowLabels((prev) => !prev)}
            className="rounded-xl bg-white px-3 py-2 shadow-sm transition-colors hover:bg-background"
          >
            {showLabels ? <Eye className="h-5 w-5 text-primary" /> : <EyeOff className="h-5 w-5 text-muted-foreground" />}
          </button>
          <button
            onClick={() => setShowHiddenEdges((prev) => !prev)}
            className="rounded-xl bg-white px-3 py-2 shadow-sm transition-colors hover:bg-background"
          >
            <Layers className="h-5 w-5 text-muted-foreground" />
          </button>
          <div className="ml-auto rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
            3D 可拖拽空间认知模块
          </div>
        </div>
      </div>

      <div className="mx-auto mt-4 grid w-full max-w-7xl gap-3 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-muted-foreground">
          当前课程：<span className="font-semibold text-primary">{sessionTitle}</span>
        </div>
        <div className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-muted-foreground">
          关联薄弱点：<span className="font-semibold text-alert-coral">{focusedWeakPoint}</span>
        </div>
        <div className="rounded-2xl border border-border bg-white px-4 py-3 text-sm text-muted-foreground">
          来源时间戳：<span className="font-semibold text-primary">{relatedNoteTime}</span>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
        <div
          className="relative overflow-hidden rounded-[28px] border border-white/40"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #F0F4F8 0%, rgba(10, 37, 64, 0.05) 100%)',
            minHeight: '560px',
          }}
        >
          <svg className="absolute inset-0 h-full w-full opacity-40">
            <defs>
              <linearGradient id="gridFade" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#D1D9E0" stopOpacity="0" />
                <stop offset="30%" stopColor="#D1D9E0" stopOpacity="1" />
                <stop offset="70%" stopColor="#D1D9E0" stopOpacity="1" />
                <stop offset="100%" stopColor="#D1D9E0" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g>
              {Array.from({ length: 20 }).map((_, i) => {
                const y = 50 + i * 36;
                const xStart = 160 - i * 12;
                const xEnd = 640 + i * 12;
                return <line key={`h-${i}`} x1={xStart} y1={y} x2={xEnd} y2={y} stroke="url(#gridFade)" strokeWidth="1" />;
              })}
              {Array.from({ length: 20 }).map((_, i) => {
                const x = 80 + i * 40;
                return <line key={`v-${i}`} x1={x} y1="50" x2={420 + (x - 420) * 0.5} y2="780" stroke="url(#gridFade)" strokeWidth="1" />;
              })}
            </g>
          </svg>

          <div
            className="absolute inset-0 flex cursor-grab items-center justify-center p-6 active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
          >
            <div
              className={`relative w-full max-w-[560px] transition-all ease-in-out ${mounted ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
            >
              <svg viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`} className="w-full">
                {shapeGeometry.faces.map((face, index) => {
                  // 曲面体：按简易光照给每个三角面着色，形成光滑球面/柱面的立体感；
                  // 多面体：统一的半透明白 + 清晰描边。
                  const fill = isSurface
                    ? (() => {
                        const light = Math.max(0.18, Math.min(1, 0.5 + face.nx * 0.18 - face.ny * 0.35 + face.nz * 0.12));
                        return `rgba(${Math.round(100 + light * 90)}, ${Math.round(150 + light * 70)}, ${Math.round(200 + light * 40)}, 0.9)`;
                      })()
                    : 'rgba(255,255,255,0.45)';
                  const stroke = isSurface ? 'rgba(10,37,64,0.25)' : '#0A2540';
                  const strokeWidth = isSurface ? 0.5 : 2;
                  return (
                    <polygon
                      key={index}
                      points={face.path}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeLinejoin="round"
                    />
                  );
                })}

                {showHiddenEdges &&
                  isTetrahedron &&
                  tetraGeometry?.hiddenLines.map((line, index) => (
                    <line
                      key={index}
                      x1={line.from.x}
                      y1={line.from.y}
                      x2={line.to.x}
                      y2={line.to.y}
                      stroke="#415A77"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                      opacity="0.65"
                    />
                  ))}

                {!isSurface &&
                  shapeGeometry.edges.map((edge, index) => (
                    <line
                      key={index}
                      x1={edge.from.x}
                      y1={edge.from.y}
                      x2={edge.to.x}
                      y2={edge.to.y}
                      stroke="#0A2540"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  ))}
              </svg>

              {showLabels &&
                isTetrahedron &&
                hotspots.map((hotspot) => {
                  const anchor = tetraGeometry?.projected[hotspot.anchor];
                  if (!anchor) return null;
                  const isSelected = selectedHotspot?.id === hotspot.id;

                  return (
                    <button
                      key={hotspot.id}
                      type="button"
                      className="absolute -translate-x-1/2 -translate-y-1/2 text-left"
                      style={{ left: `${(anchor.x / VIEWBOX_SIZE) * 100}%`, top: `${(anchor.y / VIEWBOX_SIZE) * 100}%` }}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedHotspot(hotspot);
                      }}
                      onMouseEnter={() => setHoveredHotspot(hotspot.id)}
                      onMouseLeave={() => setHoveredHotspot(null)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div
                            className={`rounded-full transition-all ${isSelected ? 'h-4 w-4 border-2 border-accent bg-comprehension-mint' : 'h-3 w-3 bg-accent'}`}
                          />
                          {!isSelected && <div className="absolute inset-0 animate-ping rounded-full bg-accent/30" />}
                        </div>
                        <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.16em] text-[#5A7290]">
                          {hotspot.label}
                        </span>
                      </div>

                      {hoveredHotspot === hotspot.id && !isSelected && (
                        <div className="absolute left-full top-1/2 z-10 ml-5 min-w-[220px] -translate-y-1/2 rounded-2xl bg-white px-4 py-3 shadow-lg">
                          <div className="text-sm font-semibold text-primary">{hotspot.term}</div>
                          <div className="mt-1 text-xs leading-5 text-muted-foreground">{hotspot.summary}</div>
                        </div>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        <aside className="rounded-[28px] border border-border bg-white shadow-sm">
          {selectedHotspot ? (
            <div className="flex h-full flex-col">
              <div className="border-b border-border p-6">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <h2 className="text-2xl font-semibold text-primary">{selectedHotspot.term}</h2>
                  <button onClick={() => setSelectedHotspot(null)} className="rounded-lg p-1 transition-colors hover:bg-muted">
                    <X className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedHotspot.fromLecture && (
                    <span className="rounded-full bg-comprehension-mint/10 px-3 py-1 text-xs font-semibold text-comprehension-mint">
                      来自课程 · {selectedHotspot.timestamp ?? relatedNoteTime}
                    </span>
                  )}
                  {(selectedHotspot.isWeakPoint || weakPointConcepts.includes(selectedHotspot.term)) && (
                    <span className="rounded-full bg-alert-coral/10 px-3 py-1 text-xs font-semibold text-alert-coral">
                      当前薄弱点：{selectedHotspot.term}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                <section>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">定义</h3>
                  <div className="rounded-2xl border-l-[3px] border-comprehension-mint bg-background px-4 py-3 text-sm leading-7 text-foreground">
                    {selectedHotspot.content.definition}
                  </div>
                </section>

                <section>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">AI 解题路径</h3>
                  <div className="space-y-4">
                    {selectedHotspot.content.steps.map((step, index) => (
                      <div key={step} className="flex gap-3">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-comprehension-mint text-xs font-semibold text-white">
                          {index + 1}
                        </div>
                        <p className="pt-1 text-sm leading-6 text-foreground">{step}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl bg-background p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">空间提示</h3>
                  <div className="mb-3 flex aspect-square items-center justify-center rounded-2xl border border-border bg-white">
                    <svg width="160" height="160" viewBox="0 0 160 160">
                      <line x1="80" y1="30" x2="80" y2="130" stroke="#0A2540" strokeWidth="2" />
                      <line x1="30" y1="130" x2="130" y2="130" stroke="#0A2540" strokeWidth="2" />
                      <line x1="80" y1="30" x2="30" y2="130" stroke="#0A2540" strokeWidth="2" />
                      <line x1="80" y1="30" x2="130" y2="130" stroke="#0A2540" strokeWidth="2" />
                      <circle cx="80" cy="80" r="3" fill="#00C9A7" />
                      <circle cx="80" cy="30" r="3" fill="#00C9A7" />
                    </svg>
                  </div>
                  <p className="text-xs leading-6 text-muted-foreground">{selectedHotspot.content.spatialHint}</p>
                </section>

                <section className="rounded-2xl border border-border bg-white p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">当前演示上下文</h3>
                  <p className="text-sm leading-6 text-foreground">{selectedContext}</p>
                </section>
              </div>

              <div className="border-t border-border p-6">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  <button
                    onClick={handleOpenQuiz}
                    disabled={quizLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {quizLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {quizLoading ? 'AI 出题中…' : '练习题'}
                  </button>
                  <button
                    onClick={handleAddWeakPoint}
                    disabled={!onAddWeakPoint}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-primary px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-background disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {addFeedback === 'added' ? '已添加 ✓' : addFeedback === 'exists' ? '已存在' : '添加到薄弱点'}
                  </button>
                </div>
                {addFeedback === 'added' && onNavigateToWeakPoints && (
                  <button onClick={onNavigateToWeakPoints} className="mt-2 w-full text-xs font-semibold text-comprehension-mint hover:underline">
                    查看薄弱点清单 →
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[320px] items-center justify-center p-8">
              <div className="text-center">
                <p className="text-sm leading-7 text-muted-foreground">
                  拖拽模型可进行 3D 旋转，点击高亮节点可查看对应空间概念解释。
                </p>
                <p className="mt-2 text-xs text-muted-foreground">切换下方组件库可探索不同几何体；当前组件：{activeShape.label}</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* 练习题弹层 */}
      {quizOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/35 p-4" onClick={() => setQuizOpen(false)}>
          <div
            className="w-full max-w-lg rounded-[28px] border border-border bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-primary">
                <Sparkles className="h-5 w-5 text-accent" />
                练习题
              </h3>
              <button onClick={() => setQuizOpen(false)} className="rounded-lg p-1 transition-colors hover:bg-muted">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {quizLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="mt-3 text-sm text-muted-foreground">AI 正在生成题目…</p>
              </div>
            ) : quiz ? (
              <div>
                <div className="mb-2 text-xs font-semibold text-muted-foreground">
                  主题：{selectedHotspot?.term ?? activeShape.label}
                  {quizSource === 'ai' && <span className="ml-2 rounded-full bg-comprehension-mint/10 px-2 py-0.5 text-comprehension-mint">AI 生成</span>}
                  {quizSource === 'builtin' && <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-muted-foreground">内置题库</span>}
                </div>
                <p className="mb-4 text-base font-medium leading-7 text-foreground">{quiz.question}</p>
                <div className="space-y-2.5">
                  {quiz.options.map((option, optionIndex) => {
                    const isSelected = selectedOption === optionIndex;
                    const isCorrect = quiz.correct === optionIndex;
                    const showResult = selectedOption !== undefined;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleAnswer(optionIndex)}
                        disabled={showResult}
                        className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                          showResult
                            ? isSelected
                              ? isCorrect
                                ? 'border-comprehension-mint bg-comprehension-mint/10'
                                : 'border-alert-coral bg-alert-coral/10'
                              : isCorrect
                                ? 'border-comprehension-mint bg-comprehension-mint/10'
                                : 'border-border bg-card'
                            : 'border-border bg-card hover:border-primary hover:bg-primary/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-foreground">{option}</span>
                          {showResult && (isSelected || isCorrect) && (isCorrect ? <CheckCircle2 className="h-5 w-5 text-comprehension-mint" /> : <XCircle className="h-5 w-5 text-alert-coral" />)}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {selectedOption !== undefined && (
                  <div className="mt-4 space-y-3">
                    <div
                      className={`rounded-2xl border-l-4 px-4 py-3 text-sm font-medium ${
                        selectedOption === quiz.correct
                          ? 'border-comprehension-mint bg-comprehension-mint/10 text-comprehension-mint'
                          : 'border-alert-coral bg-alert-coral/10 text-alert-coral'
                      }`}
                    >
                      {selectedOption === quiz.correct ? '回答正确。' : '回答错误，可对照下方解析。'}
                    </div>
                    {quiz.explanation && (
                      <div className="rounded-2xl bg-background px-4 py-3 text-sm leading-6 text-muted-foreground">{quiz.explanation}</div>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                      >
                        下一题
                      </button>
                      <button onClick={() => setQuizOpen(false)} className="rounded-2xl border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                        关闭
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-sm text-muted-foreground">暂时没有可用题目，请稍后重试。</p>
                <button onClick={handleOpenQuiz} className="mt-3 rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90">
                  重新出题
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="border-t border-border bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="mr-2 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            组件库
          </div>
          {geometryShapes.map((shape) => (
            <button
              key={shape.id}
              onClick={() => setActiveShapeId(shape.id)}
              className={`shrink-0 rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${shape.id === activeShapeId ? 'bg-background text-primary' : 'bg-white text-muted-foreground hover:bg-background'}`}
            >
              {shape.label}
            </button>
          ))}
          <button
            className="ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90"
            title="新增几何体（演示预留）"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** 依据题目文本反查内置题 id，用于去重（AI 题返回 null 不参与去重） */
function geometryQuestionBankForId(question: GeneratedGeometryQuestion): string | null {
  const match = geometryQuestionBank.find((item) => item.question === question.question);
  return match ? match.id : null;
}
