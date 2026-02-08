import { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { StickerPack, Sticker, EmojiPack, CustomEmoji } from '../types';
import { getStickerPacks, saveStickerPacks, getEmojiPacks, saveEmojiPacks, generateId, getNextStickerPackId, getNextEmojiPackId } from '../store';

const EMOJI_LIST = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂',
  '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛',
  '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨',
  '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔',
  '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵',
  '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐',
  '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺', '😦',
  '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞',
  '👍', '👎', '👊', '✊', '🤛', '🤜', '🤞', '✌️', '🤟', '🤘',
  '👌', '🤌', '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
  '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️',
];

const TENOR_SEARCH_URL = 'https://tenor.googleapis.com/v2/search';
const TENOR_API_KEY = 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ';

interface StickerPickerProps {
  onSelectSticker: (sticker: Sticker) => void;
  onSelectEmoji: (emoji: string) => void;
  onSelectGif?: (gifUrl: string) => void;
  onClose: () => void;
  hasFlutterPlus?: boolean;
}

interface GifResult {
  id: string;
  url: string;
  preview: string;
}

export function StickerPicker({ onSelectSticker, onSelectEmoji, onSelectGif, onClose, hasFlutterPlus }: StickerPickerProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [activeTab, setActiveTab] = useState<'emoji' | 'custom_emoji' | 'stickers' | 'gifs' | 'create'>('emoji');
  const [createType, setCreateType] = useState<'sticker' | 'emoji'>('sticker');
  const [stickerPacks, setStickerPacks] = useState<StickerPack[]>(getStickerPacks());
  const [emojiPacks, setEmojiPacks] = useState<EmojiPack[]>(getEmojiPacks());
  const [selectedStickerPack, setSelectedStickerPack] = useState<StickerPack | null>(null);
  const [selectedEmojiPack, setSelectedEmojiPack] = useState<EmojiPack | null>(null);
  const [showCreatePack, setShowCreatePack] = useState(false);
  const [newPackName, setNewPackName] = useState('');
  const [isPublicPack, setIsPublicPack] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [gifSearchQuery, setGifSearchQuery] = useState('');
  const [gifs, setGifs] = useState<GifResult[]>([]);
  const [loadingGifs, setLoadingGifs] = useState(false);
  const [newEmojiShortcode, setNewEmojiShortcode] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiInputRef = useRef<HTMLInputElement>(null);

  const searchGifs = async (query: string) => {
    if (!query.trim()) {
      setGifs([]);
      return;
    }
    
    setLoadingGifs(true);
    try {
      const response = await fetch(
        `${TENOR_SEARCH_URL}?q=${encodeURIComponent(query)}&key=${TENOR_API_KEY}&limit=20&media_filter=gif`
      );
      const data = await response.json();
      
      if (data.results) {
        setGifs(data.results.map((r: { id: string; media_formats: { gif: { url: string }; tinygif: { url: string } } }) => ({
          id: r.id,
          url: r.media_formats.gif.url,
          preview: r.media_formats.tinygif.url
        })));
      }
    } catch (error) {
      console.error('Error searching GIFs:', error);
    }
    setLoadingGifs(false);
  };

  // Create sticker pack (FREE for everyone)
  const createStickerPack = () => {
    if (!newPackName.trim() || !user) return;
    
    const newPack: StickerPack = {
      id: generateId(),
      packId: getNextStickerPackId(),
      name: newPackName.trim(),
      creatorId: user.id,
      stickers: [],
      isPublic: isPublicPack,
      createdAt: Date.now()
    };
    
    const packs = [...stickerPacks, newPack];
    saveStickerPacks(packs);
    setStickerPacks(packs);
    setSelectedStickerPack(newPack);
    setNewPackName('');
    setIsPublicPack(false);
    setShowCreatePack(false);
    setActiveTab('stickers');
  };

  // Create emoji pack (Flutter+ only)
  const createEmojiPack = () => {
    if (!newPackName.trim() || !user || !hasFlutterPlus) return;
    
    const newPack: EmojiPack = {
      id: generateId(),
      packId: getNextEmojiPackId(),
      name: newPackName.trim(),
      creatorId: user.id,
      emojis: [],
      isPublic: isPublicPack,
      createdAt: Date.now()
    };
    
    const packs = [...emojiPacks, newPack];
    saveEmojiPacks(packs);
    setEmojiPacks(packs);
    setSelectedEmojiPack(newPack);
    setNewPackName('');
    setIsPublicPack(false);
    setShowCreatePack(false);
    setActiveTab('custom_emoji');
  };

  const addStickerToPack = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedStickerPack) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        const newSticker: Sticker = {
          id: generateId(),
          packId: selectedStickerPack.id,
          imageUrl: reader.result as string
        };
        
        const packs = getStickerPacks();
        const packIndex = packs.findIndex(p => p.id === selectedStickerPack.id);
        if (packIndex >= 0) {
          packs[packIndex].stickers.push(newSticker);
          saveStickerPacks(packs);
          setStickerPacks(packs);
          setSelectedStickerPack(packs[packIndex]);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const addEmojiToPack = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedEmojiPack || !newEmojiShortcode.trim()) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        const newEmoji: CustomEmoji = {
          id: generateId(),
          packId: selectedEmojiPack.id,
          imageUrl: reader.result as string,
          shortcode: newEmojiShortcode.trim().replace(/:/g, '')
        };
        
        const packs = getEmojiPacks();
        const packIndex = packs.findIndex(p => p.id === selectedEmojiPack.id);
        if (packIndex >= 0) {
          packs[packIndex].emojis.push(newEmoji);
          saveEmojiPacks(packs);
          setEmojiPacks(packs);
          setSelectedEmojiPack(packs[packIndex]);
          setNewEmojiShortcode('');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const addPackToCollection = (pack: StickerPack | EmojiPack, type: 'sticker' | 'emoji') => {
    // For emoji packs, check Flutter+ requirement
    if (type === 'emoji' && !hasFlutterPlus) return;
    console.log('Added pack to collection:', pack.name);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-neutral-100 text-neutral-900';

  const myStickerPacks = stickerPacks.filter(p => p.creatorId === user?.id);
  const myEmojiPacks = emojiPacks.filter(p => p.creatorId === user?.id);
  
  // Filter packs by search (ID or name)
  const filteredStickerPacks = searchQuery 
    ? stickerPacks.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.packId.toString() === searchQuery ||
        (p.isPublic && p.packId.toString().includes(searchQuery))
      )
    : stickerPacks;

  // Emoji packs - show only own or public (if user has Flutter+)
  const availableEmojiPacks = emojiPacks.filter(p => 
    p.creatorId === user?.id || (p.isPublic && hasFlutterPlus)
  );

  const filteredEmojiPacks = searchQuery
    ? availableEmojiPacks.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.packId.toString() === searchQuery
      )
    : availableEmojiPacks;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div 
        className={`w-full sm:max-w-md h-[70vh] sm:h-[500px] rounded-t-2xl sm:rounded-2xl ${bgClass} shadow-2xl animate-slide-up flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        {/* Tabs */}
        <div className={`flex border-b ${borderClass} shrink-0`}>
          <button
            onClick={() => setActiveTab('emoji')}
            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'emoji' ? `${accent.text} border-b-2 ${accent.border}` : textMuted}`}
            title={language === 'ru' ? 'Эмодзи' : 'Emoji'}
          >
            😀
          </button>
          <button
            onClick={() => setActiveTab('custom_emoji')}
            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'custom_emoji' ? `${accent.text} border-b-2 ${accent.border}` : textMuted} relative`}
            title={language === 'ru' ? 'Пользовательские эмодзи' : 'Custom emoji'}
          >
            ✨
            {!hasFlutterPlus && (
              <span className="absolute top-1 right-1 text-[8px] bg-violet-500 text-white px-1 rounded">+</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('stickers')}
            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'stickers' ? `${accent.text} border-b-2 ${accent.border}` : textMuted}`}
            title={language === 'ru' ? 'Стикеры' : 'Stickers'}
          >
            🎨
          </button>
          <button
            onClick={() => setActiveTab('gifs')}
            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'gifs' ? `${accent.text} border-b-2 ${accent.border}` : textMuted}`}
            title="GIF"
          >
            GIF
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'create' ? `${accent.text} border-b-2 ${accent.border}` : textMuted}`}
            title={language === 'ru' ? 'Создать' : 'Create'}
          >
            ➕
          </button>
        </div>

        {/* Search */}
        {(activeTab === 'stickers' || activeTab === 'custom_emoji' || activeTab === 'gifs') && (
          <div className="p-2 shrink-0">
            <input
              type="text"
              value={activeTab === 'gifs' ? gifSearchQuery : searchQuery}
              onChange={(e) => {
                if (activeTab === 'gifs') {
                  setGifSearchQuery(e.target.value);
                } else {
                  setSearchQuery(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && activeTab === 'gifs') {
                  searchGifs(gifSearchQuery);
                }
              }}
              placeholder={
                activeTab === 'gifs'
                  ? (language === 'ru' ? 'Поиск GIF...' : 'Search GIF...')
                  : (language === 'ru' ? 'Поиск по ID или имени...' : 'Search by ID or name...')
              }
              className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3">
          {/* Standard Emoji */}
          {activeTab === 'emoji' && (
            <div className="grid grid-cols-8 gap-1">
              {EMOJI_LIST.map((emoji, index) => (
                <button
                  key={index}
                  onClick={() => onSelectEmoji(emoji)}
                  className={`p-2 text-2xl rounded-lg ${hoverClass} transition-colors`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Custom Emoji (Flutter+ required to use other's packs) */}
          {activeTab === 'custom_emoji' && (
            <div>
              {!hasFlutterPlus && (
                <div className={`mb-4 p-4 rounded-xl bg-gradient-to-r from-violet-600/10 to-purple-600/10 border border-violet-500/20`}>
                  <div className="flex items-center gap-2 text-violet-500 text-sm mb-2">
                    <span>✨</span>
                    <span className="font-medium">Flutter+</span>
                  </div>
                  <p className={`text-xs ${textMuted}`}>
                    {language === 'ru' 
                      ? 'Оформите Flutter+ для создания наборов смайлов и использования наборов других пользователей'
                      : 'Subscribe to Flutter+ to create emoji packs and use packs from other users'}
                  </p>
                </div>
              )}

              {selectedEmojiPack ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <button onClick={() => setSelectedEmojiPack(null)} className={textMuted}>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <span className={`font-medium ${textClass}`}>{selectedEmojiPack.name}</span>
                    <span className={`text-xs ${textMuted}`}>#{selectedEmojiPack.packId}</span>
                    {selectedEmojiPack.creatorId === user?.id && hasFlutterPlus && (
                      <button
                        onClick={() => emojiInputRef.current?.click()}
                        className={`ml-auto text-xs ${accent.text}`}
                      >
                        +
                      </button>
                    )}
                  </div>
                  
                  {selectedEmojiPack.creatorId === user?.id && hasFlutterPlus && (
                    <div className="mb-3">
                      <input
                        type="text"
                        value={newEmojiShortcode}
                        onChange={(e) => setNewEmojiShortcode(e.target.value)}
                        placeholder={language === 'ru' ? 'Shortcode (без :)' : 'Shortcode (without :)'}
                        className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass} mb-2`}
                      />
                    </div>
                  )}
                  
                  {selectedEmojiPack.emojis.length === 0 ? (
                    <div className={`text-center py-8 ${textMuted}`}>
                      <p className="text-sm">{language === 'ru' ? 'Нет смайлов' : 'No emojis'}</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-6 gap-2">
                      {selectedEmojiPack.emojis.map(emoji => (
                        <button
                          key={emoji.id}
                          onClick={() => onSelectEmoji(`:${emoji.shortcode}:`)}
                          className={`aspect-square rounded-xl overflow-hidden ${hoverClass} p-1 flex flex-col items-center`}
                          title={`:${emoji.shortcode}:`}
                        >
                          <img src={emoji.imageUrl} alt={emoji.shortcode} className="w-8 h-8 object-contain" />
                          <span className={`text-[9px] ${textMuted} truncate w-full text-center`}>:{emoji.shortcode}:</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  {filteredEmojiPacks.length === 0 ? (
                    <div className={`text-center py-8 ${textMuted}`}>
                      <p className="text-sm">
                        {searchQuery 
                          ? (language === 'ru' ? 'Наборы не найдены' : 'No packs found')
                          : (language === 'ru' ? 'Нет наборов смайлов' : 'No emoji packs')}
                      </p>
                    </div>
                  ) : (
                    filteredEmojiPacks.map(pack => (
                      <div
                        key={pack.id}
                        className={`p-3 rounded-xl flex items-center gap-3 ${hoverClass}`}
                      >
                        <button
                          onClick={() => setSelectedEmojiPack(pack)}
                          className="flex items-center gap-3 flex-1"
                        >
                          <div className={`w-12 h-12 rounded-lg ${accent.bg} flex items-center justify-center`}>
                            {pack.emojis[0] ? (
                              <img src={pack.emojis[0].imageUrl} alt="" className="w-10 h-10 object-contain" />
                            ) : (
                              <span className="text-2xl">✨</span>
                            )}
                          </div>
                          <div className="text-left">
                            <div className={`font-medium text-sm ${textClass}`}>
                              {pack.name}
                              {pack.isPublic && (
                                <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-500">
                                  {language === 'ru' ? 'Публичный' : 'Public'}
                                </span>
                              )}
                            </div>
                            <div className={`text-xs ${textMuted}`}>
                              #{pack.packId} · {pack.emojis.length} {language === 'ru' ? 'смайлов' : 'emojis'}
                            </div>
                          </div>
                        </button>
                        {pack.creatorId !== user?.id && hasFlutterPlus && (
                          <button
                            onClick={() => addPackToCollection(pack, 'emoji')}
                            className={`p-2 rounded-lg ${accent.bg}/10 ${accent.text}`}
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* GIFs */}
          {activeTab === 'gifs' && (
            <div>
              {loadingGifs ? (
                <div className={`text-center py-8 ${textMuted}`}>
                  <div className="animate-spin w-6 h-6 border-2 border-current border-t-transparent rounded-full mx-auto mb-2" />
                  <p className="text-sm">{language === 'ru' ? 'Загрузка...' : 'Loading...'}</p>
                </div>
              ) : gifs.length === 0 ? (
                <div className={`text-center py-8 ${textMuted}`}>
                  <p className="text-sm">
                    {gifSearchQuery 
                      ? (language === 'ru' ? 'GIF не найдены' : 'No GIFs found')
                      : (language === 'ru' ? 'Введите запрос для поиска GIF' : 'Enter a query to search GIFs')}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {gifs.map(gif => (
                    <button
                      key={gif.id}
                      onClick={() => onSelectGif?.(gif.url)}
                      className={`aspect-video rounded-lg overflow-hidden ${hoverClass}`}
                    >
                      <img src={gif.preview} alt="" className="w-full h-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Stickers (FREE) */}
          {activeTab === 'stickers' && (
            <div>
              {selectedStickerPack ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <button onClick={() => setSelectedStickerPack(null)} className={textMuted}>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <span className={`font-medium ${textClass}`}>{selectedStickerPack.name}</span>
                    <span className={`text-xs ${textMuted}`}>#{selectedStickerPack.packId}</span>
                    {selectedStickerPack.creatorId === user?.id && (
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className={`ml-auto text-xs ${accent.text}`}
                      >
                        +
                      </button>
                    )}
                  </div>
                  
                  {selectedStickerPack.stickers.length === 0 ? (
                    <div className={`text-center py-8 ${textMuted}`}>
                      <p className="text-sm">{language === 'ru' ? 'Нет стикеров' : 'No stickers'}</p>
                      {selectedStickerPack.creatorId === user?.id && (
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className={`mt-2 text-sm ${accent.text}`}
                        >
                          {language === 'ru' ? 'Добавить' : 'Add'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {selectedStickerPack.stickers.map(sticker => (
                        <button
                          key={sticker.id}
                          onClick={() => onSelectSticker(sticker)}
                          className={`aspect-square rounded-xl overflow-hidden ${hoverClass} p-1`}
                        >
                          <img src={sticker.imageUrl} alt="" className="w-full h-full object-contain" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  {filteredStickerPacks.length === 0 ? (
                    <div className={`text-center py-8 ${textMuted}`}>
                      <p className="text-sm">
                        {searchQuery 
                          ? (language === 'ru' ? 'Наборы не найдены' : 'No packs found')
                          : (language === 'ru' ? 'Нет наборов стикеров' : 'No sticker packs')}
                      </p>
                    </div>
                  ) : (
                    filteredStickerPacks.map(pack => (
                      <div
                        key={pack.id}
                        className={`p-3 rounded-xl flex items-center gap-3 ${hoverClass}`}
                      >
                        <button
                          onClick={() => setSelectedStickerPack(pack)}
                          className="flex items-center gap-3 flex-1"
                        >
                          <div className={`w-12 h-12 rounded-lg ${accent.bg} flex items-center justify-center`}>
                            {pack.stickers[0] ? (
                              <img src={pack.stickers[0].imageUrl} alt="" className="w-10 h-10 object-contain" />
                            ) : (
                              <span className="text-2xl">📦</span>
                            )}
                          </div>
                          <div className="text-left">
                            <div className={`font-medium text-sm ${textClass}`}>
                              {pack.name}
                              {pack.isPublic && (
                                <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-500">
                                  {language === 'ru' ? 'Публичный' : 'Public'}
                                </span>
                              )}
                            </div>
                            <div className={`text-xs ${textMuted}`}>
                              #{pack.packId} · {pack.stickers.length} {language === 'ru' ? 'стикеров' : 'stickers'}
                            </div>
                          </div>
                        </button>
                        {pack.creatorId !== user?.id && (
                          <button
                            onClick={() => addPackToCollection(pack, 'sticker')}
                            className={`p-2 rounded-lg ${accent.bg}/10 ${accent.text}`}
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Create Pack */}
          {activeTab === 'create' && (
            <div>
              {/* Pack type selector */}
              <div className={`flex gap-2 mb-4 p-1 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                <button
                  onClick={() => setCreateType('sticker')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    createType === 'sticker' 
                      ? `${accent.bg} text-white` 
                      : textMuted
                  }`}
                >
                  {language === 'ru' ? '🎨 Стикеры' : '🎨 Stickers'}
                </button>
                <button
                  onClick={() => setCreateType('emoji')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors relative ${
                    createType === 'emoji' 
                      ? `${accent.bg} text-white` 
                      : textMuted
                  }`}
                >
                  {language === 'ru' ? '✨ Смайлы' : '✨ Emojis'}
                  {!hasFlutterPlus && (
                    <span className="absolute -top-1 -right-1 text-[8px] bg-violet-500 text-white px-1 rounded">+</span>
                  )}
                </button>
              </div>

              {createType === 'emoji' && !hasFlutterPlus ? (
                <div className={`p-4 rounded-xl bg-gradient-to-r from-violet-600/10 to-purple-600/10 border border-violet-500/20`}>
                  <div className="flex items-center gap-2 text-violet-500 text-sm mb-2">
                    <span>✨</span>
                    <span className="font-medium">Flutter+</span>
                  </div>
                  <p className={`text-xs ${textMuted}`}>
                    {language === 'ru' 
                      ? 'Оформите подписку Flutter+ для создания собственных наборов смайлов'
                      : 'Subscribe to Flutter+ to create your own emoji packs'}
                  </p>
                </div>
              ) : showCreatePack ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={newPackName}
                    onChange={(e) => setNewPackName(e.target.value)}
                    placeholder={language === 'ru' ? 'Название набора' : 'Pack name'}
                    className={`w-full px-4 py-3 rounded-xl ${inputClass} text-sm outline-none border ${borderClass}`}
                  />
                  
                  <label className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
                    <input
                      type="checkbox"
                      checked={isPublicPack}
                      onChange={(e) => setIsPublicPack(e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div>
                      <div className={`text-sm ${textClass}`}>
                        {language === 'ru' ? 'Публичный набор' : 'Public pack'}
                      </div>
                      <div className={`text-xs ${textMuted}`}>
                        {language === 'ru' ? 'Другие смогут найти и добавить' : 'Others can find and add'}
                      </div>
                    </div>
                  </label>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowCreatePack(false)}
                      className={`flex-1 py-2 rounded-xl ${hoverClass} ${textMuted} text-sm`}
                    >
                      {language === 'ru' ? 'Отмена' : 'Cancel'}
                    </button>
                    <button
                      onClick={createType === 'sticker' ? createStickerPack : createEmojiPack}
                      disabled={!newPackName.trim()}
                      className={`flex-1 py-2 rounded-xl ${accent.bg} text-white text-sm disabled:opacity-50`}
                    >
                      {language === 'ru' ? 'Создать' : 'Create'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowCreatePack(true)}
                    className={`w-full p-4 rounded-xl border-2 border-dashed ${borderClass} flex items-center justify-center gap-2 ${textMuted} ${hoverClass} mb-4`}
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    {createType === 'sticker' 
                      ? (language === 'ru' ? 'Создать набор стикеров' : 'Create sticker pack')
                      : (language === 'ru' ? 'Создать набор смайлов' : 'Create emoji pack')}
                  </button>

                  <div className={`text-xs ${textMuted} mb-3`}>
                    {language === 'ru' ? 'Мои наборы:' : 'My packs:'}
                  </div>

                  {createType === 'sticker' ? (
                    myStickerPacks.length === 0 ? (
                      <div className={`text-center py-4 ${textMuted}`}>
                        <p className="text-sm">{language === 'ru' ? 'У вас нет наборов стикеров' : 'You have no sticker packs'}</p>
                      </div>
                    ) : (
                      myStickerPacks.map(pack => (
                        <button
                          key={pack.id}
                          onClick={() => { setSelectedStickerPack(pack); setActiveTab('stickers'); }}
                          className={`w-full p-3 rounded-xl flex items-center gap-3 ${hoverClass} mb-2`}
                        >
                          <div className={`w-12 h-12 rounded-lg ${accent.bg} flex items-center justify-center`}>
                            {pack.stickers[0] ? (
                              <img src={pack.stickers[0].imageUrl} alt="" className="w-10 h-10 object-contain" />
                            ) : (
                              <span className="text-2xl">📦</span>
                            )}
                          </div>
                          <div className="text-left">
                            <div className={`font-medium text-sm ${textClass}`}>
                              {pack.name}
                            </div>
                            <div className={`text-xs ${textMuted}`}>
                              #{pack.packId} · {pack.stickers.length} {language === 'ru' ? 'стикеров' : 'stickers'}
                            </div>
                          </div>
                        </button>
                      ))
                    )
                  ) : (
                    myEmojiPacks.length === 0 ? (
                      <div className={`text-center py-4 ${textMuted}`}>
                        <p className="text-sm">{language === 'ru' ? 'У вас нет наборов смайлов' : 'You have no emoji packs'}</p>
                      </div>
                    ) : (
                      myEmojiPacks.map(pack => (
                        <button
                          key={pack.id}
                          onClick={() => { setSelectedEmojiPack(pack); setActiveTab('custom_emoji'); }}
                          className={`w-full p-3 rounded-xl flex items-center gap-3 ${hoverClass} mb-2`}
                        >
                          <div className={`w-12 h-12 rounded-lg ${accent.bg} flex items-center justify-center`}>
                            {pack.emojis[0] ? (
                              <img src={pack.emojis[0].imageUrl} alt="" className="w-10 h-10 object-contain" />
                            ) : (
                              <span className="text-2xl">✨</span>
                            )}
                          </div>
                          <div className="text-left">
                            <div className={`font-medium text-sm ${textClass}`}>
                              {pack.name}
                            </div>
                            <div className={`text-xs ${textMuted}`}>
                              #{pack.packId} · {pack.emojis.length} {language === 'ru' ? 'смайлов' : 'emojis'}
                            </div>
                          </div>
                        </button>
                      ))
                    )
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={addStickerToPack}
          className="hidden"
        />
        <input
          ref={emojiInputRef}
          type="file"
          accept="image/*"
          onChange={addEmojiToPack}
          className="hidden"
        />
      </div>
    </div>
  );
}
