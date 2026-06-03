import { useState } from 'react';
import { RotateCw, Move, ZoomIn, RotateCcw, Eye, X, Box as BoxIcon, Circle, Cylinder } from 'lucide-react';

interface Hotspot {
  id: string;
  x: number;
  y: number;
  label: string;
  isWeakPoint?: boolean;
  content: {
    definition: string;
    timestamp: string;
    steps: string[];
    relatedConcept: string;
  };
}

export default function GeometryLab() {
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);

  const hotspots: Hotspot[] = [
    {
      id: '1',
      x: 35,
      y: 25,
      label: '顶点 A',
      content: {
        definition: '三角锥的顶点，是所有侧面的公共顶点。从该点出发的三条边长度相等。',
        timestamp: '00:23:45',
        steps: [
          '识别顶点 A 在空间中的位置',
          '观察从 A 点发出的三条边',
          '计算边长与底面的关系',
          '推导顶点到底面的高',
        ],
        relatedConcept: '正三角锥性质',
      },
    },
    {
      id: '2',
      x: 55,
      y: 60,
      label: '二面角 A-BC-D',
      isWeakPoint: true,
      content: {
        definition: '由平面 ABC 和平面 BCD 形成的二面角，是衡量立体图形空间关系的关键参数。',
        timestamp: '00:45:12',
        steps: [
          '找到两个平面的交线 BC',
          '在每个平面内作垂直于 BC 的射线',
          '两射线的夹角即为二面角',
          '使用向量法计算角度大小',
        ],
        relatedConcept: '二面角计算方法',
      },
    },
    {
      id: '3',
      x: 70,
      y: 40,
      label: '棱 BD',
      content: {
        definition: '连接底面顶点 B 和 D 的对角线，在空间几何证明中常作为辅助线使用。',
        timestamp: '00:38:20',
        steps: [
          '确定棱 BD 的长度',
          '分析 BD 与其他棱的空间关系',
          '计算 BD 与平面的夹角',
        ],
        relatedConcept: '空间对角线性质',
      },
    },
  ];

  const handleHotspotClick = (hotspot: Hotspot) => {
    setSelectedHotspot(hotspot);
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 45) % 360);
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <div className="border-b border-border bg-card px-6 py-4" style={{ boxShadow: '0 2px 8px rgba(10, 37, 64, 0.04)' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
            空间画布：立体几何
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRotate}
              className="p-2 border border-border rounded-lg hover:bg-muted transition-colors"
              title="旋转视图"
            >
              <RotateCw className="w-5 h-5 text-primary" />
            </button>
            <button className="p-2 border border-border rounded-lg hover:bg-muted transition-colors" title="移动">
              <Move className="w-5 h-5 text-primary" />
            </button>
            <button className="p-2 border border-border rounded-lg hover:bg-muted transition-colors" title="缩放">
              <ZoomIn className="w-5 h-5 text-primary" />
            </button>
            <button className="p-2 border border-border rounded-lg hover:bg-muted transition-colors" title="重置视图">
              <RotateCcw className="w-5 h-5 text-primary" />
            </button>
            <div className="w-px h-6 bg-border mx-2" />
            <button
              onClick={() => setShowLabels(!showLabels)}
              className={`px-3 py-2 border rounded-lg transition-colors flex items-center gap-2 ${
                showLabels ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">AI 标注</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex relative overflow-hidden">
        <div
          className="flex-1 relative"
          style={{
            background: 'radial-gradient(circle at center, #F0F4F8 0%, rgba(10, 37, 64, 0.04) 100%)',
          }}
        >
          <svg
            className="absolute inset-0 w-full h-full"
            style={{ opacity: 0.3 }}
          >
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#D1D9E0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="relative transition-transform duration-500 ease-out"
              style={{
                transform: `rotateY(${rotation}deg) scale(${selectedHotspot ? 0.95 : 1})`,
                transformStyle: 'preserve-3d',
                animation: 'fadeInScale 0.8s ease-out',
              }}
            >
              <svg width="400" height="400" viewBox="0 0 400 400">
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="mintGlow">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                    <feFlood floodColor="#00C9A7" floodOpacity="0.25" />
                    <feComposite in2="coloredBlur" operator="in" />
                    <feMerge>
                      <feMergeNode />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <polygon
                  points="200,80 320,280 80,280"
                  fill="rgba(255,255,255,0.6)"
                  stroke="#0A2540"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  style={{ backdropFilter: 'blur(8px)' }}
                />

                <line x1="200" y1="80" x2="200" y2="240" stroke="#0A2540" strokeWidth="2" />
                <line x1="200" y1="240" x2="320" y2="280" stroke="#0A2540" strokeWidth="2" />
                <line x1="200" y1="240" x2="80" y2="280" stroke="#0A2540" strokeWidth="2" />

                <line
                  x1="200"
                  y1="240"
                  x2="280"
                  y2="240"
                  stroke="#415A77"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <line
                  x1="280"
                  y1="240"
                  x2="320"
                  y2="280"
                  stroke="#415A77"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
              </svg>

              {showLabels && hotspots.map((hotspot, index) => (
                <div
                  key={hotspot.id}
                  className="absolute cursor-pointer"
                  style={{
                    left: `${hotspot.x}%`,
                    top: `${hotspot.y}%`,
                    transform: 'translate(-50%, -50%)',
                    animation: `hotspotAppear 0.5s ease-out ${index * 0.3}s both`,
                  }}
                  onClick={() => handleHotspotClick(hotspot)}
                  onMouseEnter={() => setHoveredHotspot(hotspot.id)}
                  onMouseLeave={() => setHoveredHotspot(null)}
                >
                  <div className="relative">
                    <div
                      className={`rounded-full transition-all duration-300 ${
                        selectedHotspot?.id === hotspot.id
                          ? 'w-3 h-3 bg-accent'
                          : hoveredHotspot === hotspot.id
                          ? 'w-3 h-3 bg-accent'
                          : 'w-2 h-2 bg-accent'
                      }`}
                      style={{
                        boxShadow: selectedHotspot?.id === hotspot.id
                          ? '0 0 0 4px rgba(255, 184, 0, 0.2), 0 0 0 8px rgba(0, 201, 167, 0.2)'
                          : '0 0 12px rgba(255, 184, 0, 0.6)',
                      }}
                    />

                    {selectedHotspot?.id !== hotspot.id && (
                      <div
                        className="absolute inset-0 rounded-full animate-ping"
                        style={{
                          background: 'rgba(255, 184, 0, 0.4)',
                          animationDuration: '2s',
                        }}
                      />
                    )}

                    {hoveredHotspot === hotspot.id && selectedHotspot?.id !== hotspot.id && (
                      <div
                        className="absolute left-full ml-3 top-1/2 -translate-y-1/2 bg-card border border-border rounded-lg px-3 py-2 whitespace-nowrap shadow-lg z-10"
                        style={{ boxShadow: 'var(--shadow-card)' }}
                      >
                        <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-card border-l border-b border-border rotate-45" />
                        <span className="text-sm font-medium text-foreground">{hotspot.label}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className={`bg-card border-l border-border transition-all duration-300 ease-out ${
            selectedHotspot ? 'w-[380px]' : 'w-0'
          } overflow-hidden`}
          style={{ boxShadow: selectedHotspot ? '-4px 0 20px rgba(10, 37, 64, 0.06)' : 'none' }}
        >
          {selectedHotspot && (
            <div className="h-full flex flex-col p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-primary mb-1">{selectedHotspot.label}</h3>
                  {selectedHotspot.isWeakPoint && (
                    <span className="inline-block px-2 py-1 border border-alert-coral text-alert-coral text-xs font-medium rounded">
                      薄弱点
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedHotspot(null)}
                  className="p-1 hover:bg-muted rounded transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-6">
                <div>
                  <h4 className="text-sm font-semibold text-primary mb-2 uppercase tracking-wider">定义</h4>
                  <p className="text-sm text-foreground leading-relaxed mb-2">
                    {selectedHotspot.content.definition}
                  </p>
                  <button className="flex items-center gap-1.5 px-3 py-1.5 bg-background border border-border rounded-lg hover:bg-muted transition-colors text-sm">
                    <span className="font-mono text-xs">{selectedHotspot.content.timestamp}</span>
                    <span className="text-xs text-muted-foreground">跳转到课程</span>
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-primary mb-3 uppercase tracking-wider">AI 解题路径</h4>
                  <div className="space-y-3">
                    {selectedHotspot.content.steps.map((step, index) => (
                      <div key={index} className="flex gap-3">
                        <div
                          className="w-6 h-6 rounded-full bg-comprehension-mint text-white flex items-center justify-center text-xs font-semibold flex-shrink-0"
                        >
                          {index + 1}
                        </div>
                        <p className="text-sm text-foreground leading-relaxed pt-0.5">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-background rounded-lg p-4 border border-border">
                  <h4 className="text-sm font-semibold text-primary mb-2 uppercase tracking-wider">空间关系图</h4>
                  <div className="aspect-square bg-card rounded border border-border flex items-center justify-center">
                    <svg width="200" height="200" viewBox="0 0 200 200">
                      <line x1="100" y1="40" x2="100" y2="160" stroke="#0A2540" strokeWidth="2" />
                      <line x1="40" y1="160" x2="160" y2="160" stroke="#0A2540" strokeWidth="2" />
                      <line x1="100" y1="40" x2="40" y2="160" stroke="#0A2540" strokeWidth="2" />
                      <line x1="100" y1="40" x2="160" y2="160" stroke="#0A2540" strokeWidth="2" />
                      <circle cx="100" cy="40" r="4" fill="#00C9A7" />
                      <circle cx="100" cy="160" r="4" fill="#00C9A7" />
                      <circle cx="40" cy="160" r="4" fill="#00C9A7" />
                      <circle cx="160" cy="160" r="4" fill="#00C9A7" />
                    </svg>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    相关概念：{selectedHotspot.content.relatedConcept}
                  </p>
                </div>

                <button className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors">
                  开始小测验
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="h-[72px] bg-card border-t flex items-center justify-center gap-6 px-6" style={{ borderTopColor: '#E8ECF0' }}>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">模型组件库</div>
        <button className="p-3 border-2 border-primary bg-primary/5 rounded-lg hover:bg-primary/10 transition-colors">
          <BoxIcon className="w-6 h-6 text-primary" strokeWidth={2} />
        </button>
        <button className="p-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <Circle className="w-6 h-6 text-primary" strokeWidth={2} />
        </button>
        <button className="p-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <Cylinder className="w-6 h-6 text-primary" strokeWidth={2} />
        </button>
        <button className="p-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M12 3 L21 21 L3 21 Z" strokeLinejoin="round" />
          </svg>
        </button>
        <button className="p-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
            <path d="M12 3 L20 8 L20 16 L12 21 L4 16 L4 8 Z" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <style>{`
        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes hotspotAppear {
          from {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
