import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Chat, User, Bot } from '../types';
import { getChats, getUsers, getMessages, getBots, saveChats } from '../store';

interface SidebarProps {
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onNewChat: () => void;
  onNewGroup: () => void;
  onNewChannel: () => void;
  onSupport: () => void;
  onAdmin: () => void;
  onSettings: () => void;
  onAppearance: () => void;
  onBots: () => void;
  onStories?: () => void;
  onCallSettings?: () => void;
}

function OnlineIndicator({ user: targetUser, size = 'md' }: { user: User | undefined, size?: 'sm' | 'md' }) {
  if (!targetUser) return null;
  
  const isOnline = targetUser.online && targetUser.lastSeen && (Date.now() - targetUser.lastSeen) < 10000;
  const sizeClass = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3';
  const posClass = size === 'sm' ? '-bottom-0.5 -right-0.5' : '-bottom-0.5 -right-0.5';
  
  return (
    <div className={`absolute ${posClass} ${sizeClass} rounded-full border-2 border-neutral-900 ${isOnline ? 'bg-green-500' : 'bg-neutral-500'}`} />
  );
}

function Avatar({ user: targetUser, size = 'md', showStatus = true }: { user: User | undefined, size?: 'sm' | 'md' | 'lg', showStatus?: boolean }) {
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-sm' : size === 'lg' ? 'w-12 h-12 text-xl' : 'w-10 h-10 text-base';
  
  const avatarContent = targetUser?.avatar;
  const isImage = avatarContent && avatarContent.startsWith('data:');
  
  return (
    <div className="relative shrink-0">
      <div className={`${sizeClass} rounded-full ${accent.bg} flex items-center justify-center text-white font-medium overflow-hidden`}>
        {isImage ? (
          <img src={avatarContent} alt="" className="w-full h-full object-cover" />
        ) : (
          avatarContent || targetUser?.username?.charAt(0).toUpperCase() || '?'
        )}
      </div>
      {showStatus && <OnlineIndicator user={targetUser} size={size === 'sm' ? 'sm' : 'md'} />}
    </div>
  );
}

