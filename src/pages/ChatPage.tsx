import { useState, useRef, useEffect, useId } from 'react';
import { Send, Bot, User, RefreshCw, CheckCircle2, XCircle, AlertCircle, Clock, Tag, Cpu, BarChart2, ChevronDown, ChevronUp } from 'lucide-react';
import { askBot, type BotResponse } from '../api';

// ── Types ────────────────────────────────────────────────────────────────────
interface Message {
  role: 'user' | 'assistant';
  content: string;
  meta?: BotResponse;
  loading?: boolean;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function tagColor(tag: string): string {
  if (tag.includes('unable') || tag.includes('error')) return 'bg-red-900/40 text-red-300 border border-red-700/40';
  if (tag.includes('goodbye') || tag.includes('closing')) return 'bg-purple-900/40 text-purple-300 border border-purple-700/40';
  if (tag.includes('greet')) return 'bg-teal-900/40 text-teal-300 border border-teal-700/40';
  if (tag.includes('agent')) return 'bg-orange-900/40 text-orange-300 border border-orange-700/40';
  return 'bg-brand-900/40 text-brand-300 border border-brand-700/40';
}

function probabilityColor(p: number): string {
  if (p >= 0.75) return '#22c55e';
  if (p >= 0.5) return '#f59e0b';
  return '#ef4444';
}

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="score-bar-track flex-1">
      <div
        className="score-bar-fill"
        style={{ width: `${Math.min(value * 100, 100)}%`, background: color }}
      />
    </div>
  );
}

