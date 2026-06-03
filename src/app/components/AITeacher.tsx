import { useState, useEffect } from 'react';
import { Mic, Keyboard, X, ChevronDown, Sparkles } from 'lucide-react';

interface Message {
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
}

type AvatarState = 'idle' | 'speaking' | 'thinking' | 'error';
type InputState = 'default' | 'recording' | 'processing';

export default function AITeacher() {
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [inputState, setInputState] = useState<InputState>('default');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'ai',
      content: 'Hello! I\'ve noticed you need practice with time complexity analysis. Let\'s work on that together.',
      timestamp: '14:30',
    },
  ]);
  const [showNotification, setShowNotification] = useState(false);
  const [blinkEyes, setBlinkEyes] = useState(true);

  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlinkEyes(false);
      setTimeout(() => setBlinkEyes(true), 150);
    }, 3000);

    return () => clearInterval(blinkInterval);
  }, []);

  const handleMicPress = () => {
    setInputState('recording');
    setAvatarState('idle');
    setTimeout(() => {
      setInputState('processing');
      setAvatarState('thinking');
      setTimeout(() => {
        setMessages([
          ...messages,
          {
            role: 'user',
            content: 'Could you explain the difference between O(n) and O(log n)?',
            timestamp: '14:32',
          },
        ]);
        setTimeout(() => {
          setInputState('default');
          setAvatarState('speaking');
          setShowNotification(true);
          setMessages((prev) => [
            ...prev,
            {
              role: 'ai',
              content: 'Great question! Let me break it down. O(n) means the time grows linearly with input size, while O(log n) grows much slower. Think of searching in a sorted list...',
              timestamp: '14:32',
            },
          ]);
          setTimeout(() => {
            setAvatarState('idle');
            setShowNotification(false);
          }, 3000);
        }, 1500);
      }, 2000);
    }, 2000);
  };

  return (
    <div className="h-screen flex bg-[#0A2540] relative overflow-hidden">
      {/* Scan lines effect */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, transparent 1px, transparent 8px)',
          animation: 'scanlines 20s linear infinite',
        }}
      />

      {/* Avatar Pod - Center 50% */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {/* Projection Base */}
        <div className="absolute bottom-[20%]">
          <div
            className="w-[240px] h-[240px] rounded-full border"
            style={{
              borderColor: 'rgba(0, 201, 167, 0.3)',
              background: 'radial-gradient(circle, rgba(0, 201, 167, 0.15) 0%, transparent 70%)',
              animation: 'baseGlow 3s ease-in-out infinite',
            }}
          />
        </div>

        {/* Floating Particles */}
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: '2px',
              height: '2px',
              background: i % 2 === 0 ? '#00C9A7' : '#FFB800',
              left: `${45 + Math.random() * 10}%`,
              bottom: '20%',
              animation: `floatParticle ${3 + Math.random() * 2}s ease-in infinite`,
              animationDelay: `${i * 0.3}s`,
              opacity: 0,
            }}
          />
        ))}

        {/* Avatar */}
        <div
          className={`relative transition-all duration-300 ${
            avatarState === 'thinking' ? 'rotate-2' : 'rotate-0'
          }`}
          style={{
            animation: avatarState === 'error' ? 'glitch 0.1s' : 'none',
          }}
        >
          {/* Thinking Ring */}
          {avatarState === 'thinking' && (
            <div
              className="absolute inset-0 rounded-full border"
              style={{
                width: '120px',
                height: '120px',
                borderColor: '#FFB800',
                borderWidth: '1px',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                animation: 'spin 2s linear infinite',
              }}
            />
          )}

          {/* Speaking Glow */}
          {avatarState === 'speaking' && (
            <div
              className="absolute inset-0"
              style={{
                filter: 'blur(40px)',
                background: 'rgba(0, 201, 167, 0.2)',
                width: '140%',
                height: '140%',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
              }}
            />
          )}

          <svg width="200" height="280" viewBox="0 0 200 280">
            {/* Head */}
            <path
              d="M 100 40 L 140 70 L 140 120 L 100 150 L 60 120 L 60 70 Z"
              fill="none"
              stroke="rgba(255, 255, 255, 0.6)"
              strokeWidth="2"
            />

            {/* Eyes */}
            <circle
              cx="80"
              cy="90"
              r={blinkEyes ? '3' : '0.5'}
              fill={avatarState === 'error' ? '#FF6B6B' : '#00C9A7'}
              className="transition-all duration-150"
            />
            <circle
              cx="120"
              cy="90"
              r={blinkEyes ? '3' : '0.5'}
              fill={avatarState === 'error' ? '#FF6B6B' : '#00C9A7'}
              className="transition-all duration-150"
            />

            {/* Mouth Waveform */}
            {avatarState === 'speaking' ? (
              <path
                d="M 70 110 Q 75 105, 80 110 T 90 110 T 100 110 T 110 110 T 120 110 T 130 110"
                fill="none"
                stroke="rgba(255, 255, 255, 0.6)"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <animate
                  attributeName="d"
                  values="M 70 110 Q 75 105, 80 110 T 90 110 T 100 110 T 110 110 T 120 110 T 130 110;
                          M 70 110 Q 75 115, 80 110 T 90 110 T 100 110 T 110 110 T 120 110 T 130 110;
                          M 70 110 Q 75 105, 80 110 T 90 110 T 100 110 T 110 110 T 120 110 T 130 110"
                  dur="0.5s"
                  repeatCount="indefinite"
                />
              </path>
            ) : (
              <line
                x1="70"
                y1="110"
                x2="130"
                y2="110"
                stroke="rgba(255, 255, 255, 0.6)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {/* Shoulders */}
            <path
              d="M 50 160 Q 60 150, 80 150"
              fill="none"
              stroke="rgba(255, 255, 255, 0.4)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 150 160 Q 140 150, 120 150"
              fill="none"
              stroke="rgba(255, 255, 255, 0.4)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Voice Command Bar */}
        <div className="absolute bottom-[10%] z-20">
          <div
            className={`rounded-full border transition-all duration-300 flex items-center justify-center gap-3 px-6 ${
              inputState === 'default' ? 'w-[200px] h-[56px]' : 'w-[320px] h-[56px]'
            }`}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(12px)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
            }}
          >
            {inputState === 'default' && (
              <>
                <button
                  onMouseDown={handleMicPress}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <Mic className="w-5 h-5" style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                </button>
                <span className="text-sm" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                  按住说话
                </span>
                <button className="p-2 hover:bg-white/10 rounded-full transition-colors ml-2">
                  <Keyboard className="w-4 h-4" style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                </button>
              </>
            )}

            {inputState === 'recording' && (
              <>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="w-1 rounded-full"
                      style={{
                        height: `${8 + Math.random() * 24}px`,
                        background: `linear-gradient(to top, #00C9A7, #FFB800)`,
                        animation: `waveform 0.8s ease-in-out infinite`,
                        animationDelay: `${i * 0.05}s`,
                      }}
                    />
                  ))}
                </div>
                <span className="text-sm text-white ml-2">正在听...</span>
              </>
            )}

            {inputState === 'processing' && (
              <>
                <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      background: 'linear-gradient(90deg, #00C9A7, #FFB800)',
                      animation: 'slideWave 1.5s ease-in-out infinite',
                    }}
                  />
                </div>
                <span className="text-sm" style={{ color: '#FFB800' }}>
                  正在适应您的学习档案...
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right Panel - 35% */}
      <div className="w-[35%] bg-white flex flex-col border-l" style={{ borderLeftColor: '#E8ECF0' }}>
        {/* Header */}
        <div className="p-6 border-b" style={{ borderBottomColor: '#E8ECF0' }}>
          <h2 className="text-lg font-semibold text-primary mb-2">对话 · 高级数据结构</h2>
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium"
            style={{ background: '#E6FAF5', color: '#0A2540' }}
          >
            <span>基于您的薄弱点：时间复杂度分析</span>
          </div>
        </div>

        {/* Adaptive Notification */}
        {showNotification && (
          <div
            className="mx-6 mt-4 p-4 bg-white rounded-lg border-l-2 shadow-sm animate-slideDown"
            style={{ borderLeftColor: '#FFB800', boxShadow: '0 4px 12px rgba(10, 37, 64, 0.06)' }}
          >
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-primary leading-relaxed">
                  AI 调整难度：您已掌握 3/5 个概念。下一主题已解锁。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Transcript */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex items-start gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'ai' && (
                <div className="w-1.5 h-1.5 rounded-full bg-comprehension-mint mt-2 flex-shrink-0" />
              )}
              <div
                className={`max-w-[80%] px-4 py-3 rounded-xl ${
                  message.role === 'user'
                    ? 'bg-[#F6F9FC] text-primary'
                    : 'bg-[#E8F4FD] text-primary'
                }`}
              >
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
              <span className="text-xs text-muted-foreground mt-2 flex-shrink-0">{message.timestamp}</span>
            </div>
          ))}
        </div>

        {/* Session Goals */}
        <div className="border-t p-6" style={{ borderTopColor: '#E8ECF0' }}>
          <button className="flex items-center justify-between w-full mb-4 text-sm font-semibold text-primary">
            <span>学习目标</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div
                className="w-12 h-12 rounded-full mx-auto mb-2 relative"
                style={{ border: '3px solid #00C9A7' }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(#00C9A7 0% 75%, #E8ECF0 75% 100%)`,
                  }}
                />
                <div className="absolute inset-1 rounded-full bg-white" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-semibold text-comprehension-mint">75%</span>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">流利度</div>
            </div>
            <div className="text-center">
              <div
                className="w-12 h-12 rounded-full mx-auto mb-2 relative"
                style={{ border: '3px solid #FFB800' }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(#FFB800 0% 60%, #E8ECF0 60% 100%)`,
                  }}
                />
                <div className="absolute inset-1 rounded-full bg-white" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-semibold text-accent">60%</span>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">准确度</div>
            </div>
            <div className="text-center">
              <div
                className="w-12 h-12 rounded-full mx-auto mb-2 relative"
                style={{ border: '3px solid #00C9A7' }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(#00C9A7 0% 80%, #E8ECF0 80% 100%)`,
                  }}
                />
                <div className="absolute inset-1 rounded-full bg-white" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-semibold text-comprehension-mint">80%</span>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">自信度</div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scanlines {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(8px);
          }
        }

        @keyframes baseGlow {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }

        @keyframes floatParticle {
          0% {
            transform: translateY(0);
            opacity: 0;
          }
          10% {
            opacity: 0.6;
          }
          100% {
            transform: translateY(-200px);
            opacity: 0;
          }
        }

        @keyframes spin {
          from {
            transform: translate(-50%, -50%) rotate(0deg);
          }
          to {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }

        @keyframes glitch {
          0%, 100% {
            transform: translateX(0);
            opacity: 1;
          }
          50% {
            transform: translateX(2px);
            opacity: 0.8;
          }
        }

        @keyframes waveform {
          0%, 100% {
            transform: scaleY(1);
          }
          50% {
            transform: scaleY(1.5);
          }
        }

        @keyframes slideWave {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(200%);
          }
        }

        @keyframes slideDown {
          from {
            transform: translateY(-20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
