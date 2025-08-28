import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertFacebookPageSettingsSchema } from "@shared/schema";
import type { FacebookPageSettings, InsertFacebookPageSettings } from "@shared/schema";
import { Plus, Settings2, Facebook, Trash2, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const formSchema = insertFacebookPageSettingsSchema.extend({
  accessToken: z.string().min(1, "Page Access Token je povinný"),
  pageId: z.string().min(1, "Page ID je povinné"),
  pageName: z.string().min(1, "Názov stránky je povinný"),
});

export default function Settings() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: facebookPages = [], isLoading } = useQuery<FacebookPageSettings[]>({
    queryKey: ["/api/facebook/pages"],
  });

  const createPageMutation = useMutation({
    mutationFn: async (data: InsertFacebookPageSettings) => {
      const response = await apiRequest("POST", "/api/facebook/pages", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/facebook/pages"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Úspech",
        description: "Facebook stránka bola úspešne pridaná",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Nepodarilo sa pridať Facebook stránku",
        variant: "destructive",
      });
    },
  });

  const deletePageMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/facebook/pages/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/facebook/pages"] });
      toast({
        title: "Úspech",
        description: "Facebook stránka bola odstránená",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa odstrániť Facebook stránku",
        variant: "destructive",
      });
    },
  });

  const togglePageMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/facebook/pages/${id}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/facebook/pages"] });
      toast({
        title: "Úspech",
        description: "Stav Facebook stránky bol zmenený",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa zmeniť stav Facebook stránky",
        variant: "destructive",
      });
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      pageId: "",
      pageName: "",
      accessToken: "",
      webhookSecret: "",
      isActive: true,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createPageMutation.mutate(values);
  };

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6 space-y-6">
          {/* Facebook Integration Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Facebook className="h-5 w-5 text-blue-600" />
                  <CardTitle className="text-2xl font-bold">Facebook Integrácia</CardTitle>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-facebook-page">
                      <Plus className="h-4 w-4 mr-2" />
                      Pridať Facebook stránku
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Pridať Facebook stránku</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="pageName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Názov stránky</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Moja Facebook stránka" 
                                  {...field} 
                                  data-testid="input-page-name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="pageId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Page ID</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="123456789012345" 
                                  {...field}
                                  data-testid="input-page-id"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="accessToken"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Page Access Token</FormLabel>
                              <FormControl>
                                <Input 
                                  type="password"
                                  placeholder="EAAG..." 
                                  {...field}
                                  data-testid="input-access-token"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="webhookSecret"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Webhook Secret (nepovinné)</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="my_webhook_secret" 
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-webhook-secret"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-end space-x-2">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsDialogOpen(false)}
                            data-testid="button-cancel-page"
                          >
                            Zrušiť
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createPageMutation.isPending}
                            data-testid="button-submit-page"
                          >
                            {createPageMutation.isPending ? "Pridáva sa..." : "Pridať stránku"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">Načítava sa...</div>
              ) : facebookPages.length === 0 ? (
                <div className="text-center py-12">
                  <Facebook className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Žiadne Facebook stránky</h3>
                  <p className="text-muted-foreground mb-4">
                    Pridajte svoju Facebook stránku pre správu postov, komentárov a správ.
                  </p>
                  <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-first-page">
                    <Plus className="h-4 w-4 mr-2" />
                    Pridať prvú stránku
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {facebookPages.map((page) => (
                    <Card key={page.id} className="p-4" data-testid={`card-facebook-page-${page.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                            <Facebook className="h-6 w-6 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg" data-testid={`text-page-name-${page.id}`}>
                              {page.pageName}
                            </h3>
                            <p className="text-sm text-muted-foreground" data-testid={`text-page-id-${page.id}`}>
                              ID: {page.pageId}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              {page.isActive ? (
                                <Badge variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Aktívna
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  <AlertCircle className="h-3 w-3 mr-1" />
                                  Neaktívna
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-xs">
                                Pridané: {new Date(page.createdAt!).toLocaleDateString('sk-SK')}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => togglePageMutation.mutate({ 
                              id: page.id, 
                              isActive: !page.isActive 
                            })}
                            disabled={togglePageMutation.isPending}
                            data-testid={`button-toggle-${page.id}`}
                          >
                            {page.isActive ? "Deaktivovať" : "Aktivovať"}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deletePageMutation.mutate(page.id)}
                            disabled={deletePageMutation.isPending}
                            data-testid={`button-delete-${page.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Help & Instructions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings2 className="h-5 w-5" />
                <span>Ako získať Facebook API údaje</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm text-muted-foreground">
                <div>
                  <h4 className="font-semibold text-foreground mb-2">1. Facebook Developers Console</h4>
                  <p>Choďte na <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">developers.facebook.com</a> a vytvorte si Facebook aplikáciu.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">2. Page Access Token</h4>
                  <p>V Graph API Explorer vygenerujte Page Access Token pre vašu Facebook stránku s oprávneniami: pages_manage_posts, pages_manage_engagement, pages_messaging.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">3. Page ID</h4>
                  <p>Page ID nájdete v nastaveniach vašej Facebook stránky alebo vo Facebook Insights.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">4. Webhook Secret</h4>
                  <p>Vytvorte si vlastný bezpečnostný kľúč pre webhook verifikáciu (nepovinné, ale odporúčané).</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}