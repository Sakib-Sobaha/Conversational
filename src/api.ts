import axios from 'axios';

const client = axios.create({ baseURL: '/api' });

// ── Types ────────────────────────────────────────────────────────────────────

export interface TopSimilarResult {
  rank: number;
  question: string;
  tag: string;
  cosine_similarity: number;
}

export interface TopSimilarResponse {
  input_question: string;
  normalized_question: string;
  top_similar: TopSimilarResult[];
}

export interface ScoreBreakdown {
  sts?: { raw: number; boosted?: number; weight?: number };
  bm25?: { raw: number; boosted?: number; weight?: number };
  combined?: number;
  [key: string]: unknown;
}

export interface BotResponse {
  id: number;
  response: string;
  response_tag: string;
  time_taken: number;
  messages: string;
  is_repeat_again: boolean;
  is_conversation_finished: boolean;
  is_agent_calling: boolean;
  probability: number;
  prediction_source: string;
  user_input: string;
  is_relevant: boolean;
  score_breakdown?: ScoreBreakdown;
  error?: string;
}

export interface DisambigOption {
  option: number;
  question: string;
  tag: string;
  score?: number;
  faiss_matched_question?: string;
}

export interface ResolveBotResponse extends BotResponse {
  is_disambiguation: boolean;
  disambiguation_options: DisambigOption[] | null;
  gap_score?: number | null;
}

// ── API calls ────────────────────────────────────────────────────────────────

export async function getTopSimilar(
  question: string,
  topK: number = 10,
): Promise<TopSimilarResponse> {
  const { data } = await client.post<TopSimilarResponse>(
    '/ec_bot/top_similar/',
    { question, top_k: topK },
  );
  return data;
}

export async function askBot(
  question: string,
  messages: string = '[]',
  chatId: string = 'frontend-session',
): Promise<BotResponse> {
  const { data } = await client.post<BotResponse>('/ec_bot/', {
    question,
    messages,
    chat_id: chatId,
  });
  return data;
}

export async function askBotResolve(
  question: string,
  messages: string = '[]',
  chatId: string = 'frontend-session',
): Promise<ResolveBotResponse> {
  const { data } = await client.post<ResolveBotResponse>('/ec_bot_resolve/', {
    question,
    messages,
    chat_id: chatId,
  });
  return data;
}
