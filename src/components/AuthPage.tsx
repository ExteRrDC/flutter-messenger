import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [flutterId, setFlutterId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showFlutterId, setShowFlutterId] = useState<string | null>(null);
  const [showHandle, setShowHandle] = useState<string | null>(null);
  const [copied, setCopied] = useState<'id' | 'handle' | null>(null);
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, language, setLanguage } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
      const success = login(flutterId, password);
      if (!success) {
        setError(t('auth.error.credentials'));
      }
    } else {
      if (username.length < 2) {
        setError(t('auth.error.nameLength'));
        return;
      }
      if (password.length < 4) {
        setError(t('auth.error.passLength'));
        return;
      }
      if (phone.length < 10) {
        setError(language === 'ru' ? 'Введите корректный номер телефона' : 'Enter a valid phone number');
        return;
      }
      const newUser = register(username, password, phone);
      if (newUser) {
        setShowFlutterId(newUser.flutterId);
        setShowHandle(newUser.handle);
      }
    }
  };

  const copyToClipboard = async (text: string, type: 'id' | 'handle') => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const isDark = theme === 'dark';
  
  const bgClass = isDark 
    ? 'bg-neutral-950' 
    : 'bg-neutral-50';
  
  const cardClass = isDark
    ? 'bg-neutral-900 border-neutral-800'
    : 'bg-white border-neutral-200';
  
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark
    ? 'bg-neutral-800 border-neutral-700 text-neutral-100 placeholder-neutral-500 focus:border-violet-500 focus:ring-1 focus:ring-violet-500'
    : 'bg-neutral-50 border-neutral-200 text-neutral-900 placeholder-neutral-400 focus:border-violet-500 focus:ring-1 focus:ring-violet-500';

  if (showFlutterId) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${bgClass}`}>
        <div className={`w-full max-w-sm p-8 rounded-2xl border ${cardClass} animate-fade-in`}>
          <div className="text-center">
            <div className={`w-16 h-16 mx-auto mb-6 rounded-full ${accent.bg} flex items-center justify-center`}>
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className={`text-xl font-semibold mb-2 ${textClass}`}>{t('auth.accountCreated')}</h2>
            <p className={`text-sm mb-6 ${textMuted}`}>{t('auth.yourId')}</p>
            
            <button
              onClick={() => copyToClipboard(showFlutterId, 'id')}
              className={`w-full py-4 px-6 rounded-xl mb-3 font-mono text-lg transition-all ${
                copied === 'id'
                  ? 'bg-green-600 text-white' 
                  : `${accent.bg} ${accent.hover} text-white`
              } ${copied === 'id' ? 'animate-copy' : ''}`}
            >
              {copied === 'id' ? `✓ ${t('modal.copied')}` : showFlutterId}
            </button>

            {showHandle && (
              <button
                onClick={() => copyToClipboard(showHandle, 'handle')}
                className={`w-full py-3 px-6 rounded-xl mb-3 text-sm transition-all ${
                  copied === 'handle'
                    ? 'bg-green-600 text-white' 
                    : isDark ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {copied === 'handle' ? `✓ ${t('modal.copied')}` : `${language === 'ru' ? 'Ваш ник' : 'Your handle'}: ${showHandle}`}
              </button>
            )}
            
            <p className={`text-xs mb-6 ${textMuted}`}>
              {t('auth.copyId')}
            </p>
            
            <button
              onClick={() => setShowFlutterId(null)}
              className={`w-full py-3 rounded-xl font-medium transition-colors ${
                isDark 
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-100' 
                  : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
              }`}
            >
              {t('auth.continue')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${bgClass}`}>
      {/* Top controls */}
      <div className="absolute top-4 right-4 flex gap-2">
        <button
          onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')}
          className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'
          }`}
        >
          {language === 'ru' ? '🇷🇺 RU' : '🇺🇸 EN'}
        </button>
        <button
          onClick={toggleTheme}
          className={`p-2.5 rounded-xl transition-colors ${
            isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-400' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'
          }`}
        >
          {isDark ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
      </div>
      
      <div className={`w-full max-w-sm p-8 rounded-2xl border animate-fade-in ${cardClass}`}>
        <div className="text-center mb-8">
          <div className={`w-14 h-14 mx-auto mb-4 rounded-xl ${accent.bg} flex items-center justify-center`}>
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h1 className={`text-2xl font-semibold ${textClass}`}>{t('auth.title')}</h1>
          <p className={`text-sm ${textMuted}`}>{t('auth.subtitle')}</p>
        </div>

        <div className={`flex mb-6 p-1 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
          <button
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${
              isLogin 
                ? `${accent.bg} text-white shadow-sm` 
                : textMuted
            }`}
          >
            {t('auth.login')}
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${
              !isLogin 
                ? `${accent.bg} text-white shadow-sm` 
                : textMuted
            }`}
          >
            {t('auth.register')}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isLogin ? (
            <div>
              <label className={`block text-sm font-medium mb-2 ${textMuted}`}>{t('auth.flutterId')}</label>
              <input
                type="text"
                value={flutterId}
                onChange={(e) => setFlutterId(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border text-sm ${inputClass} outline-none transition-all`}
                placeholder="FID1234567890"
              />
            </div>
          ) : (
            <>
              <div>
                <label className={`block text-sm font-medium mb-2 ${textMuted}`}>{t('auth.name')}</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${inputClass} outline-none transition-all`}
                  placeholder={language === 'ru' ? 'Ваше имя' : 'Your name'}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${textMuted}`}>
                  {language === 'ru' ? 'Телефон' : 'Phone'}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm ${inputClass} outline-none transition-all`}
                  placeholder="+7 (999) 123-45-67"
                />
              </div>
            </>
          )}

          <div>
            <label className={`block text-sm font-medium mb-2 ${textMuted}`}>{t('auth.password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border text-sm ${inputClass} outline-none transition-all`}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="text-red-500 text-sm text-center py-2 bg-red-500/10 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-3 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors text-sm`}
          >
            {isLogin ? t('auth.loginBtn') : t('auth.registerBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}
