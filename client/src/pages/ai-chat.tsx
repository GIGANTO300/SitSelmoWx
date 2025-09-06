import { useState, useRef, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { HelpIcon, LabelWithHelp } from "@/components/help/HelpTooltip";
import { 
  Bot, 
  MessageCircle, 
  Send, 
  Plus, 
  Edit3,
  Save,
  Trash2,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  User,
  Clock
} from "lucide-react";

interface ChatTemplate {
  id: string;
  trigger: string;
  response: string;
  category: string;
  isActive: boolean;
}

interface ChatResponse {
  id: string;
  customerId: string;
  trigger: string;
  response: string;
  satisfaction: 'positive' | 'negative' | null;
  createdAt: string;
}

export default function AiChatPage() {
  const [testMessage, setTestMessage] = useState("");
  const [newTemplate, setNewTemplate] = useState({ trigger: "", response: "", category: "" });
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const [isAddingTemplate, setIsAddingTemplate] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch chat templates
  const { data: templates = [], isLoading: templatesLoading } = useQuery<ChatTemplate[]>({
    queryKey: ["/api/ai/chat/templates"],
  });

  // Fetch chat history
  const { data: chatHistory = [], isLoading: historyLoading } = useQuery<ChatResponse[]>({
    queryKey: ["/api/ai/chat/history"],
  });

  // Test chat mutation
  const testChatMutation = useMutation({
    mutationFn: (message: string) => apiRequest('/api/ai/chat/test', {
      method: 'POST',
      body: JSON.stringify({ message })
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/chat/history"] });
      toast({
        title: "✨ AI Odpoveď",
        description: data.response,
      });
      setTestMessage("");
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa odoslať správu",
        variant: "destructive"
      });
    }
  });

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: (template: Omit<ChatTemplate, 'id' | 'isActive'>) => 
      apiRequest('/api/ai/chat/templates', {
        method: 'POST',
        body: JSON.stringify({ ...template, isActive: true })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/chat/templates"] });
      setNewTemplate({ trigger: "", response: "", category: "" });
      setIsAddingTemplate(false);
      toast({
        title: "✅ Template vytvorený",
        description: "Nový chat template bol úspešne pridaný",
      });
    }
  });

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: (template: ChatTemplate) => 
      apiRequest(`/api/ai/chat/templates/${template.id}`, {
        method: 'PUT',
        body: JSON.stringify(template)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/chat/templates"] });
      setEditingTemplate(null);
      toast({
        title: "✅ Template aktualizovaný",
        description: "Template bol úspešne aktualizovaný",
      });
    }
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: (templateId: string) => 
      apiRequest(`/api/ai/chat/templates/${templateId}`, {
        method: 'DELETE'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai/chat/templates"] });
      toast({
        title: "✅ Template vymazaný",
        description: "Template bol úspešne vymazaný",
      });
    }
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [chatHistory]);

  const handleTestChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (testMessage.trim()) {
      testChatMutation.mutate(testMessage);
    }
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTemplate.trigger && newTemplate.response) {
      createTemplateMutation.mutate(newTemplate);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <LabelWithHelp helpId="ai-chat-support">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Bot className="h-8 w-8 text-blue-600" />
              AI Chat Support
            </h1>
          </LabelWithHelp>
          <p className="text-muted-foreground">
            Inteligentné automatické odpovede pre zákazníkov
          </p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <Sparkles className="h-4 w-4 mr-1" />
          Powered by OpenAI
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chat Test Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Test AI Chat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Chat History */}
            <div className="h-64 border rounded-lg p-4 overflow-y-auto bg-muted/10">
              {chatHistory.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <Bot className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Zatiaľ žiadne konverzácie</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {chatHistory.map((chat) => (
                    <div key={chat.id} className="space-y-2">
                      <div className="flex justify-end">
                        <div className="bg-blue-600 text-white px-3 py-2 rounded-lg max-w-[70%]">
                          <div className="flex items-center gap-1 mb-1">
                            <User className="h-3 w-3" />
                            <span className="text-xs opacity-75">Zákazník</span>
                          </div>
                          {chat.trigger}
                        </div>
                      </div>
                      <div className="flex justify-start">
                        <div className="bg-gray-100 px-3 py-2 rounded-lg max-w-[70%]">
                          <div className="flex items-center gap-1 mb-1">
                            <Bot className="h-3 w-3 text-blue-600" />
                            <span className="text-xs text-muted-foreground">AI Assistant</span>
                          </div>
                          {chat.response}
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {new Date(chat.createdAt).toLocaleString()}
                            </div>
                            {chat.satisfaction && (
                              <div className="flex items-center gap-1">
                                {chat.satisfaction === 'positive' ? (
                                  <ThumbsUp className="h-3 w-3 text-green-600" />
                                ) : (
                                  <ThumbsDown className="h-3 w-3 text-red-600" />
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleTestChat} className="flex gap-2">
              <Input
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                placeholder="Napíšte správu pre testovanie AI..."
                disabled={testChatMutation.isPending}
              />
              <Button type="submit" disabled={testChatMutation.isPending}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Templates Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Edit3 className="h-5 w-5" />
                Chat Templates
              </CardTitle>
              <Button 
                size="sm" 
                onClick={() => setIsAddingTemplate(true)}
                disabled={isAddingTemplate}
              >
                <Plus className="h-4 w-4 mr-1" />
                Pridať
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add New Template */}
            {isAddingTemplate && (
              <form onSubmit={handleCreateTemplate} className="space-y-3 p-3 border rounded-lg">
                <Input
                  placeholder="Trigger (napr. 'otváracie hodiny')"
                  value={newTemplate.trigger}
                  onChange={(e) => setNewTemplate({...newTemplate, trigger: e.target.value})}
                  required
                />
                <Input
                  placeholder="Kategória (napr. 'info')"
                  value={newTemplate.category}
                  onChange={(e) => setNewTemplate({...newTemplate, category: e.target.value})}
                  required
                />
                <Textarea
                  placeholder="Odpoveď template..."
                  value={newTemplate.response}
                  onChange={(e) => setNewTemplate({...newTemplate, response: e.target.value})}
                  required
                />
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={createTemplateMutation.isPending}>
                    <Save className="h-4 w-4 mr-1" />
                    Uložiť
                  </Button>
                  <Button 
                    type="button" 
                    size="sm" 
                    variant="outline"
                    onClick={() => {
                      setIsAddingTemplate(false);
                      setNewTemplate({ trigger: "", response: "", category: "" });
                    }}
                  >
                    Zrušiť
                  </Button>
                </div>
              </form>
            )}

            {/* Templates List */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {templatesLoading ? (
                <div className="text-center py-4">Načítavam templates...</div>
              ) : templates.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  Žiadne templates zatiaľ
                </div>
              ) : (
                templates.map((template) => (
                  <div key={template.id} className="border rounded-lg p-3">
                    {editingTemplate === template.id ? (
                      <div className="space-y-2">
                        <Input
                          value={template.trigger}
                          onChange={(e) => {
                            const updatedTemplate = { ...template, trigger: e.target.value };
                            queryClient.setQueryData(["/api/ai/chat/templates"], (old: ChatTemplate[] = []) =>
                              old.map(t => t.id === template.id ? updatedTemplate : t)
                            );
                          }}
                        />
                        <Textarea
                          value={template.response}
                          onChange={(e) => {
                            const updatedTemplate = { ...template, response: e.target.value };
                            queryClient.setQueryData(["/api/ai/chat/templates"], (old: ChatTemplate[] = []) =>
                              old.map(t => t.id === template.id ? updatedTemplate : t)
                            );
                          }}
                        />
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            onClick={() => updateTemplateMutation.mutate(template)}
                            disabled={updateTemplateMutation.isPending}
                          >
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setEditingTemplate(null)}
                          >
                            Zrušiť
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline">{template.category}</Badge>
                          <div className="flex gap-1">
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => setEditingTemplate(template.id)}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => deleteTemplateMutation.mutate(template.id)}
                              disabled={deleteTemplateMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="text-sm">
                          <div className="font-medium">"{template.trigger}"</div>
                          <div className="text-muted-foreground mt-1 line-clamp-2">
                            {template.response}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}