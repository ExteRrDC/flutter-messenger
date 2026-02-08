import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Story, User } from '../types';
import { getStories, saveStories, getUsers, generateId } from '../store';

interface StoriesProps {
  onClose: () => void;
}

interface StoryViewerProps {
  story: Story;
  user: User;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
}

function StoryViewer({ story, user, onClose, onNext, onPrev, hasNext, hasPrev }: StoryViewerProps) {
  useTheme();
  const { language } = useLanguage();
  const [progress, setProgress] = useState(0);
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();

  useEffect(() => {
    const duration = 5000; // 5 seconds per story
    const interval = 50;
    const step = (interval / duration) * 100;
    
    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          if (hasNext) {
            onNext();
          } else {
            onClose();
          }
          return 0;
        }
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [story.id, hasNext, onNext, onClose]);

  const formatTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) {
      const mins = Math.floor(diff / (1000 * 60));
      return language === 'ru' ? `${mins} мин назад` : `${mins}m ago`;
    }
    return language === 'ru' ? `${hours} ч назад` : `${hours}h ago`;
  };

  const avatarContent = user.avatar;
  const isImage = avatarContent && avatarContent.startsWith('data:');

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 p-2 z-10">
        <div className="h-1 bg-white/30 rounded-full overflow-hidden">
          <div 
            className={`h-full ${accent.bg} transition-all duration-50`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Header */}
      <div className="absolute top-4 left-0 right-0 px-4 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white font-medium overflow-hidden`}>
            {isImage ? (
              <img src={avatarContent} alt="" className="w-full h-full object-cover" />
            ) : (
              avatarContent || user.username.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <div className="text-white font-medium text-sm">{user.username}</div>
            <div className="text-white/60 text-xs">{formatTime(story.createdAt)}</div>
          </div>
        </div>
        <button onClick={onClose} className="text-white p-2">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Navigation areas */}
      <div className="flex-1 flex">
        {hasPrev && (
          <button 
            onClick={onPrev}
            className="w-1/3 h-full"
          />
        )}
        <div className="flex-1" />
        {hasNext && (
          <button 
            onClick={onNext}
            className="w-1/3 h-full"
          />
        )}
      </div>

      {/* Story content */}
      <div className="absolute inset-0 flex items-center justify-center">
        <img 
          src={story.mediaUrl} 
          alt="" 
          className="max-w-full max-h-full object-contain"
        />
      </div>

      {/* Viewers count */}
      <div className="absolute bottom-4 left-4 text-white/60 text-sm flex items-center gap-1">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        {story.viewers.length}
      </div>
    </div>
  );
}

