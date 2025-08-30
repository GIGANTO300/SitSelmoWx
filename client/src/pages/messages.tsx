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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Message, Customer } from "@shared/schema";
import { MessageCircle, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Messages() {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const { toast } = useToast();

  // Get conversations (grouped by customer)
  const { data: conversations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/conversations"],
  });

  // Get conversation history for selected customer
  const { data: conversationMessages = [] } = useQuery<Message[]>({
    queryKey: ["/api/conversations", selectedCustomerId, "messages"],
    enabled: !!selectedCustomerId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { customerId: string; content: string }) => {
      const response = await apiRequest("POST", `/api/conversations/${data.customerId}/messages`, {
        content: data.content,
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
    
    sendMessageMutation.mutate({
      customerId: selectedCustomerId,
      content: newMessage.trim(),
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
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
                                {conversation.customerName.split(' ').map(n => n[0]).join('').toUpperCase()}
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
                                <Badge variant="outline" className="text-xs">
                                  {conversation.platform}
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
                          {selectedConversation.customerName.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium" data-testid="text-selected-customer-name">
                          {selectedConversation.customerName}
                        </div>
                        <div className="text-sm text-muted-foreground" data-testid="text-selected-customer-platform">
                          {selectedConversation.platform} • {selectedConversation.totalMessages} messages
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
                              <p className="text-xs opacity-70 mt-1" data-testid={`text-message-time-${message.id}`}>
                                {message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : ""}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Message Input */}
                    <div className="border-t p-4">
                      <div className="flex space-x-2">
                        <Textarea
                          placeholder="Type your message..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          className="flex-1 min-h-[80px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          data-testid="textarea-new-message"
                        />
                        <Button
                          onClick={handleSendMessage}
                          disabled={!newMessage.trim() || sendMessageMutation.isPending}
                          data-testid="button-send-message"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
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
