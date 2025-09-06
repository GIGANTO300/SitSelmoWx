import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema } from "@shared/schema";
import type { Product, InsertProduct } from "@shared/schema";
import { Plus, Search, Edit, Trash2, Package, Euro, Image, Video, Globe, Ruler, Weight, Tag, Send, Users, Camera, MessageSquare, Zap, Star, Eye, Grid3x3, Grid2x2, List, LayoutGrid } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "@/components/ObjectUploader";
import { EmojiReactionPicker } from "@/components/EmojiReactionPicker";
import { HelpIcon, LabelWithHelp } from "@/components/help/HelpTooltip";
import type { UploadResult } from "@uppy/core";
import { z } from "zod";

// 🔥 BRUTÁLNA produktová schéma s live commerce features
const formSchema = z.object({
  name: z.string().min(1, "Názov je povinný"),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  reference: z.string().optional(),
  price: z.string().min(1, "Cena je povinná"),
  wholesalePrice: z.string().optional(),
  unitPrice: z.string().optional(),
  livePrice: z.string().optional(),
  active: z.boolean().default(true),
  available: z.boolean().default(true),
  showPrice: z.boolean().default(true),
  onlineOnly: z.boolean().default(false),
  stockQuantity: z.string().optional(),
  minimalQuantity: z.string().optional(),
  weight: z.string().optional(),
  width: z.string().optional(),
  height: z.string().optional(),
  depth: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  linkRewrite: z.string().optional(),
  liveCode: z.string().optional(),
  livePromo: z.string().optional(),
});

type ProductFormData = z.infer<typeof formSchema>;

