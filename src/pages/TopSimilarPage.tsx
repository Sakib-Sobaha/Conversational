import { useState } from 'react';
import { Search, Filter, Tag, BarChart2, Hash, ChevronDown, ChevronUp, Loader2, AlertTriangle, Trophy } from 'lucide-react';
import { getTopSimilar, type TopSimilarResult, type TopSimilarResponse } from '../api';

// ── Helpers ──────────────────────────────────────────────────────────────────
function similarityColor(s: number): string {
  if (s >= 0.85) return '#22c55e';
  if (s >= 0.70) return '#84cc16';
  if (s >= 0.55) return '#f59e0b';
  if (s >= 0.40) return '#f97316';
  return '#ef4444';
}

function similarityLabel(s: number): string {
  if (s >= 0.85) return 'Very High';
  if (s >= 0.70) return 'High';
  if (s >= 0.55) return 'Moderate';
  if (s >= 0.40) return 'Low';
  return 'Very Low';
}

function tagColor(tag: string): string {
  const palette: Record<string, string> = {
    unable_to_answer: 'bg-red-900/40 text-red-300 border-red-700/40',
    greetings: 'bg-teal-900/40 text-teal-300 border-teal-700/40',
    goodbye: 'bg-purple-900/40 text-purple-300 border-purple-700/40',
    agent_calling: 'bg-orange-900/40 text-orange-300 border-orange-700/40',
  };
  if (palette[tag]) return palette[tag];
  if (tag.includes('consulate') || tag.includes('foreign')) return 'bg-cyan-900/40 text-cyan-300 border-cyan-700/40';
  if (tag.includes('visa') || tag.includes('passport')) return 'bg-violet-900/40 text-violet-300 border-violet-700/40';
  if (tag.includes('form') || tag.includes('document')) return 'bg-amber-900/40 text-amber-300 border-amber-700/40';
  return 'bg-brand-900/40 text-brand-300 border-brand-700/40';
}

