const CACHE_KEY = 'user_data_message';

const JsonStoredData = localStorage.getItem(CACHE_KEY);
let parsedStoredData: any = null;
try {
  parsedStoredData = JsonStoredData ? JSON.parse(JsonStoredData) : null;
} catch (err) {
  parsedStoredData = null;
}
const storedData = { ...(parsedStoredData || { sendPermission: true }), historyLoaded: false };

const saveLocalStorage = (item) => {
  localStorage.setItem(CACHE_KEY, JSON.stringify(item));
  return item;
};

const message = (state = storedData, action) => {
  switch (action.type) {
    case 'user_message':
      return saveLocalStorage({
        ...state,
        [action.phone]: {
          message: [...(state[action.phone]?.message || []), action?.userMessage]
        },
        sendPermission: action.Permission
      });
    case 'history_reset':
      localStorage.removeItem(CACHE_KEY);
      return { sendPermission: true, historyLoaded: false };
    case 'history_loaded': {
      const next = { ...state, sendPermission: true, historyLoaded: true };
      const seenClientKeys = new Set<string>();
      (action.histories || []).forEach((item) => {
        // The backend returns newest first; keep the most recent conversation
        // if a contact somehow has more than one.
        if (seenClientKeys.has(item.clientKey)) {
          return;
        }
        seenClientKeys.add(item.clientKey);
        const existing = next[item.clientKey]?.message ?? [];
        const lastTime = existing.length ? new Date(existing[existing.length - 1].time).getTime() : 0;
        // Do not overwrite a message that arrived while the history request was in flight.
        if (lastTime > action.requestedAt) {
          return;
        }
        next[item.clientKey] = {
          message: (item.messages || [])
            .filter((message) => message.role === 'USER' || message.role === 'ASSISTANT')
            .map((message) => ({ message: message.content, time: message.createdAt, role: message.role }))
        };
      });
      return saveLocalStorage(next);
    }
    case 'history_settled':
      return { ...state, historyLoaded: true };
    case 'send_message_fail':
      return {
        openModal: action?.openModal,
        message: action?.err,
        errStatus: action?.errStatus
      };
    case 'delete_message':
      return;
    default:
      return state;
  }
};
export default message;