function MetaPanel({ meta }: { meta: BotResponse }) {
  const [open, setOpen] = useState(false);
  const prob = meta.probability ?? 0;
  const probColor = probabilityColor(prob);

  return (
    <div className="mt-3 rounded-xl border border-white/[0.07] overflow-hidden text-xs">
      {/* Summary row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-3 py-2 bg-white/[0.03] hover:bg-white/[0.06] transition-colors text-left"
      >
        <span className={`tag-badge ${tagColor(meta.response_tag)}`}>{meta.response_tag}</span>
        <span className="flex items-center gap-1 text-slate-400">
          <Clock size={11} /> {meta.time_taken?.toFixed(2)}s
        </span>
        <span className="flex items-center gap-1" style={{ color: probColor }}>
          <BarChart2 size={11} /> {(prob * 100).toFixed(1)}%
        </span>
        <span className={`ml-auto flex items-center gap-1 ${meta.is_relevant ? 'text-emerald-400' : 'text-red-400'}`}>
          {meta.is_relevant ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
          {meta.is_relevant ? 'Relevant' : 'Not Relevant'}
        </span>
        <span className="text-slate-500 ml-1">{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
      </button>

      {/* Expanded details */}
      {open && (
        <div className="px-3 py-3 space-y-3 bg-white/[0.02] animate-fade-in-up">
          {/* Score breakdown */}
          {meta.score_breakdown && (
            <div>
              <p className="text-slate-500 mb-1.5 font-semibold uppercase tracking-wider text-[10px]">Score Breakdown</p>
              <div className="space-y-1.5">
                {meta.score_breakdown.sts && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 w-20">STS raw</span>
                    <ScoreBar value={meta.score_breakdown.sts.raw} color="#5671f0" />
                    <span className="text-slate-300 w-12 text-right">{meta.score_breakdown.sts.raw?.toFixed(4)}</span>
                  </div>
                )}
                {meta.score_breakdown.sts?.boosted !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 w-20">STS boosted</span>
                    <ScoreBar value={meta.score_breakdown.sts.boosted ?? 0} color="#7a97f8" />
                    <span className="text-slate-300 w-12 text-right">{meta.score_breakdown.sts.boosted?.toFixed(4)}</span>
                  </div>
                )}
                {meta.score_breakdown.bm25 && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 w-20">BM25 raw</span>
                    <ScoreBar value={meta.score_breakdown.bm25.raw} color="#f59e0b" />
                    <span className="text-slate-300 w-12 text-right">{meta.score_breakdown.bm25.raw?.toFixed(4)}</span>
                  </div>
                )}
                {meta.score_breakdown.combined !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 w-20">Combined</span>
                    <ScoreBar value={meta.score_breakdown.combined} color={probColor} />
                    <span className="w-12 text-right font-semibold" style={{ color: probColor }}>
                      {meta.score_breakdown.combined?.toFixed(4)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Key fields grid */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: Cpu, label: 'Prediction Source', value: meta.prediction_source },
              { icon: Tag, label: 'Response Tag', value: meta.response_tag },
              { icon: AlertCircle, label: 'Repeat Again', value: String(meta.is_repeat_again) },
              { icon: AlertCircle, label: 'Conv. Finished', value: String(meta.is_conversation_finished) },
              { icon: AlertCircle, label: 'Agent Calling', value: String(meta.is_agent_calling) },
              { icon: BarChart2, label: 'Probability (STS)', value: `${(prob * 100).toFixed(2)}%` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="glass-light rounded-lg px-2.5 py-2">
                <div className="flex items-center gap-1.5 text-slate-500 mb-0.5">
                  <Icon size={10} />
                  <span className="uppercase tracking-wider text-[9px]">{label}</span>
                </div>
                <p className="text-slate-200 font-medium truncate">{value}</p>
              </div>
            ))}
          </div>

          {/* User input mapping */}
          {meta.user_input && (
            <div className="glass-light rounded-lg px-2.5 py-2">
              <p className="text-slate-500 uppercase tracking-wider text-[9px] mb-1">Query Mapping</p>
              <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{meta.user_input}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-1.5 items-center px-4 py-3">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  );
}

function ChatBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';

  return (
    <div className={`flex gap-3 animate-fade-in-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white
          ${isUser
            ? 'bg-gradient-to-br from-brand-500 to-brand-700'
            : 'bg-gradient-to-br from-slate-600 to-slate-800 border border-white/10'
          }`}
      >
        {isUser ? <User size={14} /> : <Bot size={14} />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed
            ${isUser
              ? 'bg-gradient-to-br from-brand-600 to-brand-700 text-white rounded-tr-sm'
              : 'glass text-slate-100 rounded-tl-sm'
            }`}
        >
          {msg.loading ? (
            <TypingIndicator />
          ) : (
            <div
              className="prose-answer whitespace-pre-wrap"
              dangerouslySetInnerHTML={{
                __html: msg.content.replace(/\n/g, '<br/>'),
              }}
            />
          )}
        </div>

        {/* Meta panel for assistant messages */}
        {!isUser && !msg.loading && msg.meta && (
          <div className="w-full">
            <MetaPanel meta={msg.meta} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hello! I\'m the EC FAQ Bot. Ask me anything about electoral commission processes, requirements, or procedures.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiMessages, setApiMessages] = useState('[]');
  const chatId = useId();
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const question = input.trim();
    if (!question || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setMessages(prev => [...prev, { role: 'assistant', content: '', loading: true }]);
    setLoading(true);

    try {
      const result = await askBot(question, apiMessages, chatId);
      setApiMessages(result.messages ?? '[]');
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'assistant',
          content: result.response ?? result.error ?? 'No response received.',
          meta: result,
        };
        return next;
      });
    } catch (err) {
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'assistant',
          content: 'Failed to reach the API. Make sure the server is running on port 8002.',
        };
        return next;
      });
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Hello! I\'m the EC FAQ Bot. Ask me anything about electoral commission processes, requirements, or procedures.',
      },
    ]);
    setApiMessages('[]');
    setInput('');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)]">
      {/* Header */}
      <div className="glass border-b border-white/[0.06] px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white">FAQ Chat</h1>
          <p className="text-xs text-slate-400 mt-0.5">Powered by <code className="text-brand-400 bg-brand-900/30 px-1 rounded">POST /ec_bot/</code></p>
        </div>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] transition-colors border border-white/[0.06]"
        >
          <RefreshCw size={13} />
          New Chat
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-5">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.map((msg, i) => (
            <ChatBubble key={i} msg={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area */}
      <div className="glass border-t border-white/[0.06] px-4 py-4">
        <div className="max-w-3xl mx-auto flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
              rows={1}
              className="input-field resize-none min-h-[48px] max-h-40 leading-relaxed"
              style={{ height: 'auto' }}
              onInput={e => {
                const el = e.currentTarget;
                el.style.height = 'auto';
                el.style.height = Math.min(el.scrollHeight, 160) + 'px';
              }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="btn-primary flex items-center justify-center w-12 h-12 rounded-xl flex-shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-600 mt-2">
          Multi-turn conversation · responses include full metadata
        </p>
      </div>
    </div>
  );
}
