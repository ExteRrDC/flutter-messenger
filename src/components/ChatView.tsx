import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Chat, Message, Sticker, User, Bot, BotBlock, FlutterPlusKey } from '../types';
import { getMessages, saveMessages, getUsers, getChats, saveChats, generateId, getBots, getFlutterPlusKeys, saveFlutterPlusKeys, saveUsers } from '../store';
import { ChatInfo } from './ChatInfo';
import { MediaPicker, VoiceRecorder } from './MediaPicker';
import { StickerPicker } from './StickerPicker';

interface ChatViewProps {
  chat: Chat;
  onBack: () => void;
  onChatUpdate: (chat: Chat | null) => void;
  onStartCall?: (type: 'audio' | 'video') => void;
}

function UserAvatar({ user: targetUser, size = 'sm' }: { user: User | Bot | undefined, size?: 'sm' | 'md' }) {
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-base';
  const avatarContent = targetUser?.avatar;
  const isImage = avatarContent && avatarContent.startsWith('data:');
  
  const isOnline = 'online' in (targetUser || {}) && (targetUser as User)?.online && 
    (targetUser as User)?.lastSeen && (Date.now() - ((targetUser as User).lastSeen || 0)) < 10000;
  const isBot = targetUser && 'blocks' in targetUser;
  
  return (
    <div className="relative shrink-0">
      <div className={`${sizeClass} rounded-full ${accent.bg} flex items-center justify-center text-white font-medium overflow-hidden`}>
        {isImage ? (
          <img src={avatarContent} alt="" className="w-full h-full object-cover" />
        ) : (
          avatarContent || ('username' in (targetUser || {}) ? (targetUser as User)?.username?.charAt(0).toUpperCase() : 
          'name' in (targetUser || {}) ? (targetUser as Bot)?.name?.charAt(0).toUpperCase() : '?')
        )}
      </div>
      {!isBot && (
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-neutral-900 ${isOnline ? 'bg-green-500' : 'bg-neutral-500'}`} />
      )}
      {isBot && (
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-blue-500 border-2 border-neutral-900 flex items-center justify-center">
          <span className="text-[6px]">🤖</span>
        </div>
      )}
    </div>
  );
}

function VoiceMessage({ src, duration, isOwn }: { src: string, duration?: number, isOwn: boolean }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const prog = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(prog);
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  return (
    <div className="flex items-center gap-3 min-w-[200px]">
      <audio 
        ref={audioRef} 
        src={src} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />
      <button
        onClick={togglePlay}
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
          isOwn ? 'bg-white/20 text-white' : `${accent.bg}/20 ${accent.text}`
        }`}
      >
        {isPlaying ? (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`h-1 rounded-full overflow-hidden ${isOwn ? 'bg-white/20' : 'bg-neutral-300 dark:bg-neutral-600'}`}>
          <div 
            className={`h-full rounded-full transition-all ${isOwn ? 'bg-white' : accent.bg}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className={`text-xs mt-1 ${isOwn ? 'text-white/60' : 'text-neutral-500'}`}>
          {formatTime(isPlaying ? currentTime : (duration || 0))}
        </div>
      </div>
      <div className="flex items-center gap-0.5 h-6">
        {[...Array(12)].map((_, i) => (
          <div 
            key={i}
            className={`w-1 rounded-full ${isOwn ? 'bg-white/40' : 'bg-neutral-400 dark:bg-neutral-500'}`}
            style={{ 
              height: `${Math.random() * 100}%`,
              minHeight: '4px'
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ChatView({ chat, onBack, onChatUpdate, onStartCall }: ChatViewProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses, getChatBgStyle } = useAppearance();
  const accent = getAccentClasses();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showInfo, setShowInfo] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<{type: 'image' | 'video', url: string} | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const users = getUsers();
  const bots = getBots();

  // Check if this is a bot chat
  const isBotChat = chat.type === 'private' && chat.participants.some(p => p.startsWith('bot_'));
  const botParticipantId = isBotChat ? chat.participants.find(p => p.startsWith('bot_')) : null;
  // Bot ID in chat is stored as "bot_{id}", but in bots array it's just the id
  const actualBotId = botParticipantId ? botParticipantId.replace('bot_', '') : null;
  const bot = actualBotId ? bots.find(b => b.id === actualBotId) : null;
  
  // Debug: Log bot info
  useEffect(() => {
    if (isBotChat) {
      console.log('Bot chat debug:', { botParticipantId, actualBotId, bot, allBots: bots });
    }
  }, [isBotChat, botParticipantId, actualBotId, bot, bots]);

  useEffect(() => {
    const loadMessages = () => {
      const allMessages = getMessages();
      setMessages(allMessages.filter(m => m.chatId === chat.id));
    };
    loadMessages();
    const interval = setInterval(loadMessages, 500);
    return () => clearInterval(interval);
  }, [chat.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getChatName = () => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      
      // Check if it's a bot - remove 'bot_' prefix to find in bots array
      if (otherId?.startsWith('bot_')) {
        const botIdWithoutPrefix = otherId.replace('bot_', '');
        const foundBot = bots.find(b => b.id === botIdWithoutPrefix);
        return foundBot?.name || (language === 'ru' ? 'Бот' : 'Bot');
      }
      
      const other = users.find(u => u.id === otherId);
      return other?.username || t('chat.deleted');
    }
    return chat.name;
  };

  const getOtherUser = (): User | Bot | undefined => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      
      // Check if it's a bot - remove 'bot_' prefix to find in bots array
      if (otherId?.startsWith('bot_')) {
        const botIdWithoutPrefix = otherId.replace('bot_', '');
        return bots.find(b => b.id === botIdWithoutPrefix);
      }
      
      return users.find(u => u.id === otherId);
    }
    return undefined;
  };

  // Process bot response
  const processBotResponse = (userMessage: string) => {
    if (!bot) return;

    // Find matching triggers
    for (const block of bot.blocks) {
      if (block.type === 'trigger' && block.trigger) {
        let matches = false;
        
        switch (block.trigger.type) {
          case 'message_equals':
            matches = userMessage === block.trigger.value;
            break;
          case 'message_contains':
            matches = userMessage.includes(block.trigger.value);
            break;
          case 'message_starts':
            matches = userMessage.startsWith(block.trigger.value);
            break;
          case 'message_ends':
            matches = userMessage.endsWith(block.trigger.value);
            break;
          case 'command':
            matches = userMessage === block.trigger.value || userMessage.startsWith(block.trigger.value + ' ');
            break;
          case 'regex':
            try {
              const regex = new RegExp(block.trigger.value);
              matches = regex.test(userMessage);
            } catch {
              matches = false;
            }
            break;
          case 'any_message':
            matches = true;
            break;
        }

        if (matches) {
          // Find associated actions
          const triggerIndex = bot.blocks.indexOf(block);
          for (let i = triggerIndex + 1; i < bot.blocks.length; i++) {
            const actionBlock = bot.blocks[i];
            if (actionBlock.type === 'trigger') break; // Stop at next trigger
            
            if (actionBlock.type === 'action' && actionBlock.action) {
              executeAction(actionBlock);
            } else if (actionBlock.type === 'delay' && actionBlock.delay) {
              // For now, we'll just skip delays
            }
          }
          return; // Only process first matching trigger
        }
      }
    }
  };

  const executeAction = (block: BotBlock) => {
    if (!block.action || !bot) return;

    setTimeout(() => {
      if (block.action?.type === 'reply' || block.action?.type === 'send_message') {
        const botMessage: Message = {
          id: generateId(),
          chatId: chat.id,
          senderId: `bot_${bot.id}`, // Use bot_ prefix to match participants
          text: block.action.value,
          timestamp: Date.now(),
          type: 'text'
        };
        
        const allMessages = getMessages();
        allMessages.push(botMessage);
        saveMessages(allMessages);
      }
    }, 500);
  };

  // Check if text is a Flutter+ key
  const checkForFlutterPlusKey = (text: string): FlutterPlusKey | null => {
    const keys = getFlutterPlusKeys();
    const key = keys.find(k => k.key === text.trim().toUpperCase() && !k.usedBy);
    return key || null;
  };

  // Activate Flutter+ gift
  const activateFlutterPlusGift = (messageId: string) => {
    if (!user) return;
    
    const allMessages = getMessages();
    const msgIndex = allMessages.findIndex(m => m.id === messageId);
    if (msgIndex < 0) return;
    
    const msg = allMessages[msgIndex];
    if (!msg.giftKeyId || msg.giftActivated) return;
    
    // Mark key as used
    const keys = getFlutterPlusKeys();
    const keyIndex = keys.findIndex(k => k.id === msg.giftKeyId);
    if (keyIndex >= 0 && !keys[keyIndex].usedBy) {
      keys[keyIndex].usedBy = user.id;
      keys[keyIndex].usedAt = Date.now();
      saveFlutterPlusKeys(keys);
      
      // Update message
      allMessages[msgIndex].giftActivated = true;
      allMessages[msgIndex].giftActivatedBy = user.id;
      saveMessages(allMessages);
      
      // Update user subscription
      const users = getUsers();
      const userIndex = users.findIndex(u => u.id === user.id);
      if (userIndex >= 0) {
        const months = msg.giftMonths || 3;
        const currentUntil = users[userIndex].flutterPlusUntil || Date.now();
        const newUntil = Math.max(currentUntil, Date.now()) + (months * 30 * 24 * 60 * 60 * 1000);
        users[userIndex].hasFlutterPlus = true;
        users[userIndex].flutterPlusUntil = newUntil;
        saveUsers(users);
      }
    }
  };

  const sendMessage = (type: Message['type'] = 'text', mediaUrl?: string, duration?: number, stickerId?: string, caption?: string) => {
    if (type === 'text' && !newMessage.trim()) return;
    if (!user) return;

    const messageText = type === 'text' ? newMessage.trim() : '';
    
    // Check if sending a Flutter+ key
    const flutterPlusKey = type === 'text' ? checkForFlutterPlusKey(messageText) : null;

    const message: Message = {
      id: generateId(),
      chatId: chat.id,
      senderId: user.id,
      text: flutterPlusKey ? '' : messageText,
      timestamp: Date.now(),
      type: flutterPlusKey ? 'flutter_plus_gift' : type,
      mediaUrl,
      mediaCaption: caption,
      duration,
      stickerId,
      giftKeyId: flutterPlusKey?.id,
      giftMonths: flutterPlusKey?.months
    };

    const allMessages = getMessages();
    allMessages.push(message);
    saveMessages(allMessages);
    setNewMessage('');
    setPendingMedia(null);
    setMediaCaption('');

    // Process bot response if it's a bot chat
    if (isBotChat && bot && type === 'text' && !flutterPlusKey) {
      processBotResponse(messageText);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleMediaSelect = (type: 'image' | 'video', dataUrl: string) => {
    setPendingMedia({ type, url: dataUrl });
    setShowMediaPicker(false);
  };

  const handleGifSelect = (gifUrl: string) => {
    sendMessage('gif', gifUrl);
    setShowStickerPicker(false);
  };

  const sendPendingMedia = () => {
    if (pendingMedia) {
      sendMessage(pendingMedia.type, pendingMedia.url, undefined, undefined, mediaCaption);
    }
  };

  const handleVoiceRecord = (dataUrl: string, duration: number) => {
    sendMessage('voice', dataUrl, duration);
    setShowVoiceRecorder(false);
  };

  const handleStickerSelect = (sticker: Sticker) => {
    sendMessage('sticker', sticker.imageUrl, undefined, sticker.id);
    setShowStickerPicker(false);
  };

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    setShowStickerPicker(false);
  };

  const handleChatUpdate = (updatedChat: Chat) => {
    onChatUpdate(updatedChat);
  };

  const handleLeaveOrDelete = () => {
    const chats = getChats();
    const index = chats.findIndex(c => c.id === chat.id);
    
    if (index >= 0) {
      if (chat.creatorId === user?.id) {
        chats.splice(index, 1);
      } else {
        chats[index].participants = chats[index].participants.filter(p => p !== user?.id);
      }
      saveChats(chats);
    }
    
    setShowInfo(false);
    onChatUpdate(null);
    onBack();
  };

  const getSenderName = (senderId: string) => {
    // Check if sender is a bot
    if (senderId.startsWith('bot_')) {
      const senderBot = bots.find(b => b.id === senderId);
      return senderBot?.name || 'Bot';
    }
    const sender = users.find(u => u.id === senderId);
    return sender?.username || t('chat.unknown');
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };

  const isDark = theme === 'dark';
  const headerBg = isDark ? 'bg-neutral-950' : 'bg-white';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-white text-neutral-900 placeholder-neutral-400';

  const isChannel = chat.type === 'channel';
  const canSend = !isChannel || chat.creatorId === user?.id;

  const chatBgStyle = getChatBgStyle();
  const defaultBg = isDark ? 'bg-neutral-900' : 'bg-neutral-50';

  const otherUser = getOtherUser();
  const isBot = otherUser && 'blocks' in otherUser;
  const isOnline = !isBot && otherUser && 'online' in otherUser && otherUser.online && 
    otherUser.lastSeen && (Date.now() - otherUser.lastSeen) < 10000;

  return (
    <div className={`flex-1 flex flex-col h-screen ${Object.keys(chatBgStyle).length === 0 ? defaultBg : ''}`} style={chatBgStyle}>
      {/* Header */}
      <div className={`px-4 py-3 border-b ${headerBg} ${borderClass} flex items-center gap-3`}>
        <button onClick={onBack} className={`p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 ${textMuted} md:hidden`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        
        <button 
          onClick={() => setShowInfo(true)} 
          className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
        >
          {chat.type === 'private' && otherUser ? (
            <UserAvatar user={otherUser} size="md" />
          ) : (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
              chat.type === 'support' ? 'bg-emerald-600' :
              chat.type === 'channel' ? 'bg-blue-600' :
              chat.type === 'group' ? 'bg-orange-600' :
              accent.bg
            }`}>
              {chat.type === 'support' ? '?' : 
               chat.type === 'channel' ? '#' : 
               getChatName().charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0 text-left">
            <div className={`font-medium truncate text-sm ${textClass}`}>{getChatName()}</div>
            <div className={`text-xs ${isOnline ? 'text-green-500' : textMuted}`}>
              {chat.type === 'channel' ? `${chat.participants.length} ${t('chat.subscribers')}` :
               chat.type === 'group' ? `${chat.participants.length} ${t('chat.members')}` :
               chat.type === 'support' ? t('support.title') : 
               isBot ? (language === 'ru' ? 'бот' : 'bot') :
               chat.type === 'private' && otherUser ? (isOnline ? t('chat.online') : (otherUser as User).handle) : ''}
            </div>
          </div>
        </button>

        {/* Call buttons for private chats (not bots) */}
        {chat.type === 'private' && !isBot && onStartCall && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onStartCall('audio')}
              className={`p-2.5 rounded-xl ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted} transition-colors`}
              title={language === 'ru' ? 'Аудиозвонок' : 'Audio call'}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
            <button
              onClick={() => onStartCall('video')}
              className={`p-2.5 rounded-xl ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted} transition-colors`}
              title={language === 'ru' ? 'Видеозвонок' : 'Video call'}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        )}

        {/* Call buttons for groups */}
        {chat.type === 'group' && onStartCall && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onStartCall('audio')}
              className={`p-2.5 rounded-xl ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted} transition-colors`}
              title={language === 'ru' ? 'Групповой звонок' : 'Group call'}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className={`text-center py-20 ${textMuted}`}>
            <p className="text-sm">{t('chat.noMessages')}</p>
            <p className="text-xs mt-1">{t('chat.writeFirst')}</p>
          </div>
        ) : (
          <div className="space-y-3 max-w-3xl mx-auto">
            {messages.map(msg => {
              const isOwn = msg.senderId === user?.id;
              const isBotMessage = msg.senderId.startsWith('bot_');
              return (
                <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                  <div className={`max-w-[75%] rounded-2xl overflow-hidden ${
                    msg.isAI ? 'bg-emerald-600 text-white' :
                    isOwn ? `${accent.bg} text-white` : 
                    isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-white text-neutral-900 shadow-sm border border-neutral-200'
                  } ${msg.type === 'sticker' ? 'bg-transparent border-0 shadow-none' : 'px-4 py-2.5'}`}>
                    {(chat.type === 'group' || chat.type === 'channel') && !isOwn && msg.type !== 'sticker' && (
                      <div className={`text-xs font-medium mb-1 ${msg.isAI ? 'text-emerald-200' : accent.text}`}>
                        {msg.isAI ? 'Flutter AI' : getSenderName(msg.senderId)}
                      </div>
                    )}
                    
                    {isBotMessage && chat.type === 'private' && !isOwn && msg.type !== 'sticker' && (
                      <div className={`text-xs font-medium mb-1 text-blue-400`}>
                        🤖 {getSenderName(msg.senderId)}
                      </div>
                    )}
                    
                    {msg.type === 'image' && msg.mediaUrl && (
                      <div className="mb-1">
                        <img src={msg.mediaUrl} alt="" className="max-w-full rounded-lg" />
                        {msg.mediaCaption && (
                          <p className="text-sm mt-1">{msg.mediaCaption}</p>
                        )}
                      </div>
                    )}
                    
                    {msg.type === 'video' && msg.mediaUrl && (
                      <div className="mb-1">
                        <video src={msg.mediaUrl} controls className="max-w-full rounded-lg" />
                        {msg.mediaCaption && (
                          <p className="text-sm mt-1">{msg.mediaCaption}</p>
                        )}
                      </div>
                    )}
                    
                    {msg.type === 'gif' && msg.mediaUrl && (
                      <img src={msg.mediaUrl} alt="GIF" className="max-w-full rounded-lg mb-1" />
                    )}
                    
                    {msg.type === 'voice' && msg.mediaUrl && (
                      <VoiceMessage src={msg.mediaUrl} duration={msg.duration} isOwn={isOwn} />
                    )}
                    
                    {msg.type === 'sticker' && msg.mediaUrl && (
                      <img src={msg.mediaUrl} alt="" className="w-32 h-32 object-contain" />
                    )}
                    
                    {(msg.type === 'text' || !msg.type) && msg.text && (
                      <p className="break-words whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                    )}
                    
                    {msg.type === 'flutter_plus_gift' && (
                      <div className="py-2">
                        <div className="text-center">
                          <div className="text-4xl mb-3">🎁</div>
                          <div className="font-bold text-lg mb-1">
                            {language === 'ru' ? 'ОГО! ВАМ ПОДАРИЛИ' : 'WOW! YOU GOT A GIFT'}
                          </div>
                          <div className="bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent font-bold text-xl mb-1">
                            Flutter+
                          </div>
                          <div className={`text-sm ${isOwn ? 'text-white/80' : textMuted}`}>
                            {language === 'ru' 
                              ? `на ${msg.giftMonths} ${msg.giftMonths === 3 ? 'месяца' : 'месяцев'}!`
                              : `for ${msg.giftMonths} months!`}
                          </div>
                          {!msg.giftActivated && msg.senderId !== user?.id && (
                            <button
                              onClick={() => activateFlutterPlusGift(msg.id)}
                              className="mt-3 px-6 py-2 bg-gradient-to-r from-violet-500 to-purple-500 text-white rounded-xl font-medium text-sm hover:opacity-90 transition-opacity"
                            >
                              {language === 'ru' ? 'Активировать' : 'Activate'}
                            </button>
                          )}
                          {msg.giftActivated && (
                            <div className="mt-3 text-green-400 text-sm flex items-center justify-center gap-1">
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              {language === 'ru' ? 'Активировано' : 'Activated'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {msg.type !== 'sticker' && msg.type !== 'flutter_plus_gift' && (
                      <div className={`text-[10px] mt-1 ${
                        isOwn || msg.isAI ? 'text-white/60' : textMuted
                      }`}>
                        {formatTime(msg.timestamp)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Voice Recorder */}
      {showVoiceRecorder && (
        <VoiceRecorder
          onRecord={handleVoiceRecord}
          onCancel={() => setShowVoiceRecorder(false)}
        />
      )}

      {/* Input */}
      {canSend && !showVoiceRecorder && (
        <div className={`px-4 py-3 border-t ${borderClass} ${headerBg}`}>
          <div className="flex gap-2 max-w-3xl mx-auto items-center">
            <button
              onClick={() => setShowMediaPicker(true)}
              className={`p-2.5 rounded-xl ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted}`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>
            
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={t('chat.messagePlaceholder')}
              className={`flex-1 px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass} focus:border-violet-500 transition-colors`}
            />
            
            <button
              onClick={() => setShowStickerPicker(true)}
              className={`p-2.5 rounded-xl ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted}`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            
            {newMessage.trim() ? (
              <button
                onClick={() => sendMessage()}
                className={`px-4 py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl transition-colors`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            ) : (
              <button
                onClick={() => setShowVoiceRecorder(true)}
                className={`px-4 py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl transition-colors`}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                  <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showInfo && (
        <ChatInfo
          chat={chat}
          onClose={() => setShowInfo(false)}
          onUpdate={handleChatUpdate}
          onLeave={handleLeaveOrDelete}
        />
      )}
      
      {showMediaPicker && (
        <MediaPicker
          onSelect={handleMediaSelect}
          onClose={() => setShowMediaPicker(false)}
        />
      )}
      
      {showStickerPicker && (
        <StickerPicker
          onSelectSticker={handleStickerSelect}
          onSelectEmoji={handleEmojiSelect}
          onSelectGif={handleGifSelect}
          onClose={() => setShowStickerPicker(false)}
          hasFlutterPlus={user?.hasFlutterPlus}
        />
      )}

      {/* Pending media with caption */}
      {pendingMedia && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className={`w-full max-w-lg rounded-2xl ${isDark ? 'bg-neutral-900' : 'bg-white'} p-4`}>
            <div className="mb-4 max-h-64 overflow-hidden rounded-xl">
              {pendingMedia.type === 'image' ? (
                <img src={pendingMedia.url} alt="" className="w-full object-contain" />
              ) : (
                <video src={pendingMedia.url} controls className="w-full" />
              )}
            </div>
            <input
              type="text"
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
              placeholder={language === 'ru' ? 'Добавить подпись...' : 'Add caption...'}
              className={`w-full px-4 py-3 rounded-xl ${isDark ? 'bg-neutral-800 text-white' : 'bg-neutral-100 text-neutral-900'} text-sm outline-none mb-4`}
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setPendingMedia(null); setMediaCaption(''); }}
                className={`flex-1 py-3 rounded-xl ${isDark ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-600'}`}
              >
                {language === 'ru' ? 'Отмена' : 'Cancel'}
              </button>
              <button
                onClick={sendPendingMedia}
                className={`flex-1 py-3 rounded-xl ${accent.bg} text-white`}
              >
                {language === 'ru' ? 'Отправить' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
