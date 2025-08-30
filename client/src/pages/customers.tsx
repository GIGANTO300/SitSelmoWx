import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCustomerSchema } from "@shared/schema";
import type { Customer, InsertCustomer } from "@shared/schema";
import {
  Plus,
  Search,
  MessageSquare,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  Edit,
  Send,
  Users,
  Facebook,
  Instagram,
  MessageCircle,
  User,
  Tag,
  Calendar,
  Euro,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const formSchema = insertCustomerSchema.extend({
  tags: z.string().optional(),
});

const messagingFormSchema = z.object({
  message: z.string().min(1, "Správa je povinná"),
  platform: z.string().min(1, "Vyberte platformu"),
});

const bulkMessagingSchema = z.object({
  message: z.string().min(1, "Správa je povinná"),
  platforms: z.array(z.string()).min(1, "Vyberte aspoň jednu platformu"),
  targetTags: z.array(z.string()).optional(),
});

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isMessageDialogOpen, setIsMessageDialogOpen] = useState(false);
  const [isBulkMessageDialogOpen, setIsBulkMessageDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: customers = [], isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const createForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      postalCode: "",
      country: "SK",
      platform: "facebook",
      socialHandle: "",
      source: "",
      notes: "",
      tags: "",
      allowsMessaging: true,
      preferredContactMethod: "messenger",
    },
  });

  const editForm = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const messageForm = useForm<z.infer<typeof messagingFormSchema>>({
    resolver: zodResolver(messagingFormSchema),
    defaultValues: {
      message: "",
      platform: "messenger",
    },
  });

  const bulkMessageForm = useForm<z.infer<typeof bulkMessagingSchema>>({
    resolver: zodResolver(bulkMessagingSchema),
    defaultValues: {
      message: "",
      platforms: [],
      targetTags: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertCustomer) => {
      const response = await apiRequest("POST", "/api/customers", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({
        title: "Úspech",
        description: "Zákazník bol úspešne vytvorený",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa vytvoriť zákazníka",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<Customer>;
    }) => {
      const response = await apiRequest("PUT", `/api/customers/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setIsEditDialogOpen(false);
      setSelectedCustomer(null);
      toast({
        title: "Úspech",
        description: "Zákazník bol úspešne upravený",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa upraviť zákazníka",
        variant: "destructive",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({
      customerId,
      message,
      platform,
    }: {
      customerId: string;
      message: string;
      platform: string;
    }) => {
      const response = await apiRequest(
        "POST",
        `/api/customers/${customerId}/message`,
        {
          message,
          platform,
        },
      );
      return response.json();
    },
    onSuccess: () => {
      setIsMessageDialogOpen(false);
      messageForm.reset();
      toast({
        title: "Úspech",
        description: "Správa bola odoslaná",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa odoslať správu",
        variant: "destructive",
      });
    },
  });

  const sendBulkMessageMutation = useMutation({
    mutationFn: async (data: z.infer<typeof bulkMessagingSchema>) => {
      const response = await apiRequest(
        "POST",
        "/api/customers/bulk-message",
        data,
      );
      return response.json();
    },
    onSuccess: () => {
      setIsBulkMessageDialogOpen(false);
      bulkMessageForm.reset();
      toast({
        title: "Úspech",
        description: "Hromadná správa bola spustená",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa spustiť hromadnú správu",
        variant: "destructive",
      });
    },
  });

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone?.includes(searchTerm) ||
      customer.socialHandle?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlatform =
      filterPlatform === "all" || customer.platform === filterPlatform;
    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "active" && customer.isActive !== false) ||
      (filterStatus === "inactive" && customer.isActive === false);
    return matchesSearch && matchesPlatform && matchesStatus;
  });

  const onCreateSubmit = (values: z.infer<typeof formSchema>) => {
    const tagsArray = values.tags
      ? values.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [];
    const { tags, ...customerData } = values;
    createMutation.mutate({ ...customerData, tags: tagsArray });
  };

  const onEditSubmit = (values: z.infer<typeof formSchema>) => {
    if (!selectedCustomer) return;
    const tagsArray = values.tags
      ? values.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [];
    const { tags, ...customerData } = values;
    updateMutation.mutate({
      id: selectedCustomer.id,
      data: { ...customerData, tags: tagsArray, updatedAt: new Date() },
    });
  };

  const onMessageSubmit = (values: z.infer<typeof messagingFormSchema>) => {
    if (!selectedCustomer) return;
    sendMessageMutation.mutate({
      customerId: selectedCustomer.id,
      message: values.message,
      platform: values.platform,
    });
  };

  const onBulkMessageSubmit = (values: z.infer<typeof bulkMessagingSchema>) => {
    sendBulkMessageMutation.mutate(values);
  };

  const openEditDialog = (customer: Customer) => {
    setSelectedCustomer(customer);
    editForm.reset({
      name: customer.name,
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      city: customer.city || "",
      postalCode: customer.postalCode || "",
      country: customer.country || "SK",
      platform: customer.platform || "facebook",
      socialHandle: customer.socialHandle || "",
      source: customer.source || "",
      notes: customer.notes || "",
      tags: customer.tags?.join(", ") || "",
      allowsMessaging: customer.allowsMessaging ?? true,
      preferredContactMethod: customer.preferredContactMethod || "messenger",
    });
    setIsEditDialogOpen(true);
  };

  const openMessageDialog = (customer: Customer) => {
    setSelectedCustomer(customer);
    messageForm.reset({
      message: "",
      platform: customer.preferredContactMethod || "messenger",
    });
    setIsMessageDialogOpen(true);
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "facebook":
        return <Facebook className="h-4 w-4 text-blue-600" />;
      case "instagram":
        return <Instagram className="h-4 w-4 text-pink-600" />;
      case "whatsapp":
        return <MessageCircle className="h-4 w-4 text-green-600" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  const getPlatformBadgeColor = (platform: string) => {
    switch (platform) {
      case "facebook":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "instagram":
        return "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300";
      case "whatsapp":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6 space-y-6">
          {/* Header & Actions */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Zákazníci</h1>
              <p className="text-muted-foreground mt-1">
                Komplexná správa zákazníkov s možnosťou komunikácie cez
                Facebook, Instagram a WhatsApp
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Dialog
                open={isBulkMessageDialogOpen}
                onOpenChange={setIsBulkMessageDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" data-testid="button-bulk-message">
                    <Send className="h-4 w-4 mr-2" />
                    Hromadná správa
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Hromadná správa zákazníkom</DialogTitle>
                  </DialogHeader>
                  <Form {...bulkMessageForm}>
                    <form
                      onSubmit={bulkMessageForm.handleSubmit(
                        onBulkMessageSubmit,
                      )}
                      className="space-y-4"
                    >
                      <FormField
                        control={bulkMessageForm.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Správa</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Napíšte správu pre zákazníkov..."
                                rows={4}
                                {...field}
                                data-testid="textarea-bulk-message"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={bulkMessageForm.control}
                        name="platforms"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Platformy</FormLabel>
                            <div className="space-y-2">
                              {["facebook", "instagram", "whatsapp"].map(
                                (platform) => (
                                  <label
                                    key={platform}
                                    className="flex items-center space-x-2"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={field.value?.includes(platform)}
                                      onChange={(e) => {
                                        const newValue = e.target.checked
                                          ? [...(field.value || []), platform]
                                          : (field.value || []).filter(
                                              (p) => p !== platform,
                                            );
                                        field.onChange(newValue);
                                      }}
                                      data-testid={`checkbox-platform-${platform}`}
                                    />
                                    <span className="capitalize">
                                      {platform}
                                    </span>
                                  </label>
                                ),
                              )}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsBulkMessageDialogOpen(false)}
                          data-testid="button-cancel-bulk-message"
                        >
                          Zrušiť
                        </Button>
                        <Button
                          type="submit"
                          disabled={sendBulkMessageMutation.isPending}
                          data-testid="button-send-bulk-message"
                        >
                          {sendBulkMessageMutation.isPending
                            ? "Odosielam..."
                            : "Odoslať"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>

              <Dialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button data-testid="button-add-customer">
                    <Plus className="h-4 w-4 mr-2" />
                    Pridať zákazníka
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Nový zákazník</DialogTitle>
                  </DialogHeader>
                  <Form {...createForm}>
                    <form
                      onSubmit={createForm.handleSubmit(onCreateSubmit)}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={createForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Meno *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Jan Novák"
                                  {...field}
                                  data-testid="input-customer-name"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={createForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder="jan@example.com"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-email"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={createForm.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Telefón</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="+421 900 123 456"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-phone"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={createForm.control}
                          name="platform"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Platforma</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value || "facebook"}
                              >
                                <FormControl>
                                  <SelectTrigger data-testid="select-customer-platform">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="facebook">
                                    Facebook
                                  </SelectItem>
                                  <SelectItem value="instagram">
                                    Instagram
                                  </SelectItem>
                                  <SelectItem value="whatsapp">
                                    WhatsApp
                                  </SelectItem>
                                  <SelectItem value="direct">Priamo</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={createForm.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Adresa</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Hlavná 123"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-address"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={createForm.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Mesto</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Bratislava"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-city"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={createForm.control}
                          name="postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>PSČ</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="81101"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-postal-code"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={createForm.control}
                          name="socialHandle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Social Handle</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="@jannovak"
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-social-handle"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={createForm.control}
                          name="source"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Zdroj</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="facebook_post, instagram_story..."
                                  {...field}
                                  value={field.value || ""}
                                  data-testid="input-customer-source"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={createForm.control}
                        name="tags"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tagy (oddelené čiarkami)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="vip, pravidelný, nový..."
                                {...field}
                                value={field.value || ""}
                                data-testid="input-customer-tags"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={createForm.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Poznámky</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Interné poznámky o zákazníkovi..."
                                rows={3}
                                {...field}
                                value={field.value || ""}
                                data-testid="textarea-customer-notes"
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
                          onClick={() => setIsCreateDialogOpen(false)}
                          data-testid="button-cancel-customer"
                        >
                          Zrušiť
                        </Button>
                        <Button
                          type="submit"
                          disabled={createMutation.isPending}
                          data-testid="button-submit-customer"
                        >
                          {createMutation.isPending
                            ? "Vytvára sa..."
                            : "Vytvoriť zákazníka"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Filters & Search */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Hľadať zákazníka..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-customers"
                  />
                </div>
                <Select
                  value={filterPlatform}
                  onValueChange={setFilterPlatform}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Všetky platformy</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="direct">Priamo</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Všetci</SelectItem>
                    <SelectItem value="active">Aktívni</SelectItem>
                    <SelectItem value="inactive">Neaktívni</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Customers List */}
          <div className="grid gap-4">
            {isLoading ? (
              <div className="text-center py-8">Načítava sa...</div>
            ) : filteredCustomers.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    Žiadni zákazníci
                  </h3>
                  <p className="text-muted-foreground">
                    {searchTerm ||
                    filterPlatform !== "all" ||
                    filterStatus !== "all"
                      ? "Neboli nájdení žiadni zákazníci vyhovujúci filtrom."
                      : "Začnite pridaním prvého zákazníka alebo zákazníci sa objavia automaticky z Facebook komentárov a správ."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredCustomers.map((customer) => (
                <Card
                  key={customer.id}
                  className="p-4"
                  data-testid={`card-customer-${customer.id}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold text-lg overflow-hidden">
                        {customer.profilePicUrl ? (
                          <img
                            src={customer.profilePicUrl}
                            alt={customer.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              // Fallback ak sa fotka nenačíta
                              e.currentTarget.style.display = "none";
                              const fallback = e.currentTarget
                                .nextElementSibling as HTMLElement;
                              if (fallback) {
                                fallback.style.display = "flex";
                              }
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-full h-full flex items-center justify-center ${customer.profilePicUrl ? "hidden" : ""}`}
                        >
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3
                            className="font-semibold text-lg"
                            data-testid={`text-customer-name-${customer.id}`}
                          >
                            {customer.name}
                          </h3>
                          <Badge
                            className={getPlatformBadgeColor(
                              customer.platform || "direct",
                            )}
                            data-testid={`badge-platform-${customer.id}`}
                          >
                            {getPlatformIcon(customer.platform || "direct")}
                            <span className="ml-1 capitalize">
                              {customer.platform || "Direct"}
                            </span>
                          </Badge>
                          {customer.isActive !== false ? (
                            <Badge
                              variant="default"
                              className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            >
                              Aktívny
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Neaktívny</Badge>
                          )}
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-1">
                          {customer.email && (
                            <div className="flex items-center space-x-1">
                              <Mail className="h-3 w-3" />
                              <span>{customer.email}</span>
                            </div>
                          )}
                          {customer.phone && (
                            <div className="flex items-center space-x-1">
                              <Phone className="h-3 w-3" />
                              <span>{customer.phone}</span>
                            </div>
                          )}
                          {customer.city && (
                            <div className="flex items-center space-x-1">
                              <MapPin className="h-3 w-3" />
                              <span>{customer.city}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-1">
                          <div className="flex items-center space-x-1">
                            <ShoppingBag className="h-3 w-3" />
                            <span>{customer.totalOrders || 0} objednávok</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Euro className="h-3 w-3" />
                            <span>{customer.totalSpent || "0.00"} €</span>
                          </div>
                          {customer.source && (
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>Zdroj: {customer.source}</span>
                            </div>
                          )}
                        </div>

                        {customer.tags && customer.tags.length > 0 && (
                          <div className="flex items-center space-x-2 mt-2">
                            <Tag className="h-3 w-3 text-muted-foreground" />
                            <div className="flex flex-wrap gap-1">
                              {customer.tags.map((tag, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs"
                                  data-testid={`tag-${customer.id}-${index}`}
                                >
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {customer.psid && (
                          <div className="flex items-center space-x-1 text-xs text-muted-foreground mt-1">
                            <MessageSquare className="h-3 w-3" />
                            <span>
                              PSID: {customer.psid.substring(0, 8)}...
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {customer.allowsMessaging !== false && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openMessageDialog(customer)}
                          data-testid={`button-message-${customer.id}`}
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditDialog(customer)}
                        data-testid={`button-edit-${customer.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Individual Message Dialog */}
          <Dialog
            open={isMessageDialogOpen}
            onOpenChange={setIsMessageDialogOpen}
          >
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  Poslať správu - {selectedCustomer?.name}
                </DialogTitle>
              </DialogHeader>
              <Form {...messageForm}>
                <form
                  onSubmit={messageForm.handleSubmit(onMessageSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={messageForm.control}
                    name="platform"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Platforma</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-message-platform">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="messenger">Messenger</SelectItem>
                            <SelectItem value="instagram">
                              Instagram DM
                            </SelectItem>
                            <SelectItem value="whatsapp">WhatsApp</SelectItem>
                            <SelectItem value="email">Email</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={messageForm.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Správa</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Napíšte správu..."
                            rows={4}
                            {...field}
                            data-testid="textarea-individual-message"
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
                      onClick={() => setIsMessageDialogOpen(false)}
                      data-testid="button-cancel-message"
                    >
                      Zrušiť
                    </Button>
                    <Button
                      type="submit"
                      disabled={sendMessageMutation.isPending}
                      data-testid="button-send-message"
                    >
                      {sendMessageMutation.isPending
                        ? "Odosielam..."
                        : "Odoslať"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          {/* Edit Customer Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  Upraviť zákazníka - {selectedCustomer?.name}
                </DialogTitle>
              </DialogHeader>
              <Form {...editForm}>
                <form
                  onSubmit={editForm.handleSubmit(onEditSubmit)}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={editForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Meno *</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              data-testid="input-edit-customer-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-edit-customer-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={editForm.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Poznámky</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={3}
                            {...field}
                            value={field.value || ""}
                            data-testid="textarea-edit-customer-notes"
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
                      onClick={() => setIsEditDialogOpen(false)}
                      data-testid="button-cancel-edit-customer"
                    >
                      Zrušiť
                    </Button>
                    <Button
                      type="submit"
                      disabled={updateMutation.isPending}
                      data-testid="button-submit-edit-customer"
                    >
                      {updateMutation.isPending
                        ? "Ukladá sa..."
                        : "Uložiť zmeny"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
