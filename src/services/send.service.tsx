import axios from 'axios';

const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
const api = axios.create({
  baseURL: `${baseURL}/api/v1`,
  timeout: 60_000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('armagaram_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error && error.response && error.response.status === 401) {
      localStorage.removeItem('armagaram_access_token');
    }
    return Promise.reject(error);
  }
);

const getAccessToken = (): string | null => localStorage.getItem('armagaram_access_token');
const setAccessToken = (token: string) => localStorage.setItem('armagaram_access_token', token);
const clearAccessToken = () => localStorage.removeItem('armagaram_access_token');

export interface SendChatPayload {
  conversationId?: string;
  message: string;
  modelId?: string;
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
  getAvailableModels: async (): Promise<any[]> => {
    const response = await api.get<{ models?: any[] }>('/ai/models');
    return response.data?.models ?? [];
  },
  createConversation: async (title?: string): Promise<{ id: string }> => {
    const response = await api.post<{ id: string }>('/conversations', { title });
    return response.data;
  },
  getConversation: async (id: string): Promise<any> => {
    const response = await api.get<{ id: string }>(`/conversations/${id}`);
    return response.data;
  },
  getConversationMessages: async (conversationId: string): Promise<{ conversationId: string; messages: any[] }> => {
    const response = await api.get<{ conversationId: string; messages: any[] }>(
      `/conversations/${conversationId}/messages`
    );
    return response.data;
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
    const response = await fetch(`${baseURL}/api/v1/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {})
      },
      body: JSON.stringify({ ...payload, stream: true }),
      signal
    });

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
