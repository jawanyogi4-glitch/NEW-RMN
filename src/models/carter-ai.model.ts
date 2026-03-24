//Document related models
export type DocumentType = 'html' | 'pdf' | 'docx' | 'txt' | 'other';

export interface Document {
  id: number;
  title: string;
  description: string;
  reference: string;
  user_id: number;
  sync_id: string;
  document_type_details: string;
  document_type?: DocumentType;
  created_at: string;
  updated_at: string;

  collections?: Collection[];
}

export interface DocumentCreateInput {
  titles: string[];
  descriptions?: string[];
  references: string[];
  document_type_details?: string;
  files?: File[];
  collection_ids?: number[];
  scrape_images?: boolean;
  min_height?: number;
  min_width?: number;
}

// Chunk related models
export type Chunk = {
  id: number;
  text: string;
  document_title: string;
  document_reference: string;
  document_type: DocumentType;
  chunk_id: number;
  document_id: number;
};

//User related models
export type UserType = 'regular' | 'admin' | 'view_only_admin' | 'super_admin';

//Agent related types
export interface Example {
  content: string;
}

export interface Agent {
  id: number;
  name: string;
  description: string;
  model: string;
  prompt?: string;
  user_id: number;
  created_at: string;
  updated_at?: string;
  rag_num_chunks?: number;
  rag_chunk_expansion?: number;
  similarity_weight?: number;
  max_agent_turns?: number;
  use_images: boolean;
  use_cag?: boolean;
  example1?: Example;
  example2?: Example;
  example3?: Example;
  example4?: Example;
  created_by_id?: number;
  updated_by_id?: number;
  collections?: Collection[];
}

//Collection related types
export interface Collection {
  id: number;
  title: string;
  sync_id: string;
  description: string;
  user_id: number;
  created_at: string;
  updated_at: string;

  agents?: Agent[];
}


export interface CollectionCreateInput {
  title: string;
  description?: string;
  session_id?: number;
}

//Document related types
export interface Document {
  id: number;
  title: string;
  description: string;
  reference: string;
  user_id: number;
  sync_id: string;
  document_type_details: string;
  document_type?: DocumentType;
  created_at: string;
  updated_at: string;

  collections?: Collection[];
}

//Chat related models
export interface Message {
  id: number;
  content: string;
  sender_id: number;
  session_id: number;
  created_at: string;
  updated_at: string;
  is_helpful: boolean | null;
   user_type?: string;
  message_by?: 'HUMAN' | 'AGENT';
  agent_type?: string;
  prompted_by?: number | null;
  referenced_documents?: number[];
  metadata?: Record<string, unknown>;
  progress?: ProgressItem[];
}
export interface MessageUpdateData {
  is_helpful?: boolean | null;
  content?: string;
  id: number;
}

export type ProgressItem = {
  action: {
    tool: string;
    retrieved_documents: Document[];
    [key: string]: unknown;
  };
  thought: string;
  task: string;
};

//LLM related models
/**
 * A chunk of the response from this server to its clients
 */
export interface LLMMessageStreamChunk {
  message_id?: number;
  session_id: number;
  chunk: string;
  index: number;
  isTerminated: boolean;
}

export interface LLMMessageRequest {
  message: string;
  session_id?: number | null;
  collection_ids?: number[];
}


//Session related models
export interface Session {
  id: number;
  title: string;
  user_id: number;
  bookmarked: boolean;
  created_at: string;
  updated_at: string;
  collection_id: number;
  document_names: string[];
}
export interface SessionCreateInput {
  title: string;
  messages?: {
    content: string;
    role: string;
  }[];
}
export interface SessionUpdateInput {
  title?: string;
  bookmarked?: boolean;
}
