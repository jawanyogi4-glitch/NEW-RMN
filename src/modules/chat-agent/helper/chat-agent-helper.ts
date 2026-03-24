export enum ChatAgentTabType {
  HOME = 'home',
  MESSAGES = 'messages',
  HELP = 'help',
}

export enum ChatAgentRole {
  USER = 'user',
  ASSISTANT = 'assistant',
}

export interface ChatThreadListType {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMetadata {
  pageNo: number;
  pageSize: number;
  totalRecords: number;
}

export interface ChatThreadsResponse {
  data: ChatThreadListType[];
  pagination: PaginationMetadata;
}

export interface ChatMessageType {
  content: string;
  createdAt: string;
  downVoted: boolean;
  feedback: string | null;
  format: string;
  id: string;
  role: ChatAgentRole;
  sessionId: string | null;
  threadId: string;
  traceId: string | null;
  upVoted: boolean;
}

export const CHAT_SUGGESTED_ACTIONS = [
  'Help me get started',
  'Create a new campaign ',
  'Share analysis for top 5 campaigns by impressions ',
  'Analyze the Ad Spend Trend for the last month ',
  'Analyze the overall performance of my Ads for the past 30 days',
];

export type ChatAgentErrorType = {
  messageId: string;
  error: AgentErrorType;
} | null;

export type AgentErrorType = {
  timestamp: string;
  message: string;
  status: number;
  agent?: string;
};
