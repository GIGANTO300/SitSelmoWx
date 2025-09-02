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
import { ArrowLeft, Camera, Save, Package, Euro, Ruler, Globe } from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { Product } from "@shared/schema";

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
                  <Label htmlFor="description">📄 Detailný popis</Label>
                  <Textarea
                    id="description"
                    {...form.register("description")}
                    placeholder="Podrobný popis s technickými parametrami..."
                    rows={5}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Images Tab */}
          <TabsContent value="images" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>🔥 BRUTÁLNE Fotky produktu</CardTitle>
              </CardHeader>
              <CardContent>
                <ObjectUploader
                  maxNumberOfFiles={10}
                  maxFileSize={10485760}
                  onGetUploadParameters={handleGetUploadParameters}
                  onComplete={handleImageUploadComplete}
                  uploadedImages={uploadedImages}
                  onRemoveImage={handleRemoveImage}
                  buttonClassName="w-full"
                >
                  📸 Nahrať brutálne fotky
                </ObjectUploader>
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

          {/* SEO Tab */}
          <TabsContent value="seo" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>🔍 SEO & Live Commerce</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="liveCode">🔥 Live kód</Label>
                  <Input
                    id="liveCode"
                    {...form.register("liveCode")}
                    placeholder="LIVE001"
                  />
                </div>

                <div>
                  <Label htmlFor="livePromo">💥 Live promo text</Label>
                  <Input
                    id="livePromo"
                    {...form.register("livePromo")}
                    placeholder="ZĽAVA 30% len dnes!"
                  />
                </div>

                <div>
                  <Label htmlFor="metaTitle">🏷️ Meta titel</Label>
                  <Input
                    id="metaTitle"
                    {...form.register("metaTitle")}
                    placeholder="SEO optimalizovaný titel produktu"
                  />
                </div>

                <div>
                  <Label htmlFor="metaDescription">📝 Meta popis</Label>
                  <Textarea
                    id="metaDescription"
                    {...form.register("metaDescription")}
                    placeholder="SEO popis produktu pre vyhľadávače"
                    rows={3}
                  />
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