import axios from 'axios';

const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const ACCESS_TOKEN_KEY = 'armagaram_access_token';
const REFRESH_TOKEN_KEY = 'armagaram_refresh_token';
const CHAT_CACHE_KEY = 'user_data_message';
const UNAUTHORIZED_EVENT = 'armagaram:unauthorized';

const api = axios.create({
  baseURL: `${baseURL}/api/v1`,
  timeout: 60_000
});

const getAccessToken = (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY);
const setAccessToken = (token: string) => localStorage.setItem(ACCESS_TOKEN_KEY, token);
const clearAccessToken = () => localStorage.removeItem(ACCESS_TOKEN_KEY);

const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY);
const setRefreshToken = (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token);
const clearRefreshToken = () => localStorage.removeItem(REFRESH_TOKEN_KEY);

const clearChatCache = () => {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(CHAT_CACHE_KEY);
  }
};

const clearSession = () => {
  clearAccessToken();
  clearRefreshToken();
  clearChatCache();
};

const notifyUnauthorized = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
};

export interface AuthResult {
  user?: unknown;
  accessToken: string;
  refreshToken?: string;
}

const storeTokenPair = (data): AuthResult => {
  if (!data || !data.accessToken) {
    throw new Error('Authentication failed: no access token returned');
  }
  setAccessToken(data.accessToken);
  if (data.refreshToken) {
    setRefreshToken(data.refreshToken);
  }
  return data as AuthResult;
};

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSession();
    notifyUnauthorized();
    return null;
  }
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await axios.post(`${baseURL}/api/v1/auth/refresh`, { refreshToken });
        return storeTokenPair(response.data).accessToken;
      } catch (error) {
        const status = error?.response?.status;
        if (status === 400 || status === 401) {
          clearSession();
          notifyUnauthorized();
        }
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
};

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    if (error?.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        originalRequest.headers = {
          ...(originalRequest.headers ?? {}),
          Authorization: `Bearer ${token}`
        };
        return api(originalRequest);
      }
    }
    return Promise.reject(error);
  }
);

export interface SendChatPayload {
  conversationId?: string;
  clientKey?: string;
  character?: { name?: string; username?: string; bio?: string };
  message: string;
}

export interface ChatHistoryMessage {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface ChatHistory {
  conversationId: string;
  clientKey: string;
  messages: ChatHistoryMessage[];
}

export interface SendChatResult {
  content: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  finishReason?: string;
}

export const sendService = {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
  getRefreshToken,
  isAuthenticated: (): boolean => Boolean(getAccessToken()),
  login: async (email: string, password: string): Promise<AuthResult> => {
    const response = await axios.post(`${baseURL}/api/v1/auth/login`, { email, password });
    clearChatCache();
    return storeTokenPair(response.data);
  },
  register: async (email: string, password: string, name?: string): Promise<AuthResult> => {
    const response = await axios.post(`${baseURL}/api/v1/auth/register`, { email, password, name });
    clearChatCache();
    return storeTokenPair(response.data);
  },
  logout: async (): Promise<void> => {
    const refreshToken = getRefreshToken();
    try {
      if (getAccessToken()) {
        await api.post('/auth/logout', refreshToken ? { refreshToken } : {});
      }
    } catch (error) {
      // ignore logout failures and clear the local session regardless
    } finally {
      clearSession();
    }
  },
  createConversation: async (title?: string): Promise<{ id: string }> => {
    const response = await api.post<{ id: string }>('/conversations', { title });
    return response.data;
  },
  getConversation: async (id: string): Promise<any> => {
    const response = await api.get<{ id: string }>(`/conversations/${id}`);
    return response.data;
  },
  getConversationMessages: async (
    conversationId: string
  ): Promise<{ conversationId: string; messages: any[] }> => {
    const response = await api.get<{ conversationId: string; messages: any[] }>(
      `/conversations/${conversationId}/messages`
    );
    return response.data;
  },
  getChatHistory: async (clientKey?: string): Promise<ChatHistory[]> => {
    const response = await api.get<{ histories: ChatHistory[] }>('/conversations/history', {
      params: clientKey ? { clientKey } : undefined
    });
    return response.data?.histories ?? [];
  },
  linkChatHistory: async (
    links: { clientKey: string; conversationId: string }[]
  ): Promise<number> => {
    const response = await api.post<{ linked: number }>('/conversations/history/link', { links });
    return response.data?.linked ?? 0;
  },
  getUsage: async (): Promise<any> => {
    const response = await api.get<{ usage?: any }>('/usage/me');
    return response.data?.usage;
  },
  sendChatStream: async (
    payload: SendChatPayload,
    signal?: AbortSignal,
    onDelta?: (delta: string) => void
  ): Promise<SendChatResult> => {
    const performRequest = (token: string | null) =>
      fetch(`${baseURL}/api/v1/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ ...payload, stream: true }),
        signal
      });

    let response = await performRequest(getAccessToken());
    if (response.status === 401) {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) {
        response = await performRequest(refreshedToken);
      }
    }

    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const errorBody = await response.json();
        errorMessage = errorBody?.error?.message ?? errorMessage;
      } catch (error) {
        // ignore body parse failures and keep the default message
      }
      throw new Error(errorMessage);
    }

    const reader = (response.body as any)?.getReader?.();
    if (!reader) {
      throw new Error('Streaming response body is not available');
    }

    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let content = '';
    let usage: SendChatResult['usage'];
    let finishReason: string | undefined;
    let streamError: { code?: string; message?: string } | undefined;

    const consumeStream = async () => {
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? '';
        for (const block of blocks) {
          const lines = block.split(/\r?\n/);
          let eventType: string | undefined;
          let dataStr = '';
          for (const line of lines) {
            const lower = line.toLowerCase();
            if (lower.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (lower.startsWith('data:')) {
              dataStr = line.slice(5).trim();
            }
          }
          if (!eventType || !dataStr) {
            continue;
          }
          const event = JSON.parse(dataStr);
          if (event?.type === 'content_delta') {
            content += event.delta;
            if (onDelta) {
              onDelta(event.delta);
            }
          } else if (event?.type === 'message_complete') {
            finishReason = event.finishReason;
            usage = event.usage;
          } else if (event?.type === 'usage') {
            usage = event.usage;
          } else if (event?.type === 'error') {
            streamError = event.error;
            break;
          }
        }
        if (streamError) {
          break;
        }
      }
    };

    await consumeStream();

    if (streamError) {
      throw new Error(streamError.message ?? 'AI stream error');
    }

    return { content, usage, finishReason };
  }
};
