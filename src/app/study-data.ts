export type ViewId =
  | 'dashboard'
  | 'notes'
  | 'tutor'
  | 'weakpoints'
  | 'archive'
  | 'geometry'
  | 'aiteacher';

export interface CourseSession {
  id: string;
  title: string;
  dateLabel: string;
  durationLabel: string;
  statusLabel: string;
  storageUsed: number;
  progress: number;
}

export interface NoteItem {
  id: string;
  title: string;
  time: string;
  content: string;
  keywords: string[];
  density: number;
  weak?: boolean;
}

export interface WeakPointItem {
  id: string;
  concept: string;
  description: string;
  timestamp: string;
  confidence: number;
  status: 'detected' | 'reviewing' | 'mastered';
  attempts: number;
  linkedNoteId: string;
}

export interface MemorySession {
  id: string;
  date: string;
  subject: string;
  duration: string;
  concepts: number;
  status: 'active' | 'completed';
}

export interface RecordingArtifact {
  id: string;
  createdAt: string;
  durationSeconds: number;
  durationLabel: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  status: 'recorded' | 'processing' | 'completed' | 'failed';
  transcriptPreview: string;
  linkedSessionId?: string;
  linkedNoteId?: string;
}

export interface TutorMessage {
  id: string;
  sessionId?: string;
  role: 'user' | 'ai';
  content: string;
  type?: 'text' | 'quiz' | 'review';
  quiz?: {
    question: string;
    options: string[];
    correct?: number;
    selected?: number;
  };
  reviewCard?: {
    question: string;
    answer: string;
    revealed?: boolean;
  };
}

export const courseSession: CourseSession = {
  id: 'session-20260529',
  title: '高级数据结构',
  dateLabel: '2026-05-29 14:30',
  durationLabel: '1h 42m',
  statusLabel: '本地转写已完成',
  storageUsed: 78,
  progress: 73,
};

export const initialNotes: NoteItem[] = [
  {
    id: 'note-rbt-basic',
    title: '红黑树基础',
    time: '00:12:34',
    content: '红黑树是一种自平衡二叉搜索树，通过颜色约束和旋转操作维持近似平衡，从而把查询、插入和删除的复杂度稳定在对数级。',
    keywords: ['红黑树', '自平衡', '二叉搜索树'],
    density: 0.82,
  },
  {
    id: 'note-rbt-rules',
    title: '红黑树五条性质',
    time: '00:18:45',
    content: '根节点为黑色、空叶子视作黑节点、红节点不能相邻，并且任意节点到叶子的黑高一致。这些性质是理解染色与旋转的基础。',
    keywords: ['五条性质', '黑高', '染色规则'],
    density: 0.92,
  },
  {
    id: 'note-rotate',
    title: '旋转操作',
    time: '00:34:12',
    content: '左旋和右旋是维护红黑树平衡的关键操作。需要重点理解父子关系变化、子树挂接位置，以及旋转前后中序遍历顺序保持不变。',
    keywords: ['左旋', '右旋', '平衡维护'],
    density: 0.74,
    weak: true,
  },
  {
    id: 'note-btree',
    title: 'B 树结构',
    time: '00:56:23',
    content: 'B 树面向外存设计，一个节点可以容纳多个关键字和多个孩子节点，因此适合数据库和文件系统索引。',
    keywords: ['B 树', '多路搜索', '外存索引'],
    density: 0.66,
  },
  {
    id: 'note-btree-merge',
    title: 'B 树分裂与合并',
    time: '01:12:56',
    content: '当节点关键字超过上限时需要分裂，低于下限时可能需要借位或合并。把中间关键字上移到父节点，是这一段里最容易混淆的知识点。',
    keywords: ['节点分裂', '节点合并', '关键字上移'],
    density: 0.86,
    weak: true,
  },
];

