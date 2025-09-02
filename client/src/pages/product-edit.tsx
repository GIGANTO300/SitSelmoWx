import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Camera, Save, Package, Euro, Ruler, Globe, Sparkles, Eye, Search, Image, Video } from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { RichTextEditor } from "@/components/RichTextEditor";
import { MediaUploader } from "@/components/MediaUploader";
import { SEOOptimizer } from "@/components/SEOOptimizer";
import type { Product } from "@shared/schema";
import { ProductDescriptionEnhancer } from '@/components/ProductDescriptionEnhancer';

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

export default function ProductEdit() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/products/:id/edit");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [seoData, setSeoData] = useState<any>({}); 
  const [richContent, setRichContent] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const productId = params?.id;

  const form = useForm<ProductFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "",
      active: true,
      available: true,
      showPrice: true,
      stockQuantity: "0",
      minimalQuantity: "1",
    },
  });

  // Load product data
  const { data: product, isLoading } = useQuery<Product>({
    queryKey: [`/api/products/${productId}`],
    enabled: !!productId,
  });

  // Initialize data when product loads
  useEffect(() => {
    if (product) {
      // Populate form
      Object.keys(product).forEach((key) => {
        const value = product[key as keyof Product];
        if (value !== null && value !== undefined) {
          form.setValue(key as keyof ProductFormData, String(value));
        }
      });
      
      // Initialize media
      setUploadedImages(product.images || []);
      
      // Initialize rich content
      setRichContent(product.description || '');
      
      // Initialize SEO data
      setSeoData({
        title: product.metaTitle || product.name,
        description: product.metaDescription || product.shortDescription,
        keywords: [],
        slug: product.linkRewrite || '',
        focusKeyword: '',
        content: product.description || '',
        altTexts: []
      });
    }
  }, [product, form]);

  // Populate form when product loads
  useEffect(() => {
    if (product) {
      setUploadedImages(product.images || (product.imageUrl ? [product.imageUrl] : []));
      
      // Populate form with product data
      Object.keys(product).forEach((key) => {
        const value = product[key as keyof Product];
        if (key === "price" || key === "livePrice" || key === "wholesalePrice" || key === "unitPrice") {
          form.setValue(key as keyof ProductFormData, value ? value.toString() : "");
        } else if (key === "stockQuantity" || key === "minimalQuantity") {
          form.setValue(key as keyof ProductFormData, value ? value.toString() : "0");
        } else if (key === "weight" || key === "width" || key === "height" || key === "depth") {
          form.setValue(key as keyof ProductFormData, value ? value.toString() : "");
        } else if (typeof value === "string" || typeof value === "boolean") {
          form.setValue(key as keyof ProductFormData, value);
        }
      });
    }
  }, [product, form]);

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (data: Partial<ProductFormData>) => {
      const productData = {
        ...data,
        price: data.price ? parseFloat(data.price) : undefined,
        wholesalePrice: data.wholesalePrice ? parseFloat(data.wholesalePrice) : undefined,
        unitPrice: data.unitPrice ? parseFloat(data.unitPrice) : undefined,
        livePrice: data.livePrice ? parseFloat(data.livePrice) : undefined,
        weight: data.weight ? parseFloat(data.weight) : undefined,
        width: data.width ? parseFloat(data.width) : undefined,
        height: data.height ? parseFloat(data.height) : undefined,
        depth: data.depth ? parseFloat(data.depth) : undefined,
        stockQuantity: data.stockQuantity ? parseInt(data.stockQuantity) : undefined,
        minimalQuantity: data.minimalQuantity ? parseInt(data.minimalQuantity) : undefined,
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
      };
      
      console.log('🔧 Sending update data:', JSON.stringify(productData, null, 2));
      
      const response = await apiRequest("PUT", `/api/products/${productId}`, productData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: [`/api/products/${productId}`] });
      toast({
        title: "✅ Aktualizované!",
        description: "Produkt úspešne aktualizovaný",
      });
      setLocation("/products");
    },
    onError: (error) => {
      console.error('❌ Update error:', error);
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa aktualizovať produkt",
        variant: "destructive",
      });
    },
  });

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload");
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleImageUploadComplete = (result: any) => {
    if (result.successful && result.successful.length > 0) {
      const newImageUrls = result.successful.map((file: any) => file.uploadURL);
      setUploadedImages((prev) => [...prev, ...newImageUrls]);
      toast({
        title: "📸 Fotky nahraté!",
        description: `Nahraných ${newImageUrls.length} fotiek`,
      });
    }
  };

  const handleRemoveImage = (imageUrl: string) => {
    setUploadedImages((prev) => prev.filter((url) => url !== imageUrl));
  };

  const onSubmit = (data: ProductFormData) => {
    updateProductMutation.mutate(data);
  };

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">⏳ Načítavam produkt...</div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-lg text-gray-500">❌ Produkt nenájdený</p>
            <Button onClick={() => setLocation("/products")} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Späť na produkty
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="outline" onClick={() => setLocation("/products")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Späť na produkty
          </Button>
          <div>
            <h1 className="text-3xl font-bold">📝 Upraviť produkt</h1>
            <p className="text-gray-600">{product.name}</p>
          </div>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700">
            <TabsTrigger value="basic" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Package className="w-4 h-4" />
              📝 Základné
            </TabsTrigger>
            <TabsTrigger value="content" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Sparkles className="w-4 h-4" />
              ✨ Rich Editor
            </TabsTrigger>
            <TabsTrigger value="media" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Image className="w-4 h-4" />
              🎬 Médiá
            </TabsTrigger>
            <TabsTrigger value="pricing" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Euro className="w-4 h-4" />
              💰 Ceny
            </TabsTrigger>
            <TabsTrigger value="seo" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Search className="w-4 h-4" />
              🚀 SEO
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg">
              <Eye className="w-4 h-4" />
              👁️ Náhľad
            </TabsTrigger>
          </TabsList>

          {/* Basic Info Tab */}
          <TabsContent value="basic" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>📦 Základné informácie</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">🏷️ Názov produktu *</Label>
                  <Input
                    id="name"
                    {...form.register("name")}
                    placeholder="Napr. Elegantné večerné šaty"
                  />
                  {form.formState.errors.name && (
                    <p className="text-red-600 text-sm mt-1">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="reference">📋 Referencia/SKU</Label>
                  <Input
                    id="reference"
                    {...form.register("reference")}
                    placeholder="PROD-001"
                  />
                </div>

                <div>
                  <Label htmlFor="shortDescription">📝 Krátky popis</Label>
                  <Textarea
                    id="shortDescription"
                    {...form.register("shortDescription")}
                    placeholder="Stručný a výstižný popis produktu..."
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="description">📄 Základný popis</Label>
                  <Textarea
                    id="description"
                    {...form.register("description")}
                    placeholder="Krátky popis pre základné informácie..."
                    rows={3}
                  />
                  <p className="text-sm text-gray-600 mt-1">
                    💡 Pre pokročilé formátovanie využite záložku "✨ Rich Editor"
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rich Content Editor Tab */}
          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  ✨ Rich Text Editor - BRUTÁLNA ÚROVEŇ!
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* AI PRODUCT DESCRIPTION ENHANCER - BRUTÁLNA ÚROVEŇ! */}
                <ProductDescriptionEnhancer
                  originalText={richContent || form.getValues('description') || ''}
                  productName={form.getValues('name') || ''}
                  productPrice={form.getValues('price') || ''}
                  onEnhanced={(enhancedText) => {
                    setRichContent(enhancedText);
                    form.setValue('description', enhancedText);
                    toast({
                      title: "🤖 AI popis aplikovaný!",
                      description: "Vylepšený popis bol vložený do editora",
                    });
                  }}
                  className="mb-6"
                />
                
                <RichTextEditor
                  value={richContent}
                  onChange={setRichContent}
                  placeholder="Vytvorte pokročilý obsah s formátovaním, odkazmi, zoznamami a ďalšími funkciami..."
                  className="min-h-[400px]"
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Advanced Media Tab */}
          <TabsContent value="media" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="w-5 h-5" />
                  🎬 Pokročilý Media Manager
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MediaUploader
                  onFilesChange={(files) => {
                    const imageUrls = files.map(file => file.url);
                    setUploadedImages(imageUrls);
                  }}
                  maxFiles={20}
                  maxFileSize={100} // 100MB
                  autoCompress={true}
                  enableWatermark={true}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value="pricing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>💰 Ceny a skladové množstvo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">💵 Predajná cena *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      {...form.register("price")}
                      placeholder="29.99"
                    />
                    {form.formState.errors.price && (
                      <p className="text-red-600 text-sm mt-1">{form.formState.errors.price.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="livePrice">🔥 Live cena</Label>
                    <Input
                      id="livePrice"
                      type="number"
                      step="0.01"
                      {...form.register("livePrice")}
                      placeholder="24.99"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="stockQuantity">📦 Skladové množstvo</Label>
                    <Input
                      id="stockQuantity"
                      type="number"
                      {...form.register("stockQuantity")}
                      placeholder="100"
                    />
                  </div>

                  <div>
                    <Label htmlFor="minimalQuantity">🔢 Minimálne množstvo</Label>
                    <Input
                      id="minimalQuantity"
                      type="number"
                      {...form.register("minimalQuantity")}
                      placeholder="1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shipping Tab */}
          <TabsContent value="shipping" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>📏 Rozmery a hmotnosť</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="weight">⚖️ Hmotnosť (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      step="0.001"
                      {...form.register("weight")}
                      placeholder="0.500"
                    />
                  </div>

                  <div>
                    <Label htmlFor="width">📐 Šírka (cm)</Label>
                    <Input
                      id="width"
                      type="number"
                      step="0.1"
                      {...form.register("width")}
                      placeholder="25.0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="height">📏 Výška (cm)</Label>
                    <Input
                      id="height"
                      type="number"
                      step="0.1"
                      {...form.register("height")}
                      placeholder="30.0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="depth">📦 Hĺbka (cm)</Label>
                    <Input
                      id="depth"
                      type="number"
                      step="0.1"
                      {...form.register("depth")}
                      placeholder="5.0"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SEO Optimizer Tab */}
          <TabsContent value="seo" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  🚀 SEO Optimalizátor - BRUTÁLNA ÚROVEŇ!
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SEOOptimizer
                  data={seoData}
                  onChange={setSeoData}
                />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>🔴 Live Commerce nastavenia</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="liveCode">🏷️ Live kód produktu</Label>
                  <Input
                    id="liveCode"
                    {...form.register("liveCode")}
                    placeholder="LIVE001, AKCIA50..."
                    data-testid="input-live-code"
                  />
                </div>

                <div>
                  <Label htmlFor="livePromo">🎯 Live promo text</Label>
                  <Textarea
                    id="livePromo"
                    {...form.register("livePromo")}
                    placeholder="Špeciálna ponuka len počas live vysielania!"
                    rows={2}
                    data-testid="textarea-live-promo"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preview Tab */}
          <TabsContent value="preview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5" />
                  👁️ Náhľad produktu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Product Card Preview */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">🛍️ Karta produktu</h3>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-900 shadow-lg">
                      {uploadedImages.length > 0 && (
                        <div className="aspect-square rounded-lg overflow-hidden mb-4 bg-gray-100 dark:bg-gray-800">
                          <img 
                            src={uploadedImages[0]} 
                            alt="Product preview"
                            className="w-full h-full object-cover"
                            data-testid="preview-product-image"
                          />
                        </div>
                      )}
                      
                      <div className="space-y-2">
                        <h4 className="font-bold text-lg text-gray-900 dark:text-gray-100" data-testid="preview-product-name">
                          {form.watch('name') || 'Názov produktu'}
                        </h4>
                        
                        <p className="text-gray-600 dark:text-gray-400 text-sm" data-testid="preview-product-description">
                          {form.watch('shortDescription') || 'Krátky popis produktu'}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            {form.watch('livePrice') && (
                              <p className="text-2xl font-bold text-red-600" data-testid="preview-live-price">
                                €{form.watch('livePrice')}
                              </p>
                            )}
                            {form.watch('price') && (
                              <p className={`text-lg ${form.watch('livePrice') ? 'line-through text-gray-500' : 'font-bold'}`} data-testid="preview-regular-price">
                                €{form.watch('price')}
                              </p>
                            )}
                          </div>
                          
                          {form.watch('liveCode') && (
                            <div className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-bold" data-testid="preview-live-code">
                              {form.watch('liveCode')}
                            </div>
                          )}
                        </div>
                        
                        {form.watch('livePromo') && (
                          <div className="bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 p-3 rounded-lg">
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-200" data-testid="preview-live-promo">
                              🎯 {form.watch('livePromo')}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SEO Preview */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">🔍 Náhľad vo vyhľadávačoch</h3>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-900">
                      <div className="text-blue-600 hover:underline text-lg cursor-pointer font-medium" data-testid="preview-seo-title">
                        {seoData.title || form.watch('name') || 'Názov produktu'}
                      </div>
                      <div className="text-green-600 text-sm mt-1" data-testid="preview-seo-url">
                        https://nexus.live/products/{seoData.slug || 'produkt-url'}
                      </div>
                      <div className="text-gray-600 dark:text-gray-400 text-sm mt-2 leading-relaxed" data-testid="preview-seo-description">
                        {seoData.description || form.watch('shortDescription') || 'Popis produktu sa zobrazí tu...'}
                      </div>
                    </div>
                    
                    {/* Rich Content Preview */}
                    {richContent && (
                      <div>
                        <h4 className="font-semibold mb-2">📄 Rich obsah</h4>
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800 max-h-40 overflow-y-auto" data-testid="preview-rich-content">
                          <div className="prose prose-sm dark:prose-invert">
                            {richContent}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4 pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/products")}
          >
            Zrušiť
          </Button>
          <Button
            type="submit"
            disabled={updateProductMutation.isPending}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8"
          >
            {updateProductMutation.isPending ? (
              <>⏳ Ukladám...</>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                ✅ Uložiť zmeny
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}