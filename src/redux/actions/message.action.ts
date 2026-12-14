import { sendService } from 'services';
import { profileData } from '../../assets';
import { modalAction } from './modal.action';
import { selectedProfile } from './selectedProfile.action';
import { singleProfileAction } from './singleProfile.action';

const LEGACY_CONVERSATION_PREFIX = 'armagaram_conversation:';

/**
 * Older builds stored a phone -> conversationId map in localStorage. Collect
 * those links so they can be claimed by the current user in the backend and
 * mapped to the new `clientKey` column.
 */
const collectLegacyConversationLinks = (): { clientKey: string; conversationId: string }[] => {
  const links: { clientKey: string; conversationId: string }[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key || !key.startsWith(LEGACY_CONVERSATION_PREFIX)) {
      continue;
    }
    const conversationId = localStorage.getItem(key);
    const clientKey = key.slice(LEGACY_CONVERSATION_PREFIX.length);
    if (clientKey && conversationId) {
      links.push({ clientKey, conversationId });
    }
  }
  return links;
};

const userMessage = (userMessage, phone, id) => {
  return async (dispatch, getState) => {
    dispatch(sendMessage(userMessage, phone, false, 'USER'));
    const controller = new AbortController();
    let assistantContent = '';
    const profile = getState().singleProfile?.profile ?? {};
    const character = profile?.name
      ? { name: profile.name, username: profile.user, bio: profile.bio }
      : undefined;
    try {
      const result = await sendService.sendChatStream(
        { clientKey: phone, character, message: userMessage },
        controller.signal,
        (delta: string) => {
          assistantContent += delta;
        }
      );
      dispatch(sendMessage(assistantContent || result?.content || '', phone, true, 'ASSISTANT'));
    } catch (err) {
      const errorMessage = err?.response?.data?.error?.message ?? err?.message ?? 'Network error';
      if (controller?.signal?.aborted) {
        dispatch(sendMessage(assistantContent, phone, true, 'ASSISTANT'));
      } else {
        dispatch(sendMessageFail(errorMessage, 'networkError'));
      }
    }
  };
};
const loadHistory = () => {
  return async (dispatch, getState) => {
    // Clear any cached/local chat first so a fresh login never shows another
    // account's chats while the persisted history is being fetched.
    dispatch({ type: 'history_reset' });
    const requestedAt = Date.now();
    try {
      const legacyLinks = collectLegacyConversationLinks();
      if (legacyLinks.length > 0) {
        try {
          await sendService.linkChatHistory(legacyLinks);
          legacyLinks.forEach(({ clientKey }) => {
            localStorage.removeItem(`${LEGACY_CONVERSATION_PREFIX}${clientKey}`);
          });
        } catch (err) {
          // Keep the legacy map for the next attempt; history still loads below.
        }
      }
      const histories = await sendService.getChatHistory();
      dispatch({ type: 'history_loaded', histories, requestedAt });
      restoreChattedContacts(histories, dispatch, getState);
    } catch (err) {
      // History is a non-blocking enhancement; live chat still works without it.
    } finally {
      // Let the UI stop waiting and fall back to the contact picker when there
      // is no persisted history.
      dispatch({ type: 'history_settled' });
    }
  };
};

/**
 * Rebuilds the sidebar contact list from the persisted chats and opens the
 * most recent conversation automatically, so after login the user does not
 * have to pick a contact again.
 */
const restoreChattedContacts = (histories, dispatch, getState) => {
  const chatted = (histories || [])
    .filter((item) => (item.messages?.length ?? 0) > 0)
    .map((item) => ({ item, contact: profileData.find((profile) => profile.phone === item.clientKey) }))
    .filter(({ contact }) => Boolean(contact));

  if (chatted.length === 0) {
    // No persisted chats for this account: do not keep a contact selected from
    // a previous session, and fall back to the contact picker.
    if (Object.keys(getState().singleProfile?.profile ?? {}).length > 0) {
      dispatch({ type: 'selected_profile', singleProfile: {} });
    }
    const modalStatus = getState().modal?.status;
    if (!(modalStatus?.open && modalStatus?.element === 'profileMenu')) {
      dispatch(modalAction.open('contact'));
    }
    return;
  }

  const selectedIds = new Set((getState().selectedProfile || []).map((contact) => contact.id));
  chatted.forEach(({ contact }) => {
    if (selectedIds.has(contact.id)) {
      return;
    }
    selectedIds.add(contact.id);
    dispatch(selectedProfile.chosesProfile('addContact', contact));
  });

  const currentPhone = getState().singleProfile?.profile?.phone;
  const currentHasHistory = chatted.some(({ item }) => item.clientKey === currentPhone);
  if (!currentHasHistory) {
    dispatch(singleProfileAction.getSingleProfile(chatted[0].contact.phone));
  }

  const modalStatus = getState().modal?.status;
  if (modalStatus?.open && modalStatus?.element === 'contact') {
    dispatch(modalAction.close());
  }
};
const sendMessage = (message, phone, Permission, role) => {
  const time = new Date();
  return {
    type: 'user_message',
    phone,
    userMessage: { message, time, role },
    Permission
  };
};
const sendMessageFail = (err, errStatus) => {
  return { type: 'send_message_fail', openModal: true, err, errStatus };
};
export const messageAction = {
  userMessage,
  loadHistory
};
