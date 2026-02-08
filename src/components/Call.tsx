import { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { CallState, User } from '../types';

interface CallProps {
  call: CallState;
  localUser: User;
  remoteUser: User;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
}

export function Call({ 
  call, 
  localUser, 
  remoteUser, 
  onEnd, 
  onToggleMute, 
  onToggleVideo,
  onToggleScreenShare 
}: CallProps) {
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(call.type === 'audio');
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isPushToTalk, setIsPushToTalk] = useState(false);
  const [pushToTalkActive, setPushToTalkActive] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  
  const isDark = theme === 'dark';

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Duration timer
  useEffect(() => {
    if (call.status === 'active') {
      const interval = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [call.status]);

  // Initialize media
  useEffect(() => {
    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: call.type === 'video',
          audio: true
        });
        localStreamRef.current = stream;
        
        if (localVideoRef.current && call.type === 'video') {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Error accessing media devices:', err);
      }
    };

    if (call.status === 'active') {
      initMedia();
    }

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [call.status, call.type]);

  // Push-to-talk handler
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (isPushToTalk && localUser.pushToTalkKey && e.key.toLowerCase() === localUser.pushToTalkKey.toLowerCase()) {
      setPushToTalkActive(true);
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach(track => {
          track.enabled = true;
        });
      }
    }
  }, [isPushToTalk, localUser.pushToTalkKey]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (isPushToTalk && localUser.pushToTalkKey && e.key.toLowerCase() === localUser.pushToTalkKey.toLowerCase()) {
      setPushToTalkActive(false);
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach(track => {
          track.enabled = false;
        });
      }
    }
  }, [isPushToTalk, localUser.pushToTalkKey]);

  useEffect(() => {
    if (isPushToTalk) {
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      // Mute by default in push-to-talk mode
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach(track => {
          track.enabled = false;
        });
      }
    } else {
      // Unmute when push-to-talk is disabled
      if (localStreamRef.current && !isMuted) {
        localStreamRef.current.getAudioTracks().forEach(track => {
          track.enabled = true;
        });
      }
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPushToTalk, handleKeyDown, handleKeyUp, isMuted]);

  // Toggle functions
  const handleToggleMute = () => {
    if (localStreamRef.current && !isPushToTalk) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted;
      });
    }
    setIsMuted(!isMuted);
    onToggleMute();
  };

  const handleToggleVideo = async () => {
    if (localStreamRef.current) {
      if (isVideoOff) {
        try {
          const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
          const videoTrack = videoStream.getVideoTracks()[0];
          localStreamRef.current.addTrack(videoTrack);
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
          }
        } catch (err) {
          console.error('Error enabling video:', err);
        }
      } else {
        localStreamRef.current.getVideoTracks().forEach(track => {
          track.stop();
          localStreamRef.current?.removeTrack(track);
        });
      }
    }
    setIsVideoOff(!isVideoOff);
    onToggleVideo();
  };

  const handleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        screenStream.getVideoTracks()[0].onended = () => {
          if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
          }
          setIsScreenSharing(false);
        };
        setIsScreenSharing(true);
      } catch (err) {
        console.error('Error sharing screen:', err);
      }
    } else {
      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      setIsScreenSharing(false);
    }
    onToggleScreenShare();
  };

  const handleEndCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    onEnd();
  };

  // Incoming call UI
  if (call.status === 'ringing' && call.receiverId === localUser.id) {
    return (
      <div className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-[100]">
        <div className="text-center">
          <div className={`w-28 h-28 rounded-full ${accent.bg} flex items-center justify-center text-white text-5xl font-medium mx-auto mb-6 animate-pulse overflow-hidden`}>
            {remoteUser.avatar?.startsWith('data:') ? (
              <img src={remoteUser.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              remoteUser.avatar || remoteUser.username.charAt(0).toUpperCase()
            )}
          </div>
          <h2 className="text-white text-2xl font-semibold mb-2">{remoteUser.username}</h2>
          <p className="text-white/60 mb-10">
            {call.type === 'video' 
              ? (language === 'ru' ? 'Видеозвонок...' : 'Video call...')
              : (language === 'ru' ? 'Аудиозвонок...' : 'Audio call...')}
          </p>
          
          <div className="flex items-center justify-center gap-8">
            <button
              onClick={handleEndCall}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"
            >
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <button
              onClick={() => {/* Accept call logic */}}
              className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center transition-colors animate-bounce"
            >
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calling UI
  if (call.status === 'calling') {
    return (
      <div className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-[100]">
        <div className="text-center">
          <div className={`w-28 h-28 rounded-full ${accent.bg} flex items-center justify-center text-white text-5xl font-medium mx-auto mb-6 overflow-hidden`}>
            {remoteUser.avatar?.startsWith('data:') ? (
              <img src={remoteUser.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              remoteUser.avatar || remoteUser.username.charAt(0).toUpperCase()
            )}
          </div>
          <h2 className="text-white text-2xl font-semibold mb-2">{remoteUser.username}</h2>
          <p className="text-white/60 mb-10">
            {language === 'ru' ? 'Вызов...' : 'Calling...'}
          </p>
          
          <div className="flex items-center justify-center gap-4">
            <div className="w-3 h-3 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-3 h-3 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-3 h-3 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          
          <button
            onClick={handleEndCall}
            className="mt-10 w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors mx-auto"
          >
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  // Active call UI
  return (
    <div className="fixed inset-0 bg-neutral-900 flex flex-col z-[100]">
      {/* Video area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Remote video / Avatar */}
        {call.type === 'video' && !isVideoOff ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-900">
            <div className="text-center">
              <div className={`w-32 h-32 rounded-full ${accent.bg} flex items-center justify-center text-white text-6xl font-medium mx-auto mb-4 overflow-hidden`}>
                {remoteUser.avatar?.startsWith('data:') ? (
                  <img src={remoteUser.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  remoteUser.avatar || remoteUser.username.charAt(0).toUpperCase()
                )}
              </div>
              <h2 className="text-white text-xl font-semibold">{remoteUser.username}</h2>
              <p className="text-white/60 mt-2">{formatDuration(duration)}</p>
            </div>
          </div>
        )}

        {/* Local video preview */}
        {call.type === 'video' && !isVideoOff && (
          <div className="absolute bottom-4 right-4 w-32 h-44 rounded-xl overflow-hidden shadow-2xl border-2 border-white/20">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Screen sharing indicator */}
        {isScreenSharing && (
          <div className="absolute top-4 left-4 px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-medium flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            {language === 'ru' ? 'Демонстрация экрана' : 'Screen sharing'}
          </div>
        )}

        {/* Push-to-talk indicator */}
        {isPushToTalk && (
          <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg ${pushToTalkActive ? 'bg-green-500' : 'bg-neutral-700'} text-white text-sm font-medium flex items-center gap-2 transition-colors`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
            {pushToTalkActive 
              ? (language === 'ru' ? 'Говорите...' : 'Speaking...') 
              : (language === 'ru' ? `Нажмите ${localUser.pushToTalkKey?.toUpperCase()}` : `Press ${localUser.pushToTalkKey?.toUpperCase()}`)}
          </div>
        )}

        {/* Duration */}
        <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-black/40 text-white text-sm font-mono">
          {formatDuration(duration)}
        </div>
      </div>

      {/* Controls */}
      <div className={`p-6 ${isDark ? 'bg-neutral-800' : 'bg-white'}`}>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          {/* Mute */}
          <button
            onClick={handleToggleMute}
            disabled={isPushToTalk}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              isMuted || isPushToTalk ? 'bg-red-500 text-white' : 'bg-neutral-700 text-white hover:bg-neutral-600'
            } ${isPushToTalk ? 'opacity-50' : ''}`}
            title={language === 'ru' ? 'Микрофон' : 'Microphone'}
          >
            {isMuted || isPushToTalk ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>

          {/* Video toggle */}
          <button
            onClick={handleToggleVideo}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              isVideoOff ? 'bg-red-500 text-white' : 'bg-neutral-700 text-white hover:bg-neutral-600'
            }`}
            title={language === 'ru' ? 'Камера' : 'Camera'}
          >
            {isVideoOff ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>

          {/* Screen share */}
          <button
            onClick={handleScreenShare}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              isScreenSharing ? 'bg-green-500 text-white' : 'bg-neutral-700 text-white hover:bg-neutral-600'
            }`}
            title={language === 'ru' ? 'Демонстрация экрана' : 'Screen share'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </button>

          {/* Push-to-talk toggle */}
          <button
            onClick={() => setIsPushToTalk(!isPushToTalk)}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              isPushToTalk ? `${accent.bg} text-white` : 'bg-neutral-700 text-white hover:bg-neutral-600'
            }`}
            title={language === 'ru' ? 'Режим рации' : 'Push-to-talk'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </button>

          {/* End call */}
          <button
            onClick={handleEndCall}
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"
            title={language === 'ru' ? 'Завершить' : 'End call'}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z" />
            </svg>
          </button>
        </div>

        {/* Push-to-talk key info */}
        {isPushToTalk && (
          <p className="text-center mt-4 text-sm text-neutral-400">
            {language === 'ru' 
              ? `Клавиша рации: ${localUser.pushToTalkKey?.toUpperCase() || 'не назначена'}` 
              : `Push-to-talk key: ${localUser.pushToTalkKey?.toUpperCase() || 'not set'}`}
          </p>
        )}
      </div>
    </div>
  );
}

// Call Settings Modal for binding push-to-talk key
interface CallSettingsProps {
  onClose: () => void;
  user: User;
  onUpdateUser: (user: User) => void;
}

export function CallSettingsModal({ onClose, user, onUpdateUser }: CallSettingsProps) {
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [pushToTalkKey, setPushToTalkKey] = useState(user.pushToTalkKey || '');
  const [isListening, setIsListening] = useState(false);
  
  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-neutral-100 text-neutral-900';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-50';

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (isListening) {
      e.preventDefault();
      setPushToTalkKey(e.key);
      setIsListening(false);
    }
  };

  const handleSave = () => {
    onUpdateUser({ ...user, pushToTalkKey });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60] animate-fade-in">
      <div 
        className={`w-full max-w-sm rounded-2xl ${bgClass} shadow-2xl animate-slide-up`}
        onKeyDown={handleKeyPress}
        tabIndex={0}
      >
        <div className="p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className={`text-lg font-semibold ${textClass}`}>
              {language === 'ru' ? 'Настройки звонков' : 'Call Settings'}
            </h2>
            <button onClick={onClose} className={`p-1.5 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className={`block text-sm mb-2 ${textClass}`}>
                {language === 'ru' ? 'Клавиша режима рации' : 'Push-to-talk key'}
              </label>
              <p className={`text-xs mb-3 ${textMuted}`}>
                {language === 'ru' 
                  ? 'Нажмите и удерживайте эту клавишу, чтобы говорить' 
                  : 'Press and hold this key to speak'}
              </p>
              
              <button
                onClick={() => setIsListening(true)}
                className={`w-full p-4 rounded-xl ${inputClass} border-2 ${
                  isListening ? `border-${accent.bg} animate-pulse` : 'border-transparent'
                } text-center transition-all`}
              >
                {isListening ? (
                  <span className={accent.text}>
                    {language === 'ru' ? 'Нажмите любую клавишу...' : 'Press any key...'}
                  </span>
                ) : pushToTalkKey ? (
                  <span className={`text-lg font-mono font-bold ${textClass}`}>
                    {pushToTalkKey.toUpperCase()}
                  </span>
                ) : (
                  <span className={textMuted}>
                    {language === 'ru' ? 'Нажмите, чтобы назначить' : 'Click to assign'}
                  </span>
                )}
              </button>
            </div>

            {pushToTalkKey && (
              <button
                onClick={() => setPushToTalkKey('')}
                className={`w-full py-2 rounded-lg border ${isDark ? 'border-neutral-700' : 'border-neutral-200'} ${textMuted} text-sm ${hoverClass}`}
              >
                {language === 'ru' ? 'Сбросить клавишу' : 'Reset key'}
              </button>
            )}

            <div className={`p-4 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
              <h3 className={`text-sm font-medium mb-2 ${textClass}`}>
                {language === 'ru' ? 'Как использовать режим рации' : 'How to use push-to-talk'}
              </h3>
              <ul className={`text-xs space-y-1.5 ${textMuted}`}>
                <li>• {language === 'ru' ? 'Включите режим рации во время звонка' : 'Enable push-to-talk during a call'}</li>
                <li>• {language === 'ru' ? 'Нажмите и удерживайте назначенную клавишу' : 'Press and hold the assigned key'}</li>
                <li>• {language === 'ru' ? 'Говорите, пока клавиша нажата' : 'Speak while the key is pressed'}</li>
                <li>• {language === 'ru' ? 'Отпустите клавишу, чтобы замолчать' : 'Release the key to mute'}</li>
              </ul>
            </div>
          </div>

          <button
            onClick={handleSave}
            className={`w-full mt-5 py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors text-sm`}
          >
            {language === 'ru' ? 'Сохранить' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
