import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useTheme } from './ThemeContext';

export type AccentColor = 'violet' | 'blue' | 'green' | 'orange' | 'pink' | 'red';
export type ChatBackground = 'default' | 'gradient1' | 'gradient2' | 'gradient3' | 'pattern1' | 'pattern2' | 'custom';

interface AppearanceSettings {
  accentColor: AccentColor;
  chatBackground: ChatBackground;
  customBgUrl?: string;
}

interface AppearanceContextType {
  settings: AppearanceSettings;
  updateSettings: (settings: Partial<AppearanceSettings>) => void;
  getAccentClasses: () => { bg: string; hover: string; text: string; border: string };
  getChatBgStyle: () => React.CSSProperties;
  getBackgroundOptions: () => { id: ChatBackground; preview: string; style?: React.CSSProperties }[];
}

const defaultSettings: AppearanceSettings = {
  accentColor: 'violet',
  chatBackground: 'default',
};

const accentColors: Record<AccentColor, { bg: string; hover: string; text: string; border: string }> = {
  violet: { bg: 'bg-violet-600', hover: 'hover:bg-violet-700', text: 'text-violet-500', border: 'border-violet-500' },
  blue: { bg: 'bg-blue-600', hover: 'hover:bg-blue-700', text: 'text-blue-500', border: 'border-blue-500' },
  green: { bg: 'bg-emerald-600', hover: 'hover:bg-emerald-700', text: 'text-emerald-500', border: 'border-emerald-500' },
  orange: { bg: 'bg-orange-600', hover: 'hover:bg-orange-700', text: 'text-orange-500', border: 'border-orange-500' },
  pink: { bg: 'bg-pink-600', hover: 'hover:bg-pink-700', text: 'text-pink-500', border: 'border-pink-500' },
  red: { bg: 'bg-red-600', hover: 'hover:bg-red-700', text: 'text-red-500', border: 'border-red-500' },
};

const darkBackgrounds: Record<ChatBackground, React.CSSProperties> = {
  default: {},
  gradient1: { background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' },
  gradient2: { background: 'linear-gradient(135deg, #2d1b69 0%, #11998e 100%)' },
  gradient3: { background: 'linear-gradient(135deg, #232526 0%, #414345 100%)' },
  pattern1: { backgroundColor: '#1a1a2e', backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' },
  pattern2: { backgroundColor: '#0a0a0a', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'100\' height=\'100\' viewBox=\'0 0 100 100\'%3E%3Cg fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.03\'%3E%3Cpath opacity=\'.5\' d=\'M96 95h4v1h-4v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9zm-1 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-9-10h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm9-10v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-9-10h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9z\'/%3E%3Cpath d=\'M6 5V0H5v5H0v1h5v94h1V6h94V5H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' },
  custom: {},
};

const lightBackgrounds: Record<ChatBackground, React.CSSProperties> = {
  default: {},
  gradient1: { background: 'linear-gradient(135deg, #e8f0fe 0%, #d3e3fc 50%, #b6d4fe 100%)' },
  gradient2: { background: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)' },
  gradient3: { background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' },
  pattern1: { backgroundColor: '#f8fafc', backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%236366f1\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' },
  pattern2: { backgroundColor: '#fefefe', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'100\' height=\'100\' viewBox=\'0 0 100 100\'%3E%3Cg fill-rule=\'evenodd\'%3E%3Cg fill=\'%23000000\' fill-opacity=\'0.03\'%3E%3Cpath opacity=\'.5\' d=\'M96 95h4v1h-4v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4h-9v4h-1v-4H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15v-9H0v-1h15V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h9V0h1v15h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9h4v1h-4v9zm-1 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-9-10h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm9-10v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-10 0v-9h-9v9h9zm-9-10h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9zm10 0h9v-9h-9v9z\'/%3E%3Cpath d=\'M6 5V0H5v5H0v1h5v94h1V6h94V5H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' },
  custom: {},
};

const AppearanceContext = createContext<AppearanceContextType | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppearanceSettings>(() => {
    const saved = localStorage.getItem('flutter_appearance');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  useEffect(() => {
    localStorage.setItem('flutter_appearance', JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newSettings: Partial<AppearanceSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const getAccentClasses = () => {
    return accentColors[settings.accentColor];
  };

  const getChatBgStyle = (): React.CSSProperties => {
    const { theme } = useTheme();
    const backgrounds = theme === 'dark' ? darkBackgrounds : lightBackgrounds;
    
    if (settings.chatBackground === 'custom' && settings.customBgUrl) {
      return { backgroundImage: `url(${settings.customBgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    return backgrounds[settings.chatBackground];
  };

  const getBackgroundOptions = () => {
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    
    return [
      { id: 'default' as ChatBackground, preview: isDark ? 'bg-neutral-900' : 'bg-neutral-100' },
      { id: 'gradient1' as ChatBackground, preview: isDark ? 'bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460]' : 'bg-gradient-to-br from-[#e8f0fe] via-[#d3e3fc] to-[#b6d4fe]' },
      { id: 'gradient2' as ChatBackground, preview: isDark ? 'bg-gradient-to-br from-[#2d1b69] to-[#11998e]' : 'bg-gradient-to-br from-[#e0c3fc] to-[#8ec5fc]' },
      { id: 'gradient3' as ChatBackground, preview: isDark ? 'bg-gradient-to-br from-[#232526] to-[#414345]' : 'bg-gradient-to-br from-[#f5f7fa] to-[#c3cfe2]' },
      { id: 'pattern1' as ChatBackground, preview: isDark ? 'bg-[#1a1a2e]' : 'bg-[#f8fafc]' },
      { id: 'pattern2' as ChatBackground, preview: isDark ? 'bg-[#0a0a0a]' : 'bg-[#fefefe]' },
    ];
  };

  return (
    <AppearanceContext.Provider value={{ settings, updateSettings, getAccentClasses, getChatBgStyle, getBackgroundOptions }}>
      {children}
    </AppearanceContext.Provider>
  );
}

export const useAppearance = () => {
  const context = useContext(AppearanceContext);
  if (!context) throw new Error('useAppearance must be used within AppearanceProvider');
  return context;
};