export default function Products() {
  const [searchTerm, setSearchTerm] = useState("");
  const [gridView, setGridView] = useState<'compact' | 'normal' | 'large' | 'list'>('normal');
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [shareDialogProduct, setShareDialogProduct] = useState<Product | null>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [messengerTarget, setMessengerTarget] = useState<string>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 🗂️ Product Categories Mapping
  const productCategories: Record<string, string> = {
    '1': 'Šaty', '2': 'Šaty', '11': 'Šaty',
    '3': 'Blúzky', '7': 'Blúzky',
    '4': 'Nohavice', '9': 'Nohavice',
    '5': 'Kabáty', '8': 'Kabáty',
    '6': 'Doplnky', '10': 'Doplnky'
  };

  // 📋 Available Categories
  const categories = [
    { id: 'all', name: '🛍️ Všetky produkty' },
    { id: 'Šaty', name: '👗 Šaty' },
    { id: 'Blúzky', name: '👚 Blúzky' },
    { id: 'Nohavice', name: '👖 Nohavice' },
    { id: 'Kabáty', name: '🧥 Kabáty' },
    { id: 'Doplnky', name: '👜 Doplnky' }
  ];

  // 🔥 Fetch products with BRUTÁLNE optimalizácia
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    staleTime: 30000, // Cache for 30s for better performance
  });

  // 🗂️ Get customers for messenger sharing
  const { data: customers = [] } = useQuery<{id: string; name: string; profilePicUrl?: string; platform: string}[]>({
    queryKey: ["/api/customers"],
    enabled: !!shareDialogProduct,
  });

  // 📸 Get upload parameters for product images
  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/products/upload-image");
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  // 🚀 Handle image upload completion
  const handleImageUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    console.log("🚀 Image upload completed:", result);
    
    const uploadedUrls = (result.successful || []).map(file => {
      // Extract object path from upload URL
      const url = file.uploadURL;
      if (url) {
        // Convert GCS URL to our internal path format
        const urlParts = url.split('/');
        const objectName = urlParts[urlParts.length - 1].split('?')[0];
        return `/product-images/${objectName}`;
      }
      return null;
    }).filter(Boolean) as string[];

    if (uploadedUrls.length > 0) {
      setUploadedImages(prev => [...prev, ...uploadedUrls]);
      toast({
        title: "📸 Fotky nahrané!",
        description: `Úspešne nahraných ${uploadedUrls.length} brutálnych fotiek!`,
      });
    }
  };

  // 🗑️ Remove uploaded image
  const handleRemoveImage = (imageUrl: string) => {
    setUploadedImages(prev => prev.filter(img => img !== imageUrl));
  };

  // Form initialization
  const form = useForm<ProductFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      shortDescription: "",
      reference: "",
      price: "",
      active: true,
      available: true,
      showPrice: true,
      onlineOnly: false,
      stockQuantity: "0",
      minimalQuantity: "1",
      weight: "",
      width: "",
      height: "",
      depth: "",
      metaTitle: "",
      metaDescription: "",
      linkRewrite: "",
      liveCode: "",
      livePrice: "",
      livePromo: "",
    },
  });

  // 🔥 Create product mutation - BRUTÁLNY
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const productData = {
        ...data,
        price: parseFloat(data.price),
        wholesalePrice: data.wholesalePrice ? parseFloat(data.wholesalePrice) : null,
        unitPrice: data.unitPrice ? parseFloat(data.unitPrice) : null,
        livePrice: data.livePrice ? parseFloat(data.livePrice) : null,
        weight: data.weight ? parseFloat(data.weight) : null,
        width: data.width ? parseFloat(data.width) : null,
        height: data.height ? parseFloat(data.height) : null,
        depth: data.depth ? parseFloat(data.depth) : null,
        stockQuantity: data.stockQuantity ? parseInt(data.stockQuantity) : 0,
        minimalQuantity: data.minimalQuantity ? parseInt(data.minimalQuantity) : 1,
        images: uploadedImages, // Include images
        mainImageIndex: 0, // First image as main
      };
      const response = await apiRequest("POST", "/api/products", productData);
      return response.json();
    },
    onSuccess: (newProduct) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsDialogOpen(false);
      setEditingProduct(null);
      setUploadedImages([]);
      form.reset();
      toast({
        title: "🔥 BRUTÁLNE!",
        description: "Produkt vytvorený s maximálnou brutálnosťou!",
      });
    },
    onError: (error) => {
      console.error("Create product error:", error);
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa vytvoriť produkt",
        variant: "destructive",
      });
    },
  });

  // 📝 Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<ProductFormData> }) => {
      const productData = {
        ...data.updates,
        price: data.updates.price ? parseFloat(data.updates.price) : undefined,
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
      };
      const response = await apiRequest("PUT", `/api/products/${data.id}`, productData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsDialogOpen(false);
      setEditingProduct(null);
      setUploadedImages([]);
      form.reset();
      toast({
        title: "✅ Aktualizované!",
        description: "Produkt úspešne aktualizovaný",
      });
    },
    onError: () => {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa aktualizovať produkt",
        variant: "destructive",
      });
    },
  });

  // 🗑️ Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => {
      await apiRequest("DELETE", `/api/products/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "🗑️ Zmazané",
        description: "Produkt bol zmazaný",
      });
    },
    onError: () => {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa zmazať produkt",
        variant: "destructive",
      });
    },
  });

  // 📱 BRUTÁLNA messenger share funkcia
  const shareProductMutation = useMutation({
    mutationFn: async ({ productId, target, customMessage }: { productId: string; target: "all" | string[]; customMessage?: string }) => {
      const response = await apiRequest("POST", `/api/products/${productId}/share-messenger`, {
        customerIds: target,
        message: customMessage,
      });
      return response.json();
    },
    onSuccess: (result) => {
      setShareDialogProduct(null);
      toast({
        title: "🚀 BRUTÁLNE ODOSLANÉ!",
        description: `Produkt zdieľaný s ${result.totalCustomers} zákazníkmi!`,
      });
    },
    onError: () => {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa zdieľať produkt",
        variant: "destructive",
      });
    },
  });

  // Handle form submit
  const onSubmit = (data: ProductFormData) => {
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, updates: data });
    } else {
      createProductMutation.mutate(data);
    }
  };

  // Handle edit click
  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setUploadedImages(product.images || []);
    
    // Populate form with product data
    Object.keys(product).forEach((key) => {
      const value = product[key as keyof Product];
      if (key === "price" || key === "livePrice" || key === "wholesalePrice" || key === "unitPrice") {
        form.setValue(key as keyof ProductFormData, value ? value.toString() : "");
      } else if (key === "stockQuantity" || key === "minimalQuantity") {
        form.setValue(key as keyof ProductFormData, value ? value.toString() : "0");
      } else if (key === "weight" || key === "width" || key === "height" || key === "depth") {
        form.setValue(key as keyof ProductFormData, value ? value.toString() : "");
      } else if (typeof value === "string") {
        form.setValue(key as keyof ProductFormData, value || "");
      } else if (typeof value === "boolean") {
        form.setValue(key as keyof ProductFormData, value);
      }
    });
    
    setIsDialogOpen(true);
  };

  // Handle new product
  const handleNew = () => {
    setEditingProduct(null);
    setUploadedImages([]);
    form.reset();
    setIsDialogOpen(true);
  };

  // Filter products
  const filteredProducts = products.filter(product => {
    const productCategory = productCategories[product.id || ''] || 'Ostatné';
    const categoryMatch = selectedCategory === 'all' || productCategory === selectedCategory;
    const searchMatch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.liveCode?.toLowerCase().includes(searchTerm.toLowerCase());
    return categoryMatch && searchMatch;
  });

  return (
    <div className="flex h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* 🔥 BRUTÁLNY Header */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold flex items-center">
                    <Package className="mr-3 h-8 w-8" />
                    🔥 BRUTÁLNE PRODUKTY
                  </h1>
                  <p className="text-purple-100 mt-2 text-lg">
                    Live commerce produktový manažment s messenger integráciou
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge variant="secondary" className="px-4 py-2 text-lg">
                    <Star className="mr-2 h-5 w-5 text-yellow-500" />
                    {products.length} produktov
                  </Badge>
                  <Link href="/products/new">
                    <Button 
                      size="lg" 
                      className="bg-white text-purple-600 hover:bg-purple-50 font-bold"
                      data-testid="add-brutal-product-button"
                    >
                      <Plus className="mr-2 h-5 w-5" />
                      BRUTÁLNY PRODUKT
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* 🔍 Search and Filter */}
            <Card>
              <CardContent className="p-6">
                <div className="flex gap-4 items-center">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="🔍 Hľadať produkty (názov, referencia, live kód)..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 text-lg"
                    />
                  </div>
                  
                  {/* 🗂️ Category Filter */}
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="Vyber kategóriu" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {/* Grid View Selector */}
                  <div className="flex gap-1 p-1 rounded-lg bg-gradient-to-r from-purple-100 to-blue-100">
                    <Button
                      variant={gridView === 'compact' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setGridView('compact')}
                      className={gridView === 'compact' ? 'bg-purple-600' : ''}
                      title="Kompaktné zobrazenie (6 stĺpcov)"
                    >
                      <Grid3x3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={gridView === 'normal' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setGridView('normal')}
                      className={gridView === 'normal' ? 'bg-purple-600' : ''}
                      title="Normálne zobrazenie (4-5 stĺpcov)"
                    >
                      <Grid2x2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={gridView === 'large' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setGridView('large')}
                      className={gridView === 'large' ? 'bg-purple-600' : ''}
                      title="Veľké zobrazenie (3 stĺpce)"
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={gridView === 'list' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setGridView('list')}
                      className={gridView === 'list' ? 'bg-purple-600' : ''}
                      title="Zoznamové zobrazenie"
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  {/* Product count */}
                  <Badge variant="secondary" className="px-3 py-1.5">
                    {filteredProducts.length} produktov
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* 📦 Products Grid - BRUTÁLNE */}
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
                <p className="mt-4 text-lg text-gray-600">Načítavam brutálne produkty...</p>
              </div>
            ) : (
              <div className={`
                ${gridView === 'list' ? 'space-y-4' : 'grid'}
                ${gridView === 'compact' ? 'gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7' : ''}
                ${gridView === 'normal' ? 'gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : ''}
                ${gridView === 'large' ? 'gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : ''}
              `}>
                {filteredProducts.map((product) => (
                  gridView === 'list' ? (
                    // List View Layout
                    <Card key={product.id} className="group hover:shadow-xl transition-all duration-300 p-4">
                      <div className="flex gap-4">
                        {/* Image */}
                        <div className="w-32 h-32 flex-shrink-0">
                          {(product.images && product.images.length > 0) ? (
                            <div className="relative w-full h-full rounded-lg overflow-hidden bg-gradient-to-br from-purple-100 to-blue-100">
                              <img
                                src={product.images[product.mainImageIndex || 0]}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-lg bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                              <Camera className="h-8 w-8 text-gray-400" />
                            </div>
                          )}
                        </div>
                        
                        {/* Content */}
                        <div className="flex-1 flex justify-between">
                          <div className="space-y-1">
                            <h3 className="font-bold text-lg group-hover:text-purple-600 transition-colors">
                              {product.name}
                            </h3>
                            {product.shortDescription && (
                              <p className="text-gray-600 text-sm">
                                {product.shortDescription}
                              </p>
                            )}
                            <div className="flex gap-2 mt-2">
                              {product.liveCode && (
                                <Badge variant="destructive" className="text-xs">
                                  🔥 {product.liveCode}
                                </Badge>
                              )}
                              {product.reference && (
                                <Badge variant="outline" className="text-xs">
                                  {product.reference}
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          {/* Price and Actions */}
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <div className="text-2xl font-bold text-green-600">€{product.price}</div>
                              {product.livePrice && product.livePrice !== product.price && (
                                <div className="text-sm text-red-600 font-semibold">
                                  🔥 Live: €{product.livePrice}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Link href={`/products/${product.id}/edit`}>
                                <Button size="sm" variant="outline">
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant={product.active ? 'default' : 'secondary'}
                                onClick={async () => {
                                  try {
                                    await apiRequest("PUT", `/api/products/${product.id}`, {
                                      ...product,
                                      active: !product.active
                                    });
                                    queryClient.invalidateQueries({ queryKey: ["/api/products"] });
                                    toast({
                                      title: product.active ? "🔴 Produkt deaktivovaný" : "🟢 Produkt aktivovaný",
                                      description: `${product.name} je teraz ${!product.active ? "aktívny" : "neaktívny"}`,
                                    });
                                  } catch (error) {
                                    toast({
                                      title: "❌ Chyba",
                                      description: "Nepodarilo sa zmeniť status produktu",
                                      variant: "destructive",
                                    });
                                  }
                                }}
                              >
                                <Zap className={`h-4 w-4 ${product.active ? 'text-green-500' : ''}`} />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ) : (
                    // Grid View Layout (compact/normal/large)
                    <Card key={product.id} className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                    <CardHeader className="pb-3">
                      {/* Product Image Gallery */}
                      {(product.images && product.images.length > 0) ? (
                        <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-purple-100 to-blue-100">
                          <img
                            src={product.images && product.images.length > 0 ? product.images[product.mainImageIndex || 0] : "/placeholder-product.jpg"}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.parentElement?.classList.add('bg-gray-200');
                            }}
                          />
                          {product.liveCode && (
                            <div className="absolute bottom-2 left-2 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                              🔥 {product.liveCode}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="aspect-square rounded-lg bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                          <Camera className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-bold text-lg line-clamp-2 group-hover:text-purple-600 transition-colors">
                            {product.name}
                          </h3>
                          {product.shortDescription && (
                            <p className="text-gray-600 text-sm line-clamp-2 mt-1">
                              {product.shortDescription}
                            </p>
                          )}
                        </div>

                        {/* Price Section */}
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-2xl font-bold text-green-600">
                              €{product.price}
                            </div>
                            {product.livePrice && product.livePrice !== product.price && (
                              <div className="text-sm text-red-600 font-semibold">
                                🔥 Live: €{product.livePrice}
                              </div>
                            )}
                          </div>
                          
                          {/* Status Badges */}
                          <div className="flex flex-col items-end space-y-1">
                            <button
                              onClick={async () => {
                                try {
                                  await apiRequest("PUT", `/api/products/${product.id}`, {
                                    ...product,
                                    active: !product.active
                                  });
                                  queryClient.invalidateQueries({ queryKey: ["/api/products"] });
                                  toast({
                                    title: product.active ? "🔴 Produkt deaktivovaný" : "🟢 Produkt aktivovaný",
                                    description: `${product.name} je teraz ${!product.active ? "aktívny" : "neaktívny"}`,
                                  });
                                } catch (error) {
                                  toast({
                                    title: "❌ Chyba",
                                    description: "Nepodarilo sa zmeniť status produktu",
                                    variant: "destructive",
                                  });
                                }
                              }}
                            >
                              {product.active ? (
                                <Badge className="bg-green-100 text-green-800 cursor-pointer hover:bg-green-200">
                                  <Zap className="w-3 h-3 mr-1" />
                                  AKTÍVNY
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="cursor-pointer hover:bg-gray-200">
                                  NEAKTÍVNY
                                </Badge>
                              )}
                            </button>
                            
                            {product.stockQuantity <= 0 && (
                              <Badge variant="destructive" className="text-xs">
                                VYPREDANÉ
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Product Info */}
                        <div className="text-sm text-gray-500 space-y-1">
                          {product.reference && (
                            <div>📦 Referencia: {product.reference}</div>
                          )}
                          <div>📊 Sklad: {product.stockQuantity}</div>
                          {product.livePromo && (
                            <div className="text-purple-600 font-semibold">
                              🎯 {product.livePromo}
                            </div>
                          )}
                        </div>

                        {/* 🔥 BRUTÁLNE Action Buttons */}
                        <div className="flex space-x-2 pt-3">
                          <Link href={`/products/${product.id}/edit`} asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Upraviť
                            </Button>
                          </Link>
                          
                          <Button
                            size="sm"
                            onClick={() => setShareDialogProduct(product)}
                            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Poslať
                          </Button>

                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Zmazať produkt?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Naozaj chcete zmazať produkt "{product.name}"? Táto akcia sa nedá vrátiť.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Zrušiť</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteProductMutation.mutate(product.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Zmazať
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>

                        {/* 🎭 Product Emoji Reakcie */}
                        <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
                          <EmojiReactionPicker
                            targetType="product"
                            targetId={product.id}
                            size="sm"
                            showCounts={true}
                            className="justify-center"
                            onReactionChange={(action, emoji) => {
                              console.log(`🎭 Product reaction ${action}:`, { 
                                productId: product.id, 
                                productName: product.name,
                                emoji 
                              });
                              toast({
                                title: `${action === 'added' ? '➕' : '➖'} ${emoji}`,
                                description: `Reakcia na produkt ${product.name}`,
                              });
                            }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  ))
                )}
              </div>
            )}

            {filteredProducts.length === 0 && !isLoading && (
              <Card>
                <CardContent className="text-center py-12">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Žiadne produkty</h3>
                  <p className="text-gray-500">
                    {searchTerm ? "Nenašli sa žiadne produkty pre váš vyhľadávací výraz." : "Začnite pridaním vášho prvého produktu."}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 📱 Messenger Share Dialog - BRUTÁLNE */}
            {shareDialogProduct && (
              <AlertDialog open={!!shareDialogProduct} onOpenChange={() => setShareDialogProduct(null)}>
                <AlertDialogContent className="max-w-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center text-xl">
                      <MessageSquare className="mr-2 h-6 w-6 text-purple-600" />
                      🚀 BRUTÁLNE Zdieľať Produkt
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-4">
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <h4 className="font-semibold text-purple-800">{shareDialogProduct.name}</h4>
                          <p className="text-purple-600">€{shareDialogProduct.price}</p>
                          {shareDialogProduct.liveCode && (
                            <Badge className="mt-2 bg-purple-600">
                              🔥 {shareDialogProduct.liveCode}
                            </Badge>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Komu poslať:</label>
                          <Select value={messengerTarget} onValueChange={setMessengerTarget}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-60 overflow-y-auto">
                              <SelectItem value="all">
                                <div className="flex items-center">
                                  <Users className="mr-2 h-4 w-4" />
                                  Všetkým zákazníkom ({customers.length})
                                </div>
                              </SelectItem>
                              <Separator className="my-2" />
                              {customers.map((customer) => (
                                <SelectItem key={customer.id} value={customer.id}>
                                  <div className="flex items-center space-x-2">
                                    {customer.profilePicUrl ? (
                                      <img 
                                        src={customer.profilePicUrl} 
                                        alt={customer.name}
                                        className="w-6 h-6 rounded-full object-cover" 
                                      />
                                    ) : (
                                      <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                                        <Users className="w-3 h-3 text-purple-600" />
                                      </div>
                                    )}
                                    <span className="truncate">{customer.name}</span>
                                    <Badge variant="outline" className="ml-auto text-xs">
                                      {customer.platform}
                                    </Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          {customers.length === 0 && (
                            <p className="text-sm text-gray-500">
                              📄 Žiadni zákazníci sa nenačítali
                            </p>
                          )}
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Zrušiť</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => shareProductMutation.mutate({
                        productId: shareDialogProduct.id,
                        target: messengerTarget === "all" ? "all" : [messengerTarget],
                      })}
                      className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                      disabled={shareProductMutation.isPending || (messengerTarget !== "all" && !customers.find(c => c.id === messengerTarget))}
                    >
                      {shareProductMutation.isPending ? (
                        <>⏳ Odosielam...</>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          🚀 BRUTÁLNE Poslať!
                        </>
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </main>
      </div>
    </div>
  );

  // 📝 Product Form Dialog Component - MAXIMÁLNE BRUTÁLNY
  function ProductFormDialog() {
    return (
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center">
            <Package className="mr-2 h-6 w-6 text-purple-600" />
            {editingProduct ? "📝 Upraviť brutálny produkt" : "➕ Nový brutálny produkt"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="basic" className="flex items-center">
                  <Package className="mr-1 h-4 w-4" />
                  Základné
                </TabsTrigger>
                <TabsTrigger value="images" className="flex items-center">
                  <Camera className="mr-1 h-4 w-4" />
                  🔥 Fotky
                </TabsTrigger>
                <TabsTrigger value="pricing" className="flex items-center">
                  <Euro className="mr-1 h-4 w-4" />
                  Ceny
                </TabsTrigger>
                <TabsTrigger value="shipping" className="flex items-center">
                  <Ruler className="mr-1 h-4 w-4" />
                  Rozmery
                </TabsTrigger>
                <TabsTrigger value="seo" className="flex items-center">
                  <Globe className="mr-1 h-4 w-4" />
                  SEO & Live
                </TabsTrigger>
              </TabsList>

              {/* 📦 Basic Info Tab */}
              <TabsContent value="basic" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel className="text-lg font-semibold">🏷️ Názov produktu *</FormLabel>
                        <FormControl>
                          <Input placeholder="Brutálny názov produktu..." {...field} className="text-lg" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📦 Referencia/SKU</FormLabel>
                        <FormControl>
                          <Input placeholder="PROD-001" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="liveCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-purple-600 font-semibold">🔥 Live Code</FormLabel>
                        <FormControl>
                          <Input placeholder="LIVE001" {...field} className="border-purple-300" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="shortDescription"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>📝 Krátky popis</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Stručný a výstižný popis produktu..."
                            rows={2}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>📄 Detailný popis</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Detailný popis produktu s všetkými brutálnymi vlastnosťami..."
                            rows={4}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="stockQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📊 Skladové množstvo</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="minimalQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📦 Minimálne množstvo</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Status Switches */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <FormField
                    control={form.control}
                    name="active"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormLabel>⚡ Aktívny</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="available"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormLabel>✅ Dostupný</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="showPrice"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormLabel>💰 Zobraziť cenu</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="onlineOnly"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormLabel>🌐 Iba online</FormLabel>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              {/* 📸 BRUTÁLNA Images Tab */}
              <TabsContent value="images" className="space-y-6">
                <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg">
                  <h3 className="text-xl font-bold mb-4 flex items-center">
                    <Camera className="mr-2 h-6 w-6 text-purple-600" />
                    🔥 BRUTÁLNA Fotogaléria
                  </h3>
                  
                  <ObjectUploader
                    maxNumberOfFiles={10}
                    maxFileSize={10485760}
                    onGetUploadParameters={handleGetUploadParameters}
                    onComplete={handleImageUploadComplete}
                    buttonClassName="w-full"
                  >
                    📸 Nahrať brutálne fotky (max 10)
                  </ObjectUploader>
                  
                  {/* Display uploaded images */}
                  {uploadedImages.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="font-semibold">Nahrané obrázky:</h4>
                      <div className="grid grid-cols-4 gap-2">
                        {uploadedImages.map((img, index) => (
                          <div key={index} className="relative group">
                            <img 
                              src={img} 
                              alt={`Produkt ${index + 1}`} 
                              className="w-full h-20 object-cover rounded"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(img)}
                              className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="mt-4 text-sm text-gray-600">
                    💡 <strong>Tip:</strong> Prvá fotka bude hlavný obrázok. Ťahaj a pusť súbory priamo sem!
                  </div>
                </div>
              </TabsContent>

              {/* 💰 Pricing Tab */}
              <TabsContent value="pricing" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-semibold">💰 Základná cena * €</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} className="text-lg" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="livePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-red-600 font-semibold">🔥 Live cena €</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} className="border-red-300" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="wholesalePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>🏪 Veľkoobchodná cena €</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="unitPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📦 Jednotková cena €</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="livePromo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-purple-600 font-semibold">🎯 Live promo text</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Špeciálny promo text pre live vysielanie..."
                          rows={2}
                          {...field}
                          className="border-purple-300"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </TabsContent>

              {/* 📏 Dimensions Tab */}
              <TabsContent value="shipping" className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>⚖️ Hmotnosť (kg)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.001" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="width"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📏 Šírka (cm)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📐 Výška (cm)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="depth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📦 Hĺbka (cm)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              {/* 🌐 SEO & Live Tab */}
              <TabsContent value="seo" className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <FormField
                    control={form.control}
                    name="metaTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>🏷️ Meta Title (SEO)</FormLabel>
                        <FormControl>
                          <Input placeholder="SEO optimalizovaný titul..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="metaDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📝 Meta Description (SEO)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="SEO popis pre vyhľadávače..."
                            rows={2}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="linkRewrite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>🔗 URL slug</FormLabel>
                        <FormControl>
                          <Input placeholder="seo-friendly-url-slug" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>
            </Tabs>

            {/* 🚀 Submit Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  setEditingProduct(null);
                  setUploadedImages([]);
                  form.reset();
                }}
              >
                Zrušiť
              </Button>
              <Button
                type="submit"
                disabled={createProductMutation.isPending || updateProductMutation.isPending}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8"
              >
                {createProductMutation.isPending || updateProductMutation.isPending ? (
                  <>⏳ Ukladám...</>
                ) : editingProduct ? (
                  <>✅ Aktualizovať produkt</>
                ) : (
                  <>🔥 Vytvoriť brutálny produkt!</>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    );
  }
}