export function Stories({ onClose }: StoriesProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [stories, setStories] = useState<Story[]>(getStories());
  const [viewingStory, setViewingStory] = useState<{ story: Story; userStories: Story[]; index: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const users = getUsers();

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100';

  // Group stories by user
  const storiesByUser = stories.reduce((acc, story) => {
    if (!acc[story.userId]) {
      acc[story.userId] = [];
    }
    acc[story.userId].push(story);
    return acc;
  }, {} as Record<string, Story[]>);

  // Get users with stories
  const usersWithStories = Object.keys(storiesByUser).map(userId => {
    const storyUser = users.find(u => u.id === userId);
    return {
      user: storyUser,
      stories: storiesByUser[userId],
      hasUnviewed: storiesByUser[userId].some(s => !s.viewers.includes(user?.id || ''))
    };
  }).filter(item => item.user);

  const createStory = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !user.hasFlutterPlus) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        const newStory: Story = {
          id: generateId(),
          userId: user.id,
          mediaUrl: reader.result as string,
          createdAt: Date.now(),
          expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
          viewers: []
        };
        
        const allStories = getStories();
        allStories.push(newStory);
        saveStories(allStories);
        setStories(allStories);
      }
    };
    reader.readAsDataURL(file);
  };

  const viewStory = (userId: string) => {
    const userStories = storiesByUser[userId];
    if (!userStories || userStories.length === 0) return;

    // Mark as viewed
    if (user) {
      const allStories = getStories();
      userStories.forEach(story => {
        const storyIndex = allStories.findIndex(s => s.id === story.id);
        if (storyIndex >= 0 && !allStories[storyIndex].viewers.includes(user.id)) {
          allStories[storyIndex].viewers.push(user.id);
        }
      });
      saveStories(allStories);
      setStories(allStories);
    }

    setViewingStory({
      story: userStories[0],
      userStories,
      index: 0
    });
  };

  const nextStory = () => {
    if (!viewingStory) return;
    
    if (viewingStory.index < viewingStory.userStories.length - 1) {
      const newIndex = viewingStory.index + 1;
      setViewingStory({
        ...viewingStory,
        story: viewingStory.userStories[newIndex],
        index: newIndex
      });
    } else {
      setViewingStory(null);
    }
  };

  const prevStory = () => {
    if (!viewingStory || viewingStory.index === 0) return;
    
    const newIndex = viewingStory.index - 1;
    setViewingStory({
      ...viewingStory,
      story: viewingStory.userStories[newIndex],
      index: newIndex
    });
  };

  const deleteMyStory = (storyId: string) => {
    const allStories = getStories();
    const filtered = allStories.filter(s => s.id !== storyId);
    saveStories(filtered);
    setStories(filtered);
  };

  const myStories = stories.filter(s => s.userId === user?.id);
  const myAvatarContent = user?.avatar;
  const myAvatarIsImage = myAvatarContent && myAvatarContent.startsWith('data:');

  return (
    <>
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in p-4" onClick={onClose}>
        <div 
          className={`w-full max-w-lg max-h-[80vh] rounded-2xl ${bgClass} shadow-2xl overflow-hidden flex flex-col`}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`px-4 py-3 border-b ${borderClass} flex items-center justify-between`}>
            <h2 className={`font-semibold ${textClass}`}>
              {language === 'ru' ? 'Истории' : 'Stories'}
            </h2>
            <button onClick={onClose} className={textMuted}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* My story / Create */}
            <div className="mb-4">
              <div className={`text-xs ${textMuted} mb-2`}>
                {language === 'ru' ? 'Ваша история' : 'Your story'}
              </div>
              
              {user?.hasFlutterPlus ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="relative"
                  >
                    <div className={`w-16 h-16 rounded-full ${accent.bg} flex items-center justify-center text-white text-2xl font-medium overflow-hidden border-2 border-dashed ${borderClass}`}>
                      {myStories.length > 0 ? (
                        myAvatarIsImage ? (
                          <img src={myAvatarContent} alt="" className="w-full h-full object-cover" />
                        ) : (
                          myAvatarContent || user.username.charAt(0).toUpperCase()
                        )
                      ) : (
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      )}
                    </div>
                    {myStories.length > 0 && (
                      <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${accent.bg} text-white flex items-center justify-center text-xs border-2 ${isDark ? 'border-neutral-900' : 'border-white'}`}>
                        +
                      </div>
                    )}
                  </button>
                  <div>
                    <div className={`font-medium text-sm ${textClass}`}>
                      {myStories.length > 0 
                        ? (language === 'ru' ? 'Добавить историю' : 'Add to story')
                        : (language === 'ru' ? 'Создать историю' : 'Create story')}
                    </div>
                    <div className={`text-xs ${textMuted}`}>
                      {myStories.length > 0 
                        ? `${myStories.length} ${language === 'ru' ? 'историй' : 'stories'}`
                        : (language === 'ru' ? 'Нажмите чтобы добавить' : 'Click to add')}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-4 rounded-xl bg-gradient-to-r from-violet-600/10 to-purple-600/10 border border-violet-500/20`}>
                  <div className="flex items-center gap-2 text-violet-500 text-sm mb-2">
                    <span>✨</span>
                    <span className="font-medium">Flutter+</span>
                  </div>
                  <p className={`text-xs ${textMuted}`}>
                    {language === 'ru' 
                      ? 'Оформите подписку Flutter+ для публикации историй'
                      : 'Subscribe to Flutter+ to publish stories'}
                  </p>
                </div>
              )}
            </div>

            {/* My stories list */}
            {myStories.length > 0 && (
              <div className="mb-4">
                <div className={`text-xs ${textMuted} mb-2`}>
                  {language === 'ru' ? 'Мои истории' : 'My stories'}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {myStories.map(story => (
                    <div key={story.id} className="relative shrink-0">
                      <button
                        onClick={() => viewStory(user!.id)}
                        className="w-20 h-32 rounded-xl overflow-hidden"
                      >
                        <img src={story.mediaUrl} alt="" className="w-full h-full object-cover" />
                      </button>
                      <button
                        onClick={() => deleteMyStory(story.id)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center"
                      >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <div className="absolute bottom-1 left-1 right-1 text-white text-[10px] flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {story.viewers.length}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Other users' stories */}
            {usersWithStories.filter(item => item.user?.id !== user?.id).length > 0 && (
              <div>
                <div className={`text-xs ${textMuted} mb-2`}>
                  {language === 'ru' ? 'Истории друзей' : 'Friends\' stories'}
                </div>
                <div className="space-y-2">
                  {usersWithStories
                    .filter(item => item.user?.id !== user?.id)
                    .map(item => {
                      const storyUser = item.user!;
                      const avatarContent = storyUser.avatar;
                      const isImage = avatarContent && avatarContent.startsWith('data:');
                      
                      return (
                        <button
                          key={storyUser.id}
                          onClick={() => viewStory(storyUser.id)}
                          className={`w-full p-3 rounded-xl flex items-center gap-3 ${hoverClass}`}
                        >
                          <div className={`relative w-12 h-12 rounded-full ${accent.bg} flex items-center justify-center text-white font-medium overflow-hidden ${item.hasUnviewed ? 'ring-2 ring-violet-500' : ''}`}>
                            {isImage ? (
                              <img src={avatarContent} alt="" className="w-full h-full object-cover" />
                            ) : (
                              avatarContent || storyUser.username.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="text-left">
                            <div className={`font-medium text-sm ${textClass}`}>
                              {storyUser.username}
                            </div>
                            <div className={`text-xs ${textMuted}`}>
                              {item.stories.length} {language === 'ru' ? 'историй' : 'stories'}
                            </div>
                          </div>
                          {item.hasUnviewed && (
                            <div className={`ml-auto px-2 py-1 rounded-full ${accent.bg} text-white text-xs`}>
                              {language === 'ru' ? 'Новое' : 'New'}
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {usersWithStories.length === 0 && myStories.length === 0 && (
              <div className={`text-center py-8 ${textMuted}`}>
                <div className="text-4xl mb-2">📷</div>
                <p className="text-sm">{language === 'ru' ? 'Пока нет историй' : 'No stories yet'}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Story Viewer */}
      {viewingStory && (
        <StoryViewer
          story={viewingStory.story}
          user={users.find(u => u.id === viewingStory.story.userId)!}
          onClose={() => setViewingStory(null)}
          onNext={nextStory}
          onPrev={prevStory}
          hasNext={viewingStory.index < viewingStory.userStories.length - 1}
          hasPrev={viewingStory.index > 0}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        onChange={createStory}
        className="hidden"
      />
    </>
  );
}
