import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { Bot, BotBlock, DeveloperRequest } from '../types';
import { getBots, saveBots, getDeveloperRequests, saveDeveloperRequests, generateId, generateHandle } from '../store';

interface BotBuilderProps {
  onBack: () => void;
}

type EditorMode = 'blocks' | 'code';

const TRIGGER_TYPES = [
  { id: 'message_equals', label: { ru: 'Сообщение равно', en: 'Message equals' }, code: 'user.message ==' },
  { id: 'message_contains', label: { ru: 'Сообщение содержит', en: 'Message contains' }, code: 'user.message.includes' },
  { id: 'message_starts', label: { ru: 'Сообщение начинается с', en: 'Message starts with' }, code: 'user.message.startsWith' },
  { id: 'message_ends', label: { ru: 'Сообщение заканчивается на', en: 'Message ends with' }, code: 'user.message.endsWith' },
  { id: 'command', label: { ru: 'Команда', en: 'Command' }, code: 'user.command ==' },
  { id: 'regex', label: { ru: 'Регулярное выражение', en: 'Regex match' }, code: 'user.message.match' },
  { id: 'any_message', label: { ru: 'Любое сообщение', en: 'Any message' }, code: 'user.message' },
  { id: 'user_join', label: { ru: 'Пользователь присоединился', en: 'User joined' }, code: 'event.userJoin' },
  { id: 'button_click', label: { ru: 'Нажатие кнопки', en: 'Button click' }, code: 'event.buttonClick' },
];

const ACTION_TYPES = [
  { id: 'reply', label: { ru: 'Ответить сообщением', en: 'Reply with message' }, code: 'bot.reply' },
  { id: 'send_message', label: { ru: 'Отправить сообщение', en: 'Send message' }, code: 'bot.sendMessage' },
  { id: 'send_photo', label: { ru: 'Отправить фото', en: 'Send photo' }, code: 'bot.sendPhoto' },
  { id: 'send_buttons', label: { ru: 'Отправить с кнопками', en: 'Send with buttons' }, code: 'bot.sendButtons' },
  { id: 'delete_message', label: { ru: 'Удалить сообщение', en: 'Delete message' }, code: 'bot.deleteMessage' },
  { id: 'ban_user', label: { ru: 'Забанить пользователя', en: 'Ban user' }, code: 'bot.banUser' },
  { id: 'set_variable', label: { ru: 'Установить переменную', en: 'Set variable' }, code: 'vars.set' },
  { id: 'api_call', label: { ru: 'API запрос', en: 'API call' }, code: 'bot.apiCall' },
  { id: 'random_reply', label: { ru: 'Случайный ответ', en: 'Random reply' }, code: 'bot.randomReply' },
  { id: 'forward_message', label: { ru: 'Переслать сообщение', en: 'Forward message' }, code: 'bot.forward' },
  { id: 'pin_message', label: { ru: 'Закрепить сообщение', en: 'Pin message' }, code: 'bot.pinMessage' },
];

const CONDITION_OPERATORS = [
  { id: 'equals', label: { ru: 'равно', en: 'equals' }, code: '==' },
  { id: 'not_equals', label: { ru: 'не равно', en: 'not equals' }, code: '!=' },
  { id: 'contains', label: { ru: 'содержит', en: 'contains' }, code: '.includes' },
  { id: 'greater', label: { ru: 'больше', en: 'greater than' }, code: '>' },
  { id: 'less', label: { ru: 'меньше', en: 'less than' }, code: '<' },
  { id: 'exists', label: { ru: 'существует', en: 'exists' }, code: '!== undefined' },
];

