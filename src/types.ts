export interface User {
  id: string;
  flutterId: string;
  username: string;
  handle: string; // @username
  phone: string;
  password: string;
  avatar?: string;
  isAdmin: boolean;
  isDeveloper: boolean;
  hasFlutterPlus?: boolean;
  flutterPlusUntil?: number;
  createdAt: number;
  online?: boolean;
  lastSeen?: number;
  collectedStickerPacks?: number[]; // Pack IDs collected by user
  collectedEmojiPacks?: number[]; // Emoji pack IDs collected by user
  pushToTalkKey?: string; // Key for push-to-talk
}

export interface CallState {
  id: string;
  callerId: string;
  receiverId: string;
  chatId: string;
  type: 'audio' | 'video';
  status: 'calling' | 'ringing' | 'active' | 'ended';
  startTime?: number;
  isScreenSharing?: boolean;
  isMuted?: boolean;
  isVideoOff?: boolean;
}

export interface FlutterPlusSettings {
  paymentUrl?: string;
  enabled: boolean;
}

export interface FlutterPlusKey {
  id: string;
  key: string;
  months: 3 | 6 | 12;
  usedBy?: string;
  usedAt?: number;
  createdAt: number;
  createdBy: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  timestamp: number;
  isAI?: boolean;
  type?: 'text' | 'image' | 'video' | 'voice' | 'sticker' | 'gif' | 'flutter_plus_gift';
  mediaUrl?: string;
  mediaCaption?: string;
  duration?: number;
  stickerId?: string;
  giftKeyId?: string;
  giftMonths?: number;
  giftActivated?: boolean;
  giftActivatedBy?: string;
}

export interface Story {
  id: string;
  userId: string;
  mediaUrl: string;
  createdAt: number;
  expiresAt: number;
  viewers: string[];
}

export interface Chat {
  id: string;
  type: 'private' | 'group' | 'channel' | 'support';
  name: string;
  handle?: string; // @channelname
  participants: string[];
  creatorId: string;
  avatar?: string;
  description?: string;
  isPublic?: boolean;
  isSupport?: boolean;
  supportStatus?: 'ai' | 'human';
  createdAt: number;
}

export interface SupportRequest {
  id: string;
  chatId: string;
  userId: string;
  status: 'pending' | 'active' | 'resolved';
  createdAt: number;
}

export interface StickerPack {
  id: string;
  packId: number; // Unique numeric ID for search
  name: string;
  creatorId: string;
  stickers: Sticker[];
  isPublic: boolean;
  createdAt: number;
}

export interface Sticker {
  id: string;
  packId: string;
  imageUrl: string;
  emoji?: string;
}

export interface EmojiPack {
  id: string;
  packId: number;
  name: string;
  creatorId: string;
  emojis: CustomEmoji[];
  isPublic: boolean;
  createdAt: number;
}

export interface CustomEmoji {
  id: string;
  packId: string;
  imageUrl: string;
  shortcode: string;
}

export interface DeveloperRequest {
  id: string;
  userId: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

export interface Bot {
  id: string;
  name: string;
  handle: string;
  avatar?: string;
  creatorId: string;
  blocks: BotBlock[];
  createdAt: number;
}

export interface BotBlock {
  id: string;
  type: 'trigger' | 'action' | 'condition' | 'variable' | 'loop' | 'delay' | 'api';
  trigger?: {
    type: 'message_equals' | 'message_contains' | 'message_starts' | 'message_ends' | 'command' | 'regex' | 'any_message' | 'user_join' | 'button_click';
    value: string;
  };
  action?: {
    type: 'reply' | 'send_message' | 'send_photo' | 'send_buttons' | 'delete_message' | 'ban_user' | 'set_variable' | 'api_call' | 'random_reply' | 'forward_message' | 'pin_message';
    value: string;
    buttons?: { text: string; action: string }[];
  };
  condition?: {
    type: 'if' | 'else' | 'else_if';
    variable: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'greater' | 'less' | 'exists';
    value: string;
  };
  variable?: {
    name: string;
    value: string;
    scope: 'user' | 'global';
  };
  delay?: number;
  apiUrl?: string;
}

export const DEFAULT_AVATARS = [
  '🦊', '🐱', '🐶', '🐼', '🐨', '🦁', '🐯', '🐻', '🐰', '🐸',
  '🦄', '🐲', '🦋', '🌸', '🌺', '🌻', '⭐', '🌙', '☀️', '🔥',
  '💎', '🎯', '🎨', '🎭', '🎪', '🚀', '⚡', '💫', '🌈', '❄️'
];
