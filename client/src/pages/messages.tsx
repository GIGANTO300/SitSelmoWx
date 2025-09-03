import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { Message, Customer } from "@shared/schema";
import { MessageCircle, Send, Facebook, Instagram, Paperclip, Image, CheckCheck, Check, Clock, Phone, VideoIcon, MoreVertical, Search, Smile, Tag, ShoppingCart, AlertCircle, HelpCircle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmojiReactionPicker } from "@/components/EmojiReactionPicker";

// Rýchle odpovede (Quick Reply Templates)
const QUICK_REPLIES = [
  { 
    category: "Pozdravy", 
    templates: [
      "Dobrý deň! Ďakujeme, že nás kontaktujete. Ako vám môžeme pomôcť?",
      "Ahoj! 👋 Vitajte v našom obchode. S čím vám môžem pomôcť?",
      "Ďakujeme za váš záujem! Som tu pre vás."
    ]
  },
  { 
    category: "Objednávky", 
    templates: [
      "Vaša objednávka bola úspešne prijatá a bude expedovaná do 24 hodín.",
      "Bohužiaľ, tento produkt je momentálne vypredaný. Môžem vám ponúknuť alternatívy?",
      "Prosím, pošlite mi kód produktu, o ktorý máte záujem.",
      "Súhrn vašej objednávky:\n\nCelková suma: €\nDoprava: €5\n\nProsím potvrďte objednávku."
    ]
  },
  { 
    category: "Doprava", 
    templates: [
      "Doprava trvá zvyčajne 2-3 pracovné dni.",
      "Vaša zásielka bola odoslaná. Sledovacie číslo: ",
      "Doprava je ZDARMA pri objednávkach nad 50€.",
      "Doručujeme po celom Slovensku. Cena dopravy je 5€."
    ]
  },
  { 
    category: "Platba", 
    templates: [
      "Prijímame platbu kartou, prevodom alebo dobierkou.",
      "Platobné údaje:\nIBAN: SK...\nVS: číslo objednávky\nSuma: €",
      "Platba bola úspešne prijatá. Ďakujeme!"
    ]
  },
  { 
    category: "Záver", 
    templates: [
      "Ďakujeme za váš nákup! Prajeme pekný deň! 😊",
      "Ak budete mať ďalšie otázky, neváhajte nás kontaktovať.",
      "Tešíme sa na váš ďalší nákup! 🛍️"
    ]
  }
];