export function Sidebar({ selectedChat, onSelectChat, onNewChat, onNewGroup, onNewChannel, onSupport, onAdmin, onSettings, onAppearance, onBots, onStories, onCallSettings }: SidebarProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const [showMenu, setShowMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<'id' | 'handle' | null>(null);
  
  const allChats = getChats();
  const allBots = getBots();
  const myChats = allChats.filter(c => {
    if (c.type === 'channel' || c.type === 'group') {
      return c.participants.includes(user?.id || '');
    }
    return c.participants.includes(user?.id || '') ||
      (c.type === 'support' && c.participants.includes(user?.id || ''));
  });
  
  const publicChats = allChats.filter(c => 
    c.isPublic && 
    (c.type === 'channel' || c.type === 'group') &&
    !c.participants.includes(user?.id || '')
  );
  
  const users = getUsers();
  const messages = getMessages();

  // Search results for public channels/groups and bots
  const searchResults = search.trim() ? {
    publicChannels: publicChats.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.handle?.toLowerCase().includes(search.toLowerCase())
    ),
    bots: allBots.filter((b: Bot) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.handle.toLowerCase().includes(search.toLowerCase())
    )
  } : { publicChannels: [], bots: [] };

  const filteredChats = myChats.filter(c => 
    !search.trim() ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.handle?.toLowerCase().includes(search.toLowerCase()) ||
    (c.type === 'private' && users.find(u => 
      c.participants.includes(u.id) && 
      u.id !== user?.id && 
      (u.username.toLowerCase().includes(search.toLowerCase()) ||
       u.handle.toLowerCase().includes(search.toLowerCase()))
    ))
  );
  
  const hasSearchResults = search.trim() && (searchResults.publicChannels.length > 0 || searchResults.bots.length > 0);

  const getChatName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      const other = users.find(u => u.id === otherId);
      return other?.username || t('chat.deleted');
    }
    return chat.name;
  };

  const getLastMessage = (chat: Chat) => {
    const chatMessages = messages.filter(m => m.chatId === chat.id);
    if (chatMessages.length === 0) return t('chat.noMessages');
    const last = chatMessages[chatMessages.length - 1];
    if (last.type === 'image') return '📷 ' + t('media.photo');
    if (last.type === 'video') return '🎬 ' + t('media.video');
    if (last.type === 'voice') return '🎤 ' + t('media.voice');
    if (last.type === 'sticker') return '🎨 Sticker';
    if (last.type === 'gif') return 'GIF';
    return last.text.substring(0, 35) + (last.text.length > 35 ? '...' : '');
  };

  const getChatAvatar = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      const other = users.find(u => u.id === otherId);
      return { user: other, emoji: null };
    }
    if (chat.type === 'support') return { user: undefined, emoji: '?' };
    if (chat.type === 'channel') return { user: undefined, emoji: '#' };
    return { user: undefined, emoji: chat.name.charAt(0).toUpperCase() };
  };

  const copyToClipboard = async (text: string, type: 'id' | 'handle') => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const subscribeToChannel = (chat: Chat) => {
    if (!user) return;
    const chats = getChats();
    const index = chats.findIndex(c => c.id === chat.id);
    if (index >= 0 && !chats[index].participants.includes(user.id)) {
      chats[index].participants.push(user.id);
      saveChats(chats);
      onSelectChat(chats[index]);
    }
    setSearch('');
  };

  const startChatWithBot = (bot: Bot) => {
    if (!user) return;
    const chats = getChats();
    // Check if chat with bot already exists
    let existingChat = chats.find(c => 
      c.type === 'private' && 
      c.participants.includes(user.id) && 
      c.participants.includes(`bot_${bot.id}`)
    );
    
    if (!existingChat) {
      // Create new chat with bot
      const newChat: Chat = {
        id: `chat_bot_${bot.id}_${user.id}`,
        type: 'private',
        name: bot.name,
        handle: bot.handle,
        participants: [user.id, `bot_${bot.id}`],
        creatorId: user.id,
        avatar: bot.avatar,
        createdAt: Date.now()
      };
      chats.push(newChat);
      saveChats(chats);
      existingChat = newChat;
    }
    
    onSelectChat(existingChat);
    setSearch('');
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-950' : 'bg-white';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const hoverClass = isDark ? 'hover:bg-neutral-800/50' : 'hover:bg-neutral-50';
  const activeClass = isDark ? 'bg-violet-600/20' : 'bg-violet-50';
  const inputClass = isDark ? 'bg-neutral-900 text-neutral-100 placeholder-neutral-500' : 'bg-neutral-100 text-neutral-900 placeholder-neutral-400';

  return (
    <div className={`w-full md:w-80 h-screen flex flex-col border-r ${bgClass} ${borderClass}`}>
      {/* Header */}
      <div className={`p-4 border-b ${borderClass}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar user={user || undefined} />
            <div className="min-w-0 flex-1">
              <div className={`font-medium truncate ${textClass}`}>{user?.username}</div>
              <div className="flex gap-2">
                <button
                  onClick={() => user?.flutterId && copyToClipboard(user.flutterId, 'id')}
                  className={`text-xs flex items-center gap-1 transition-colors ${
                    copied === 'id' ? 'text-green-500' : `${textMuted} hover:text-violet-500`
                  }`}
                >
                  {copied === 'id' ? (
                    <>✓ {t('modal.copied')}</>
                  ) : (
                    <span className="font-mono">{user?.flutterId}</span>
                  )}
                </button>
              </div>
              <button
                onClick={() => user?.handle && copyToClipboard(user.handle, 'handle')}
                className={`text-xs flex items-center gap-1 transition-colors ${
                  copied === 'handle' ? 'text-green-500' : `${textMuted} hover:text-violet-500`
                }`}
              >
                {copied === 'handle' ? (
                  <>✓ {t('modal.copied')}</>
                ) : (
                  <span>{user?.handle}</span>
                )}
              </button>
            </div>
          </div>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className={`p-2 rounded-lg ${hoverClass} ${textMuted} shrink-0`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>

        {showMenu && (
          <div className={`absolute top-20 left-4 right-4 md:right-auto md:w-72 z-50 rounded-xl border shadow-xl animate-fade-in ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'}`}>
            <button onClick={() => { onNewChat(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} rounded-t-xl text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              {t('sidebar.newChat')}
            </button>
            <button onClick={() => { onNewGroup(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {t('sidebar.newGroup')}
            </button>
            <button onClick={() => { onNewChannel(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
              {t('sidebar.newChannel')}
            </button>
            {user?.hasFlutterPlus && onStories && (
              <button onClick={() => { onStories(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
                <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {language === 'ru' ? 'Добавить историю' : 'Add Story'}
              </button>
            )}
            <div className={`border-t ${borderClass}`} />
            <button onClick={() => { onBots(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              {language === 'ru' ? 'Боты' : 'Bots'}
            </button>
            <button onClick={() => { onSupport(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              {t('sidebar.support')}
            </button>
            {user?.isAdmin && (
              <button onClick={() => { onAdmin(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} text-violet-500 text-sm`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {t('sidebar.adminPanel')}
              </button>
            )}
            <div className={`border-t ${borderClass}`} />
            <button onClick={() => { onAppearance(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
              {t('sidebar.appearance')}
            </button>
            <button onClick={toggleTheme} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              {isDark ? (
                <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
              {isDark ? t('sidebar.lightTheme') : t('sidebar.darkTheme')}
            </button>
            <button onClick={() => { onSettings(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
              <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {t('sidebar.settings')}
            </button>
            {onCallSettings && (
              <button onClick={() => { onCallSettings(); setShowMenu(false); }} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} ${textClass} text-sm`}>
                <svg className="w-5 h-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {language === 'ru' ? 'Настройки звонков' : 'Call Settings'}
              </button>
            )}
            <button onClick={logout} className={`w-full px-4 py-3 text-left flex items-center gap-3 ${hoverClass} text-red-500 rounded-b-xl text-sm`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              {t('sidebar.logout')}
            </button>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <svg className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={language === 'ru' ? 'Поиск чатов, каналов, ботов...' : 'Search chats, channels, bots...'}
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none`}
          />
        </div>
      </div>

      {/* Search results for public */}
      {hasSearchResults && (
        <div className={`p-3 border-b ${borderClass}`}>
          <p className={`text-xs font-medium mb-2 ${textMuted}`}>
            {language === 'ru' ? 'Найдено' : 'Found'}
          </p>
          
          {searchResults.publicChannels.map(chat => (
            <button
              key={chat.id}
              onClick={() => subscribeToChannel(chat)}
              className={`w-full p-2 flex items-center gap-3 rounded-lg ${hoverClass}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                chat.type === 'channel' ? 'bg-blue-600' : 'bg-orange-600'
              }`}>
                {chat.type === 'channel' ? '#' : chat.name.charAt(0)}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className={`text-sm font-medium truncate ${textClass}`}>{chat.name}</div>
                <div className={`text-xs ${textMuted}`}>{chat.handle}</div>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${accent.bg}/10 ${accent.text}`}>
                {language === 'ru' ? 'Подписаться' : 'Subscribe'}
              </span>
            </button>
          ))}
          
          {searchResults.bots.map((bot: Bot) => (
            <button
              key={bot.id}
              onClick={() => startChatWithBot(bot)}
              className={`w-full p-2 flex items-center gap-3 rounded-lg ${hoverClass}`}
            >
              <div className={`w-8 h-8 rounded-full ${accent.bg} flex items-center justify-center text-white overflow-hidden`}>
                {bot.avatar?.startsWith('data:') ? (
                  <img src={bot.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  bot.avatar || '🤖'
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className={`text-sm font-medium truncate ${textClass}`}>{bot.name}</div>
                <div className={`text-xs ${textMuted}`}>{bot.handle}</div>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${accent.bg}/10 ${accent.text}`}>
                {language === 'ru' ? 'Открыть' : 'Open'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Chats */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 && !hasSearchResults ? (
          <div className={`p-8 text-center ${textMuted}`}>
            <p className="text-sm">{t('sidebar.noChats')}</p>
            <button 
              onClick={onNewChat}
              className={`mt-2 ${accent.text} text-sm font-medium`}
            >
              {t('sidebar.startChat')}
            </button>
          </div>
        ) : (
          filteredChats.map(chat => {
            const avatarData = getChatAvatar(chat);
            const otherId = chat.type === 'private' ? chat.participants.find(p => p !== user?.id) : null;
            const otherUser = otherId ? users.find(u => u.id === otherId) : undefined;
            
            return (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat)}
                className={`w-full p-3 flex items-center gap-3 transition-colors ${
                  selectedChat?.id === chat.id ? activeClass : hoverClass
                }`}
              >
                {avatarData.user ? (
                  <Avatar user={avatarData.user} />
                ) : (
                  <div className={`relative shrink-0`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                      chat.type === 'support' ? 'bg-emerald-600' :
                      chat.type === 'channel' ? 'bg-blue-600' :
                      chat.type === 'group' ? 'bg-orange-600' :
                      accent.bg
                    }`}>
                      {avatarData.emoji}
                    </div>
                  </div>
                )}
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium truncate text-sm ${textClass}`}>{getChatName(chat)}</span>
                  </div>
                  {chat.handle && (
                    <div className={`text-xs ${textMuted}`}>{chat.handle}</div>
                  )}
                  <div className={`text-xs truncate ${textMuted}`}>
                    {getLastMessage(chat)}
                  </div>
                </div>
                {chat.type === 'private' && otherUser && (
                  <div className={`text-xs ${otherUser.online && otherUser.lastSeen && (Date.now() - otherUser.lastSeen) < 10000 ? 'text-green-500' : textMuted}`}>
                    {otherUser.online && otherUser.lastSeen && (Date.now() - otherUser.lastSeen) < 10000 ? t('chat.online') : ''}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
