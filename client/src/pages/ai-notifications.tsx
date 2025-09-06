import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Bell, 
  Send, 
  Plus, 
  Edit3,
  Save,
  Trash2,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  Info,
  Zap,
  MessageSquare,
  Target,
  Settings
} from "lucide-react";

interface NotificationTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isActive: boolean;
  createdAt: string;
}

interface NotificationHistory {
  id: string;
  templateId: string;
  templateName: string;
  subject: string;
  content: string;
  sentTo: string;
  status: 'sent' | 'delivered' | 'failed';
  createdAt: string;
}

interface NotificationSettings {
  enablePush: boolean;
  enableEmail: boolean;
  enableSms: boolean;
  autoNotifications: boolean;
}

export default function AiNotificationsPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    subject: "",
    content: "",
    type: "info" as const
  });
  const [isAddingTemplate, setIsAddingTemplate] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch notification templates
  const { data: templates = [], isLoading: templatesLoading } = useQuery<NotificationTemplate[]>({
    queryKey: ["/api/notifications/templates"],
  });

  // Fetch notification history
  const { data: history = [], isLoading: historyLoading } = useQuery<NotificationHistory[]>({
    queryKey: ["/api/notifications/history"],
  });

  // Fetch notification settings
  const { data: settings } = useQuery<NotificationSettings>({
    queryKey: ["/api/notifications/settings"],
  });

  // Send notification mutation
  const sendNotificationMutation = useMutation({
    mutationFn: (data: { 
      templateId?: string; 
      recipient: string; 
      subject?: string; 
      message?: string; 
    }) => apiRequest('/api/notifications/send', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/history"] });
      toast({
        title: "📧 Notifikácia odoslaná",
        description: "Notifikácia bola úspešne odoslaná",
      });
      setRecipientEmail("");
      setCustomSubject("");
      setCustomMessage("");
      setSelectedTemplate("");
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa odoslať notifikáciu",
        variant: "destructive"
      });
    }
  });

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: (template: Omit<NotificationTemplate, 'id' | 'isActive' | 'createdAt'>) => 
      apiRequest('/api/notifications/templates', {
        method: 'POST',
        body: JSON.stringify({ ...template, isActive: true })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/templates"] });
      setNewTemplate({ name: "", subject: "", content: "", type: "info" });
      setIsAddingTemplate(false);
      toast({
        title: "✅ Template vytvorený",
        description: "Nový notification template bol pridaný",
      });
    }
  });

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: (template: NotificationTemplate) => 
      apiRequest(`/api/notifications/templates/${template.id}`, {
        method: 'PUT',
        body: JSON.stringify(template)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/templates"] });
      setEditingTemplate(null);
      toast({
        title: "✅ Template aktualizovaný",
        description: "Template bol úspešne aktualizovaný",
      });
    }
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: (newSettings: NotificationSettings) => 
      apiRequest('/api/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify(newSettings)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/settings"] });
      toast({
        title: "⚙️ Nastavenia uložené",
        description: "Notification nastavenia boli aktualizované",
      });
    }
  });

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data: any = { recipient: recipientEmail };
    
    if (selectedTemplate) {
      data.templateId = selectedTemplate;
    } else if (customSubject && customMessage) {
      data.subject = customSubject;
      data.message = customMessage;
    } else {
      toast({
        title: "Chyba",
        description: "Vyberte template alebo zadajte vlastnú správu",
        variant: "destructive"
      });
      return;
    }
    
    sendNotificationMutation.mutate(data);
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTemplate.name && newTemplate.subject && newTemplate.content) {
      createTemplateMutation.mutate(newTemplate);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'info': return <Info className="h-4 w-4 text-blue-600" />;
      case 'warning': return <AlertTriangle className="h-4 w-4 text-orange-600" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'info': return 'bg-blue-100 text-blue-800';
      case 'warning': return 'bg-orange-100 text-orange-800';
      case 'success': return 'bg-green-100 text-green-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bell className="h-8 w-8 text-blue-600" />
            Real-time Notifications
          </h1>
          <p className="text-muted-foreground">
            Inteligentné notifikácie a personalizované správy
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Aktívne Templates</p>
                <p className="text-2xl font-bold">{templates.filter(t => t.isActive).length}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Odoslané Dnes</p>
                <p className="text-2xl font-bold">
                  {history.filter(h => 
                    new Date(h.createdAt).toDateString() === new Date().toDateString()
                  ).length}
                </p>
              </div>
              <Send className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Úspešnosť</p>
                <p className="text-2xl font-bold text-green-600">
                  {history.length > 0 ? 
                    Math.round((history.filter(h => h.status !== 'failed').length / history.length) * 100) : 0
                  }%
                </p>
              </div>
              <Target className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Push Notifikácie</p>
                <p className="text-2xl font-bold">
                  {settings?.enablePush ? 'ON' : 'OFF'}
                </p>
              </div>
              <Zap className={`h-8 w-8 ${settings?.enablePush ? 'text-green-600' : 'text-gray-400'}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Notification */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Odoslať Notifikáciu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSendNotification} className="space-y-3">
              <div>
                <label className="text-sm font-medium">Email príjemcu</label>
                <Input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="priklad@email.com"
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <label className="text-sm font-medium">Template (voliteľné)</label>
                <select 
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                >
                  <option value="">Vlastná správa...</option>
                  {templates.filter(t => t.isActive).map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name} ({template.type})
                    </option>
                  ))}
                </select>
              </div>

              {!selectedTemplate && (
                <>
                  <div>
                    <label className="text-sm font-medium">Predmet</label>
                    <Input
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      placeholder="Predmet správy..."
                      className="mt-1"
                      required={!selectedTemplate}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium">Správa</label>
                    <Textarea
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      placeholder="Obsah správy..."
                      className="mt-1"
                      rows={3}
                      required={!selectedTemplate}
                    />
                  </div>
                </>
              )}

              <Button 
                type="submit" 
                className="w-full"
                disabled={sendNotificationMutation.isPending}
              >
                <Send className="h-4 w-4 mr-2" />
                Odoslať Notifikáciu
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Nastavenia Notifikácií
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {settings && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Push Notifikácie</label>
                    <p className="text-xs text-muted-foreground">Okamžité notifikácie v prehliadači</p>
                  </div>
                  <Switch 
                    checked={settings.enablePush} 
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({...settings, enablePush: checked})
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Email Notifikácie</label>
                    <p className="text-xs text-muted-foreground">Odosielanie na email adresu</p>
                  </div>
                  <Switch 
                    checked={settings.enableEmail} 
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({...settings, enableEmail: checked})
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">SMS Notifikácie</label>
                    <p className="text-xs text-muted-foreground">Odosielanie na telefónne číslo</p>
                  </div>
                  <Switch 
                    checked={settings.enableSms} 
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({...settings, enableSms: checked})
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Automatické Notifikácie</label>
                    <p className="text-xs text-muted-foreground">AI automaticky odosiela upozornenia</p>
                  </div>
                  <Switch 
                    checked={settings.autoNotifications} 
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({...settings, autoNotifications: checked})
                    }
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Templates Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Edit3 className="h-5 w-5" />
              Templates ({templates.length})
            </CardTitle>
            <Button 
              size="sm" 
              onClick={() => setIsAddingTemplate(true)}
              disabled={isAddingTemplate}
            >
              <Plus className="h-4 w-4 mr-1" />
              Nový Template
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add New Template */}
          {isAddingTemplate && (
            <form onSubmit={handleCreateTemplate} className="space-y-3 p-3 border rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="Názov template"
                  value={newTemplate.name}
                  onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                  required
                />
                <select 
                  className="px-3 py-2 border rounded-md"
                  value={newTemplate.type}
                  onChange={(e) => setNewTemplate({...newTemplate, type: e.target.value as any})}
                >
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                  <option value="error">Error</option>
                </select>
              </div>
              <Input
                placeholder="Predmet správy"
                value={newTemplate.subject}
                onChange={(e) => setNewTemplate({...newTemplate, subject: e.target.value})}
                required
              />
              <Textarea
                placeholder="Obsah template..."
                value={newTemplate.content}
                onChange={(e) => setNewTemplate({...newTemplate, content: e.target.value})}
                required
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createTemplateMutation.isPending}>
                  <Save className="h-4 w-4 mr-1" />
                  Vytvoriť
                </Button>
                <Button 
                  type="button" 
                  size="sm" 
                  variant="outline"
                  onClick={() => {
                    setIsAddingTemplate(false);
                    setNewTemplate({ name: "", subject: "", content: "", type: "info" });
                  }}
                >
                  Zrušiť
                </Button>
              </div>
            </form>
          )}

          {/* Templates List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templatesLoading ? (
              <div className="col-span-full text-center py-4">Načítavam templates...</div>
            ) : templates.length === 0 ? (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Zatiaľ žiadne templates</p>
              </div>
            ) : (
              templates.map((template) => (
                <div key={template.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{template.name}</h4>
                    <div className="flex items-center gap-2">
                      <Badge className={getTypeColor(template.type)}>
                        {getTypeIcon(template.type)}
                        {template.type}
                      </Badge>
                      <Badge variant={template.isActive ? "default" : "secondary"}>
                        {template.isActive ? "Aktívny" : "Neaktívny"}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-sm space-y-1">
                    <div className="font-medium">{template.subject}</div>
                    <div className="text-muted-foreground line-clamp-2">
                      {template.content}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="text-xs text-muted-foreground">
                      <Clock className="h-3 w-3 inline mr-1" />
                      {new Date(template.createdAt).toLocaleDateString()}
                    </div>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => setSelectedTemplate(template.id)}
                    >
                      Použiť
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Notification History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            História Notifikácií
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {historyLoading ? (
              <div className="text-center py-4">Načítavam históriu...</div>
            ) : history.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Zatiaľ žiadne odoslané notifikácie</p>
              </div>
            ) : (
              history
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 20)
                .map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="font-medium">{item.subject}</div>
                        <Badge className={getStatusColor(item.status)}>
                          {item.status}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Pre: {item.sentTo} • Template: {item.templateName || 'Vlastná správa'}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}