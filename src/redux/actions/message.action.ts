import { sendService } from 'services';

const CONVERSATION_KEY_PREFIX = 'armagaram_conversation:';

const getConversationIdForPhone = async (phone: string, message: string): Promise<string | undefined> => {
  const existing = localStorage.getItem(`${CONVERSATION_KEY_PREFIX}${phone}`);
  if (existing) {
    return existing;
  }
  const created = await sendService.createConversation(message.slice(0, 60));
  const conversationId = created?.id;
  if (conversationId) {
    localStorage.setItem(`${CONVERSATION_KEY_PREFIX}${phone}`, conversationId);
  }
  return conversationId;
};

const getModelId = async (): Promise<string | undefined> => {
  const models = await sendService.getAvailableModels();
  const first = (models ?? [])[0];
  return first?.id;
};

const userMessage = (userMessage, phone, id) => {
  return async (dispatch) => {
    dispatch(sendMessage(userMessage, phone, false));
    const controller = new AbortController();
    let assistantContent = '';
    try {
      const conversationId = await getConversationIdForPhone(phone, userMessage);
      const modelId = await getModelId();
      const result = await sendService.sendChatStream(
        { conversationId, message: userMessage, modelId },
        controller.signal,
        (delta: string) => {
          assistantContent += delta;
        }
      );
      dispatch(sendMessage(assistantContent || result?.content || '', phone, true));
    } catch (err) {
      const errorMessage = err?.response?.data?.error?.message ?? err?.message ?? 'Network error';
      if (controller?.signal?.aborted) {
        dispatch(sendMessage(assistantContent, phone, true));
      } else {
        dispatch(sendMessageFail(errorMessage, 'networkError'));
      }
    }
  };
};
const sendMessage = (message, phone, Permission) => {
  const time = new Date();
  return {
    type: 'user_message',
    phone,
    userMessage: { message, time },
    Permission
  };
};
const sendMessageFail = (err, errStatus) => {
  return { type: 'send_message_fail', openModal: true, err, errStatus };
};
export const messageAction = {
  userMessage
};
