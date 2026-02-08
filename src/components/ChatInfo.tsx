import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Chat, User } from '../types';
import { getChats, saveChats, getUsers } from '../store';

interface ChatInfoProps {
  chat: Chat;
  onClose: () => void;
  onUpdate: (chat: Chat) => void;
  onLeave: () => void;
}

function UserAvatar({ targetUser, size = 'sm' }: { targetUser: User | undefined, size?: 'sm' | 'md' | 'lg' }) {
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-sm' : size === 'lg' ? 'w-20 h-20 text-3xl' : 'w-10 h-10 text-base';
  const avatarContent = targetUser?.avatar;
  const isImage = avatarContent && avatarContent.startsWith('data:');
  
  const isOnline = targetUser?.online && targetUser?.lastSeen && (Date.now() - targetUser.lastSeen) < 10000;
  
  return (
    <div className="relative">
      <div className={`${sizeClass} rounded-full ${accent.bg} flex items-center justify-center text-white font-medium overflow-hidden`}>
        {isImage ? (
          <img src={avatarContent} alt="" className="w-full h-full object-cover" />
        ) : (
          avatarContent || targetUser?.username?.charAt(0).toUpperCase() || '?'
        )}
      </div>
      {size !== 'lg' && (
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-neutral-900 ${isOnline ? 'bg-green-500' : 'bg-neutral-500'}`} />
      )}
    </div>
  );
}

export function ChatInfo({ chat, onClose, onUpdate, onLeave }: ChatInfoProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(chat.name);
  const [description, setDescription] = useState(chat.description || '');
  const [showAddMembers, setShowAddMembers] = useState(false);

  const isCreator = chat.creatorId === user?.id;
  const allUsers = getUsers();
  const participants = chat.participants.map(pid => allUsers.find(u => u.id === pid)).filter(Boolean) as User[];
  const nonParticipants = allUsers.filter(u => !chat.participants.includes(u.id) && u.id !== user?.id);

  const getChatName = () => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      const other = allUsers.find(u => u.id === otherId);
      return other?.username || t('chat.deleted');
    }
    return chat.name;
  };

  const getOtherUser = () => {
    if (chat.type === 'private') {
      const otherId = chat.participants.find(p => p !== user?.id);
      return allUsers.find(u => u.id === otherId);
    }
    return undefined;
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const chats = getChats();
    const index = chats.findIndex(c => c.id === chat.id);
    if (index >= 0) {
      chats[index] = { ...chats[index], name: name.trim(), description: description.trim() };
      saveChats(chats);
      onUpdate(chats[index]);
    }
    setIsEditing(false);
  };

  const addMember = (userId: string) => {
    const chats = getChats();
    const index = chats.findIndex(c => c.id === chat.id);
    if (index >= 0) {
      if (!chats[index].participants.includes(userId)) {
        chats[index].participants.push(userId);
        saveChats(chats);
        onUpdate(chats[index]);
      }
    }
    setShowAddMembers(false);
  };

  const removeMember = (userId: string) => {
    if (userId === chat.creatorId) return;
    const chats = getChats();
    const index = chats.findIndex(c => c.id === chat.id);
    if (index >= 0) {
      chats[index].participants = chats[index].participants.filter(p => p !== userId);
      saveChats(chats);
      onUpdate(chats[index]);
    }
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-neutral-100 text-neutral-900';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const otherUser = getOtherUser();

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-md rounded-2xl ${bgClass} shadow-2xl animate-slide-up max-h-[85vh] overflow-hidden flex flex-col`}>
        {/* Header */}
        <div className={`p-4 border-b ${borderClass} flex items-center justify-between shrink-0`}>
          <h2 className={`text-lg font-semibold ${textClass}`}>{t('chatInfo.title')}</h2>
          <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {/* Avatar & Name */}
          <div className="text-center mb-6">
            {chat.type === 'private' && otherUser ? (
              <div className="flex justify-center">
                <UserAvatar targetUser={otherUser} size="lg" />
              </div>
            ) : (
              <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-white text-3xl font-medium ${
                chat.type === 'channel' ? 'bg-blue-600' : chat.type === 'group' ? 'bg-orange-600' : accent.bg
              }`}>
                {chat.type === 'channel' ? '#' : getChatName().charAt(0).toUpperCase()}
              </div>
            )}
            
            {isEditing && (chat.type === 'group' || chat.type === 'channel') ? (
              <div className="mt-4 space-y-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg ${inputClass} text-center text-sm outline-none border ${borderClass}`}
                  placeholder={t('modal.groupName')}
                />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass} resize-none h-20`}
                  placeholder={t('modal.groupDesc')}
                />
                <div className="flex gap-2">
                  <button onClick={() => setIsEditing(false)} className={`flex-1 py-2 rounded-lg ${hoverClass} ${textMuted} text-sm`}>
                    {t('modal.cancel')}
                  </button>
                  <button onClick={handleSave} className={`flex-1 py-2 rounded-lg ${accent.bg} text-white text-sm`}>
                    {t('modal.save')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className={`mt-3 text-xl font-semibold ${textClass}`}>{getChatName()}</h3>
                {chat.handle && (
                  <p className={`text-sm ${textMuted}`}>{chat.handle}</p>
                )}
                {chat.type === 'private' && otherUser && (
                  <p className={`text-sm ${textMuted}`}>{otherUser.handle}</p>
                )}
                {chat.type !== 'private' && (
                  <p className={`text-sm ${textMuted} mt-1`}>
                    {chat.participants.length} {chat.type === 'channel' ? t('chat.subscribers') : t('chat.members')}
                    {chat.isPublic && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-500">
                        {language === 'ru' ? 'Публичный' : 'Public'}
                      </span>
                    )}
                  </p>
                )}
                {isCreator && (chat.type === 'group' || chat.type === 'channel') && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className={`mt-2 text-xs ${accent.text}`}
                  >
                    {t('chatInfo.editName')}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Description */}
          {chat.type !== 'private' && !isEditing && (
            <div className={`p-3 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-50'} mb-4`}>
              <div className={`text-xs ${textMuted} mb-1`}>{t('chatInfo.description')}</div>
              <div className={`text-sm ${textClass}`}>
                {chat.description || t('chatInfo.noDescription')}
              </div>
            </div>
          )}

          {/* Info */}
          <div className={`p-3 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-50'} mb-4 space-y-2`}>
            {chat.type !== 'private' && (
              <div className="flex justify-between text-sm">
                <span className={textMuted}>{t('chatInfo.creator')}</span>
                <span className={textClass}>{allUsers.find(u => u.id === chat.creatorId)?.username || t('chat.unknown')}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className={textMuted}>{t('chatInfo.created')}</span>
              <span className={textClass}>{formatDate(chat.createdAt)}</span>
            </div>
          </div>

          {/* Participants (for groups) */}
          {chat.type === 'group' && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-medium ${textClass}`}>{t('modal.participants')}</span>
                {isCreator && (
                  <button
                    onClick={() => setShowAddMembers(!showAddMembers)}
                    className={`text-xs ${accent.text}`}
                  >
                    {showAddMembers ? t('modal.cancel') : t('chatInfo.addMembers')}
                  </button>
                )}
              </div>

              {showAddMembers && (
                <div className={`mb-3 p-2 rounded-xl border ${borderClass} max-h-32 overflow-y-auto`}>
                  {nonParticipants.length === 0 ? (
                    <p className={`text-center py-2 text-sm ${textMuted}`}>{t('modal.noUsers')}</p>
                  ) : (
                    nonParticipants.map(u => (
                      <button
                        key={u.id}
                        onClick={() => addMember(u.id)}
                        className={`w-full p-2 rounded-lg flex items-center gap-2 ${hoverClass}`}
                      >
                        <UserAvatar targetUser={u} size="sm" />
                        <span className={`text-sm ${textClass}`}>{u.username}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              <div className="space-y-1">
                {participants.map(p => (
                  <div key={p.id} className={`p-2 rounded-lg flex items-center gap-2 ${hoverClass}`}>
                    <UserAvatar targetUser={p} size="sm" />
                    <div className="flex-1 min-w-0">
                      <span className={`text-sm ${textClass} truncate block`}>{p.username}</span>
                      {p.id === chat.creatorId && (
                        <span className={`text-xs ${accent.text}`}>{t('chatInfo.creator')}</span>
                      )}
                    </div>
                    {isCreator && p.id !== chat.creatorId && (
                      <button
                        onClick={() => removeMember(p.id)}
                        className="p-1 rounded text-red-500 hover:bg-red-500/10"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className={`p-4 border-t ${borderClass} shrink-0`}>
          {chat.type === 'group' && !isCreator && (
            <button
              onClick={onLeave}
              className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-500 text-sm font-medium"
            >
              {t('chat.leaveGroup')}
            </button>
          )}
          {chat.type === 'channel' && !isCreator && (
            <button
              onClick={onLeave}
              className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-500 text-sm font-medium"
            >
              {chat.participants.includes(user?.id || '') ? t('chat.leaveChannel') : t('chat.subscribe')}
            </button>
          )}
          {isCreator && (chat.type === 'group' || chat.type === 'channel') && (
            <button
              onClick={onLeave}
              className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-500 text-sm font-medium"
            >
              {t('chat.delete')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
