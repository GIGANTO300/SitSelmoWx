import { createContext, useContext, useState, ReactNode } from 'react';

export interface HelpItem {
  id: string;
  title: string;
  content: string;
  category: string;
  keywords: string[];
  position?: 'top' | 'bottom' | 'left' | 'right';
  trigger?: 'hover' | 'click' | 'focus';
}

interface HelpContextType {
  helpItems: HelpItem[];
  isHelpPanelOpen: boolean;
  currentHelpId: string | null;
  searchQuery: string;
  selectedCategory: string;
  addHelpItem: (item: HelpItem) => void;
  removeHelpItem: (id: string) => void;
  showHelp: (id: string) => void;
  hideHelp: () => void;
  toggleHelpPanel: () => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string) => void;
}

const HelpContext = createContext<HelpContextType | undefined>(undefined);

// Predefinované help items
const defaultHelpItems: HelpItem[] = [
  {
    id: 'dashboard-overview',
    title: 'Dashboard Overview',
    content: 'Hlavný dashboard zobrazuje prehľad vašich predajov, objednávok a zákazníkov. Sledujte kľúčové metriky a trendy v reálnom čase.',
    category: 'dashboard',
    keywords: ['dashboard', 'prehľad', 'metriky', 'trendy']
  },
  {
    id: 'products-management',
    title: 'Správa Produktov',
    content: 'Pridávajte, upravujte a spravujte svoje produkty. Nastavte ceny, zásoby, kategórie a popisy pre lepšie predajné výsledky.',
    category: 'products',
    keywords: ['produkty', 'tovary', 'ceny', 'zásoby', 'kategórie']
  },
  {
    id: 'orders-processing',
    title: 'Spracovanie Objednávok',
    content: 'Sledujte a spracúvajte objednávky od zákazníkov. Aktualizujte stavy, komunikujte so zákazníkmi a riešte problémy.',
    category: 'orders',
    keywords: ['objednávky', 'spracovanie', 'stavy', 'zákazníci']
  },
  {
    id: 'live-streams',
    title: 'Live Streaming',
    content: 'Spustite živé prenosy na sociálnych sieťach a predávajte produkty v reálnom čase. Interagujte so zákazníkmi priamo počas streamovania.',
    category: 'live-streams',
    keywords: ['live stream', 'prenosy', 'sociálne siete', 'real-time']
  },
  {
    id: 'ai-chat-support',
    title: 'AI Chat Support',
    content: 'Nastavte inteligentné automatické odpovede pre často kladené otázky. AI pomôže odpovedať zákazníkom 24/7.',
    category: 'ai',
    keywords: ['ai', 'chat', 'automatické odpovede', 'zákazníci']
  },
  {
    id: 'inventory-management',
    title: 'Správa Zásob',
    content: 'Sledujte zásoby produktov a dostávajte upozornenia pri nízkych stavoch. Nastavte minimálne limity pre automatické alerty.',
    category: 'ai',
    keywords: ['zásoby', 'inventory', 'upozornenia', 'limity']
  },
  {
    id: 'loyalty-program',
    title: 'Program Vernosti',
    content: 'Spravujte bodový systém pre zákazníkov. Nastavte odmeny, tier-y a motivujte zákazníkov k opakovaným nákupom.',
    category: 'ai',
    keywords: ['vernosť', 'body', 'odmeny', 'zákazníci', 'tier']
  },
  {
    id: 'notifications-system',
    title: 'Systém Notifikácií',
    content: 'Posielajte personalizované notifikácie zákazníkom cez email, SMS alebo push notifikácie. Vytvárajte templates pre rôzne situácie.',
    category: 'ai',
    keywords: ['notifikácie', 'email', 'sms', 'push', 'templates']
  },
  {
    id: 'analytics-insights',
    title: 'Analytické Insights',
    content: 'Analyzujte výkonnosť vašich produktov, správanie zákazníkov a trendy predaja. AI vám poskytne odporúčania na zlepšenie.',
    category: 'ai',
    keywords: ['analytika', 'výkonnosť', 'trendy', 'ai insights']
  }
];

export function HelpProvider({ children }: { children: ReactNode }) {
  const [helpItems, setHelpItems] = useState<HelpItem[]>(defaultHelpItems);
  const [isHelpPanelOpen, setIsHelpPanelOpen] = useState(false);
  const [currentHelpId, setCurrentHelpId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const addHelpItem = (item: HelpItem) => {
    setHelpItems(prev => [...prev, item]);
  };

  const removeHelpItem = (id: string) => {
    setHelpItems(prev => prev.filter(item => item.id !== id));
  };

  const showHelp = (id: string) => {
    setCurrentHelpId(id);
  };

  const hideHelp = () => {
    setCurrentHelpId(null);
  };

  const toggleHelpPanel = () => {
    setIsHelpPanelOpen(prev => !prev);
  };

  return (
    <HelpContext.Provider value={{
      helpItems,
      isHelpPanelOpen,
      currentHelpId,
      searchQuery,
      selectedCategory,
      addHelpItem,
      removeHelpItem,
      showHelp,
      hideHelp,
      toggleHelpPanel,
      setSearchQuery,
      setSelectedCategory
    }}>
      {children}
    </HelpContext.Provider>
  );
}

export function useHelp() {
  const context = useContext(HelpContext);
  if (context === undefined) {
    throw new Error('useHelp must be used within a HelpProvider');
  }
  return context;
}