import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'ru' | 'en';

interface Translations {
  [key: string]: string;
}

const translations: Record<Language, Translations> = {
  ru: {
    // Auth
    'auth.title': 'Flutter',
    'auth.subtitle': 'Безопасный мессенджер',
    'auth.login': 'Вход',
    'auth.register': 'Регистрация',
    'auth.flutterId': 'Flutter ID',
    'auth.password': 'Пароль',
    'auth.name': 'Имя',
    'auth.loginBtn': 'Войти',
    'auth.registerBtn': 'Создать аккаунт',
    'auth.accountCreated': 'Аккаунт создан',
    'auth.yourId': 'Ваш уникальный идентификатор:',
    'auth.copyId': 'Нажмите, чтобы скопировать. Сохраните этот ID для входа.',
    'auth.continue': 'Продолжить',
    'auth.error.credentials': 'Неверный Flutter ID или пароль',
    'auth.error.nameLength': 'Имя должно быть не менее 2 символов',
    'auth.error.passLength': 'Пароль должен быть не менее 4 символов',
    // Sidebar
    'sidebar.search': 'Поиск',
    'sidebar.newChat': 'Новый чат',
    'sidebar.newGroup': 'Создать группу',
    'sidebar.newChannel': 'Создать канал',
    'sidebar.support': 'Поддержка',
    'sidebar.adminPanel': 'Админ-панель',
    'sidebar.lightTheme': 'Светлая тема',
    'sidebar.darkTheme': 'Тёмная тема',
    'sidebar.settings': 'Настройки',
    'sidebar.appearance': 'Внешний вид',
    'sidebar.logout': 'Выйти',
    'sidebar.noChats': 'Нет чатов',
    'sidebar.startChat': 'Начать общение',
    // Chat
    'chat.noMessages': 'Нет сообщений',
    'chat.writeFirst': 'Напишите первое сообщение',
    'chat.messagePlaceholder': 'Сообщение...',
    'chat.subscribers': 'подписчиков',
    'chat.members': 'участников',
    'chat.online': 'онлайн',
    'chat.deleted': 'Удалён',
    'chat.unknown': 'Неизвестный',
    'chat.info': 'Информация',
    'chat.leaveGroup': 'Покинуть группу',
    'chat.leaveChannel': 'Отписаться',
    'chat.subscribe': 'Подписаться',
    'chat.delete': 'Удалить',
    // Modals
    'modal.close': 'Закрыть',
    'modal.create': 'Создать',
    'modal.save': 'Сохранить',
    'modal.cancel': 'Отмена',
    'modal.searchByNameOrId': 'Поиск по имени или ID...',
    'modal.noUsers': 'Нет пользователей',
    'modal.notFound': 'Не найдено',
    'modal.copied': 'Скопировано',
    'modal.groupName': 'Название группы',
    'modal.groupDesc': 'Описание (необязательно)',
    'modal.participants': 'Участники:',
    'modal.channelName': 'Название канала',
    'modal.channelDesc': 'Описание канала',
    'modal.channelNote': 'Только вы сможете публиковать сообщения',
    // Settings
    'settings.title': 'Настройки',
    'settings.name': 'Имя',
    'settings.admin': 'Администратор',
    'settings.avatar': 'Аватар',
    'settings.chooseAvatar': 'Выберите аватар',
    'settings.uploadAvatar': 'Загрузить свой',
    'settings.language': 'Язык',
    // Appearance
    'appearance.title': 'Внешний вид',
    'appearance.theme': 'Тема',
    'appearance.light': 'Светлая',
    'appearance.dark': 'Тёмная',
    'appearance.accent': 'Цвет акцента',
    'appearance.chatBg': 'Фон чата',
    'appearance.default': 'По умолчанию',
    // Support
    'support.title': 'Поддержка',
    'support.ai': 'Flutter AI',
    'support.waitingOperator': 'Ожидание оператора',
    // Admin
    'admin.title': 'Администрирование',
    'admin.subtitle': 'Управление системой',
    'admin.users': 'Пользователи',
    'admin.requests': 'Запросы',
    'admin.noRequests': 'Нет запросов',
    'admin.pending': 'Ожидает',
    'admin.active': 'В работе',
    'admin.resolved': 'Решено',
    'admin.open': 'Открыть',
    'admin.you': '(вы)',
    'admin.deleteUser': 'Удалить пользователя?',
    'admin.cantDeleteSelf': 'Нельзя удалить себя',
    'admin.cantChangeSelf': 'Нельзя изменить свои права',
    'admin.reply': 'Ответить...',
    'admin.supportChat': 'Чат поддержки',
    // Chat Info
    'chatInfo.title': 'Информация',
    'chatInfo.creator': 'Создатель',
    'chatInfo.created': 'Создан',
    'chatInfo.description': 'Описание',
    'chatInfo.noDescription': 'Нет описания',
    'chatInfo.editName': 'Изменить название',
    'chatInfo.editDesc': 'Изменить описание',
    'chatInfo.addMembers': 'Добавить участников',
    'chatInfo.removeMembers': 'Удалить участников',
    // Stickers
    'stickers.title': 'Стикеры',
    'stickers.emoji': 'Эмодзи',
    'stickers.myPacks': 'Мои наборы',
    'stickers.createPack': 'Создать набор',
    'stickers.packName': 'Название набора',
    'stickers.addSticker': 'Добавить стикер',
    // Media
    'media.photo': 'Фото',
    'media.video': 'Видео',
    'media.voice': 'Голосовое',
    'media.file': 'Файл',
    'media.recording': 'Запись...',
    'media.holdToRecord': 'Удерживайте для записи',
    // General
    'general.selectChat': 'Выберите чат для начала',
  },
  en: {
    // Auth
    'auth.title': 'Flutter',
    'auth.subtitle': 'Secure messenger',
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.flutterId': 'Flutter ID',
    'auth.password': 'Password',
    'auth.name': 'Name',
    'auth.loginBtn': 'Sign in',
    'auth.registerBtn': 'Create account',
    'auth.accountCreated': 'Account created',
    'auth.yourId': 'Your unique identifier:',
    'auth.copyId': 'Click to copy. Save this ID to sign in.',
    'auth.continue': 'Continue',
    'auth.error.credentials': 'Invalid Flutter ID or password',
    'auth.error.nameLength': 'Name must be at least 2 characters',
    'auth.error.passLength': 'Password must be at least 4 characters',
    // Sidebar
    'sidebar.search': 'Search',
    'sidebar.newChat': 'New chat',
    'sidebar.newGroup': 'Create group',
    'sidebar.newChannel': 'Create channel',
    'sidebar.support': 'Support',
    'sidebar.adminPanel': 'Admin panel',
    'sidebar.lightTheme': 'Light theme',
    'sidebar.darkTheme': 'Dark theme',
    'sidebar.settings': 'Settings',
    'sidebar.appearance': 'Appearance',
    'sidebar.logout': 'Logout',
    'sidebar.noChats': 'No chats',
    'sidebar.startChat': 'Start chatting',
    // Chat
    'chat.noMessages': 'No messages',
    'chat.writeFirst': 'Write the first message',
    'chat.messagePlaceholder': 'Message...',
    'chat.subscribers': 'subscribers',
    'chat.members': 'members',
    'chat.online': 'online',
    'chat.deleted': 'Deleted',
    'chat.unknown': 'Unknown',
    'chat.info': 'Info',
    'chat.leaveGroup': 'Leave group',
    'chat.leaveChannel': 'Unsubscribe',
    'chat.subscribe': 'Subscribe',
    'chat.delete': 'Delete',
    // Modals
    'modal.close': 'Close',
    'modal.create': 'Create',
    'modal.save': 'Save',
    'modal.cancel': 'Cancel',
    'modal.searchByNameOrId': 'Search by name or ID...',
    'modal.noUsers': 'No users',
    'modal.notFound': 'Not found',
    'modal.copied': 'Copied',
    'modal.groupName': 'Group name',
    'modal.groupDesc': 'Description (optional)',
    'modal.participants': 'Participants:',
    'modal.channelName': 'Channel name',
    'modal.channelDesc': 'Channel description',
    'modal.channelNote': 'Only you can publish messages',
    // Settings
    'settings.title': 'Settings',
    'settings.name': 'Name',
    'settings.admin': 'Administrator',
    'settings.avatar': 'Avatar',
    'settings.chooseAvatar': 'Choose avatar',
    'settings.uploadAvatar': 'Upload your own',
    'settings.language': 'Language',
    // Appearance
    'appearance.title': 'Appearance',
    'appearance.theme': 'Theme',
    'appearance.light': 'Light',
    'appearance.dark': 'Dark',
    'appearance.accent': 'Accent color',
    'appearance.chatBg': 'Chat background',
    'appearance.default': 'Default',
    // Support
    'support.title': 'Support',
    'support.ai': 'Flutter AI',
    'support.waitingOperator': 'Waiting for operator',
    // Admin
    'admin.title': 'Administration',
    'admin.subtitle': 'System management',
    'admin.users': 'Users',
    'admin.requests': 'Requests',
    'admin.noRequests': 'No requests',
    'admin.pending': 'Pending',
    'admin.active': 'Active',
    'admin.resolved': 'Resolved',
    'admin.open': 'Open',
    'admin.you': '(you)',
    'admin.deleteUser': 'Delete user?',
    'admin.cantDeleteSelf': 'Cannot delete yourself',
    'admin.cantChangeSelf': 'Cannot change your own rights',
    'admin.reply': 'Reply...',
    'admin.supportChat': 'Support chat',
    // Chat Info
    'chatInfo.title': 'Information',
    'chatInfo.creator': 'Creator',
    'chatInfo.created': 'Created',
    'chatInfo.description': 'Description',
    'chatInfo.noDescription': 'No description',
    'chatInfo.editName': 'Edit name',
    'chatInfo.editDesc': 'Edit description',
    'chatInfo.addMembers': 'Add members',
    'chatInfo.removeMembers': 'Remove members',
    // Stickers
    'stickers.title': 'Stickers',
    'stickers.emoji': 'Emoji',
    'stickers.myPacks': 'My packs',
    'stickers.createPack': 'Create pack',
    'stickers.packName': 'Pack name',
    'stickers.addSticker': 'Add sticker',
    // Media
    'media.photo': 'Photo',
    'media.video': 'Video',
    'media.voice': 'Voice',
    'media.file': 'File',
    'media.recording': 'Recording...',
    'media.holdToRecord': 'Hold to record',
    // General
    'general.selectChat': 'Select a chat to start',
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('flutter_language');
    return (saved as Language) || 'ru';
  });

  useEffect(() => {
    localStorage.setItem('flutter_language', language);
  }, [language]);

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
