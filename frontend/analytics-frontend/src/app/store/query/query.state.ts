export interface QueryHistoryItem {
  id: string;
  query: string;
  timestamp: string;
  success: boolean;
  message?: string;
}

export interface QueryState {
  currentQuery: string;
  isProcessing: boolean;
  history: QueryHistoryItem[];
  lastError: string | null;
  lastMessage: string | null;
}

export const initialQueryState: QueryState = {
  currentQuery: '',
  isProcessing: false,
  history: [],
  lastError: null,
  lastMessage: null
};
