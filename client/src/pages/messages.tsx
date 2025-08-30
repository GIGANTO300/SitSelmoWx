import { useState } from "react";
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
import type { Message, Customer } from "@shared/schema";
import { MessageCircle, Send, Facebook, Instagram, Paperclip, Image, CheckCheck, Check, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Messages() {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [selectedPage, setSelectedPage] = useState<string>("");
  const [messageType, setMessageType] = useState<'text' | 'image' | 'template'>('text');
  const [showAttachments, setShowAttachments] = useState(false);
  const { toast } = useToast();

  // Get conversations (grouped by customer)
  const { data: conversations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/conversations"],
  });

  // Get available Facebook pages and Instagram accounts
  const { data: pages = [] } = useQuery<any[]>({
    queryKey: ["/api/facebook/pages"],
  });

  const { data: instagramAccounts = [] } = useQuery<any[]>({
    queryKey: ["/api/instagram/accounts"],
  });

  // Get conversation history for selected customer
  const { data: conversationMessages = [] } = useQuery<Message[]>({
    queryKey: ["/api/conversations", selectedCustomerId, "messages"],
    enabled: !!selectedCustomerId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { customerId: string; content: string; platform?: string; pageId?: string; messageType?: string }) => {
      const response = await apiRequest("POST", `/api/conversations/${data.customerId}/messages`, {
        content: data.content,
        platform: data.platform || 'facebook',
        pageId: data.pageId || selectedPage,
        messageType: data.messageType || messageType,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedCustomerId, "messages"] });
      setNewMessage("");
      toast({
        title: "Success",
        description: "Message sent successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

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
    ? conversations.find(c => c.customerId === selectedCustomerId)
    : null;

  const customerMessages = conversationMessages || [];

  const handleSendMessage = () => {
    if (!selectedCustomerId || !newMessage.trim()) return;
    if (!selectedPage) {
      toast({
        title: "Chyba",
        description: "Vyberte Facebook stránku alebo Instagram účet",
        variant: "destructive",
      });
      return;
    }
    
    sendMessageMutation.mutate({
      customerId: selectedCustomerId,
      content: newMessage.trim(),
      platform: selectedPage.includes('instagram') ? 'instagram' : 'facebook',
      pageId: selectedPage,
      messageType,
    });
  };

  const handleSelectConversation = (customerId: string) => {
    setSelectedCustomerId(customerId);
    // Mark conversation as read when opened
    markConversationAsReadMutation.mutate(customerId);
  };

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6">
          {/* Platform Selection Header */}
          <div className="mb-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Facebook Messenger Platform</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Vyberte platformu:</label>
                    <Select value={selectedPage} onValueChange={setSelectedPage}>
                      <SelectTrigger data-testid="select-platform">
                        <SelectValue placeholder="Vyberte Facebook stránku alebo Instagram účet" />
                      </SelectTrigger>
                      <SelectContent>
                        {pages.map((page: any) => (
                          <SelectItem key={`facebook-${page.id}`} value={`facebook-${page.id}`}>
                            <div className="flex items-center space-x-2">
                              <Facebook className="h-4 w-4 text-blue-600" />
                              <span>{page.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                        {instagramAccounts.map((account: any) => (
                          <SelectItem key={`instagram-${account.id}`} value={`instagram-${account.id}`}>
                            <div className="flex items-center space-x-2">
                              <Instagram className="h-4 w-4 text-pink-600" />
                              <span>{account.username}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Typ správy:</label>
                    <Select value={messageType} onValueChange={(value: 'text' | 'image' | 'template') => setMessageType(value)}>
                      <SelectTrigger data-testid="select-message-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="image">Obrázok</SelectItem>
                        <SelectItem value="template">Štruktúrovaná správa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowAttachments(!showAttachments)}
                      data-testid="button-toggle-attachments"
                    >
                      <Paperclip className="h-4 w-4 mr-2" />
                      Prílohy
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-300px)]">
            {/* Customer List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MessageCircle className="h-5 w-5" />
                  <span>Conversations</span>
                  {conversations.some(c => c.unreadCount > 0) && (
                    <Badge variant="destructive" data-testid="badge-unread-count">
                      {conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="text-center py-8">Loading conversations...</div>
                ) : conversations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No conversations found. Messages will appear here when customers contact you.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {conversations.map((conversation) => {
                      const isSelected = selectedCustomerId === conversation.customerId;
                      
                      return (
                        <div
                          key={conversation.customerId}
                          className={`p-4 cursor-pointer border-b hover:bg-muted transition-colors ${
                            isSelected ? "bg-accent" : ""
                          }`}
                          onClick={() => handleSelectConversation(conversation.customerId)}
                          data-testid={`customer-conversation-${conversation.customerId}`}
                        >
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback>
                                {conversation.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="font-medium truncate" data-testid={`text-customer-name-${conversation.customerId}`}>
                                  {conversation.customerName}
                                </p>
                                {conversation.unreadCount > 0 && (
                                  <Badge variant="destructive" className="text-xs" data-testid={`badge-unread-${conversation.customerId}`}>
                                    {conversation.unreadCount}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className="text-xs flex items-center space-x-1">
                                  {conversation.platform === 'facebook' ? (
                                    <Facebook className="h-3 w-3 text-blue-600" />
                                  ) : (
                                    <Instagram className="h-3 w-3 text-pink-600" />
                                  )}
                                  <span>{conversation.platform}</span>
                                </Badge>
                                <p className="text-sm text-muted-foreground truncate">
                                  {conversation.lastMessage}
                                </p>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                {conversation.lastMessageTime ? new Date(conversation.lastMessageTime).toLocaleString() : ''}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Chat Interface */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>
                  {selectedConversation ? (
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {selectedConversation.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium" data-testid="text-selected-customer-name">
                          {selectedConversation.customerName}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center space-x-2" data-testid="text-selected-customer-platform">
                          <div className="flex items-center space-x-1">
                            {selectedConversation.platform === 'facebook' ? (
                              <Facebook className="h-3 w-3 text-blue-600" />
                            ) : (
                              <Instagram className="h-3 w-3 text-pink-600" />
                            )}
                            <span>{selectedConversation.platform}</span>
                          </div>
                          <span>•</span>
                          <span>{selectedConversation.totalMessages} správ</span>
                          {selectedPage && (
                            <>
                              <span>•</span>
                              <span className="text-green-600">Aktívne</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    "Select a conversation"
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex flex-col h-full">
                {selectedConversation ? (
                  <>
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-container">
                      {customerMessages.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          No messages yet. Start the conversation!
                        </div>
                      ) : (
                        customerMessages.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${message.isFromCustomer ? "justify-start" : "justify-end"}`}
                            data-testid={`message-${message.id}`}
                          >
                            {message.isFromCustomer && (
                              <Avatar className="h-8 w-8 mr-2 mt-1">
                                <AvatarImage src={selectedConversation?.customerProfilePic} />
                                <AvatarFallback className="text-xs">
                                  {selectedConversation?.customerName.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            <div
                              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                                message.isFromCustomer
                                  ? "bg-muted text-foreground"
                                  : "bg-primary text-primary-foreground"
                              }`}
                            >
                              <p className="text-sm" data-testid={`text-message-content-${message.id}`}>
                                {message.content}
                              </p>
                              <div className="flex items-center justify-between mt-1">
                                <p className="text-xs opacity-70" data-testid={`text-message-time-${message.id}`}>
                                  {message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : ""}
                                </p>
                                {!message.isFromCustomer && (
                                  <div className="flex items-center space-x-1 ml-2">
                                    {message.isRead ? (
                                      <CheckCheck className="h-3 w-3 text-blue-500" title="Prečítané" />
                                    ) : message.isDelivered ? (
                                      <Check className="h-3 w-3 text-gray-500" title="Doručené" />
                                    ) : (
                                      <Clock className="h-3 w-3 text-gray-400" title="Odosielanie" />
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Message Input */}
                    <div className="border-t p-4">
                      {selectedPage && (
                        <div className="mb-3 p-2 bg-green-50 dark:bg-green-900/20 rounded border text-sm">
                          <div className="flex items-center space-x-2">
                            {selectedPage.includes('instagram') ? (
                              <Instagram className="h-4 w-4 text-pink-600" />
                            ) : (
                              <Facebook className="h-4 w-4 text-blue-600" />
                            )}
                            <span>Odoslanie cez: {selectedPage.includes('instagram') ? 'Instagram' : 'Facebook'}</span>
                          </div>
                        </div>
                      )}
                      
                      {showAttachments && (
                        <div className="mb-3 p-3 border rounded bg-muted/50">
                          <div className="grid grid-cols-2 gap-2">
                            <Button variant="outline" size="sm" data-testid="button-attach-image">
                              <Image className="h-4 w-4 mr-2" />
                              Obrázok
                            </Button>
                            <Button variant="outline" size="sm" data-testid="button-attach-file">
                              <Paperclip className="h-4 w-4 mr-2" />
                              Súbor
                            </Button>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex space-x-2">
                        <Textarea
                          placeholder={`Napíšte správu${selectedPage ? ` pre ${selectedPage.includes('instagram') ? 'Instagram' : 'Facebook'}` : '...'}` }
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          className="flex-1 min-h-[80px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          disabled={!selectedPage}
                          data-testid="textarea-new-message"
                        />
                        <div className="flex flex-col space-y-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setShowAttachments(!showAttachments)}
                            data-testid="button-toggle-attachments-inline"
                          >
                            <Paperclip className="h-4 w-4" />
                          </Button>
                          <Button
                            onClick={handleSendMessage}
                            disabled={!newMessage.trim() || sendMessageMutation.isPending || !selectedPage}
                            data-testid="button-send-message"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      {messageType === 'template' && (
                        <div className="mt-3 p-3 border rounded bg-blue-50 dark:bg-blue-900/20">
                          <p className="text-sm text-blue-800 dark:text-blue-200">
                            💡 Štruktúrované správy umožňujú posielať tlačidlá, karty a šablóny podľa Facebook Messenger Platform API
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    Select a customer to start messaging
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