export default function MessagesPage() {
  const { toast } = useToast();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [selectedPage, setSelectedPage] = useState<string>("");
  const [messageType, setMessageType] = useState<'text' | 'image' | 'template'>('text');
  const [showAttachments, setShowAttachments] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [conversationTags, setConversationTags] = useState<Record<string, string>>({});
  const [pendingAttachments, setPendingAttachments] = useState<Array<{
    id: string;
    file: File;
    uploadURL?: string;
    type: 'image' | 'file' | 'video';
    preview?: string;
  }>>([]);

  // Auto-scroll to bottom when new messages arrive
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastSentMessageRef = useRef<string>('');
  const lastSentTimeRef = useRef<number>(0);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Fetch conversations with customer info
  const { data: conversations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/conversations"],
    refetchInterval: 3000, // Auto-refresh every 3 seconds for real-time feel
    staleTime: 1000, // Cache for 1 second only
    gcTime: 10000, // Cache for 10 seconds (gcTime replaces cacheTime in v5)
  });


  // Fetch messages for selected conversation
  const { data: conversationMessages = [] } = useQuery<Message[]>({
    queryKey: ["/api/conversations", selectedCustomerId, "messages"],
    enabled: !!selectedCustomerId,
    refetchInterval: 1500, // Refresh every 1.5 seconds for near real-time sync
    staleTime: 500, // Keep fresh for only 0.5 second
    gcTime: 10000, // Cache for 10 seconds
  });


  // Fetch Facebook pages
  const { data: pages = [] } = useQuery<any[]>({
    queryKey: ["/api/facebook/pages"],
  });

  // Fetch Instagram accounts (if any)
  const { data: instagramAccounts = [] } = useQuery<any[]>({
    queryKey: ["/api/instagram/accounts"],
  });

  // Auto-select page if only one exists
  useEffect(() => {
    if (pages.length === 1 && !selectedPage) {
      const firstPage = pages[0];
      setSelectedPage(`facebook-${firstPage.id}`);
    }
  }, [pages, selectedPage]);

  // Get current page info for display
  const currentPageInfo = selectedPage 
    ? pages.find(p => `facebook-${p.id}` === selectedPage)
    : null;

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (data: {
      customerId: string;
      content: string;
      platform: string;
      pageId: string;
      messageType: string;
    }) => {
      // Use correct API endpoint for sending messages
      const response = await apiRequest("POST", `/api/conversations/${data.customerId}/messages`, {
        content: data.content
      });
      return response.json();
    },
    onSuccess: () => {
      console.log('✅ Message sent successfully, invalidating cache for customer:', selectedCustomerId);
      setNewMessage("");
      
      // Invalidate both conversation list and specific messages
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedCustomerId, "messages"] });
      
      // Force refetch immediately
      queryClient.refetchQueries({ queryKey: ["/api/conversations", selectedCustomerId, "messages"] });
      
      toast({
        title: "Správa odoslaná",
        description: "Správa bola úspešne odoslaná zákazníkovi",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba pri odosielaní",
        description: error.message || "Nepodarilo sa odoslať správu",
        variant: "destructive",
      });
    },
  });

  // Mark conversation as read
  const markConversationAsReadMutation = useMutation({
    mutationFn: async (customerId: string) => {
      const response = await apiRequest("PUT", `/api/conversations/${customerId}/read`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  const selectedConversation = selectedCustomerId 
    ? conversations.find((c: any) => c.customerId === selectedCustomerId)
    : null;

  const customerMessages: any[] = conversationMessages || [];

  // Funkcia pre pripravu súborov (iba upload, nepošle) - MULTIPLE FILES
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0 || isUploading) return;
    
    setIsUploading(true);
    
    try {
      const newAttachments: Array<{id: string, file: File, uploadURL: string, type: 'file'}> = [];
      
      // Spracuj všetky vybrané súbory
      for (const file of files) {
        console.log('🚀 Starting upload for file:', file.name, file.type, file.size);
        
        const formData = new FormData();
        formData.append('file', file);
        
        console.log('📤 Making fetch request to /api/upload/messenger with credentials');
        
        const uploadResponse = await fetch('/api/upload/messenger', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });
        
        console.log('📨 Upload response status:', uploadResponse.status, uploadResponse.statusText);
        console.log('📨 Upload response headers:', Object.fromEntries(uploadResponse.headers.entries()));
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error('❌ Upload response not OK:', errorText);
          throw new Error(`Upload failed for ${file.name}: ${uploadResponse.status} ${errorText}`);
        }
        
        const responseData = await uploadResponse.json();
        console.log('✅ Upload response data:', responseData);
        
        const { uploadURL } = responseData;
        
        // Pridaj do pending attachments
        const newAttachment = {
          id: Math.random().toString(36).substr(2, 9),
          file,
          uploadURL,
          type: 'file' as 'file'
        };
        
        newAttachments.push(newAttachment);
      }
      
      setPendingAttachments(prev => [...prev, ...newAttachments]);
      
      toast({
        title: "✅ Súbory pripravené",
        description: `${files.length} súborov je pripravených na odoslanie`,
      });
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "❌ Chyba pri nahrávaní",
        description: "Niektoré súbory sa nepodarilo nahrať",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset input
      event.target.value = '';
    }
  };

  // Funkcia pre pripravu obrázkov/videí (iba upload, nepošle) - MULTIPLE FILES
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0 || isUploading) return;
    
    setIsUploading(true);
    
    try {
      const newAttachments: Array<{id: string, file: File, uploadURL: string, type: 'image' | 'video', preview: string}> = [];
      
      // Spracuj všetky vybrané súbory
      for (const file of files) {
        console.log('🖼️ Starting image/video upload for file:', file.name, file.type, file.size);
        
        const formData = new FormData();
        formData.append('file', file);
        
        console.log('📤 Making fetch request to /api/upload/messenger with credentials');
        
        const uploadResponse = await fetch('/api/upload/messenger', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });
        
        console.log('📨 Upload response status:', uploadResponse.status, uploadResponse.statusText);
        console.log('📨 Upload response headers:', Object.fromEntries(uploadResponse.headers.entries()));
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error('❌ Upload response not OK:', errorText);
          throw new Error(`Upload failed for ${file.name}: ${uploadResponse.status} ${errorText}`);
        }
        
        const responseData = await uploadResponse.json();
        console.log('✅ Upload response data:', responseData);
        
        const { uploadURL } = responseData;
        
        // Urč typ súboru
        const fileType = file.type.startsWith('video/') ? 'video' : 'image';
        
        // Vytvor preview pre obrázky a videá
        const preview = URL.createObjectURL(file);
        
        // Pridaj do pending attachments
        const newAttachment = {
          id: Math.random().toString(36).substr(2, 9),
          file,
          uploadURL,
          type: fileType as 'image' | 'video',
          preview
        };
        
        newAttachments.push(newAttachment);
      }
      
      setPendingAttachments(prev => [...prev, ...newAttachments]);
      
      toast({
        title: "✅ Médiá pripravené",
        description: `${files.length} súborov je pripravených na odoslanie`,
      });
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "❌ Chyba pri nahrávaní",
        description: "Niektoré súbory sa nepodarilo nahrať",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset input
      event.target.value = '';
    }
  };

  const handleSendMessage = async () => {
    if (!selectedCustomerId || (!newMessage.trim() && pendingAttachments.length === 0)) return;
    
    // Prevent double-sending while mutation is pending
    if (sendMessageMutation.isPending) {
      console.log('⚠️ Message already being sent, preventing duplicate');
      return;
    }
    
    // Prevent duplicate messages within 3 seconds
    const now = Date.now();
    if (newMessage.trim() === lastSentMessageRef.current && 
        now - lastSentTimeRef.current < 3000) {
      console.log('⚠️ Duplicate message detected within 3s, ignoring');
      return;
    }
    
    if (!selectedPage) {
      toast({
        title: "Chyba",
        description: "Vyberte Facebook stránku alebo Instagram účet",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Ak máme attachments, pošli ich najprv
      for (const attachment of pendingAttachments) {
        await apiRequest('POST', `/api/customers/${selectedCustomerId}/attachment`, {
          attachmentUrl: attachment.uploadURL,
          attachmentType: attachment.type,
          platform: 'messenger'
        });
      }
      
      // Ak máme textovú správu, pošli ju
      if (newMessage.trim()) {
        const messageContent = newMessage.trim();
        lastSentMessageRef.current = messageContent;
        lastSentTimeRef.current = Date.now();
        
        sendMessageMutation.mutate({
          customerId: selectedCustomerId,
          content: messageContent,
          platform: selectedPage.includes('instagram') ? 'instagram' : 'facebook',
          pageId: selectedPage,
          messageType,
        });
      }
      
      // Vyčisti pending attachments
      setPendingAttachments([]);
      // Note: setNewMessage('') is handled in onSuccess to avoid clearing if send fails
      
    } catch (error) {
      console.error('Error sending message with attachments:', error);
      toast({
        title: "❌ Chyba pri odosielaní",
        description: "Správa sa nepodarila odoslať",
        variant: "destructive",
      });
    }
  };
  
  // Funkcia pre odstránenie attachment-u
  const removeAttachment = (attachmentId: string) => {
    setPendingAttachments(prev => {
      const updated = prev.filter(att => att.id !== attachmentId);
      return updated;
    });
  };

  const handleSelectConversation = (customerId: string) => {
    setSelectedCustomerId(customerId);
    // Mark conversation as read when opened
    markConversationAsReadMutation.mutate(customerId);
  };

  // Auto-scroll when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationMessages]);
  
  // Clear pending attachments when switching conversations
  useEffect(() => {
    setPendingAttachments([]);
  }, [selectedCustomerId]);

  // Filter conversations based on search term
  const filteredConversations = conversations.filter((conversation: any) => {
    if (!searchTerm.trim()) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const customerNameMatch = conversation.customerName?.toLowerCase().includes(searchLower);
    const lastMessageMatch = conversation.lastMessage?.toLowerCase().includes(searchLower);
    
    return customerNameMatch || lastMessageMatch;
  });

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Header />
        <div className="h-[calc(100vh-4rem)] flex bg-gray-50 dark:bg-gray-900">
          {/* Full-screen Messenger Interface */}
          <div className="flex w-full bg-white dark:bg-gray-800 shadow-xl">
            
            {/* Conversations List */}
            <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
              {/* Search Header */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Chaty</h2>
                  <div className="flex items-center space-x-2">
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                      <VideoIcon className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <Input 
                    placeholder="Hľadať v Messenger" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-gray-100 dark:bg-gray-700 border-0 focus:ring-2 focus:ring-blue-500"
                    data-testid="input-search-messages"
                  />
                </div>
              </div>
              
              {/* Platform Selection - Only show if multiple pages */}
              {pages.length > 1 && (
                <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                  <Select value={selectedPage} onValueChange={setSelectedPage}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Vyberte stránku" />
                    </SelectTrigger>
                    <SelectContent>
                      {pages.map((page: any) => (
                        <SelectItem key={`facebook-${page.id}`} value={`facebook-${page.id}`}>
                          <div className="flex items-center space-x-2">
                            <Facebook className="h-3 w-3 text-blue-600" />
                            <span className="text-xs">{page.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              {/* Page Name Display - Show for single page or when page is selected */}
              {((pages.length === 1 && selectedPage) || currentPageInfo) && (
                <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-400">
                    <Facebook className="h-3 w-3 text-blue-600" />
                    <span className="font-medium">{currentPageInfo?.name || pages[0]?.name}</span>
                  </div>
                </div>
              )}
              
              {/* Conversations */}
              <ScrollArea className="flex-1">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-gray-500">Načítavam konverzácie...</div>
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-4">
                    <MessageCircle className="h-12 w-12 text-gray-300 mb-4" />
                    <div className="text-sm text-gray-500 text-center">
                      {searchTerm ? `Žiadne výsledky pre "${searchTerm}"` : "Žiadne konverzácie."}
                      <br />
                      {!searchTerm && "Správy sa zobrazia keď vám zákazníci napíšu."}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-0">
                    {filteredConversations.map((conversation: any) => {
                      const isSelected = selectedCustomerId === conversation.customerId;
                      const timeAgo = conversation.lastMessageTime 
                        ? new Date(conversation.lastMessageTime).toLocaleTimeString('sk', { hour: '2-digit', minute: '2-digit' })
                        : '';
                      
                      return (
                        <div
                          key={conversation.customerId}
                          className={`p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 ${
                            isSelected ? "bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500" : ""
                          }`}
                          onClick={() => handleSelectConversation(conversation.customerId)}
                          data-testid={`customer-conversation-${conversation.customerId}`}
                        >
                          <div className="flex items-center space-x-3">
                            <div className="relative">
                              <Avatar className="h-12 w-12">
                                {conversation.profilePicUrl ? (
                                  <AvatarImage src={conversation.profilePicUrl} alt={conversation.customerName} />
                                ) : null}
                                <AvatarFallback className="bg-blue-500 text-white font-semibold">
                                  {conversation.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              {/* Online indicator */}
                              <div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                    {conversation.customerName}
                                  </p>
                                  {/* Zobrazenie tagu konverzácie */}
                                  {conversationTags[conversation.customerId] && (
                                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs bg-opacity-20" 
                                      style={{ 
                                        backgroundColor: 
                                          conversationTags[conversation.customerId] === 'order' ? 'rgba(34, 197, 94, 0.2)' :
                                          conversationTags[conversation.customerId] === 'complaint' ? 'rgba(239, 68, 68, 0.2)' :
                                          conversationTags[conversation.customerId] === 'question' ? 'rgba(59, 130, 246, 0.2)' :
                                          'rgba(156, 163, 175, 0.2)'
                                      }}>
                                      {conversationTags[conversation.customerId] === 'order' && <ShoppingCart className="h-3 w-3 text-green-600" />}
                                      {conversationTags[conversation.customerId] === 'complaint' && <AlertCircle className="h-3 w-3 text-red-600" />}
                                      {conversationTags[conversation.customerId] === 'question' && <HelpCircle className="h-3 w-3 text-blue-600" />}
                                      <span className={`
                                        ${conversationTags[conversation.customerId] === 'order' ? 'text-green-700' : ''}
                                        ${conversationTags[conversation.customerId] === 'complaint' ? 'text-red-700' : ''}
                                        ${conversationTags[conversation.customerId] === 'question' ? 'text-blue-700' : ''}
                                      `}>
                                        {conversationTags[conversation.customerId] === 'order' ? 'Objednávka' :
                                         conversationTags[conversation.customerId] === 'complaint' ? 'Sťažnosť' :
                                         conversationTags[conversation.customerId] === 'question' ? 'Otázka' : ''}
                                      </span>
                                    </div>
                                  )}
                                </div>
                                <span className="text-xs text-gray-500">{timeAgo}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                                  {conversation.lastMessage || 'Žiadne správy'}
                                </p>
                                {conversation.unreadCount > 0 && (
                                  <div className="bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center ml-2">
                                    {conversation.unreadCount}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center mt-1">
                                {conversation.platform === 'facebook' ? (
                                  <Facebook className="h-3 w-3 text-blue-600 mr-1" />
                                ) : (
                                  <Instagram className="h-3 w-3 text-pink-600 mr-1" />
                                )}
                                <span className="text-xs text-gray-400">
                                  {conversation.totalMessages} správ
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </div>
            
            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              {selectedConversation ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          {selectedConversation.profilePicUrl ? (
                            <AvatarImage src={selectedConversation.profilePicUrl} alt={selectedConversation.customerName} />
                          ) : null}
                          <AvatarFallback className="bg-blue-500 text-white font-semibold">
                            {selectedConversation.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {selectedConversation.customerName}
                          </h3>
                          <div className="flex items-center space-x-2">
                            <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                            <span className="text-sm text-gray-500">Aktívny teraz</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                          <Phone className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                          <VideoIcon className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* Tagy konverzácie */}
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-xs text-gray-500">Označiť ako:</span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            setConversationTags(prev => ({
                              ...prev,
                              [selectedCustomerId!]: prev[selectedCustomerId!] === 'order' ? '' : 'order'
                            }));
                          }}
                          className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-colors ${
                            conversationTags[selectedCustomerId!] === 'order'
                              ? 'bg-green-100 text-green-700 border border-green-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          data-testid="tag-order"
                        >
                          <ShoppingCart className="h-3 w-3" />
                          Objednávka
                        </button>
                        <button
                          onClick={() => {
                            setConversationTags(prev => ({
                              ...prev,
                              [selectedCustomerId!]: prev[selectedCustomerId!] === 'complaint' ? '' : 'complaint'
                            }));
                          }}
                          className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-colors ${
                            conversationTags[selectedCustomerId!] === 'complaint'
                              ? 'bg-red-100 text-red-700 border border-red-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          data-testid="tag-complaint"
                        >
                          <AlertCircle className="h-3 w-3" />
                          Sťažnosť
                        </button>
                        <button
                          onClick={() => {
                            setConversationTags(prev => ({
                              ...prev,
                              [selectedCustomerId!]: prev[selectedCustomerId!] === 'question' ? '' : 'question'
                            }));
                          }}
                          className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-colors ${
                            conversationTags[selectedCustomerId!] === 'question'
                              ? 'bg-blue-100 text-blue-700 border border-blue-300'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          data-testid="tag-question"
                        >
                          <HelpCircle className="h-3 w-3" />
                          Otázka
                        </button>
                        {conversationTags[selectedCustomerId!] && (
                          <button
                            onClick={() => {
                              setConversationTags(prev => {
                                const updated = { ...prev };
                                delete updated[selectedCustomerId!];
                                return updated;
                              });
                            }}
                            className="px-2 py-1 rounded-full text-xs bg-gray-200 text-gray-600 hover:bg-gray-300 flex items-center gap-1"
                            data-testid="tag-clear"
                          >
                            <X className="h-3 w-3" />
                            Zrušiť
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Messages Area */}
                  <ScrollArea className="flex-1 p-4 bg-gray-50 dark:bg-gray-900">
                    <div className="space-y-4">
                      {customerMessages.length === 0 ? (
                        <div className="text-center py-8">
                          <div className="text-sm text-gray-500">
                            Začnite konverzáciu s {selectedConversation.customerName}
                          </div>
                        </div>
                      ) : (
                        customerMessages.map((message: any, index: number) => {
                          const isFromCustomer = message.isFromCustomer;
                          const messageTime = new Date(message.createdAt).toLocaleTimeString('sk', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          });
                          
                          return (
                            <div
                              key={message.id}
                              className={`flex items-start space-x-2 ${
                                isFromCustomer ? 'justify-start' : 'justify-end'
                              }`}
                            >
                              {isFromCustomer && (
                                <Avatar className="h-8 w-8 mt-1">
                                  {selectedConversation.profilePicUrl ? (
                                    <AvatarImage src={selectedConversation.profilePicUrl} alt={selectedConversation.customerName} />
                                  ) : null}
                                  <AvatarFallback className="bg-blue-500 text-white text-xs">
                                    {selectedConversation.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                                  </AvatarFallback>
                                </Avatar>
                              )}
                              <div className={`max-w-xs lg:max-w-md ${
                                isFromCustomer ? 'order-2' : 'order-1'
                              }`}>
                                <div className={`px-4 py-2 rounded-2xl ${
                                  isFromCustomer 
                                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' 
                                    : 'bg-blue-500 text-white'
                                }`}>
                                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                </div>
                                <div className={`flex items-center mt-1 space-x-1 ${
                                  isFromCustomer ? 'justify-start' : 'justify-end'
                                }`}>
                                  <span className="text-xs text-gray-500">{messageTime}</span>
                                  {!isFromCustomer && (
                                    <div className="flex">
                                      {message.isRead ? (
                                        <CheckCheck className="h-3 w-3 text-blue-500" />
                                      ) : (
                                        <Check className="h-3 w-3 text-gray-400" />
                                      )}
                                    </div>
                                  )}
                                </div>
                                {/* 🎭 Emoji reakcie pre každú správu */}
                                <div className={`mt-2 ${isFromCustomer ? 'text-left' : 'text-right'}`}>
                                  <EmojiReactionPicker
                                    targetType="message"
                                    targetId={message.id}
                                    size="sm"
                                    showCounts={true}
                                    className="inline-flex"
                                    onReactionChange={(action, emoji) => {
                                      console.log(`🎭 Message reaction ${action}:`, { 
                                        messageId: message.id, 
                                        emoji, 
                                        isFromCustomer 
                                      });
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>
                  
                  {/* Quick Replies */}
                  {showQuickReplies && (
                    <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Rýchle odpovede</h4>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowQuickReplies(false)}
                            className="h-6 w-6 p-0"
                          >
                            ×
                          </Button>
                        </div>
                        <ScrollArea className="h-48">
                          <div className="space-y-2">
                            {QUICK_REPLIES.map((category, idx) => (
                              <div key={idx}>
                                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                  {category.category}
                                </div>
                                <div className="space-y-1">
                                  {category.templates.map((template, templateIdx) => (
                                    <button
                                      key={templateIdx}
                                      onClick={() => {
                                        setNewMessage(template);
                                        setShowQuickReplies(false);
                                      }}
                                      className="text-left w-full px-2 py-1.5 text-xs bg-white dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md border border-gray-200 dark:border-gray-700 transition-colors"
                                      data-testid={`quick-reply-${idx}-${templateIdx}`}
                                    >
                                      <p className="text-gray-700 dark:text-gray-300 line-clamp-2">
                                        {template}
                                      </p>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>
                  )}
                  
                  {/* Message Input */}
                  <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    {/* Pending Attachments Preview */}
                    {pendingAttachments.length > 0 && (
                      <div className="mb-3">
                        <div className="text-xs text-gray-500 mb-2">Pripravené na odoslanie:</div>
                        <div className="flex flex-wrap gap-2">
                          {pendingAttachments.map((attachment) => (
                            <div key={attachment.id} className="relative">
                              {attachment.type === 'image' ? (
                                <div className="relative">
                                  <img 
                                    src={attachment.preview} 
                                    alt={attachment.file.name}
                                    className="h-16 w-16 object-cover rounded-lg border border-gray-200"
                                  />
                                  <button
                                    onClick={() => removeAttachment(attachment.id)}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs hover:bg-red-600"
                                    data-testid={`button-remove-attachment-${attachment.id}`}
                                  >
                                    ×
                                  </button>
                                </div>
                              ) : (
                                <div className="relative bg-gray-100 dark:bg-gray-700 px-3 py-2 rounded-lg border border-gray-200 flex items-center space-x-2">
                                  <Paperclip className="h-4 w-4 text-gray-500" />
                                  <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-[100px]">
                                    {attachment.file.name}
                                  </span>
                                  <button
                                    onClick={() => removeAttachment(attachment.id)}
                                    className="bg-red-500 text-white rounded-full h-4 w-4 flex items-center justify-center text-xs hover:bg-red-600 ml-2"
                                    data-testid={`button-remove-attachment-${attachment.id}`}
                                  >
                                    ×
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex items-end space-x-3">
                      <div className="flex space-x-2">
                        {/* Quick Replies Button */}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => setShowQuickReplies(!showQuickReplies)}
                          disabled={!selectedCustomerId}
                          data-testid="button-quick-replies"
                          title="Rýchle odpovede"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                        {/* Skryté file input pre súbory */}
                        <input
                          type="file"
                          id="file-input"
                          className="hidden"
                          accept="*/*"
                          multiple
                          onChange={handleFileUpload}
                        />
                        
                        {/* Skryté file input pre obrázky */}
                        <input
                          type="file"
                          id="image-input"
                          className="hidden"
                          accept="image/*,video/*"
                          multiple
                          onChange={handleImageUpload}
                        />
                        
                        {/* Tlačidlo pre súbory */}
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-8 w-8 p-0"
                          onClick={() => document.getElementById('file-input')?.click()}
                          disabled={!selectedCustomerId || isUploading}
                          data-testid="button-attach-file"
                        >
                          {isUploading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                          ) : (
                            <Paperclip className="h-4 w-4" />
                          )}
                        </Button>
                        
                        {/* Tlačidlo pre obrázky */}
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-8 w-8 p-0"
                          onClick={() => document.getElementById('image-input')?.click()}
                          disabled={!selectedCustomerId || isUploading}
                          data-testid="button-attach-image"
                        >
                          {isUploading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                          ) : (
                            <Image className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <div className="flex-1 relative">
                        <Input
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Napíšte správu..."
                          className="pr-12 bg-gray-100 dark:bg-gray-700 border-0 focus:ring-2 focus:ring-blue-500 rounded-full"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          data-testid="input-message"
                        />
                        <Button size="sm" variant="ghost" className="absolute right-1 top-1 h-8 w-8 p-0">
                          <Smile className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button
                        onClick={handleSendMessage}
                        disabled={(!newMessage.trim() && pendingAttachments.length === 0) || sendMessageMutation.isPending}
                        className="h-10 w-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white p-0"
                        data-testid="button-send-message"
                      >
                        {sendMessageMutation.isPending ? (
                          <Clock className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                /* No conversation selected */
                <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                  <div className="text-center max-w-md">
                    <MessageCircle className="h-20 w-20 text-gray-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Vyberte konverzáciu
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      Zvoľte konverzáciu zo zoznamu vľavo alebo počkajte na nové správy od zákazníkov.
                    </p>
                    {!selectedPage && (
                      <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                          ⚠️ Najprv vyberte Facebook stránku v hornej časti
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}