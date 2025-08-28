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

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages"],
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const { data: unreadMessages = [] } = useQuery<Message[]>({
    queryKey: ["/api/messages/unread"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { customerId: string; content: string; platform: string }) => {
      const response = await apiRequest("POST", "/api/messages", {
        ...data,
        isFromCustomer: false,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      setNewMessage("");
      toast({
        title: "Success",
        description: "Message sent successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: string) => {
      const response = await apiRequest("PUT", `/api/messages/${messageId}/read`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages/unread"] });
    },
  });

  const customersWithMessages = customers.filter(customer =>
    messages.some(message => message.customerId === customer.id)
  );

  const selectedCustomer = selectedCustomerId 
    ? customers.find(c => c.id === selectedCustomerId)
    : null;

  const customerMessages = selectedCustomerId
    ? messages.filter(message => message.customerId === selectedCustomerId)
        .sort((a, b) => new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime())
    : [];

  const handleSendMessage = () => {
    if (!selectedCustomer || !newMessage.trim()) return;
    
    sendMessageMutation.mutate({
      customerId: selectedCustomer.id,
      content: newMessage.trim(),
      platform: selectedCustomer.platform || "direct",
    });
  };

  const getUnreadCount = (customerId: string) => {
    return unreadMessages.filter(msg => msg.customerId === customerId && msg.isFromCustomer).length;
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
                  {unreadMessages.length > 0 && (
                    <Badge variant="destructive" data-testid="badge-unread-count">
                      {unreadMessages.length}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="text-center py-8">Loading conversations...</div>
                ) : customersWithMessages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No conversations found. Messages will appear here when customers contact you.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {customersWithMessages.map((customer) => {
                      const unreadCount = getUnreadCount(customer.id);
                      const isSelected = selectedCustomerId === customer.id;
                      
                      return (
                        <div
                          key={customer.id}
                          className={`p-4 cursor-pointer border-b hover:bg-muted transition-colors ${
                            isSelected ? "bg-accent" : ""
                          }`}
                          onClick={() => setSelectedCustomerId(customer.id)}
                          data-testid={`customer-conversation-${customer.id}`}
                        >
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback>
                                {customer.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="font-medium truncate" data-testid={`text-customer-name-${customer.id}`}>
                                  {customer.name}
                                </p>
                                {unreadCount > 0 && (
                                  <Badge variant="destructive" className="text-xs" data-testid={`badge-unread-${customer.id}`}>
                                    {unreadCount}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className="text-xs">
                                  {customer.platform}
                                </Badge>
                                <p className="text-sm text-muted-foreground truncate">
                                  {customer.socialHandle}
                                </p>
                              </div>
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
                  {selectedCustomer ? (
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {selectedCustomer.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium" data-testid="text-selected-customer-name">
                          {selectedCustomer.name}
                        </div>
                        <div className="text-sm text-muted-foreground" data-testid="text-selected-customer-platform">
                          {selectedCustomer.platform} • {selectedCustomer.socialHandle}
                        </div>
                      </div>
                    </div>
                  ) : (
                    "Select a conversation"
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 flex flex-col h-full">
                {selectedCustomer ? (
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
