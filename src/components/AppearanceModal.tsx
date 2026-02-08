import { useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance, AccentColor } from '../contexts/AppearanceContext';

interface AppearanceModalProps {
  onClose: () => void;
}

const ACCENT_COLORS: { id: AccentColor; color: string }[] = [
  { id: 'violet', color: 'bg-violet-600' },
  { id: 'blue', color: 'bg-blue-600' },
  { id: 'green', color: 'bg-emerald-600' },
  { id: 'orange', color: 'bg-orange-600' },
  { id: 'pink', color: 'bg-pink-600' },
  { id: 'red', color: 'bg-red-600' },
];

export function AppearanceModal({ onClose }: AppearanceModalProps) {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { settings, updateSettings, getAccentClasses, getBackgroundOptions } = useAppearance();
  const accent = getAccentClasses();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const backgroundOptions = getBackgroundOptions();

  const handleCustomBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        updateSettings({ chatBackground: 'custom', customBgUrl: reader.result as string });
      }
    };
    reader.readAsDataURL(file);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';
  const cardBg = isDark ? 'bg-neutral-800' : 'bg-neutral-100';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-md rounded-2xl ${bgClass} shadow-2xl animate-slide-up max-h-[85vh] overflow-hidden flex flex-col`}>
        {/* Header */}
        <div className={`p-4 border-b ${borderClass} flex items-center justify-between shrink-0`}>
          <h2 className={`text-lg font-semibold ${textClass}`}>{t('appearance.title')}</h2>
          <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Language */}
          <div>
            <label className={`block text-sm font-medium mb-3 ${textClass}`}>{t('settings.language')}</label>
            <div className="flex gap-2">
              <button
                onClick={() => setLanguage('ru')}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                  language === 'ru' ? `${accent.bg} text-white` : `${cardBg} ${textMuted}`
                }`}
              >
                🇷🇺 Русский
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                  language === 'en' ? `${accent.bg} text-white` : `${cardBg} ${textMuted}`
                }`}
              >
                🇺🇸 English
              </button>
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className={`block text-sm font-medium mb-3 ${textClass}`}>{t('appearance.theme')}</label>
            <div className="flex gap-2">
              <button
                onClick={() => theme === 'dark' && toggleTheme()}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                  theme === 'light' ? `${accent.bg} text-white` : `${cardBg} ${textMuted}`
                }`}
              >
                ☀️ {t('appearance.light')}
              </button>
              <button
                onClick={() => theme === 'light' && toggleTheme()}
                className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                  theme === 'dark' ? `${accent.bg} text-white` : `${cardBg} ${textMuted}`
                }`}
              >
                🌙 {t('appearance.dark')}
              </button>
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <label className={`block text-sm font-medium mb-3 ${textClass}`}>{t('appearance.accent')}</label>
            <div className="flex gap-2 flex-wrap">
              {ACCENT_COLORS.map(color => (
                <button
                  key={color.id}
                  onClick={() => updateSettings({ accentColor: color.id })}
                  className={`w-12 h-12 rounded-xl ${color.color} transition-all ${
                    settings.accentColor === color.id ? 'ring-2 ring-offset-2 ring-offset-neutral-900 ring-white scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Chat Background */}
          <div>
            <label className={`block text-sm font-medium mb-3 ${textClass}`}>{t('appearance.chatBg')}</label>
            <p className={`text-xs mb-3 ${textMuted}`}>
              {language === 'ru' ? 'Фоны адаптированы под текущую тему' : 'Backgrounds are adapted to current theme'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {backgroundOptions.map(bg => (
                <button
                  key={bg.id}
                  onClick={() => updateSettings({ chatBackground: bg.id })}
                  className={`aspect-video rounded-xl ${bg.preview} border-2 transition-all ${
                    settings.chatBackground === bg.id ? `${accent.border}` : 'border-transparent'
                  }`}
                >
                  {bg.id === 'default' && (
                    <span className={`text-xs ${textMuted}`}>{t('appearance.default')}</span>
                  )}
                </button>
              ))}
              
              {/* Custom Background */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`aspect-video rounded-xl border-2 border-dashed ${borderClass} flex items-center justify-center ${
                  settings.chatBackground === 'custom' ? `${accent.border}` : ''
                }`}
                style={settings.chatBackground === 'custom' && settings.customBgUrl ? {
                  backgroundImage: `url(${settings.customBgUrl})`,
                  backgroundSize: 'cover'
                } : {}}
              >
                {!(settings.chatBackground === 'custom' && settings.customBgUrl) && (
                  <svg className={`w-6 h-6 ${textMuted}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleCustomBg}
          className="hidden"
        />
      </div>
    </div>
  );
}