export const initialWeakPoints: WeakPointItem[] = [
  {
    id: 'weak-rotate',
    concept: '红黑树旋转操作',
    description: '你在讲解左右旋的具体步骤时出现明显停顿，说明对子树挂接位置的理解还不够稳定。',
    timestamp: '00:34:12',
    confidence: 0.86,
    status: 'detected',
    attempts: 0,
    linkedNoteId: 'note-rotate',
  },
  {
    id: 'weak-btree',
    concept: 'B 树分裂与合并机制',
    description: '你能复述分裂触发条件，但对中间关键字上移到父节点的过程理解还不够深入。',
    timestamp: '01:12:56',
    confidence: 0.74,
    status: 'reviewing',
    attempts: 1,
    linkedNoteId: 'note-btree-merge',
  },
  {
    id: 'weak-complexity',
    concept: '时间复杂度分析',
    description: '在分析红黑树插入复杂度时，你对旋转次数和树高关系的判断仍有偏差，需要回到平衡性质重新推导。',
    timestamp: '00:45:23',
    confidence: 0.63,
    status: 'detected',
    attempts: 0,
    linkedNoteId: 'note-rbt-rules',
  },
];

export const memorySessions: MemorySession[] = [
  { id: '1', date: '2026-05-29', subject: '高级数据结构', duration: '1h 42m', concepts: 12, status: 'active' },
  { id: '2', date: '2026-05-27', subject: '算法分析', duration: '2h 15m', concepts: 18, status: 'completed' },
  { id: '3', date: '2026-05-25', subject: '动态规划', duration: '1h 30m', concepts: 15, status: 'completed' },
  { id: '4', date: '2026-05-22', subject: '图论基础', duration: '2h 05m', concepts: 20, status: 'completed' },
  { id: '5', date: '2026-05-20', subject: '贪心算法', duration: '1h 48m', concepts: 14, status: 'completed' },
  { id: '6', date: '2026-05-18', subject: '分治策略', duration: '1h 55m', concepts: 16, status: 'completed' },
];

export const initialRecordings: RecordingArtifact[] = [
  {
    id: 'recording-20260529',
    createdAt: '2026-05-29T14:30:00+08:00',
    durationSeconds: 6120,
    durationLabel: '1h 42m',
    mimeType: 'audio/webm',
    sizeBytes: 45875200,
    sizeLabel: '43.8 MB',
    status: 'completed',
    transcriptPreview: '系统已完成本节课的转写、笔记归纳和薄弱点采集。',
    linkedSessionId: '1',
    linkedNoteId: 'note-rbt-basic',
  },
];

export const initialTutorMessages: TutorMessage[] = [
  {
    id: 'ai-1',
    role: 'ai',
    content: '我已经结合本节课程转写结果完成分析。你在红黑树旋转操作和 B 树分裂逻辑上存在理解波动，我们先从左旋开始。',
    type: 'text',
  },
  {
    id: 'user-1',
    role: 'user',
    content: '好，左旋和右旋我总是记不住子树应该挂在哪一边。',
    type: 'text',
  },
  {
    id: 'ai-2',
    role: 'ai',
    content: '记住一个原则：旋转只改变局部父子关系，不改变中序遍历顺序。左旋时，原来的右孩子上升，原节点下沉到左侧。',
    type: 'text',
  },
  {
    id: 'quiz-1',
    role: 'ai',
    content: '',
    type: 'quiz',
    quiz: {
      question: '对节点 A 执行左旋后，原本右孩子 B 的左子树应该挂到哪里？',
      options: ['A 的左子树', 'A 的右子树', 'B 的右子树', '直接丢弃'],
      correct: 1,
    },
  },
  {
    id: 'review-1',
    role: 'ai',
    content: '',
    type: 'review',
    reviewCard: {
      question: '为什么旋转不会改变二叉搜索树的中序顺序？',
      answer: '因为旋转只调整局部父子关系，没有打乱节点值之间的相对大小关系。',
      revealed: false,
    },
  },
];
