import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Message, Chat } from '../types';
import { getMessages, saveMessages, getChats, saveChats, getSupportRequests, saveSupportRequests, generateId } from '../store';

interface SupportChatProps {
  onBack: () => void;
}

export function SupportChat({ onBack }: SupportChatProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses, getChatBgStyle } = useAppearance();
  const accent = getAccentClasses();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chat, setChat] = useState<Chat | null>(null);
  const [isConnectedToHuman, setIsConnectedToHuman] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const AI_RESPONSES_RU = [
    { keywords: ['привет', 'здравствуй', 'хай', 'hello', 'добрый'], response: 'Здравствуйте! Я Flutter AI, виртуальный помощник.\n\nЧем могу помочь?\n• Работа с аккаунтом\n• Создание групп и каналов\n• Технические вопросы\n\nНапишите «поддержка» для связи с оператором.' },
    { keywords: ['аккаунт', 'профиль', 'account', 'id'], response: 'Для управления аккаунтом откройте меню и выберите «Настройки».\n\nВаш Flutter ID можно скопировать, нажав на него в боковой панели.' },
    { keywords: ['группа', 'группу', 'group'], response: 'Чтобы создать группу:\n1. Откройте меню\n2. Выберите «Создать группу»\n3. Введите название и добавьте участников' },
    { keywords: ['канал', 'channel'], response: 'Каналы — это односторонняя связь. Только создатель может публиковать.\n\nМеню → «Создать канал»' },
    { keywords: ['проблема', 'ошибка', 'баг', 'не работает', 'bug', 'error'], response: 'Опишите подробнее вашу проблему.\n\nДля связи с оператором напишите «поддержка».' },
    { keywords: ['поддержка', 'оператор', 'человек', 'support', 'admin'], response: 'Подключаю оператора поддержки. Пожалуйста, ожидайте.' },
    { keywords: ['спасибо', 'благодарю', 'thanks'], response: 'Рад помочь! Обращайтесь, если возникнут вопросы.' },
  ];

  const AI_RESPONSES_EN = [
    { keywords: ['hi', 'hello', 'hey', 'good'], response: 'Hello! I am Flutter AI, your virtual assistant.\n\nHow can I help?\n• Account management\n• Creating groups and channels\n• Technical questions\n\nType "support" to connect with an operator.' },
    { keywords: ['account', 'profile', 'id'], response: 'To manage your account, open the menu and select "Settings".\n\nYou can copy your Flutter ID by clicking on it in the sidebar.' },
    { keywords: ['group'], response: 'To create a group:\n1. Open the menu\n2. Select "Create group"\n3. Enter a name and add members' },
    { keywords: ['channel'], response: 'Channels are one-way communication. Only the creator can publish.\n\nMenu → "Create channel"' },
    { keywords: ['problem', 'error', 'bug', 'not working', 'issue'], response: 'Please describe your problem in more detail.\n\nType "support" to connect with an operator.' },
    { keywords: ['support', 'operator', 'human', 'admin', 'help'], response: 'Connecting you to support. Please wait.' },
    { keywords: ['thank', 'thanks'], response: 'Glad to help! Let me know if you have more questions.' },
  ];

  const DEFAULT_RESPONSE_RU = 'Не совсем понял вопрос.\n\nМогу помочь с:\n• Аккаунтом\n• Группами и каналами\n• Техническими вопросами\n\nИли напишите «поддержка».';
  const DEFAULT_RESPONSE_EN = 'I didn\'t quite understand.\n\nI can help with:\n• Account\n• Groups and channels\n• Technical issues\n\nOr type "support" for an operator.';

  useEffect(() => {
    const chats = getChats();
    let supportChat = chats.find(c => c.type === 'support' && c.participants.includes(user!.id));
    
    if (!supportChat) {
      supportChat = {
        id: generateId(),
        type: 'support',
        name: language === 'ru' ? 'Поддержка' : 'Support',
        participants: [user!.id],
        creatorId: user!.id,
        isSupport: true,
        supportStatus: 'ai',
        createdAt: Date.now()
      };
      chats.push(supportChat);
      saveChats(chats);

      const welcomeMsg: Message = {
        id: generateId(),
        chatId: supportChat.id,
        senderId: 'ai',
        text: language === 'ru' 
          ? 'Здравствуйте! Я Flutter AI.\n\nЗадайте вопрос или напишите «поддержка» для связи с оператором.'
          : 'Hello! I am Flutter AI.\n\nAsk a question or type "support" to connect with an operator.',
        timestamp: Date.now(),
        isAI: true
      };
      const allMessages = getMessages();
      allMessages.push(welcomeMsg);
      saveMessages(allMessages);
    }

    setChat(supportChat);
    setIsConnectedToHuman(supportChat.supportStatus === 'human');
  }, [user, language]);

  useEffect(() => {
    if (!chat) return;
    
    const loadMessages = () => {
      const allMessages = getMessages();
      setMessages(allMessages.filter(m => m.chatId === chat.id));
      
      const chats = getChats();
      const currentChat = chats.find(c => c.id === chat.id);
      if (currentChat && currentChat.supportStatus === 'human') {
        setIsConnectedToHuman(true);
      }
    };
    
    loadMessages();
    const interval = setInterval(loadMessages, 500);
    return () => clearInterval(interval);
  }, [chat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getAIResponse = (text: string): string => {
    const lowerText = text.toLowerCase();
    const responses = language === 'ru' ? AI_RESPONSES_RU : AI_RESPONSES_EN;
    
    for (const item of responses) {
      if (item.keywords.some(kw => lowerText.includes(kw))) {
        return item.response;
      }
    }
    
    return language === 'ru' ? DEFAULT_RESPONSE_RU : DEFAULT_RESPONSE_EN;
  };

  const connectToHuman = () => {
    if (!chat || !user) return;

    const chats = getChats();
    const chatIndex = chats.findIndex(c => c.id === chat.id);
    if (chatIndex >= 0) {
      chats[chatIndex].supportStatus = 'human';
      saveChats(chats);
    }

    const requests = getSupportRequests();
    requests.push({
      id: generateId(),
      chatId: chat.id,
      userId: user.id,
      status: 'pending',
      createdAt: Date.now()
    });
    saveSupportRequests(requests);

    setIsConnectedToHuman(true);

    const systemMsg: Message = {
      id: generateId(),
      chatId: chat.id,
      senderId: 'ai',
      text: language === 'ru' 
        ? 'Запрос отправлен. Оператор подключится в ближайшее время.'
        : 'Request sent. An operator will connect shortly.',
      timestamp: Date.now(),
      isAI: true
    };
    const allMessages = getMessages();
    allMessages.push(systemMsg);
    saveMessages(allMessages);
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !user || !chat) return;

    const userMsg: Message = {
      id: generateId(),
      chatId: chat.id,
      senderId: user.id,
      text: newMessage.trim(),
      timestamp: Date.now()
    };

    const allMessages = getMessages();
    allMessages.push(userMsg);
    saveMessages(allMessages);

    const msgText = newMessage.trim();
    setNewMessage('');

    if (!isConnectedToHuman) {
      const response = getAIResponse(msgText);
      const needsHuman = ['поддержка', 'оператор', 'человек', 'support', 'operator', 'human'].some(kw => 
        msgText.toLowerCase().includes(kw)
      );

      setTimeout(() => {
        const aiMsg: Message = {
          id: generateId(),
          chatId: chat.id,
          senderId: 'ai',
          text: response,
          timestamp: Date.now(),
          isAI: true
        };
        const msgs = getMessages();
        msgs.push(aiMsg);
        saveMessages(msgs);

        if (needsHuman) {
          setTimeout(connectToHuman, 1000);
        }
      }, 600);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  };

  const isDark = theme === 'dark';
  const headerBg = isDark ? 'bg-neutral-950' : 'bg-white';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-white text-neutral-900 placeholder-neutral-400';
  
  const chatBgStyle = getChatBgStyle();
  const defaultBg = isDark ? 'bg-neutral-900' : 'bg-neutral-50';

  return (
    <div className={`flex-1 flex flex-col h-screen ${Object.keys(chatBgStyle).length === 0 ? defaultBg : ''}`} style={chatBgStyle}>
      {/* Header */}
      <div className={`px-4 py-3 border-b ${headerBg} ${borderClass} flex items-center gap-3`}>
        <button onClick={onBack} className={`p-2 rounded-lg ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'} ${textMuted}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-medium">
          ?
        </div>
        <div>
          <div className={`font-medium text-sm ${textClass}`}>{language === 'ru' ? 'Поддержка' : 'Support'}</div>
          <div className={`text-xs ${isConnectedToHuman ? 'text-emerald-500' : textMuted}`}>
            {isConnectedToHuman 
              ? (language === 'ru' ? 'Ожидание оператора' : 'Waiting for operator')
              : 'Flutter AI'}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="space-y-3 max-w-3xl mx-auto">
          {messages.map(msg => {
            const isOwn = msg.senderId === user?.id;
            return (
              <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                  msg.isAI ? 'bg-emerald-600 text-white' :
                  isOwn ? `${accent.bg} text-white` : 
                  isDark ? 'bg-neutral-800 text-neutral-100' : 'bg-white text-neutral-900 shadow-sm border border-neutral-200'
                }`}>
                  {msg.isAI && (
                    <div className="text-xs font-medium text-emerald-200 mb-1">Flutter AI</div>
                  )}
                  <p className="break-words whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                  <div className={`text-[10px] mt-1 ${isOwn || msg.isAI ? 'text-white/60' : textMuted}`}>
                    {formatTime(msg.timestamp)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className={`px-4 py-3 border-t ${borderClass} ${headerBg}`}>
        <div className="flex gap-2 max-w-3xl mx-auto">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={language === 'ru' ? 'Сообщение...' : 'Message...'}
            className={`flex-1 px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass} focus:border-emerald-500 transition-colors`}
          />
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim()}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
