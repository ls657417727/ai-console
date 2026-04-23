import { cn } from "@/lib/utils";
import {
  ArrowLeftRight, BookOpenCheck, BookOpenTextIcon, Bot, BoxSelect, Brain,
  Code2, Database, FileDown, FileJson, FileOutput, FileSearch, FlagTriangleRight,
  GitBranch, Globe, Hammer, HardDrive, Home, Keyboard, Layers, MessageSquare,
  MessagesSquareIcon, Search, Send, Server, Shuffle, Split, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";

export const Icons: Record<string, LucideIcon> = {
  'start': Home,
  'input': Keyboard,
  'output': MessagesSquareIcon,
  'code': Code2,
  'llm': Brain,
  'rag': BookOpenTextIcon,
  'qa_retriever': FileSearch,
  'agent': Bot,
  'base_db': Database,
  'end': FlagTriangleRight,
  'condition': Split,
  'report': FileDown,
  'knowledge_retriever': BookOpenCheck,
}

export const Colors: Record<string, string> = {
  'start': 'bg-[#FFD89A]',
  'input': 'bg-primary',
  'output': 'bg-primary',
  'code': 'bg-[#FFCABA]',
  'llm': 'bg-[#D9D7FF]',
  'rag': 'bg-[#BBDBFF]',
  'qa_retriever': 'bg-[#B8EEDF]',
  'agent': 'bg-[#FFD89A]',
  'base_db': 'bg-[linear-gradient(248deg,#9091FF_14.46%,#4F75FF_85.54%)]',
  'end': 'bg-red-400',
  'condition': 'bg-[#EDC9E9]',
  'report': 'bg-[#9CE4F4]',
  'knowledge_retriever': 'bg-[#B8EEDF]',
}

/** DB-GPT category-level icon mapping */
const DBGPT_CATEGORY_ICONS: Record<string, LucideIcon> = {
  trigger: Zap,
  sender: Send,
  llm: Brain,
  conversion: ArrowLeftRight,
  output_parser: FileOutput,
  common: Wrench,
  agent: Bot,
  rag: BookOpenTextIcon,
  database: Database,
  type_converter: Shuffle,
  code: Code2,
  llm_client: Server,
  prompt: MessageSquare,
  embeddings: Layers,
  vector_store: BoxSelect,
  knowledge_graph: GitBranch,
  http_body: Globe,
  storage: HardDrive,
  serializer: FileJson,
  full_text: Search,
}

/** DB-GPT category-level color mapping */
const DBGPT_CATEGORY_COLORS: Record<string, string> = {
  trigger: 'bg-[#FFD89A]',
  sender: 'bg-[#9CE4F4]',
  llm: 'bg-[#D9D7FF]',
  conversion: 'bg-[#BBDBFF]',
  output_parser: 'bg-[#FFCABA]',
  common: 'bg-[#E0E0E0]',
  agent: 'bg-[#FFD89A]',
  rag: 'bg-[#BBDBFF]',
  database: 'bg-[linear-gradient(248deg,#9091FF_14.46%,#4F75FF_85.54%)]',
  type_converter: 'bg-[#EDC9E9]',
  code: 'bg-[#FFCABA]',
  llm_client: 'bg-[#D9D7FF]',
  prompt: 'bg-[#B8EEDF]',
  embeddings: 'bg-[#BBDBFF]',
  vector_store: 'bg-[linear-gradient(248deg,#9091FF_14.46%,#4F75FF_85.54%)]',
  knowledge_graph: 'bg-[#EDC9E9]',
  http_body: 'bg-[#9CE4F4]',
  storage: 'bg-[#E0E0E0]',
  serializer: 'bg-[#E0E0E0]',
  full_text: 'bg-[#B8EEDF]',
}

/** Categories whose icon should render with white text */
const DBGPT_WHITE_TEXT_CATEGORIES = new Set(['database', 'vector_store'])

type NodeLogoType = keyof typeof Icons | 'tool';

type NodeLogoProps = {
  type: NodeLogoType | string;
  className?: string;
  colorStr?: string;
  category?: string;
};

export default function NodeLogo({ type, className = '', colorStr = '', category }: NodeLogoProps) {

  // tool special
  if (type === 'tool') {
    const keys = Object.keys(Colors)
    const _colorKey = keys[parseInt(colorStr.charCodeAt(0) + '', 16) % keys.length]
    return <div className={cn(`${Colors[_colorKey]} rounded-sm p-[5px] text-slate-900`, className)}><Hammer size={14} /></div>
  }

  // 问数节点：优先按 category 呈现，兼容迁移后的非 dbgpt_ 类型
  if (category && (type.startsWith('dbgpt_') || !Icons[type])) {
    const IconComp = DBGPT_CATEGORY_ICONS[category] || Database
    const color = DBGPT_CATEGORY_COLORS[category] || 'bg-[#D9D7FF]'
    const whiteText = DBGPT_WHITE_TEXT_CATEGORIES.has(category) ? 'text-white' : 'text-slate-900'
    return <div className={cn(`${color} ${whiteText} rounded-sm p-[5px]`, className)}><IconComp size={14} /></div>
  }

  const IconComp = Icons[type] || Hammer
  const color = Colors[type] || 'text-gray-950'
  return <div className={cn(`${color} rounded-sm p-[5px] ${['input', 'output', 'base_db'].includes(type) ? 'text-white' : 'text-slate-900'}`, className)}><IconComp size={14} /></div>
}
