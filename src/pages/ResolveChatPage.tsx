import { useState, useRef, useEffect, useId } from 'react';
import {
  Send, Bot, User, RefreshCw, CheckCircle2, XCircle, AlertCircle,
  Clock, Tag, Cpu, BarChart2, ChevronDown, ChevronUp, Shuffle,
} from 'lucide-react';
import { askBotResolve, type ResolveBotResponse, type DisambigOption } from '../api';

// ── Types ────────────────────────────────────────────────────────────────────
interface Message {
  role: 'user' | 'assistant';
  content: string;
  meta?: ResolveBotResponse;
  loading?: boolean;
  disambigOptions?: DisambigOption[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function tagColor(tag: string): string {
  if (tag.includes('unable') || tag.includes('error')) return 'bg-red-900/40 text-red-300 border border-red-700/40';
  if (tag.includes('goodbye') || tag.includes('closing')) return 'bg-purple-900/40 text-purple-300 border border-purple-700/40';
  if (tag.includes('greet')) return 'bg-teal-900/40 text-teal-300 border border-teal-700/40';
  if (tag.includes('agent')) return 'bg-orange-900/40 text-orange-300 border border-orange-700/40';
  if (tag === 'disambiguation_prompt') return 'bg-amber-900/40 text-amber-300 border border-amber-700/40';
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

function MetaPanel({ meta }: { meta: ResolveBotResponse }) {
  const [open, setOpen] = useState(false);
  const prob = meta.probability ?? 0;
  const probColor = probabilityColor(prob);

  return (
    <div className="mt-3 rounded-xl border border-white/[0.07] overflow-hidden text-xs">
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
        {meta.is_disambiguation && (
          <span className="flex items-center gap-1 text-amber-400">
            <Shuffle size={11} /> Disambig
          </span>
        )}
        <span className={`ml-auto flex items-center gap-1 ${meta.is_relevant ? 'text-emerald-400' : 'text-red-400'}`}>
          {meta.is_relevant ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
          {meta.is_relevant ? 'Relevant' : 'Not Relevant'}
        </span>
        <span className="text-slate-500 ml-1">{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
      </button>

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

          {/* Disambiguation options detail */}
          {meta.is_disambiguation && meta.disambiguation_options && (
            <div>
              <p className="text-slate-500 mb-1.5 font-semibold uppercase tracking-wider text-[10px]">
                Disambiguation Options
                {meta.gap_score != null && (
                  <span className="ml-2 normal-case text-slate-400">
                    gap: <span className="text-amber-300 font-mono">{meta.gap_score.toFixed(4)}</span>
                  </span>
                )}
              </p>
              <div className="space-y-1.5">
                {meta.disambiguation_options.map(opt => (
                  <div key={opt.option} className="glass-light rounded-lg px-2.5 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-amber-400 font-bold text-[10px]">Option {opt.option}</span>
                      <span className={`tag-badge border ${tagColor(opt.tag)}`}>{opt.tag}</span>
                      {opt.score != null && (
                        <span className="ml-auto text-slate-400 font-mono text-[9px]">
                          {opt.score.toFixed(4)}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-300 leading-relaxed">{opt.question}</p>
                    {opt.faiss_matched_question && (
                      <p className="text-slate-500 text-[9px] mt-0.5">FAISS: {opt.faiss_matched_question}</p>
                    )}
                  </div>
                ))}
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
              { icon: BarChart2, label: 'Probability', value: `${(prob * 100).toFixed(2)}%` },
              ...(!meta.is_disambiguation && meta.gap_score != null
                ? [{ icon: Shuffle, label: 'Gap Score', value: meta.gap_score.toFixed(4) }]
                : []),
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

// ── Disambiguation option buttons ────────────────────────────────────────────
function DisambigButtons({
  options,
  onSelect,
  disabled,
}: {
  options: DisambigOption[];
  onSelect: (choice: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mt-3 space-y-2">
      <p className="text-[10px] text-amber-400 uppercase tracking-wider font-semibold flex items-center gap-1">
        <Shuffle size={10} /> Pick the closest match
      </p>
      {options.map(opt => (
        <button
          key={opt.option}
          disabled={disabled}
          onClick={() => onSelect(String(opt.option))}
          className="w-full text-left glass-light rounded-xl px-4 py-3 border border-amber-700/20 hover:border-amber-500/40 hover:bg-amber-900/10 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-md bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold group-hover:bg-amber-500/30 transition-colors">
              {opt.option}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-slate-200 text-sm leading-snug">{opt.question}</p>
              <span className={`inline-block mt-1 tag-badge border ${tagColor(opt.tag)}`}>
                <Tag size={9} className="mr-1 inline" />
                {opt.tag}
              </span>
            </div>
          </div>
        </button>
      ))}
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

function ChatBubble({
  msg,
  onDisambigSelect,
  disambigDisabled,
}: {
  msg: Message;
  onDisambigSelect: (choice: string) => void;
  disambigDisabled: boolean;
}) {
  const isUser = msg.role === 'user';

  return (
    <div className={`flex gap-3 animate-fade-in-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white
          ${isUser
            ? 'bg-gradient-to-br from-brand-500 to-brand-700'
            : 'bg-gradient-to-br from-slate-600 to-slate-800 border border-white/10'
          }`}
      >
        {isUser ? <User size={14} /> : <Bot size={14} />}
      </div>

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
              dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br/>') }}
            />
          )}
        </div>

        {/* Disambiguation option buttons */}
        {!isUser && !msg.loading && msg.disambigOptions && msg.disambigOptions.length > 0 && (
          <div className="w-full">
            <DisambigButtons
              options={msg.disambigOptions}
              onSelect={onDisambigSelect}
              disabled={disambigDisabled}
            />
          </div>
        )}

        {/* Meta panel */}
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
export default function ResolveChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hello! I\'m the EC Bot with Disambiguation. When your question matches two similar topics, I\'ll ask you to clarify. Ask me anything.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiMessages, setApiMessages] = useState('[]');
  // Track whether the last bot message had a disambiguation prompt (to disable buttons after user picks)
  const [disambigResolved, setDisambigResolved] = useState(false);
  const chatId = useId();
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (question: string) => {
    if (!question.trim() || loading) return;

    setDisambigResolved(false);
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setMessages(prev => [...prev, { role: 'assistant', content: '', loading: true }]);
    setLoading(true);

    try {
      const result = await askBotResolve(question, apiMessages, chatId);
      setApiMessages(result.messages ?? '[]');

      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'assistant',
          content: result.response ?? result.error ?? 'No response received.',
          meta: result,
          disambigOptions: result.is_disambiguation && result.disambiguation_options
            ? result.disambiguation_options
            : undefined,
        };
        return next;
      });
    } catch {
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

  const handleSend = () => {
    const question = input.trim();
    if (!question) return;
    setInput('');
    sendMessage(question);
  };

  const handleDisambigSelect = (choice: string) => {
    setDisambigResolved(true);
    sendMessage(choice);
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
        content: 'Hello! I\'m the EC Bot with Disambiguation. When your question matches two similar topics, I\'ll ask you to clarify. Ask me anything.',
      },
    ]);
    setApiMessages('[]');
    setInput('');
    setDisambigResolved(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)]">
      {/* Header */}
      <div className="glass border-b border-white/[0.06] px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <Shuffle size={18} className="text-amber-400" />
            Resolve Chat
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Powered by <code className="text-amber-400 bg-amber-900/20 px-1 rounded">POST /ec_bot_resolve/</code>
            {' '}· disambiguation when top-2 candidates are within 0.002 score gap
          </p>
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
          {messages.map((msg, i) => {
            const isLastBotMsg = msg.role === 'assistant' && i === messages.length - 1;
            const buttonsDisabled = loading || disambigResolved || !isLastBotMsg;
            return (
              <ChatBubble
                key={i}
                msg={msg}
                onDisambigSelect={handleDisambigSelect}
                disambigDisabled={buttonsDisabled}
              />
            );
          })}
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
              placeholder="Ask a question… or type 1 / 2 to select a disambiguation option"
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
          Disambiguation-aware · click option buttons or type 1 / 2 to resolve ambiguous queries
        </p>
      </div>
    </div>
  );
}
