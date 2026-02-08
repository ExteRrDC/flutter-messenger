import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { useAuth } from '../contexts/AuthContext';
import { Chat, CallState } from '../types';
import { getChats, getUsers, generateId } from '../store';
import { Sidebar } from './Sidebar';
import { ChatView } from './ChatView';
import { NewChatModal, NewGroupModal, NewChannelModal, SettingsModal } from './Modals';
import { SupportChat } from './SupportChat';
import { AdminPanel } from './AdminPanel';
import { AppearanceModal } from './AppearanceModal';
import { BotBuilder } from './BotBuilder';
import { Stories } from './Stories';
import { Call, CallSettingsModal } from './Call';

type View = 'chat' | 'support' | 'admin' | 'bots';
type Modal = 'newChat' | 'newGroup' | 'newChannel' | 'settings' | 'appearance' | 'stories' | 'callSettings' | null;

export function Messenger() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const { user, updateUser } = useAuth();
  
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [view, setView] = useState<View>('chat');
  const [modal, setModal] = useState<Modal>(null);
  const [, setRefresh] = useState(0);
  const [activeCall, setActiveCall] = useState<CallState | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setRefresh(r => r + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectChat = (chat: Chat) => {
    setSelectedChat(chat);
    setView('chat');
  };

  const handleBack = () => {
    setSelectedChat(null);
    setView('chat');
  };

  const handleChatUpdate = (chat: Chat | null) => {
    setSelectedChat(chat);
    if (!chat) {
      setView('chat');
    }
  };

  const refreshChats = () => {
    const chats = getChats();
    if (selectedChat) {
      const updated = chats.find(c => c.id === selectedChat.id);
      if (updated) setSelectedChat(updated);
    }
  };

  const handleStartCall = (type: 'audio' | 'video') => {
    if (!user || !selectedChat || selectedChat.type !== 'private') return;
    
    const otherId = selectedChat.participants.find(p => p !== user.id && !p.startsWith('bot_'));
    if (!otherId) return;
    
    const users = getUsers();
    const otherUser = users.find(u => u.id === otherId);
    if (!otherUser) return;

    const call: CallState = {
      id: generateId(),
      callerId: user.id,
      receiverId: otherId,
      chatId: selectedChat.id,
      type,
      status: 'active', // For demo, immediately active
      startTime: Date.now()
    };
    setActiveCall(call);
  };

  const handleEndCall = () => {
    setActiveCall(null);
  };

  const getRemoteUser = () => {
    if (!activeCall || !user) return null;
    const users = getUsers();
    const otherId = activeCall.callerId === user.id ? activeCall.receiverId : activeCall.callerId;
    return users.find(u => u.id === otherId);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-neutral-100';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';

  // Mobile: show sidebar or chat
  // Desktop: show both
  const showSidebar = !selectedChat && view === 'chat';
  const showContent = selectedChat || view !== 'chat';

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - hidden on mobile when chat is selected */}
      <div className={`${showSidebar ? 'flex w-full' : 'hidden'} md:flex md:w-auto`}>
        <Sidebar
          selectedChat={selectedChat}
          onSelectChat={handleSelectChat}
          onNewChat={() => setModal('newChat')}
          onNewGroup={() => setModal('newGroup')}
          onNewChannel={() => setModal('newChannel')}
          onSupport={() => setView('support')}
          onAdmin={() => setView('admin')}
          onSettings={() => setModal('settings')}
          onAppearance={() => setModal('appearance')}
          onBots={() => setView('bots')}
          onStories={() => setModal('stories')}
        />
      </div>

      {/* Main content - full screen on mobile */}
      <div className={`${showContent ? 'flex w-full' : 'hidden'} md:flex md:flex-1`}>
        {view === 'support' ? (
          <SupportChat onBack={handleBack} />
        ) : view === 'admin' ? (
          <AdminPanel onBack={handleBack} />
        ) : view === 'bots' ? (
          <BotBuilder onBack={handleBack} />
        ) : selectedChat ? (
          <ChatView 
            chat={selectedChat} 
            onBack={handleBack}
            onChatUpdate={handleChatUpdate}
            onStartCall={handleStartCall}
          />
        ) : (
          <div className={`flex-1 hidden md:flex flex-col items-center justify-center ${bgClass}`}>
            <div className="text-center">
              <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl ${accent.bg} flex items-center justify-center`}>
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h2 className={`text-lg font-medium mb-1 ${textClass}`}>
                Flutter
              </h2>
              <p className={`text-sm ${textMuted}`}>
                {t('general.selectChat')}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal === 'newChat' && (
        <NewChatModal onClose={() => setModal(null)} onCreated={refreshChats} />
      )}
      {modal === 'newGroup' && (
        <NewGroupModal onClose={() => setModal(null)} onCreated={refreshChats} />
      )}
      {modal === 'newChannel' && (
        <NewChannelModal onClose={() => setModal(null)} onCreated={refreshChats} />
      )}
      {modal === 'settings' && (
        <SettingsModal onClose={() => setModal(null)} />
      )}
      {modal === 'appearance' && (
        <AppearanceModal onClose={() => setModal(null)} />
      )}
      {modal === 'stories' && (
        <Stories onClose={() => setModal(null)} />
      )}
      {modal === 'callSettings' && user && (
        <CallSettingsModal 
          onClose={() => setModal(null)} 
          user={user}
          onUpdateUser={updateUser}
        />
      )}

      {/* Active call overlay */}
      {activeCall && user && getRemoteUser() && (
        <Call
          call={activeCall}
          localUser={user}
          remoteUser={getRemoteUser()!}
          onEnd={handleEndCall}
          onToggleMute={() => {}}
          onToggleVideo={() => {}}
          onToggleScreenShare={() => {}}
        />
      )}
    </div>
  );
}