export function BotBuilder({ onBack }: BotBuilderProps) {
  const { user, updateUser } = useAuth();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { getAccentClasses } = useAppearance();
  const accent = getAccentClasses();
  
  const [view, setView] = useState<'list' | 'create' | 'edit' | 'request'>('list');
  const [bots, setBots] = useState<Bot[]>(getBots());
  const [selectedBot, setSelectedBot] = useState<Bot | null>(null);
  const [devRequest, setDevRequest] = useState<DeveloperRequest | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode>('blocks');
  const [searchBots, setSearchBots] = useState('');
  
  // Bot creation
  const [botName, setBotName] = useState('');
  const [botHandle, setBotHandle] = useState('');
  const [botAvatar, setBotAvatar] = useState('🤖');
  const [blocks, setBlocks] = useState<BotBlock[]>([]);
  const [codeEditor, setCodeEditor] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  
  // Developer request
  const [requestReason, setRequestReason] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-neutral-950' : 'bg-white';
  const cardBg = isDark ? 'bg-neutral-900' : 'bg-neutral-50';
  const borderClass = isDark ? 'border-neutral-800' : 'border-neutral-200';
  const textClass = isDark ? 'text-neutral-100' : 'text-neutral-900';
  const textMuted = isDark ? 'text-neutral-500' : 'text-neutral-500';
  const hoverClass = isDark ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100';
  const inputClass = isDark ? 'bg-neutral-800 text-neutral-100 placeholder-neutral-500' : 'bg-neutral-100 text-neutral-900 placeholder-neutral-400';

  useEffect(() => {
    const requests = getDeveloperRequests();
    const myRequest = requests.find(r => r.userId === user?.id);
    if (myRequest) {
      setDevRequest(myRequest);
    }
  }, [user?.id]);

  // Generate code from blocks
  const generateCodeFromBlocks = (blocksList: BotBlock[]): string => {
    let code = '// Flutter Bot Code\n// Edit this code to customize your bot behavior\n\n';
    
    let indent = 0;
    const getIndent = () => '  '.repeat(indent);
    
    blocksList.forEach((block) => {
      if (block.type === 'trigger' && block.trigger) {
        const triggerType = TRIGGER_TYPES.find(t => t.id === block.trigger?.type);
        if (triggerType) {
          if (block.trigger.type === 'any_message') {
            code += `${getIndent()}on ${triggerType.code} {\n`;
          } else if (block.trigger.type === 'regex') {
            code += `${getIndent()}on ${triggerType.code}(/${block.trigger.value}/) {\n`;
          } else if (block.trigger.type === 'user_join' || block.trigger.type === 'button_click') {
            code += `${getIndent()}on ${triggerType.code} {\n`;
          } else {
            code += `${getIndent()}on ${triggerType.code}("${block.trigger.value}") {\n`;
          }
          indent++;
        }
      } else if (block.type === 'action' && block.action) {
        const actionType = ACTION_TYPES.find(a => a.id === block.action?.type);
        if (actionType) {
          if (block.action.type === 'random_reply') {
            const options = block.action.value.split('|').map(s => `"${s.trim()}"`).join(', ');
            code += `${getIndent()}${actionType.code}([${options}]);\n`;
          } else {
            code += `${getIndent()}${actionType.code}("${block.action.value}");\n`;
          }
        }
      } else if (block.type === 'condition' && block.condition) {
        const op = CONDITION_OPERATORS.find(o => o.id === block.condition?.operator);
        if (op) {
          if (block.condition.type === 'if') {
            code += `${getIndent()}if (vars.${block.condition.variable} ${op.code} "${block.condition.value}") {\n`;
            indent++;
          } else if (block.condition.type === 'else_if') {
            indent--;
            code += `${getIndent()}} else if (vars.${block.condition.variable} ${op.code} "${block.condition.value}") {\n`;
            indent++;
          } else {
            indent--;
            code += `${getIndent()}} else {\n`;
            indent++;
          }
        }
      } else if (block.type === 'variable' && block.variable) {
        code += `${getIndent()}vars.${block.variable.scope}.${block.variable.name} = "${block.variable.value}";\n`;
      } else if (block.type === 'delay' && block.delay) {
        code += `${getIndent()}await bot.delay(${block.delay});\n`;
      } else if (block.type === 'api' && block.apiUrl) {
        code += `${getIndent()}const response = await bot.apiCall("${block.apiUrl}");\n`;
      } else if (block.type === 'loop') {
        code += `${getIndent()}loop (${block.delay || 5}) times {\n`;
        indent++;
      }
    });
    
    // Close all open braces
    while (indent > 0) {
      indent--;
      code += `${'  '.repeat(indent)}}\n`;
    }
    
    return code;
  };

  // Parse code back to blocks
  const parseCodeToBlocks = (code: string): BotBlock[] => {
    const newBlocks: BotBlock[] = [];
    const lines = code.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip comments and empty lines
      if (trimmed.startsWith('//') || trimmed === '' || trimmed === '}') continue;
      
      // Parse triggers
      for (const trigger of TRIGGER_TYPES) {
        if (trimmed.includes(`on ${trigger.code}`)) {
          const match = trimmed.match(/\("([^"]*)"\)/);
          const regexMatch = trimmed.match(/\/([^/]+)\//);
          const triggerType = trigger.id as 'message_equals' | 'message_contains' | 'message_starts' | 'message_ends' | 'command' | 'regex' | 'any_message' | 'user_join' | 'button_click';
          newBlocks.push({
            id: generateId(),
            type: 'trigger',
            trigger: {
              type: triggerType,
              value: match?.[1] || regexMatch?.[1] || ''
            }
          });
          break;
        }
      }
      
      // Parse actions
      for (const action of ACTION_TYPES) {
        if (trimmed.startsWith(action.code)) {
          const match = trimmed.match(/\("([^"]*)"\)/);
          const arrayMatch = trimmed.match(/\(\[([^\]]*)\]\)/);
          let value = '';
          
          if (arrayMatch) {
            // Random reply with array
            value = arrayMatch[1].replace(/"/g, '').split(',').map(s => s.trim()).join(' | ');
          } else if (match) {
            value = match[1];
          }
          
          const actionType = action.id as 'reply' | 'send_message' | 'send_photo' | 'send_buttons' | 'delete_message' | 'ban_user' | 'set_variable' | 'api_call' | 'random_reply' | 'forward_message' | 'pin_message';
          newBlocks.push({
            id: generateId(),
            type: 'action',
            action: {
              type: actionType,
              value
            }
          });
          break;
        }
      }
      
      // Parse conditions
      if (trimmed.startsWith('if (vars.')) {
        const match = trimmed.match(/if \(vars\.(\w+)\s*(==|!=|>|<|\.includes)\s*"([^"]*)"\)/);
        if (match) {
          const opMap: Record<string, 'equals' | 'not_equals' | 'contains' | 'greater' | 'less' | 'exists'> = { 
            '==': 'equals', '!=': 'not_equals', '>': 'greater', '<': 'less', '.includes': 'contains' 
          };
          newBlocks.push({
            id: generateId(),
            type: 'condition',
            condition: {
              type: 'if',
              variable: match[1],
              operator: opMap[match[2]],
              value: match[3]
            }
          });
        }
      }
      
      // Parse variables
      if (trimmed.startsWith('vars.')) {
        const match = trimmed.match(/vars\.(user|global)\.(\w+)\s*=\s*"([^"]*)"/);
        if (match) {
          newBlocks.push({
            id: generateId(),
            type: 'variable',
            variable: {
              scope: match[1] as 'user' | 'global',
              name: match[2],
              value: match[3]
            }
          });
        }
      }
      
      // Parse delay
      if (trimmed.includes('bot.delay')) {
        const match = trimmed.match(/bot\.delay\((\d+)\)/);
        if (match) {
          newBlocks.push({
            id: generateId(),
            type: 'delay',
            delay: parseInt(match[1])
          });
        }
      }
      
      // Parse API call
      if (trimmed.includes('bot.apiCall')) {
        const match = trimmed.match(/bot\.apiCall\("([^"]*)"\)/);
        if (match) {
          newBlocks.push({
            id: generateId(),
            type: 'api',
            apiUrl: match[1]
          });
        }
      }
    }
    
    return newBlocks;
  };

  // Update code when blocks change
  useEffect(() => {
    if (editorMode === 'blocks') {
      setCodeEditor(generateCodeFromBlocks(blocks));
    }
  }, [blocks, editorMode]);

  // Handle code change
  const handleCodeChange = (newCode: string) => {
    setCodeEditor(newCode);
    setCodeError(null);
    
    try {
      const parsedBlocks = parseCodeToBlocks(newCode);
      setBlocks(parsedBlocks);
    } catch (e) {
      setCodeError(language === 'ru' ? 'Ошибка синтаксиса' : 'Syntax error');
    }
  };

  const submitDeveloperRequest = () => {
    if (!requestReason.trim() || !user) return;
    
    const request: DeveloperRequest = {
      id: generateId(),
      userId: user.id,
      reason: requestReason.trim(),
      status: 'pending',
      createdAt: Date.now()
    };
    
    const requests = getDeveloperRequests();
    requests.push(request);
    saveDeveloperRequests(requests);
    setDevRequest(request);
    setView('list');
  };

  const addBlock = (type: BotBlock['type']) => {
    const newBlock: BotBlock = {
      id: generateId(),
      type,
      trigger: type === 'trigger' ? { type: 'message_equals', value: '' } : undefined,
      action: type === 'action' ? { type: 'reply', value: '' } : undefined,
      condition: type === 'condition' ? { type: 'if', variable: '', operator: 'equals', value: '' } : undefined,
      variable: type === 'variable' ? { name: '', value: '', scope: 'user' } : undefined,
      delay: type === 'delay' ? 1000 : type === 'loop' ? 5 : undefined,
      apiUrl: type === 'api' ? '' : undefined,
    };
    setBlocks([...blocks, newBlock]);
  };

  const updateBlock = (blockId: string, updates: Partial<BotBlock>) => {
    setBlocks(blocks.map(b => b.id === blockId ? { ...b, ...updates } : b));
  };

  const removeBlock = (blockId: string) => {
    setBlocks(blocks.filter(b => b.id !== blockId));
  };

  const moveBlock = (blockId: string, direction: 'up' | 'down') => {
    const index = blocks.findIndex(b => b.id === blockId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [newBlocks[index], newBlocks[newIndex]] = [newBlocks[newIndex], newBlocks[index]];
    setBlocks(newBlocks);
  };

  const saveBot = () => {
    if (!botName.trim() || !user) return;
    
    const handle = botHandle.trim() ? 
      (botHandle.startsWith('@') ? botHandle : `@${botHandle}`) : 
      generateHandle(botName + '_bot');
    
    const bot: Bot = {
      id: selectedBot?.id || `bot_${generateId()}`,
      name: botName.trim(),
      handle,
      avatar: botAvatar,
      creatorId: user.id,
      blocks,
      createdAt: selectedBot?.createdAt || Date.now()
    };
    
    const allBots = getBots();
    const index = allBots.findIndex(b => b.id === bot.id);
    if (index >= 0) {
      allBots[index] = bot;
    } else {
      allBots.push(bot);
    }
    saveBots(allBots);
    setBots(allBots);
    setView('list');
    resetForm();
  };

  const deleteBot = (botId: string) => {
    const allBots = getBots().filter(b => b.id !== botId);
    saveBots(allBots);
    setBots(allBots);
  };

  const editBot = (bot: Bot) => {
    setSelectedBot(bot);
    setBotName(bot.name);
    setBotHandle(bot.handle);
    setBotAvatar(bot.avatar || '🤖');
    setBlocks(bot.blocks);
    setView('edit');
  };

  const resetForm = () => {
    setSelectedBot(null);
    setBotName('');
    setBotHandle('');
    setBotAvatar('🤖');
    setBlocks([]);
    setCodeEditor('');
    setEditorMode('blocks');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        setBotAvatar(reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const myBots = bots.filter(b => b.creatorId === user?.id);
  const allBots = bots;
  const isDeveloper = user?.isDeveloper;

  // Search bots
  const filteredBots = searchBots 
    ? allBots.filter(b => 
        b.name.toLowerCase().includes(searchBots.toLowerCase()) ||
        b.handle.toLowerCase().includes(searchBots.toLowerCase())
      )
    : [];

  // Developer request view
  if (!isDeveloper && !devRequest) {
    return (
      <div className={`flex-1 h-screen flex flex-col ${bgClass}`}>
        <div className={`px-4 py-3 border-b ${cardBg} ${borderClass} flex items-center gap-3`}>
          <button onClick={onBack} className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white`}>
            🤖
          </div>
          <div>
            <div className={`font-medium text-sm ${textClass}`}>
              {language === 'ru' ? 'Боты' : 'Bots'}
            </div>
            <div className={`text-xs ${textMuted}`}>
              {language === 'ru' ? 'Создание и управление' : 'Create and manage'}
            </div>
          </div>
        </div>

        {/* Search bots */}
        <div className="p-4">
          <input
            type="text"
            value={searchBots}
            onChange={(e) => setSearchBots(e.target.value)}
            placeholder={language === 'ru' ? 'Поиск ботов по имени или @нику...' : 'Search bots by name or @handle...'}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass}`}
          />
          
          {filteredBots.length > 0 && (
            <div className={`mt-2 rounded-xl border ${borderClass} overflow-hidden`}>
              {filteredBots.map(bot => (
                <div key={bot.id} className={`p-3 flex items-center gap-3 ${hoverClass} border-b ${borderClass} last:border-b-0`}>
                  <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white text-lg overflow-hidden`}>
                    {bot.avatar?.startsWith('data:') ? (
                      <img src={bot.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      bot.avatar || '🤖'
                    )}
                  </div>
                  <div className="flex-1">
                    <div className={`font-medium text-sm ${textClass}`}>{bot.name}</div>
                    <div className={`text-xs ${textMuted}`}>{bot.handle}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="text-6xl mb-4">🤖</div>
          <h2 className={`text-xl font-semibold mb-2 ${textClass}`}>
            {language === 'ru' ? 'Станьте разработчиком ботов' : 'Become a bot developer'}
          </h2>
          <p className={`text-sm text-center mb-6 ${textMuted} max-w-sm`}>
            {language === 'ru' 
              ? 'Чтобы создавать ботов, вам нужно подать заявку на статус разработчика. Администраторы рассмотрят её в ближайшее время.'
              : 'To create bots, you need to apply for developer status. Administrators will review it shortly.'}
          </p>
          <button
            onClick={() => setView('request')}
            className={`px-6 py-3 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors`}
          >
            {language === 'ru' ? 'Подать заявку' : 'Submit request'}
          </button>
        </div>

        {view === 'request' && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className={`w-full max-w-md rounded-2xl ${isDark ? 'bg-neutral-900' : 'bg-white'} shadow-2xl animate-slide-up p-6`}>
              <h3 className={`text-lg font-semibold mb-4 ${textClass}`}>
                {language === 'ru' ? 'Заявка на разработчика' : 'Developer application'}
              </h3>
              <p className={`text-sm mb-4 ${textMuted}`}>
                {language === 'ru' 
                  ? 'Расскажите, зачем вам нужен доступ к созданию ботов:'
                  : 'Tell us why you need access to create bots:'}
              </p>
              <textarea
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder={language === 'ru' ? 'Опишите ваши планы...' : 'Describe your plans...'}
                className={`w-full px-4 py-3 rounded-xl ${inputClass} text-sm outline-none border ${borderClass} resize-none h-32 mb-4`}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setView('list')}
                  className={`flex-1 py-2.5 rounded-xl ${hoverClass} ${textMuted} text-sm`}
                >
                  {language === 'ru' ? 'Отмена' : 'Cancel'}
                </button>
                <button
                  onClick={submitDeveloperRequest}
                  disabled={!requestReason.trim()}
                  className={`flex-1 py-2.5 ${accent.bg} ${accent.hover} text-white rounded-xl text-sm disabled:opacity-50`}
                >
                  {language === 'ru' ? 'Отправить' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Pending request view
  if (!isDeveloper && devRequest) {
    return (
      <div className={`flex-1 h-screen flex flex-col ${bgClass}`}>
        <div className={`px-4 py-3 border-b ${cardBg} ${borderClass} flex items-center gap-3`}>
          <button onClick={onBack} className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white`}>
            🤖
          </div>
          <div>
            <div className={`font-medium text-sm ${textClass}`}>
              {language === 'ru' ? 'Боты' : 'Bots'}
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className={`text-6xl mb-4 ${devRequest.status === 'rejected' ? 'grayscale' : ''}`}>
            {devRequest.status === 'pending' ? '⏳' : devRequest.status === 'rejected' ? '❌' : '✅'}
          </div>
          <h2 className={`text-xl font-semibold mb-2 ${textClass}`}>
            {devRequest.status === 'pending' 
              ? (language === 'ru' ? 'Заявка на рассмотрении' : 'Application under review')
              : devRequest.status === 'rejected'
              ? (language === 'ru' ? 'Заявка отклонена' : 'Application rejected')
              : (language === 'ru' ? 'Заявка одобрена!' : 'Application approved!')}
          </h2>
          <p className={`text-sm text-center ${textMuted} max-w-sm`}>
            {devRequest.status === 'pending'
              ? (language === 'ru' 
                  ? 'Администраторы рассматривают вашу заявку. Пожалуйста, подождите.'
                  : 'Administrators are reviewing your application. Please wait.')
              : devRequest.status === 'rejected'
              ? (language === 'ru'
                  ? 'К сожалению, ваша заявка была отклонена.'
                  : 'Unfortunately, your application was rejected.')
              : (language === 'ru'
                  ? 'Теперь вы можете создавать ботов!'
                  : 'Now you can create bots!')}
          </p>
          {devRequest.status === 'approved' && (
            <button
              onClick={() => {
                if (user) {
                  updateUser({ ...user, isDeveloper: true });
                }
              }}
              className={`mt-4 px-6 py-3 ${accent.bg} ${accent.hover} text-white rounded-xl font-medium transition-colors`}
            >
              {language === 'ru' ? 'Начать' : 'Get started'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Bot list view
  if (view === 'list') {
    return (
      <div className={`flex-1 h-screen flex flex-col ${bgClass}`}>
        <div className={`px-4 py-3 border-b ${cardBg} ${borderClass} flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <button onClick={onBack} className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className={`w-10 h-10 rounded-full ${accent.bg} flex items-center justify-center text-white`}>
              🤖
            </div>
            <div>
              <div className={`font-medium text-sm ${textClass}`}>
                {language === 'ru' ? 'Мои боты' : 'My bots'}
              </div>
              <div className={`text-xs ${textMuted}`}>
                {myBots.length} {language === 'ru' ? 'ботов' : 'bots'}
              </div>
            </div>
          </div>
          <button
            onClick={() => { resetForm(); setView('create'); }}
            className={`px-4 py-2 ${accent.bg} ${accent.hover} text-white rounded-xl text-sm font-medium`}
          >
            {language === 'ru' ? '+ Создать' : '+ Create'}
          </button>
        </div>

        {/* Search */}
        <div className="p-4">
          <input
            type="text"
            value={searchBots}
            onChange={(e) => setSearchBots(e.target.value)}
            placeholder={language === 'ru' ? 'Поиск ботов...' : 'Search bots...'}
            className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass}`}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4 pt-0">
          {myBots.length === 0 ? (
            <div className={`text-center py-16 ${textMuted}`}>
              <div className="text-4xl mb-3">🤖</div>
              <p className="text-sm">{language === 'ru' ? 'У вас пока нет ботов' : 'You have no bots yet'}</p>
            </div>
          ) : (
            <div className="space-y-2 max-w-2xl mx-auto">
              {myBots.filter(b => 
                !searchBots || 
                b.name.toLowerCase().includes(searchBots.toLowerCase()) ||
                b.handle.toLowerCase().includes(searchBots.toLowerCase())
              ).map(bot => (
                <div key={bot.id} className={`p-4 rounded-xl ${cardBg} border ${borderClass} flex items-center gap-4`}>
                  <div className={`w-12 h-12 rounded-full ${accent.bg} flex items-center justify-center text-white text-2xl overflow-hidden`}>
                    {bot.avatar?.startsWith('data:') ? (
                      <img src={bot.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      bot.avatar || '🤖'
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium text-sm ${textClass}`}>{bot.name}</div>
                    <div className={`text-xs ${textMuted}`}>{bot.handle}</div>
                    <div className={`text-xs ${textMuted}`}>
                      {bot.blocks.length} {language === 'ru' ? 'блоков' : 'blocks'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => editBot(bot)}
                      className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => deleteBot(bot.id)}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-500/10"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Create/Edit bot view
  return (
    <div className={`flex-1 h-screen flex flex-col ${bgClass}`}>
      <div className={`px-4 py-3 border-b ${cardBg} ${borderClass} flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <button onClick={() => { setView('list'); resetForm(); }} className={`p-2 rounded-lg ${hoverClass} ${textMuted}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className={`font-medium text-sm ${textClass}`}>
            {view === 'create' 
              ? (language === 'ru' ? 'Новый бот' : 'New bot')
              : (language === 'ru' ? 'Редактирование' : 'Edit bot')}
          </div>
        </div>
        <button
          onClick={saveBot}
          disabled={!botName.trim()}
          className={`px-4 py-2 ${accent.bg} ${accent.hover} text-white rounded-xl text-sm font-medium disabled:opacity-50`}
        >
          {language === 'ru' ? 'Сохранить' : 'Save'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Bot info */}
          <div className={`p-4 rounded-xl ${cardBg} border ${borderClass}`}>
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`w-16 h-16 rounded-full ${accent.bg} flex items-center justify-center text-white text-3xl overflow-hidden hover:opacity-80 transition-opacity`}
              >
                {botAvatar.startsWith('data:') ? (
                  <img src={botAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  botAvatar
                )}
              </button>
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder={language === 'ru' ? 'Название бота' : 'Bot name'}
                  className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass}`}
                />
                <input
                  type="text"
                  value={botHandle}
                  onChange={(e) => setBotHandle(e.target.value)}
                  placeholder="@bot_handle"
                  className={`w-full px-4 py-2.5 rounded-xl ${inputClass} text-sm outline-none border ${borderClass}`}
                />
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          {/* Editor mode toggle */}
          <div className={`flex p-1 rounded-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
            <button
              onClick={() => setEditorMode('blocks')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                editorMode === 'blocks' ? `${accent.bg} text-white` : textMuted
              }`}
            >
              {language === 'ru' ? '🧱 Блоки' : '🧱 Blocks'}
            </button>
            <button
              onClick={() => setEditorMode('code')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                editorMode === 'code' ? `${accent.bg} text-white` : textMuted
              }`}
            >
              {language === 'ru' ? '💻 Код' : '💻 Code'}
            </button>
          </div>

          {/* Blocks editor */}
          {editorMode === 'blocks' && (
            <div>
              <div className="flex flex-wrap gap-2 mb-4">
                <button onClick={() => addBlock('trigger')} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${accent.bg}/10 ${accent.text}`}>
                  + {language === 'ru' ? 'Триггер' : 'Trigger'}
                </button>
                <button onClick={() => addBlock('action')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600/10 text-emerald-500">
                  + {language === 'ru' ? 'Действие' : 'Action'}
                </button>
                <button onClick={() => addBlock('condition')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600/10 text-blue-500">
                  + {language === 'ru' ? 'Условие' : 'Condition'}
                </button>
                <button onClick={() => addBlock('variable')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-orange-600/10 text-orange-500">
                  + {language === 'ru' ? 'Переменная' : 'Variable'}
                </button>
                <button onClick={() => addBlock('delay')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-yellow-600/10 text-yellow-500">
                  + {language === 'ru' ? 'Задержка' : 'Delay'}
                </button>
                <button onClick={() => addBlock('loop')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-600/10 text-cyan-500">
                  + {language === 'ru' ? 'Цикл' : 'Loop'}
                </button>
                <button onClick={() => addBlock('api')} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-pink-600/10 text-pink-500">
                  + API
                </button>
              </div>

              {blocks.length === 0 ? (
                <div className={`p-8 rounded-xl border-2 border-dashed ${borderClass} text-center ${textMuted}`}>
                  <p className="text-sm">
                    {language === 'ru' 
                      ? 'Добавьте блоки для создания логики бота'
                      : 'Add blocks to create bot logic'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {blocks.map((block, index) => (
                    <div 
                      key={block.id} 
                      className={`p-4 rounded-xl border ${borderClass} ${
                        block.type === 'trigger' ? `${accent.bg}/5 border-l-4 ${accent.border}` : 
                        block.type === 'action' ? 'bg-emerald-600/5 border-l-4 border-emerald-500' :
                        block.type === 'condition' ? 'bg-blue-600/5 border-l-4 border-blue-500' :
                        block.type === 'variable' ? 'bg-orange-600/5 border-l-4 border-orange-500' :
                        block.type === 'delay' ? 'bg-yellow-600/5 border-l-4 border-yellow-500' :
                        block.type === 'loop' ? 'bg-cyan-600/5 border-l-4 border-cyan-500' :
                        'bg-pink-600/5 border-l-4 border-pink-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className={`text-xs font-medium ${
                          block.type === 'trigger' ? accent.text : 
                          block.type === 'action' ? 'text-emerald-500' :
                          block.type === 'condition' ? 'text-blue-500' :
                          block.type === 'variable' ? 'text-orange-500' :
                          block.type === 'delay' ? 'text-yellow-500' :
                          block.type === 'loop' ? 'text-cyan-500' :
                          'text-pink-500'
                        }`}>
                          {index + 1}. {block.type.toUpperCase()}
                        </span>
                        <div className="flex gap-1">
                          <button onClick={() => moveBlock(block.id, 'up')} className={`p-1 rounded ${hoverClass} ${textMuted}`}>
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                          </button>
                          <button onClick={() => moveBlock(block.id, 'down')} className={`p-1 rounded ${hoverClass} ${textMuted}`}>
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          <button onClick={() => removeBlock(block.id)} className="p-1 rounded text-red-500 hover:bg-red-500/10">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {block.type === 'trigger' && block.trigger && (
                        <div className="space-y-2">
                          <select
                            value={block.trigger.type}
                            onChange={(e) => updateBlock(block.id, { 
                              trigger: { ...block.trigger!, type: e.target.value as typeof block.trigger.type }
                            })}
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          >
                            {TRIGGER_TYPES.map(t => (
                              <option key={t.id} value={t.id}>{t.label[language]}</option>
                            ))}
                          </select>
                          {block.trigger.type !== 'any_message' && block.trigger.type !== 'user_join' && (
                            <input
                              type="text"
                              value={block.trigger.value}
                              onChange={(e) => updateBlock(block.id, { 
                                trigger: { ...block.trigger!, value: e.target.value }
                              })}
                              placeholder={block.trigger.type === 'command' ? '/start' : (language === 'ru' ? 'Текст...' : 'Text...')}
                              className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                            />
                          )}
                        </div>
                      )}

                      {block.type === 'action' && block.action && (
                        <div className="space-y-2">
                          <select
                            value={block.action.type}
                            onChange={(e) => updateBlock(block.id, { 
                              action: { ...block.action!, type: e.target.value as typeof block.action.type }
                            })}
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          >
                            {ACTION_TYPES.map(a => (
                              <option key={a.id} value={a.id}>{a.label[language]}</option>
                            ))}
                          </select>
                          <textarea
                            value={block.action.value}
                            onChange={(e) => updateBlock(block.id, { 
                              action: { ...block.action!, value: e.target.value }
                            })}
                            placeholder={
                              block.action.type === 'random_reply' 
                                ? (language === 'ru' ? 'Варианты через |' : 'Options separated by |')
                                : (language === 'ru' ? 'Текст ответа...' : 'Response text...')
                            }
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass} resize-none h-20`}
                          />
                        </div>
                      )}

                      {block.type === 'condition' && block.condition && (
                        <div className="space-y-2">
                          <select
                            value={block.condition.type}
                            onChange={(e) => updateBlock(block.id, { 
                              condition: { ...block.condition!, type: e.target.value as 'if' | 'else' | 'else_if' }
                            })}
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          >
                            <option value="if">IF</option>
                            <option value="else_if">ELSE IF</option>
                            <option value="else">ELSE</option>
                          </select>
                          {block.condition.type !== 'else' && (
                            <>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={block.condition.variable}
                                  onChange={(e) => updateBlock(block.id, { 
                                    condition: { ...block.condition!, variable: e.target.value }
                                  })}
                                  placeholder={language === 'ru' ? 'Переменная' : 'Variable'}
                                  className={`flex-1 px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                                />
                                <select
                                  value={block.condition.operator}
                                  onChange={(e) => updateBlock(block.id, { 
                                    condition: { ...block.condition!, operator: e.target.value as typeof block.condition.operator }
                                  })}
                                  className={`px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                                >
                                  {CONDITION_OPERATORS.map(o => (
                                    <option key={o.id} value={o.id}>{o.label[language]}</option>
                                  ))}
                                </select>
                              </div>
                              <input
                                type="text"
                                value={block.condition.value}
                                onChange={(e) => updateBlock(block.id, { 
                                  condition: { ...block.condition!, value: e.target.value }
                                })}
                                placeholder={language === 'ru' ? 'Значение' : 'Value'}
                                className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                              />
                            </>
                          )}
                        </div>
                      )}

                      {block.type === 'variable' && block.variable && (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <select
                              value={block.variable.scope}
                              onChange={(e) => updateBlock(block.id, { 
                                variable: { ...block.variable!, scope: e.target.value as 'user' | 'global' }
                              })}
                              className={`px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                            >
                              <option value="user">{language === 'ru' ? 'Пользователь' : 'User'}</option>
                              <option value="global">{language === 'ru' ? 'Глобальная' : 'Global'}</option>
                            </select>
                            <input
                              type="text"
                              value={block.variable.name}
                              onChange={(e) => updateBlock(block.id, { 
                                variable: { ...block.variable!, name: e.target.value }
                              })}
                              placeholder={language === 'ru' ? 'Имя переменной' : 'Variable name'}
                              className={`flex-1 px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                            />
                          </div>
                          <input
                            type="text"
                            value={block.variable.value}
                            onChange={(e) => updateBlock(block.id, { 
                              variable: { ...block.variable!, value: e.target.value }
                            })}
                            placeholder={language === 'ru' ? 'Значение' : 'Value'}
                            className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          />
                        </div>
                      )}

                      {block.type === 'delay' && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={block.delay || 1000}
                            onChange={(e) => updateBlock(block.id, { delay: parseInt(e.target.value) })}
                            className={`flex-1 px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          />
                          <span className={textMuted}>ms</span>
                        </div>
                      )}

                      {block.type === 'loop' && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={block.delay || 5}
                            onChange={(e) => updateBlock(block.id, { delay: parseInt(e.target.value) })}
                            className={`flex-1 px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                          />
                          <span className={textMuted}>{language === 'ru' ? 'раз' : 'times'}</span>
                        </div>
                      )}

                      {block.type === 'api' && (
                        <input
                          type="text"
                          value={block.apiUrl || ''}
                          onChange={(e) => updateBlock(block.id, { apiUrl: e.target.value })}
                          placeholder="https://api.example.com/endpoint"
                          className={`w-full px-3 py-2 rounded-lg ${inputClass} text-sm outline-none border ${borderClass}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Code editor */}
          {editorMode === 'code' && (
            <div>
              <div className={`p-2 rounded-t-xl ${isDark ? 'bg-neutral-800' : 'bg-neutral-200'} flex items-center justify-between`}>
                <span className={`text-xs font-mono ${textMuted}`}>bot.fsc</span>
                {codeError && (
                  <span className="text-xs text-red-500">{codeError}</span>
                )}
              </div>
              <textarea
                value={codeEditor}
                onChange={(e) => handleCodeChange(e.target.value)}
                className={`w-full h-96 p-4 rounded-b-xl font-mono text-sm ${isDark ? 'bg-neutral-900 text-green-400' : 'bg-neutral-50 text-neutral-900'} outline-none border ${borderClass} resize-none`}
                spellCheck={false}
              />
              <div className={`mt-2 p-3 rounded-lg ${cardBg} border ${borderClass}`}>
                <p className={`text-xs font-medium mb-2 ${textClass}`}>
                  {language === 'ru' ? 'Синтаксис Flutter Script:' : 'Flutter Script Syntax:'}
                </p>
                <pre className={`text-xs ${textMuted} whitespace-pre-wrap`}>
{`// Триггеры / Triggers
on user.message == "привет" { }
on user.message.includes("текст") { }
on user.command == "/start" { }
on user.message { } // Любое сообщение

// Действия / Actions
bot.reply("Привет!");
bot.sendMessage("Сообщение");
bot.randomReply(["Вариант 1", "Вариант 2"]);

// Переменные / Variables
vars.user.counter = "1";
vars.global.total = "100";

// Условия / Conditions
if (vars.counter == "5") { }

// Задержка / Delay
await bot.delay(1000);`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
