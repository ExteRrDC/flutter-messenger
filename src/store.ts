import { User, Message, Chat, SupportRequest, StickerPack, DeveloperRequest, Bot, Story, EmojiPack, FlutterPlusKey, FlutterPlusSettings } from './types';

const USERS_KEY = 'flutter_users';
const MESSAGES_KEY = 'flutter_messages';
const CHATS_KEY = 'flutter_chats';
const CURRENT_USER_KEY = 'flutter_current_user';
const SUPPORT_REQUESTS_KEY = 'flutter_support_requests';
const STICKER_PACKS_KEY = 'flutter_sticker_packs';
const DEVELOPER_REQUESTS_KEY = 'flutter_developer_requests';
const BOTS_KEY = 'flutter_bots';
const STORIES_KEY = 'flutter_stories';
const EMOJI_PACKS_KEY = 'flutter_emoji_packs';
const STICKER_PACK_COUNTER_KEY = 'flutter_sticker_pack_counter';
const EMOJI_PACK_COUNTER_KEY = 'flutter_emoji_pack_counter';
const FLUTTER_PLUS_KEYS_KEY = 'flutter_plus_keys';
const FLUTTER_PLUS_SETTINGS_KEY = 'flutter_plus_settings';

export const getUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveUsers = (users: User[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const getMessages = (): Message[] => {
  const data = localStorage.getItem(MESSAGES_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveMessages = (messages: Message[]) => {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
};

export const getChats = (): Chat[] => {
  const data = localStorage.getItem(CHATS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveChats = (chats: Chat[]) => {
  localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
};

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(CURRENT_USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const setCurrentUser = (user: User | null) => {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
};

export const getSupportRequests = (): SupportRequest[] => {
  const data = localStorage.getItem(SUPPORT_REQUESTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSupportRequests = (requests: SupportRequest[]) => {
  localStorage.setItem(SUPPORT_REQUESTS_KEY, JSON.stringify(requests));
};

export const getStickerPacks = (): StickerPack[] => {
  const data = localStorage.getItem(STICKER_PACKS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveStickerPacks = (packs: StickerPack[]) => {
  localStorage.setItem(STICKER_PACKS_KEY, JSON.stringify(packs));
};

export const getDeveloperRequests = (): DeveloperRequest[] => {
  const data = localStorage.getItem(DEVELOPER_REQUESTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveDeveloperRequests = (requests: DeveloperRequest[]) => {
  localStorage.setItem(DEVELOPER_REQUESTS_KEY, JSON.stringify(requests));
};

export const getBots = (): Bot[] => {
  const data = localStorage.getItem(BOTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveBots = (bots: Bot[]) => {
  localStorage.setItem(BOTS_KEY, JSON.stringify(bots));
};

export const getStories = (): Story[] => {
  const data = localStorage.getItem(STORIES_KEY);
  const stories: Story[] = data ? JSON.parse(data) : [];
  // Filter expired stories
  const now = Date.now();
  return stories.filter(s => s.expiresAt > now);
};

export const saveStories = (stories: Story[]) => {
  localStorage.setItem(STORIES_KEY, JSON.stringify(stories));
};

export const getEmojiPacks = (): EmojiPack[] => {
  const data = localStorage.getItem(EMOJI_PACKS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveEmojiPacks = (packs: EmojiPack[]) => {
  localStorage.setItem(EMOJI_PACKS_KEY, JSON.stringify(packs));
};

export const getNextStickerPackId = (): number => {
  const current = localStorage.getItem(STICKER_PACK_COUNTER_KEY);
  const next = current ? parseInt(current) + 1 : 1;
  localStorage.setItem(STICKER_PACK_COUNTER_KEY, next.toString());
  return next;
};

export const getNextEmojiPackId = (): number => {
  const current = localStorage.getItem(EMOJI_PACK_COUNTER_KEY);
  const next = current ? parseInt(current) + 1 : 1;
  localStorage.setItem(EMOJI_PACK_COUNTER_KEY, next.toString());
  return next;
};

export const getFlutterPlusKeys = (): FlutterPlusKey[] => {
  const data = localStorage.getItem(FLUTTER_PLUS_KEYS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveFlutterPlusKeys = (keys: FlutterPlusKey[]) => {
  localStorage.setItem(FLUTTER_PLUS_KEYS_KEY, JSON.stringify(keys));
};

export const generateFlutterPlusKey = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = 'FP-';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 3) key += '-';
  }
  return key;
};

export const generateId = () => Math.random().toString(36).substring(2, 15);

export const generateFlutterId = () => {
  const num = Math.floor(Math.random() * 9000000000) + 1000000000;
  return `FID${num}`;
};

export const generateHandle = (username: string) => {
  const clean = username.toLowerCase().replace(/[^a-z0-9]/g, '');
  const suffix = Math.floor(Math.random() * 9000) + 1000;
  return `@${clean}${suffix}`;
};

export const getFlutterPlusSettings = (): FlutterPlusSettings => {
  const data = localStorage.getItem(FLUTTER_PLUS_SETTINGS_KEY);
  return data ? JSON.parse(data) : { enabled: true, paymentUrl: '' };
};

export const saveFlutterPlusSettings = (settings: FlutterPlusSettings) => {
  localStorage.setItem(FLUTTER_PLUS_SETTINGS_KEY, JSON.stringify(settings));
};
