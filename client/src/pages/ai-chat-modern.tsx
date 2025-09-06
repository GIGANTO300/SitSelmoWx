import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageCircle, 
  Send, 
  Plus, 
  MoreHorizontal, 
  Bot, 
  User, 
  Search,
  History,
  Settings,
  Trash2,
  Edit3,
  Brain,
  Zap
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

interface ChatConversation {
  id: string;
  userId: string;
  title: string;
  systemPrompt?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AiChatModern() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch conversations
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery({
    queryKey: ['/api/chat/conversations'],
  });

  // Fetch messages for selected conversation
  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['/api/chat/conversations', selectedConversationId, 'messages'],
    enabled: !!selectedConversationId,
  });

  // Create new conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: (data: { title?: string; systemPrompt?: string }) => 
      apiRequest('POST', '/api/chat/conversations', data),
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
      setSelectedConversationId(newConversation.id);
      setIsCreatingConversation(false);
      toast({
        title: "Nový chat vytvorený",
        description: "Môžete začať konverzáciu",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa vytvoriť nový chat",
        variant: "destructive",
      });
      setIsCreatingConversation(false);
    }
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (data: { content: string; role?: string }) => 
      apiRequest('POST', `/api/chat/conversations/${selectedConversationId}/messages`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/chat/conversations', selectedConversationId, 'messages'] 
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
      setNewMessage('');
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa odoslať správu",
        variant: "destructive",
      });
    }
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // Create first conversation on load if none exists
  useEffect(() => {
    if (!conversationsLoading && conversations.length === 0 && !isCreatingConversation) {
      handleCreateConversation();
    } else if (conversations.length > 0 && !selectedConversationId) {
      setSelectedConversationId(conversations[0].id);
    }
  }, [conversations, conversationsLoading]);

  const handleCreateConversation = () => {
    setIsCreatingConversation(true);
    createConversationMutation.mutate({
      title: `Nový chat ${new Date().toLocaleDateString('sk-SK')}`,
      systemPrompt: "Si pokročilý AI asistent pre NEXUS live commerce platformu. Máš prístup k systémovým funkciám, súborom a databáze. Pomáhaš s produktmi, objednávkami, zákazníkmi a automatizáciou."
    });
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversationId) return;
    
    sendMessageMutation.mutate({ 
      content: newMessage.trim(),
      role: 'user'
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const filteredConversations = conversations.filter((conv: ChatConversation) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedConversation = conversations.find((conv: ChatConversation) => conv.id === selectedConversationId);

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              NEXUS AI Chat
            </h2>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              <Zap className="h-3 w-3 mr-1" />
              Online
            </Badge>
          </div>
          
          {/* New Chat Button */}
          <Button 
            onClick={handleCreateConversation}
            disabled={isCreatingConversation}
            className="w-full mb-3"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            {isCreatingConversation ? 'Vytvára sa...' : 'Nový chat'}
          </Button>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Hľadať chaty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1">
          <div className="p-2">
            {conversationsLoading ? (
              <div className="p-4 text-center text-gray-500">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2"></div>
                Načítavam chaty...
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Žiadne chaty</p>
                <p className="text-xs text-gray-400">Vytvorte nový chat pre začiatok</p>
              </div>
            ) : (
              filteredConversations.map((conversation: ChatConversation) => (
                <div
                  key={conversation.id}
                  onClick={() => setSelectedConversationId(conversation.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors mb-1 group ${
                    selectedConversationId === conversation.id
                      ? 'bg-blue-100 dark:bg-blue-900 border border-blue-200 dark:border-blue-700'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <History className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <p className="text-sm font-medium truncate">
                          {conversation.title}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">
                        {new Date(conversation.updatedAt).toLocaleDateString('sk-SK', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-xs text-gray-500 text-center">
            🤖 NEXUS AI Assistant v2.0
            <br />
            Pokročilé AI s prístupom k systému
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-semibold">{selectedConversation.title}</h1>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Pokročilý AI asistent s prístupom k NEXUS systému
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm">
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full" ref={scrollAreaRef}>
                <div className="p-6 space-y-6">
                  {messagesLoading ? (
                    <div className="flex justify-center items-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-12">
                      <Bot className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                        Začnite konverzáciu
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Som pokročilý AI asistent s prístupom k NEXUS systému.
                        <br />
                        Môžem pristupovať k súborom, databáze a spúšťať príkazy.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-md mx-auto">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setNewMessage('Ukáž mi aktuálne produkty v systéme')}
                        >
                          📦 Produkty v systéme
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setNewMessage('Aké súbory môžeš pristupovať?')}
                        >
                          📁 Prístup k súborom
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setNewMessage('Spusti analýzu objednávok')}
                        >
                          📊 Analýza dát
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setNewMessage('Ako môžeš pomôcť s automatizáciou?')}
                        >
                          🤖 Automatizácia
                        </Button>
                      </div>
                    </div>
                  ) : (
                    messages.map((message: ChatMessage) => (
                      <div
                        key={message.id}
                        className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {message.role === 'assistant' && (
                          <div className="flex-shrink-0">
                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                              <Bot className="h-4 w-4 text-white" />
                            </div>
                          </div>
                        )}
                        
                        <div className={`max-w-[80%] ${message.role === 'user' ? 'order-2' : ''}`}>
                          <div
                            className={`p-4 rounded-2xl ${
                              message.role === 'user'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100'
                            }`}
                          >
                            <div className="whitespace-pre-wrap break-words">{message.content}</div>
                            <div className={`text-xs mt-2 opacity-70 ${
                              message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {new Date(message.createdAt).toLocaleTimeString('sk-SK')}
                            </div>
                          </div>
                        </div>
                        
                        {message.role === 'user' && (
                          <div className="flex-shrink-0 order-3">
                            <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                              <User className="h-4 w-4 text-white" />
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  
                  {sendMessageMutation.isPending && (
                    <div className="flex gap-4">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <Bot className="h-4 w-4 text-white" />
                      </div>
                      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-2xl">
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                          <span className="text-gray-600 dark:text-gray-400">AI generuje odpoveď...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Message Input */}
            <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Napíšte správu... (Enter = odoslať, Shift+Enter = nový riadok)"
                      className="min-h-[60px] max-h-32 resize-none"
                      disabled={sendMessageMutation.isPending}
                    />
                  </div>
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sendMessageMutation.isPending}
                    size="lg"
                    className="h-[60px] px-6"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>🤖 NEXUS AI môže pristupovať k súborom, databáze a spúšťať príkazy</span>
                  <span>{newMessage.length}/2000</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
              <MessageCircle className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Žiadny chat vybraný
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Vyberte chat z bočného panelu alebo vytvorte nový
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}