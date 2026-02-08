import { useState, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';

interface MediaPickerProps {
  onSelect: (type: 'image' | 'video', dataUrl: string) => void;
  onClose: () => void;
}

export function MediaPicker({ onSelect, onClose }: MediaPickerProps) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        onSelect(mediaType, reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className={`w-full sm:max-w-xs rounded-t-2xl sm:rounded-2xl ${bgClass} shadow-2xl animate-slide-up`} onClick={e => e.stopPropagation()}>
        <div className={`p-4 border-b ${borderClass}`}>
          <h3 className={`text-center font-medium ${textClass}`}>{t('media.photo')}/{t('media.video')}</h3>
        </div>

        <div className="p-2">
          <button
            onClick={() => { setMediaType('image'); fileInputRef.current?.click(); }}
            className={`w-full p-4 flex items-center gap-3 rounded-xl ${hoverClass} transition-colors`}
          >
            <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-left">
              <div className={`font-medium text-sm ${textClass}`}>{t('media.photo')}</div>
              <div className={`text-xs ${textMuted}`}>JPG, PNG, GIF</div>
            </div>
          </button>

          <button
            onClick={() => { setMediaType('video'); fileInputRef.current?.click(); }}
            className={`w-full p-4 flex items-center gap-3 rounded-xl ${hoverClass} transition-colors`}
          >
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-left">
              <div className={`font-medium text-sm ${textClass}`}>{t('media.video')}</div>
              <div className={`text-xs ${textMuted}`}>MP4, WebM</div>
            </div>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={mediaType === 'image' ? 'image/*' : 'video/*'}
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </div>
  );
}

interface VoiceRecorderProps {
  onRecord: (dataUrl: string, duration: number) => void;
  onCancel: () => void;
}

export function VoiceRecorder({ onRecord, onCancel }: VoiceRecorderProps) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            onRecord(reader.result as string, duration);
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);
      
      timerRef.current = window.setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    } catch {
      console.error('Could not access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    onCancel();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-900' : 'bg-white';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';

  return (
    <div className={`flex items-center gap-3 px-4 py-3 border-t ${borderClass} ${bgClass}`}>
      <button onClick={cancelRecording} className="p-2 rounded-full text-red-500 hover:bg-red-500/10">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="flex-1 text-center">
        {isRecording ? (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            <span className={`font-mono ${textClass}`}>{formatDuration(duration)}</span>
          </div>
        ) : (
          <span className={`text-sm ${isDark ? 'text-neutral-500' : 'text-neutral-500'}`}>
            {t('media.holdToRecord')}
          </span>
        )}
      </div>

      {isRecording ? (
        <button onClick={stopRecording} className={`p-3 rounded-full ${accent.bg} text-white`}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </button>
      ) : (
        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          className={`p-3 rounded-full ${accent.bg} text-white`}
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
          </svg>
        </button>
      )}
    </div>
  );
}