function rankMedal(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

// ── Result card ──────────────────────────────────────────────────────────────
function ResultCard({
  result,
  threshold,
  index,
}: {
  result: TopSimilarResult;
  threshold: number;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const color = similarityColor(result.cosine_similarity);
  const pct = Math.round(result.cosine_similarity * 100);
  const belowThreshold = result.cosine_similarity < threshold;

  return (
    <div
      className={`glass rounded-2xl overflow-hidden transition-all duration-300 animate-fade-in-up ${
        belowThreshold ? 'opacity-40 grayscale' : ''
      }`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        {/* Rank */}
        <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.07] flex items-center justify-center font-bold text-sm">
          {rankMedal(result.rank)}
        </div>

        {/* Question */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-100 leading-snug">
            {result.question}
          </p>
        </div>

        {/* Similarity score badge */}
        <div
          className="flex-shrink-0 flex flex-col items-end gap-1"
          title={`Cosine similarity: ${result.cosine_similarity}`}
        >
          <span className="font-bold text-base tabular-nums" style={{ color }}>
            {(result.cosine_similarity).toFixed(4)}
          </span>
          <span className="text-[10px]" style={{ color }}>{similarityLabel(result.cosine_similarity)}</span>
        </div>
      </div>

      {/* Score bar */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-2">
          <div className="score-bar-track flex-1">
            <div
              className="score-bar-fill"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${color}88, ${color})`,
              }}
            />
          </div>
          <span className="text-xs tabular-nums" style={{ color }}>{pct}%</span>
        </div>

        {/* Threshold indicator */}
        {threshold > 0 && (
          <div className="relative h-1 mt-1">
            <div
              className="absolute top-0 bottom-0 w-px bg-white/30"
              style={{ left: `${threshold * 100}%` }}
              title={`Threshold: ${threshold}`}
            />
          </div>
        )}
      </div>

      {/* Tag + expand */}
      <div
        className="px-4 pb-3 flex items-center gap-2 cursor-pointer"
        onClick={() => setExpanded(v => !v)}
      >
        <span className={`tag-badge border ${tagColor(result.tag)}`}>
          <Tag size={9} className="mr-1" />
          {result.tag}
        </span>
        {belowThreshold && (
          <span className="flex items-center gap-1 text-[10px] text-amber-400">
            <AlertTriangle size={10} /> Below threshold
          </span>
        )}
        <span className="ml-auto text-slate-500 hover:text-slate-300 transition-colors">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </div>

      {/* Expanded raw detail */}
      {expanded && (
        <div className="border-t border-white/[0.06] px-4 py-3 animate-fade-in-up">
          <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-2 font-semibold">Raw Details</p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="glass-light rounded-lg px-2.5 py-2">
              <p className="text-slate-500 text-[9px] uppercase mb-0.5">Rank</p>
              <p className="text-slate-200 font-semibold">{result.rank}</p>
            </div>
            <div className="glass-light rounded-lg px-2.5 py-2">
              <p className="text-slate-500 text-[9px] uppercase mb-0.5">Cosine Sim.</p>
              <p className="font-semibold tabular-nums" style={{ color }}>{result.cosine_similarity}</p>
            </div>
            <div className="glass-light rounded-lg px-2.5 py-2">
              <p className="text-slate-500 text-[9px] uppercase mb-0.5">Tag</p>
              <p className="text-slate-200 font-semibold truncate">{result.tag}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Summary bar ──────────────────────────────────────────────────────────────
function SummaryBar({ data, threshold }: { data: TopSimilarResponse; threshold: number }) {
  const results = data.top_similar;
  const above = results.filter(r => r.cosine_similarity >= threshold).length;
  const avg = results.reduce((s, r) => s + r.cosine_similarity, 0) / results.length;
  const best = results[0];
  const tags = [...new Set(results.map(r => r.tag))];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      {[
        { icon: Hash, label: 'Results', value: results.length, color: '#5671f0' },
        { icon: Trophy, label: 'Above Threshold', value: `${above} / ${results.length}`, color: '#22c55e' },
        { icon: BarChart2, label: 'Avg Similarity', value: `${(avg * 100).toFixed(1)}%`, color: similarityColor(avg) },
        { icon: Tag, label: 'Unique Tags', value: tags.length, color: '#f59e0b' },
      ].map(({ icon: Icon, label, value, color }) => (
        <div key={label} className="glass rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}22` }}>
            <Icon size={16} style={{ color }} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</p>
            <p className="text-white font-bold text-lg leading-tight">{value}</p>
          </div>
        </div>
      ))}
      {/* Best match */}
      <div className="glass rounded-xl px-4 py-3 col-span-2 md:col-span-4 flex flex-wrap items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-yellow-400/10">
          <span className="text-lg">🥇</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-0.5">Best Match</p>
          <p className="text-slate-200 text-sm font-medium truncate">{best.question}</p>
        </div>
        <span className={`tag-badge border ${tagColor(best.tag)}`}>{best.tag}</span>
        <span className="font-bold tabular-nums text-sm" style={{ color: similarityColor(best.cosine_similarity) }}>
          {(best.cosine_similarity * 100).toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TopSimilarPage() {
  const [question, setQuestion] = useState('');
  const [topK, setTopK] = useState(10);
  const [threshold, setThreshold] = useState(0.5);
  const [tagFilter, setTagFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TopSimilarResponse | null>(null);
  const [error, setError] = useState('');

  const allTags = result
    ? [...new Set(result.top_similar.map(r => r.tag))].sort()
    : [];

  const filtered = result
    ? result.top_similar.filter(
        r => !tagFilter || r.tag === tagFilter,
      )
    : [];

  const handleSearch = async () => {
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    setTagFilter('');
    try {
      const data = await getTopSimilar(q, topK);
      setResult(data);
    } catch {
      setError('Failed to reach the API. Make sure the server is running on port 8002.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Top Similar Questions</h1>
        <p className="text-slate-400 text-sm">
          Find the most semantically similar questions using FAISS vector search.
          Powered by <code className="text-brand-400 bg-brand-900/30 px-1 rounded">POST /ec_bot/top_similar/</code>
        </p>
      </div>

      {/* Controls card */}
      <div className="glass rounded-2xl p-5 mb-6 space-y-4">
        {/* Question input */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Your Question
          </label>
          <div className="flex gap-3">
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="e.g. How do I register to vote?"
              className="input-field flex-1"
            />
            <button
              onClick={handleSearch}
              disabled={loading || !question.trim()}
              className="btn-primary flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm flex-shrink-0"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              Search
            </button>
          </div>
        </div>

        {/* Parameters row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Top K */}
          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              <span className="flex items-center gap-1.5"><Hash size={11} /> Top K Results</span>
              <span className="text-brand-400 font-bold normal-case">{topK}</span>
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={topK}
              onChange={e => setTopK(Number(e.target.value))}
              className="w-full accent-brand-500 h-1.5 rounded-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-600 mt-1">
              <span>1</span><span>20</span>
            </div>
          </div>

          {/* Probability threshold */}
          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              <span className="flex items-center gap-1.5"><Filter size={11} /> Similarity Threshold</span>
              <span className="font-bold normal-case" style={{ color: similarityColor(threshold) }}>
                {threshold.toFixed(2)}
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={threshold}
              onChange={e => setThreshold(Number(e.target.value))}
              className="w-full accent-brand-500 h-1.5 rounded-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-600 mt-1">
              <span>0.0</span><span>1.0</span>
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 glass rounded-xl px-4 py-3 mb-6 border border-red-700/30 text-red-300 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass rounded-2xl h-20 shimmer-bg" />
          ))}
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <>
          {/* Meta info */}
          <div className="glass-light rounded-xl px-4 py-2.5 mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span>
              Query: <span className="text-slate-200 font-medium">"{result.input_question}"</span>
            </span>
            <span>
              Normalized: <span className="text-slate-300">"{result.normalized_question}"</span>
            </span>
          </div>

          {/* Summary */}
          <SummaryBar data={result} threshold={threshold} />

          {/* Tag filter */}
          {allTags.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setTagFilter('')}
                className={`tag-badge border text-xs px-3 py-1 transition-all ${
                  !tagFilter
                    ? 'bg-brand-600/40 text-brand-200 border-brand-500/50'
                    : 'bg-white/[0.04] text-slate-400 border-white/10 hover:border-white/20'
                }`}
              >
                All tags ({result.top_similar.length})
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setTagFilter(tag === tagFilter ? '' : tag)}
                  className={`tag-badge border text-xs px-3 py-1 transition-all ${
                    tagFilter === tag
                      ? `${tagColor(tag)}`
                      : 'bg-white/[0.04] text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  {tag} ({result.top_similar.filter(r => r.tag === tag).length})
                </button>
              ))}
            </div>
          )}

          {/* Result cards */}
          <div className="space-y-3">
            {filtered.map((r, i) => (
              <ResultCard key={r.rank} result={r} threshold={threshold} index={i} />
            ))}
          </div>

          {filtered.length === 0 && tagFilter && (
            <div className="text-center text-slate-500 py-12">
              No results match the selected tag filter.
            </div>
          )}
        </>
      )}

      {/* Empty state */}
      {!result && !loading && !error && (
        <div className="text-center py-20 text-slate-600">
          <Search size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium text-slate-500">Enter a question to find similar matches</p>
          <p className="text-sm mt-1">Results will show cosine similarity scores, tags, and ranking</p>
        </div>
      )}
    </div>
  );
}
