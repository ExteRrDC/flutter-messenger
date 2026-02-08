import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { SupportRequest, Message, Chat, DeveloperRequest, FlutterPlusKey } from '../types';
import { getSupportRequests, saveSupportRequests, getChats, getMessages, saveMessages, generateId, getDeveloperRequests, saveDeveloperRequests, getFlutterPlusKeys, saveFlutterPlusKeys, generateFlutterPlusKey } from '../store';

interface AdminPanelProps {
  onBack: () => void;
}

type Tab = 'users' | 'support' | 'developers' | 'keys' | 'settings';

export function AdminPanel({ onBack }: AdminPanelProps) {
  const { users, deleteUser, user, updateUser } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [devRequests, setDevRequests] = useState<DeveloperRequest[]>([]);
  const [flutterPlusKeys, setFlutterPlusKeys] = useState<FlutterPlusKey[]>([]);
  const [selectedSupportChat, setSelectedSupportChat] = useState<Chat | null>(null);
  const [supportMessages, setSupportMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [keyMonths, setKeyMonths] = useState<3 | 6 | 12>(3);
  const [paymentUrl, setPaymentUrl] = useState(() => {
    try {
      const data = localStorage.getItem('flutter_plus_settings');
      return data ? JSON.parse(data).paymentUrl || '' : '';
    } catch { return ''; }
  });

  useEffect(() => {
    const loadRequests = () => {
      setSupportRequests(getSupportRequests());
      setDevRequests(getDeveloperRequests());
      setFlutterPlusKeys(getFlutterPlusKeys());
    };
    loadRequests();
    const interval = setInterval(loadRequests, 1000);
    return () => clearInterval(interval);
  }, []);

  const createKey = () => {
    if (!user) return;
    const newKey: FlutterPlusKey = {
      id: generateId(),
      key: generateFlutterPlusKey(),
      months: keyMonths,
      createdAt: Date.now(),
      createdBy: user.id
    };
    const keys = getFlutterPlusKeys();
    keys.push(newKey);
    saveFlutterPlusKeys(keys);
    setFlutterPlusKeys([...keys]);
  };

  const copyKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const deleteKey = (keyId: string) => {
    const keys = getFlutterPlusKeys().filter(k => k.id !== keyId);
    saveFlutterPlusKeys(keys);
    setFlutterPlusKeys([...keys]);
  };

  useEffect(() => {
    if (!selectedSupportChat) return;
    
    const loadMessages = () => {
      const allMessages = getMessages();
      setSupportMessages(allMessages.filter(m => m.chatId === selectedSupportChat.id));
    };
    loadMessages();
    const interval = setInterval(loadMessages, 500);
    return () => clearInterval(interval);
  }, [selectedSupportChat]);

  const handleDeleteUser = (userId: string) => {
    if (userId === user?.id) {
      alert(t('admin.cantDeleteSelf'));
      return;
    }
    if (confirm(t('admin.deleteUser'))) {
      deleteUser(userId);
    }
  };

  const toggleAdmin = (targetUser: typeof users[0]) => {
    if (targetUser.id === user?.id) {
      alert(t('admin.cantChangeSelf'));
      return;
    }
    updateUser({ ...targetUser, isAdmin: !targetUser.isAdmin });
  };

  const toggleDeveloper = (targetUser: typeof users[0]) => {
    updateUser({ ...targetUser, isDeveloper: !targetUser.isDeveloper });
  };

  const copyFlutterId = async (fid: string) => {
    await navigator.clipboard.writeText(fid);
    setCopiedId(fid);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openSupportChat = (request: SupportRequest) => {
    const chats = getChats();
    const chat = chats.find(c => c.id === request.chatId);
    if (chat) {
      setSelectedSupportChat(chat);
      
      const requests = getSupportRequests();
      const reqIndex = requests.findIndex(r => r.id === request.id);
      if (reqIndex >= 0) {
        requests[reqIndex].status = 'active';
        saveSupportRequests(requests);
      }
    }
  };

  const sendSupportMessage = () => {
    if (!newMessage.trim() || !selectedSupportChat || !user) return;

    const msg: Message = {
      id: generateId(),
      chatId: selectedSupportChat.id,
      senderId: user.id,
      text: `[${t('support.title')}] ${newMessage.trim()}`,
      timestamp: Date.now()
    };

    const allMessages = getMessages();
    allMessages.push(msg);
    saveMessages(allMessages);
    setNewMessage('');
  };

  const resolveRequest = (requestId: string) => {
    const requests = getSupportRequests();
    const reqIndex = requests.findIndex(r => r.id === requestId);
    if (reqIndex >= 0) {
      requests[reqIndex].status = 'resolved';
      saveSupportRequests(requests);
    }
    setSelectedSupportChat(null);
  };

  const handleDevRequest = (requestId: string, status: 'approved' | 'rejected') => {
    const requests = getDeveloperRequests();
    const reqIndex = requests.findIndex(r => r.id === requestId);
    if (reqIndex >= 0) {
      requests[reqIndex].status = status;
      saveDeveloperRequests(requests);
      setDevRequests([...requests]);
      
      // If approved, update user
      if (status === 'approved') {
        const targetUser = users.find(u => u.id === requests[reqIndex].userId);
        if (targetUser) {
          updateUser({ ...targetUser, isDeveloper: true });
        }
      }
    }
  };

  const getUserById = (userId: string) => users.find(u => u.id === userId);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-950' : 'bg-white';
  const cardBg = isDark ? 'bg-neutral-900' : 'bg-neutral-50';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-white text-neutral-900 placeholder-neutral-400';

  const pendingSupport = supportRequests.filter(r => r.status === 'pending').length;
  const pendingDev = devRequests.filter(r => r.status === 'pending').length;

  const isOnline = (u: typeof users[0]) => u.online && u.lastSeen && (Date.now() - u.lastSeen) < 10000;

  return (
    <div className={`flex-1 h-screen flex flex-col ${bgClass}`}>
      {/* Header */}
      <div className={`px-4 py-3 border-b ${cardBg} ${borderClass} flex items-center gap-3`}>
        <button onClick={onBack} className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <div>
          <div className={`font-medium text-sm ${textClass}`}>{t('admin.title')}</div>
          <div className={`text-xs ${textMuted}`}>{t('admin.subtitle')}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex border-b ${borderClass}`}>
        <button
          onClick={() => { setActiveTab('users'); setSelectedSupportChat(null); }}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === 'users' 
              ? `${accent.text} border-b-2 ${accent.border}` 
              : textMuted
          }`}
        >
          {t('admin.users')} ({users.length})
        </button>
        <button
          onClick={() => { setActiveTab('support'); setSelectedSupportChat(null); }}
          className={`flex-1 py-3 text-sm font-medium relative transition-colors ${
            activeTab === 'support' 
              ? `${accent.text} border-b-2 ${accent.border}` 
              : textMuted
          }`}
        >
          {t('admin.requests')}
          {pendingSupport > 0 && (
            <span className="absolute top-2 ml-1 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
              {pendingSupport}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('developers'); setSelectedSupportChat(null); }}
          className={`flex-1 py-3 text-sm font-medium relative transition-colors ${
            activeTab === 'developers' 
              ? `${accent.text} border-b-2 ${accent.border}` 
              : textMuted
          }`}
        >
          {language === 'ru' ? 'Боты' : 'Bots'}
          {pendingDev > 0 && (
            <span className="absolute top-2 ml-1 px-1.5 py-0.5 bg-orange-500 text-white text-[10px] rounded-full">
              {pendingDev}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('keys'); setSelectedSupportChat(null); }}
          className={`flex-1 py-3 text-sm font-medium relative transition-colors ${
            activeTab === 'keys' 
              ? `${accent.text} border-b-2 ${accent.border}` 
              : textMuted
          }`}
        >
          {language === 'ru' ? 'Ключи' : 'Keys'}
        </button>
        <button
          onClick={() => { setActiveTab('settings'); setSelectedSupportChat(null); }}
          className={`flex-1 py-3 text-sm font-medium relative transition-colors ${
            activeTab === 'settings' 
              ? `${accent.text} border-b-2 ${accent.border}` 
              : textMuted
          }`}
        >
          ⚙️
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'users' && (
          <div className="space-y-2 max-w-2xl mx-auto">
            {users.map(u => (
              <div key={u.id} className={`p-4 rounded-xl ${cardBg} border ${borderClass} flex items-center gap-4`}>
                <div className="relative">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm overflow-hidden ${
                    u.isAdmin ? 'bg-amber-600' : accent.bg
                  }`}>
                    {u.avatar?.startsWith('data:') ? (
                      <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      u.avatar || u.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${isDark ? 'border-neutral-900' : 'border-neutral-50'} ${isOnline(u) ? 'bg-green-500' : 'bg-neutral-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-medium text-sm flex items-center gap-2 ${textClass}`}>
                    <span className="truncate">{u.username}</span>
                    {u.isAdmin && (
                      <svg className="w-4 h-4 text-amber-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
                      </svg>
                    )}
                    {u.isDeveloper && <span className="text-lg">🤖</span>}
                    {u.id === user?.id && <span className={`${accent.text} text-xs`}>{t('admin.you')}</span>}
                  </div>
                  <button
                    onClick={() => copyFlutterId(u.flutterId)}
                    className={`text-xs flex items-center gap-1 mt-0.5 transition-colors ${
                      copiedId === u.flutterId ? 'text-green-500' : `${textMuted} hover:text-violet-500`
                    }`}
                  >
                    {copiedId === u.flutterId ? (
                      <>✓ {t('modal.copied')}</>
                    ) : (
                      <span className="font-mono">{u.flutterId}</span>
                    )}
                  </button>
                  <div className={`text-xs ${textMuted}`}>{u.handle}</div>
                  <div className={`text-[10px] mt-1 ${textMuted}`}>
                    {formatDate(u.createdAt)}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => toggleAdmin(u)}
                    disabled={u.id === user?.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 ${
                      u.isAdmin 
                        ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' 
                        : `${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} ${textMuted}`
                    }`}
                  >
                    Admin
                  </button>
                  <button
                    onClick={() => toggleDeveloper(u)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      u.isDeveloper 
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                        : `${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} ${textMuted}`
                    }`}
                  >
                    🤖
                  </button>
                  <button
                    onClick={() => handleDeleteUser(u.id)}
                    disabled={u.id === user?.id}
                    className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-40"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'support' && !selectedSupportChat && (
          <div className="space-y-2 max-w-2xl mx-auto">
            {supportRequests.length === 0 ? (
              <div className={`text-center py-16 ${textMuted}`}>
                <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <p className="text-sm">{t('admin.noRequests')}</p>
              </div>
            ) : (
              supportRequests.map(req => {
                const reqUser = getUserById(req.userId);
                return (
                  <div key={req.id} className={`p-4 rounded-xl ${cardBg} border ${borderClass} flex items-center gap-4`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm overflow-hidden ${
                      req.status === 'pending' ? 'bg-red-600' :
                      req.status === 'active' ? 'bg-emerald-600' :
                      'bg-neutral-600'
                    }`}>
                      {reqUser?.avatar?.startsWith('data:') ? (
                        <img src={reqUser.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        reqUser?.avatar || reqUser?.username.charAt(0).toUpperCase() || '?'
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium text-sm truncate ${textClass}`}>
                        {reqUser?.username || t('chat.deleted')}
                      </div>
                      <div className={`text-xs ${
                        req.status === 'pending' ? 'text-red-500' :
                        req.status === 'active' ? 'text-emerald-500' : textMuted
                      }`}>
                        {req.status === 'pending' ? t('admin.pending') :
                         req.status === 'active' ? t('admin.active') : t('admin.resolved')}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {req.status !== 'resolved' && (
                        <button
                          onClick={() => openSupportChat(req)}
                          className={`px-3 py-1.5 rounded-lg ${accent.bg}/10 ${accent.text} text-xs font-medium hover:${accent.bg}/20 transition-colors`}
                        >
                          {t('admin.open')}
                        </button>
                      )}
                      {req.status === 'active' && (
                        <button
                          onClick={() => resolveRequest(req.id)}
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'support' && selectedSupportChat && (
          <div className={`h-full flex flex-col rounded-xl overflow-hidden border ${borderClass} max-w-2xl mx-auto`}>
            <div className={`p-3 ${cardBg} flex items-center justify-between border-b ${borderClass}`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full ${accent.bg} flex items-center justify-center text-white text-sm font-medium overflow-hidden`}>
                  {getUserById(selectedSupportChat.participants.find(p => p !== user?.id) || '')?.avatar?.startsWith('data:') ? (
                    <img src={getUserById(selectedSupportChat.participants.find(p => p !== user?.id) || '')?.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    getUserById(selectedSupportChat.participants.find(p => p !== user?.id) || '')?.avatar ||
                    getUserById(selectedSupportChat.participants.find(p => p !== user?.id) || '')?.username.charAt(0).toUpperCase() || '?'
                  )}
                </div>
                <div>
                  <div className={`text-sm font-medium ${textClass}`}>
                    {getUserById(selectedSupportChat.participants.find(p => p !== user?.id) || '')?.username || 'User'}
                  </div>
                  <div className={`text-[10px] ${textMuted}`}>{t('admin.supportChat')}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedSupportChat(null)}
                className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className={`flex-1 overflow-y-auto p-4 space-y-2 ${isDark ? 'bg-neutral-900' : 'bg-white'}`}>
              {supportMessages.map(msg => {
                const isSupport = msg.senderId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isSupport ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                    <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                      msg.isAI ? 'bg-emerald-600 text-white' :
                      isSupport ? `${accent.bg} text-white` : 
                      isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-neutral-100 text-neutral-900'
                    }`}>
                      <p className="break-words whitespace-pre-wrap text-sm">{msg.text}</p>
                      <div className="text-[10px] mt-1 opacity-60">
                        {new Date(msg.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`p-3 ${cardBg} border-t ${borderClass}`}>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendSupportMessage()}
                  placeholder={t('admin.reply')}
                  className={`flex-1 px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass} focus:${accent.border} transition-colors`}
                />
                <button
                  onClick={sendSupportMessage}
                  disabled={!newMessage.trim()}
                  className={`px-4 py-2 ${accent.bg} ${accent.hover} text-white rounded-lg text-sm transition-colors disabled:opacity-40`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'developers' && (
          <div className="space-y-2 max-w-2xl mx-auto">
            {devRequests.length === 0 ? (
              <div className={`text-center py-16 ${textMuted}`}>
                <div className="text-4xl mb-3">🤖</div>
                <p className="text-sm">{language === 'ru' ? 'Нет заявок на разработчика' : 'No developer requests'}</p>
              </div>
            ) : (
              devRequests.map(req => {
                const reqUser = getUserById(req.userId);
                return (
                  <div key={req.id} className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
                    <div className="flex items-center gap-4 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm overflow-hidden ${accent.bg}`}>
                        {reqUser?.avatar?.startsWith('data:') ? (
                          <img src={reqUser.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          reqUser?.avatar || reqUser?.username.charAt(0).toUpperCase() || '?'
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`font-medium text-sm truncate ${textClass}`}>
                          {reqUser?.username || t('chat.deleted')}
                        </div>
                        <div className={`text-xs ${
                          req.status === 'pending' ? 'text-orange-500' :
                          req.status === 'approved' ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {req.status === 'pending' ? (language === 'ru' ? 'На рассмотрении' : 'Pending') :
                           req.status === 'approved' ? (language === 'ru' ? 'Одобрено' : 'Approved') : 
                           (language === 'ru' ? 'Отклонено' : 'Rejected')}
                        </div>
                      </div>
                    </div>
                    
                    <div className={`p-3 rounded-lg ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} mb-3`}>
                      <p className={`text-xs ${textMuted} mb-1`}>{language === 'ru' ? 'Причина:' : 'Reason:'}</p>
                      <p className={`text-sm ${textClass}`}>{req.reason}</p>
                    </div>
                    
                    {req.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDevRequest(req.id, 'rejected')}
                          className="flex-1 py-2 rounded-lg bg-red-500/10 text-red-500 text-sm font-medium hover:bg-red-500/20 transition-colors"
                        >
                          {language === 'ru' ? 'Отклонить' : 'Reject'}
                        </button>
                        <button
                          onClick={() => handleDevRequest(req.id, 'approved')}
                          className="flex-1 py-2 rounded-lg bg-green-500/10 text-green-500 text-sm font-medium hover:bg-green-500/20 transition-colors"
                        >
                          {language === 'ru' ? 'Одобрить' : 'Approve'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'keys' && (
          <div className="space-y-4 max-w-2xl mx-auto">
            {/* Generate new key */}
            <div className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
              <h3 className={`text-sm font-medium mb-3 ${textClass}`}>
                {language === 'ru' ? 'Создать ключ Flutter+' : 'Generate Flutter+ Key'}
              </h3>
              <div className="flex gap-2 mb-3">
                {([3, 6, 12] as const).map(months => (
                  <button
                    key={months}
                    onClick={() => setKeyMonths(months)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                      keyMonths === months 
                        ? `${accent.bg} text-white` 
                        : `${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} ${textMuted}`
                    }`}
                  >
                    {months} {language === 'ru' ? 'мес' : 'mo'}
                  </button>
                ))}
              </div>
              <button
                onClick={createKey}
                className={`w-full py-2.5 rounded-lg ${accent.bg} text-white text-sm font-medium hover:opacity-90 transition-opacity`}
              >
                {language === 'ru' ? 'Сгенерировать ключ' : 'Generate Key'}
              </button>
            </div>

            {/* Keys list */}
            <div className="space-y-2">
              {flutterPlusKeys.length === 0 ? (
                <div className={`text-center py-8 ${textMuted}`}>
                  <p className="text-sm">{language === 'ru' ? 'Нет сгенерированных ключей' : 'No generated keys'}</p>
                </div>
              ) : (
                flutterPlusKeys.map(fpKey => {
                  const keyUser = fpKey.usedBy ? getUserById(fpKey.usedBy) : null;
                  return (
                    <div key={fpKey.id} className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
                      <div className="flex items-center justify-between mb-2">
                        <button
                          onClick={() => copyKey(fpKey.key)}
                          className={`font-mono text-sm transition-colors ${
                            copiedId === fpKey.key ? 'text-green-500' : accent.text
                          }`}
                        >
                          {copiedId === fpKey.key ? '✓ Copied' : fpKey.key}
                        </button>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          fpKey.usedBy 
                            ? 'bg-neutral-500/20 text-neutral-500' 
                            : 'bg-green-500/20 text-green-500'
                        }`}>
                          {fpKey.months} {language === 'ru' ? 'мес' : 'mo'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className={`text-xs ${textMuted}`}>
                          {fpKey.usedBy ? (
                            <span>{language === 'ru' ? 'Использован:' : 'Used by:'} {keyUser?.username || 'Unknown'}</span>
                          ) : (
                            <span>{language === 'ru' ? 'Не использован' : 'Not used'}</span>
                          )}
                        </div>
                        {!fpKey.usedBy && (
                          <button
                            onClick={() => deleteKey(fpKey.id)}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-4 max-w-2xl mx-auto">
            {/* Flutter+ Payment Settings */}
            <div className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
              <h3 className={`text-sm font-medium mb-3 ${textClass}`}>
                {language === 'ru' ? 'Настройки Flutter+' : 'Flutter+ Settings'}
              </h3>
              <div className="space-y-3">
                <div>
                  <label className={`block text-xs mb-1.5 ${textMuted}`}>
                    {language === 'ru' ? 'Ссылка на оплату' : 'Payment URL'}
                  </label>
                  <input
                    type="text"
                    value={paymentUrl}
                    onChange={(e) => setPaymentUrl(e.target.value)}
                    placeholder="https://payment.example.com/flutter-plus"
                    className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                  />
                  <p className={`text-xs mt-1 ${textMuted}`}>
                    {language === 'ru' 
                      ? 'Оставьте пустым, чтобы подписка была доступна только по ключам' 
                      : 'Leave empty to allow subscription only via keys'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    localStorage.setItem('flutter_plus_settings', JSON.stringify({ 
                      enabled: true, 
                      paymentUrl: paymentUrl 
                    }));
                    alert(language === 'ru' ? 'Настройки сохранены!' : 'Settings saved!');
                  }}
                  className={`w-full py-2.5 rounded-lg ${accent.bg} text-white text-sm font-medium`}
                >
                  {language === 'ru' ? 'Сохранить настройки' : 'Save Settings'}
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
              <h3 className={`text-sm font-medium mb-3 ${textClass}`}>
                {language === 'ru' ? 'Статистика' : 'Statistics'}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-3 rounded-lg ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <div className={`text-2xl font-bold ${accent.text}`}>{users.length}</div>
                  <div className={`text-xs ${textMuted}`}>{language === 'ru' ? 'Пользователей' : 'Users'}</div>
                </div>
                <div className={`p-3 rounded-lg ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <div className="text-2xl font-bold text-green-500">
                    {users.filter(u => u.hasFlutterPlus).length}
                  </div>
                  <div className={`text-xs ${textMuted}`}>Flutter+</div>
                </div>
                <div className={`p-3 rounded-lg ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <div className="text-2xl font-bold text-emerald-500">
                    {users.filter(u => u.isDeveloper).length}
                  </div>
                  <div className={`text-xs ${textMuted}`}>{language === 'ru' ? 'Разработчиков' : 'Developers'}</div>
                </div>
                <div className={`p-3 rounded-lg ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                  <div className="text-2xl font-bold text-amber-500">
                    {users.filter(u => u.isAdmin).length}
                  </div>
                  <div className={`text-xs ${textMuted}`}>{language === 'ru' ? 'Админов' : 'Admins'}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
