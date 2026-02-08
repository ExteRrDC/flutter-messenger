import { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { DEFAULT_AVATARS } from '../types';
import { getChats, saveChats, generateId, generateHandle, getFlutterPlusKeys, saveFlutterPlusKeys } from '../store';

interface ModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function NewChatModal({ onClose, onCreated }: ModalProps) {
  const { user, users } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  
  const otherUsers = users.filter(u => u.id !== user?.id);
  const filteredUsers = otherUsers.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.flutterId.toLowerCase().includes(search.toLowerCase()) ||
    u.handle.toLowerCase().includes(search.toLowerCase())
  );

  const startChat = (otherUser: typeof otherUsers[0]) => {
    const chats = getChats();
    const existingChat = chats.find(c => 
      c.type === 'private' && 
      c.participants.includes(user!.id) && 
      c.participants.includes(otherUser.id)
    );

    if (!existingChat) {
      const newChat = {
        id: generateId(),
        type: 'private' as const,
        name: '',
        participants: [user!.id, otherUser.id],
        creatorId: user!.id,
        createdAt: Date.now()
      };
      chats.push(newChat);
      saveChats(chats);
    }
    onCreated();
    onClose();
  };

  const copyToClipboard = async (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-neutral-100 text-neutral-900 placeholder-neutral-400';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';

  const isOnline = (u: typeof otherUsers[0]) => u.online && u.lastSeen && (Date.now() - u.lastSeen) < 10000;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-sm rounded-2xl ${bgClass} shadow-2xl animate-slide-up`}>
        <div className="p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-lg font-semibold ${textClass}`}>{t('sidebar.newChat')}</h2>
            <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={language === 'ru' ? 'Поиск по имени, ID или @нику...' : 'Search by name, ID or @handle...'}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} mb-4 text-sm outline-none`}
          />

          <div className="max-h-64 overflow-y-auto space-y-1">
            {filteredUsers.length === 0 ? (
              <p className={`text-center py-8 text-sm ${textMuted}`}>
                {otherUsers.length === 0 ? t('modal.noUsers') : t('modal.notFound')}
              </p>
            ) : (
              filteredUsers.map(u => (
                <button
                  key={u.id}
                  onClick={() => startChat(u)}
                  className={`w-full p-3 rounded-xl flex items-center gap-3 ${hoverClass} transition-colors`}
                >
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white font-medium text-lg overflow-hidden`}>
                      {u.avatar?.startsWith('data:') ? (
                        <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        u.avatar || u.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${isDark ? 'border-neutral-900' : 'border-white'} ${isOnline(u) ? 'bg-green-500' : 'bg-neutral-500'}`} />
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium text-sm truncate ${textClass}`}>{u.username}</span>
                      {isOnline(u) && <span className="text-xs text-green-500">●</span>}
                    </div>
                    <button
                      onClick={(e) => copyToClipboard(u.handle, e)}
                      className={`text-xs flex items-center gap-1 ${
                        copied === u.handle ? 'text-green-500' : `${textMuted} hover:text-violet-500`
                      }`}
                    >
                      {copied === u.handle ? (
                        <>✓ {t('modal.copied')}</>
                      ) : (
                        <span>{u.handle}</span>
                      )}
                    </button>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewGroupModal({ onClose, onCreated }: ModalProps) {
  const { user, users } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [customHandle, setCustomHandle] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  
  const otherUsers = users.filter(u => u.id !== user?.id);

  const toggleUser = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const createGroup = () => {
    if (!name.trim()) return;
    
    const chats = getChats();
    const newGroup = {
      id: generateId(),
      type: 'group' as const,
      name: name.trim(),
      handle: isPublic && customHandle.trim() ? `@${customHandle.trim().replace('@', '')}` : undefined,
      description: description.trim(),
      participants: [user!.id, ...selectedUsers],
      creatorId: user!.id,
      isPublic,
      createdAt: Date.now()
    };
    chats.push(newGroup);
    saveChats(chats);
    onCreated();
    onClose();
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-neutral-100 text-neutral-900 placeholder-neutral-400';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-sm rounded-2xl ${bgClass} shadow-2xl animate-slide-up max-h-[85vh] overflow-hidden flex flex-col`}>
        <div className="p-5 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-lg font-semibold ${textClass}`}>{t('sidebar.newGroup')}</h2>
            <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('modal.groupName')}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} mb-3 text-sm outline-none`}
          />

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('modal.groupDesc')}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} mb-4 text-sm outline-none`}
          />

          {/* Public toggle */}
          <div className={`p-3 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} mb-4`}>
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className={`text-sm font-medium ${textClass}`}>
                  {language === 'ru' ? 'Публичная группа' : 'Public group'}
                </div>
                <div className={`text-xs ${textMuted}`}>
                  {language === 'ru' ? 'Любой сможет найти и присоединиться' : 'Anyone can find and join'}
                </div>
              </div>
              <div 
                onClick={() => setIsPublic(!isPublic)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors ${isPublic ? accent.bg : 'bg-neutral-500'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${isPublic ? 'translate-x-5' : ''}`} />
              </div>
            </label>
            
            {isPublic && (
              <input
                type="text"
                value={customHandle}
                onChange={(e) => setCustomHandle(e.target.value)}
                placeholder="@groupname"
                className={`w-full px-3 py-2 mt-3 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
              />
            )}
          </div>

          <p className={`text-xs mb-2 ${textMuted}`}>{t('modal.participants')}</p>
          <div className={`max-h-36 overflow-y-auto space-y-1 mb-4 p-2 rounded-xl border ${borderClass}`}>
            {otherUsers.length === 0 ? (
              <p className={`text-center py-4 text-sm ${textMuted}`}>{t('modal.noUsers')}</p>
            ) : (
              otherUsers.map(u => (
                <button
                  key={u.id}
                  onClick={() => toggleUser(u.id)}
                  className={`w-full p-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                    selectedUsers.includes(u.id) 
                      ? `${accent.bg}/20 border ${accent.border}/50` 
                      : hoverClass
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full ${accent.bg} flex items-center justify-center text-white text-sm font-medium overflow-hidden`}>
                    {u.avatar?.startsWith('data:') ? (
                      <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      u.avatar || u.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className={`text-sm ${textClass}`}>{u.username}</span>
                  {selectedUsers.includes(u.id) && (
                    <svg className={`w-4 h-4 ml-auto ${accent.text}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              ))
            )}
          </div>

          <button
            onClick={createGroup}
            disabled={!name.trim()}
            className={`w-full py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors text-sm disabled:opacity-40`}
          >
            {t('modal.create')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewChannelModal({ onClose, onCreated }: ModalProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [customHandle, setCustomHandle] = useState('');

  const createChannel = () => {
    if (!name.trim()) return;
    
    const chats = getChats();
    const newChannel = {
      id: generateId(),
      type: 'channel' as const,
      name: name.trim(),
      handle: isPublic && customHandle.trim() ? `@${customHandle.trim().replace('@', '')}` : generateHandle(name),
      description: description.trim(),
      participants: [user!.id],
      creatorId: user!.id,
      isPublic,
      createdAt: Date.now()
    };
    chats.push(newChannel);
    saveChats(chats);
    onCreated();
    onClose();
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-neutral-100 text-neutral-900 placeholder-neutral-400';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-sm rounded-2xl ${bgClass} shadow-2xl animate-slide-up`}>
        <div className="p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-lg font-semibold ${textClass}`}>{t('sidebar.newChannel')}</h2>
            <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-medium">
              #
            </div>
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('modal.channelName')}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} mb-3 text-sm outline-none`}
          />

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('modal.channelDesc')}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} mb-4 text-sm outline-none resize-none h-20`}
          />

          {/* Public toggle */}
          <div className={`p-3 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} mb-4`}>
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <div className={`text-sm font-medium ${textClass}`}>
                  {language === 'ru' ? 'Публичный канал' : 'Public channel'}
                </div>
                <div className={`text-xs ${textMuted}`}>
                  {language === 'ru' ? 'Любой сможет найти и подписаться' : 'Anyone can find and subscribe'}
                </div>
              </div>
              <div 
                onClick={() => setIsPublic(!isPublic)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors ${isPublic ? accent.bg : 'bg-neutral-500'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${isPublic ? 'translate-x-5' : ''}`} />
              </div>
            </label>
            
            {isPublic && (
              <input
                type="text"
                value={customHandle}
                onChange={(e) => setCustomHandle(e.target.value)}
                placeholder="@channelname"
                className={`w-full px-3 py-2 mt-3 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
              />
            )}
          </div>

          <p className={`text-xs mb-4 ${textMuted}`}>
            {t('modal.channelNote')}
          </p>

          <button
            onClick={createChannel}
            disabled={!name.trim()}
            className={`w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors text-sm disabled:opacity-40`}
          >
            {t('modal.create')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [username, setUsername] = useState(user?.username || '');
  const [handle, setHandle] = useState(user?.handle || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [copied, setCopied] = useState<string | null>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showFlutterPlus, setShowFlutterPlus] = useState(false);
  const [activationKey, setActivationKey] = useState('');
  const [keyError, setKeyError] = useState('');
  const [keySuccess, setKeySuccess] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<3 | 6 | 12>(3);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get Flutter+ settings
  const getSettings = () => {
    try {
      const data = localStorage.getItem('flutter_plus_settings');
      return data ? JSON.parse(data) : { enabled: true, paymentUrl: '' };
    } catch {
      return { enabled: true, paymentUrl: '' };
    }
  };

  const flutterPlusSettings = getSettings();

  const activateWithKey = () => {
    if (!user || !activationKey.trim()) return;
    
    const keys = getFlutterPlusKeys();
    const key = keys.find(k => k.key === activationKey.trim() && !k.usedBy);
    
    if (!key) {
      setKeyError(language === 'ru' ? 'Неверный или использованный ключ' : 'Invalid or used key');
      return;
    }
    
    // Activate key
    const keyIndex = keys.findIndex(k => k.id === key.id);
    keys[keyIndex].usedBy = user.id;
    keys[keyIndex].usedAt = Date.now();
    saveFlutterPlusKeys(keys);
    
    // Update user
    const months = key.months;
    const currentExpiry = user.flutterPlusUntil || Date.now();
    const newExpiry = Math.max(currentExpiry, Date.now()) + months * 30 * 24 * 60 * 60 * 1000;
    updateUser({ ...user, hasFlutterPlus: true, flutterPlusUntil: newExpiry });
    
    setKeySuccess(true);
    setKeyError('');
    setTimeout(() => {
      setShowFlutterPlus(false);
      setKeySuccess(false);
      setActivationKey('');
    }, 2000);
  };

  const handleBuyPlan = () => {
    if (flutterPlusSettings.paymentUrl) {
      window.open(flutterPlusSettings.paymentUrl, '_blank');
    }
  };

  const saveSettings = () => {
    if (user && username.trim()) {
      updateUser({ 
        ...user, 
        username: username.trim(), 
        handle: handle.startsWith('@') ? handle : `@${handle}`,
        avatar 
      });
      onClose();
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        setAvatar(reader.result as string);
        setShowAvatarPicker(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-neutral-100 text-neutral-900';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-sm rounded-2xl ${bgClass} shadow-2xl animate-slide-up max-h-[85vh] overflow-hidden flex flex-col`}>
        <div className="p-5 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-lg font-semibold ${textClass}`}>{t('settings.title')}</h2>
            <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Avatar */}
          <div className="flex justify-center mb-5">
            <button
              onClick={() => setShowAvatarPicker(!showAvatarPicker)}
              className="relative group"
            >
              <div className={`w-20 h-20 rounded-full ${accent.bg} flex items-center justify-center text-white text-3xl font-medium overflow-hidden`}>
                {avatar && avatar.startsWith('data:') ? (
                  <img src={avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  avatar || user?.username?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            </button>
          </div>

          {/* Avatar Picker */}
          {showAvatarPicker && (
            <div className={`mb-5 p-3 rounded-xl border ${borderClass}`}>
              <p className={`text-xs mb-2 ${textMuted}`}>{t('settings.chooseAvatar')}</p>
              <div className="grid grid-cols-6 gap-2 mb-3">
                {DEFAULT_AVATARS.map((emoji, index) => (
                  <button
                    key={index}
                    onClick={() => { setAvatar(emoji); setShowAvatarPicker(false); }}
                    className={`p-2 text-xl rounded-lg ${hoverClass} ${avatar === emoji ? `ring-2 ${accent.border}` : ''}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`w-full py-2 rounded-lg border-2 border-dashed ${borderClass} ${textMuted} text-sm ${hoverClass}`}
              >
                {t('settings.uploadAvatar')}
              </button>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className={`block text-xs mb-1.5 ${textMuted}`}>Flutter ID</label>
              <button
                onClick={() => user?.flutterId && copyToClipboard(user.flutterId, 'id')}
                className={`w-full px-4 py-2.5 rounded-xl text-left flex items-center justify-between font-mono text-sm transition-colors ${
                  copied === 'id'
                    ? 'bg-green-600/20 text-green-500 border border-green-500/30' 
                    : `${inputClass} border ${borderClass} hover:border-violet-500`
                }`}
              >
                <span>{copied === 'id' ? t('modal.copied') + '!' : user?.flutterId}</span>
                {!copied && (
                  <svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>

            <div>
              <label className={`block text-xs mb-1.5 ${textMuted}`}>{t('settings.name')}</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass} focus:border-violet-500 transition-colors`}
              />
            </div>

            <div>
              <label className={`block text-xs mb-1.5 ${textMuted}`}>
                {language === 'ru' ? 'Ник (@username)' : 'Handle (@username)'}
              </label>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@username"
                className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass} focus:border-violet-500 transition-colors`}
              />
            </div>

            <div>
              <label className={`block text-xs mb-1.5 ${textMuted}`}>
                {language === 'ru' ? 'Телефон' : 'Phone'}
              </label>
              <div className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm border ${borderClass}`}>
                {user?.phone || '-'}
              </div>
            </div>

            {user?.isAdmin && (
              <div className={`p-3 rounded-xl ${accent.bg}/10 border ${accent.border}/20`}>
                <div className={`flex items-center gap-2 ${accent.text} text-sm`}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span className="font-medium">{t('settings.admin')}</span>
                </div>
              </div>
            )}

            {user?.isDeveloper && (
              <div className={`p-3 rounded-xl bg-emerald-600/10 border border-emerald-500/20`}>
                <div className="flex items-center gap-2 text-emerald-500 text-sm">
                  <span className="text-lg">🤖</span>
                  <span className="font-medium">{language === 'ru' ? 'Разработчик ботов' : 'Bot Developer'}</span>
                </div>
              </div>
            )}

            {/* Flutter+ */}
            <div className={`p-4 rounded-xl bg-gradient-to-br from-violet-600/10 via-purple-600/10 to-pink-600/10 border border-violet-500/20`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">✨</span>
                  <span className={`font-semibold ${textClass}`}>Flutter+</span>
                </div>
                {user?.hasFlutterPlus ? (
                  <span className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-500">
                    {language === 'ru' ? 'Активно' : 'Active'}
                  </span>
                ) : (
                  <button
                    onClick={() => setShowFlutterPlus(true)}
                    className={`text-xs px-3 py-1.5 rounded-lg ${accent.bg} text-white`}
                  >
                    {language === 'ru' ? 'Оформить' : 'Subscribe'}
                  </button>
                )}
              </div>
              <div className={`text-xs ${textMuted} space-y-1`}>
                <p>• {language === 'ru' ? 'Публикация историй' : 'Publish stories'}</p>
                <p>• {language === 'ru' ? 'Эмодзи в имени' : 'Emoji in username'}</p>
                <p>• {language === 'ru' ? 'Публичные стикер-паки' : 'Public sticker packs'}</p>
                <p>• {language === 'ru' ? 'Создание смайлов' : 'Create custom emojis'}</p>
              </div>
            </div>
          </div>

          <button
            onClick={saveSettings}
            className={`w-full mt-5 py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors text-sm`}
          >
            {t('modal.save')}
          </button>

          {/* Flutter+ Modal */}
          {showFlutterPlus && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60] animate-fade-in" onClick={() => setShowFlutterPlus(false)}>
              <div className={`w-full max-w-sm rounded-2xl ${bgClass} p-6 animate-slide-up max-h-[85vh] overflow-y-auto`} onClick={e => e.stopPropagation()}>
                <div className="text-center mb-6">
                  <div className="text-5xl mb-3">✨</div>
                  <h3 className={`text-xl font-bold ${textClass}`}>Flutter+</h3>
                  <p className={`text-sm mt-1 ${textMuted}`}>
                    {language === 'ru' ? 'Премиум возможности' : 'Premium features'}
                  </p>
                </div>

                <div className={`space-y-3 mb-6 p-4 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <div className="flex items-center gap-3">
                    <span>📖</span>
                    <span className={`text-sm ${textClass}`}>{language === 'ru' ? 'Истории 24 часа' : '24h Stories'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>😊</span>
                    <span className={`text-sm ${textClass}`}>{language === 'ru' ? 'Эмодзи в имени' : 'Name emojis'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>🎨</span>
                    <span className={`text-sm ${textClass}`}>{language === 'ru' ? 'Публичные стикеры' : 'Public stickers'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span>🎭</span>
                    <span className={`text-sm ${textClass}`}>{language === 'ru' ? 'Кастомные эмодзи' : 'Custom emojis'}</span>
                  </div>
                </div>

                {/* Plan selection */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {([3, 6, 12] as const).map(months => (
                    <button
                      key={months}
                      onClick={() => setSelectedPlan(months)}
                      className={`p-3 rounded-xl text-center transition-all ${
                        selectedPlan === months 
                          ? `${accent.bg} text-white` 
                          : `${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} ${textClass}`
                      }`}
                    >
                      <div className="text-lg font-bold">{months}</div>
                      <div className="text-xs opacity-80">{language === 'ru' ? 'мес.' : 'mo.'}</div>
                    </button>
                  ))}
                </div>

                {/* Payment button or key only */}
                {flutterPlusSettings.paymentUrl ? (
                  <button
                    onClick={handleBuyPlan}
                    className={`w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-medium mb-3`}
                  >
                    {language === 'ru' ? 'Оформить подписку' : 'Subscribe'}
                  </button>
                ) : (
                  <p className={`text-center text-sm mb-3 ${textMuted}`}>
                    {language === 'ru' ? 'Подписка доступна только по ключу' : 'Subscription available only by key'}
                  </p>
                )}

                {/* Activation key */}
                <div className={`p-4 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <p className={`text-xs mb-2 ${textMuted}`}>
                    {language === 'ru' ? 'Активировать ключ:' : 'Activate key:'}
                  </p>
                  <input
                    type="text"
                    value={activationKey}
                    onChange={(e) => { setActivationKey(e.target.value.toUpperCase()); setKeyError(''); }}
                    placeholder="FP-XXXX-XXXX-XXXX-XXXX"
                    className={`w-full px-3 py-2 rounded-lg ${isDark ? 'bg-neutral-700' : 'bg-white'} ${textClass} text-sm outline-none border ${borderClass} font-mono mb-2`}
                  />
                  {keyError && <p className="text-red-500 text-xs mb-2">{keyError}</p>}
                  {keySuccess && <p className="text-green-500 text-xs mb-2">{language === 'ru' ? 'Ключ активирован!' : 'Key activated!'}</p>}
                  <button
                    onClick={activateWithKey}
                    disabled={!activationKey.trim()}
                    className={`w-full py-2 rounded-lg ${accent.bg} text-white text-sm disabled:opacity-50`}
                  >
                    {language === 'ru' ? 'Активировать' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}
