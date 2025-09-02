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
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema } from "@shared/schema";
import type { Product, InsertProduct, ProductImage, ProductVideo, AttributeGroup, Attribute } from "@shared/schema";
import { Plus, Search, Edit, Trash2, Package, Euro, Image, Video, Globe, Ruler, Weight, Tag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// Extended form schema with all PrestaShop-like fields
// Extended form schema with all PrestaShop-like fields
const formSchema = insertProductSchema.omit({ 
  tenantId: true,
  id: true,
  dateAdd: true,
  dateUpd: true,
  availableDate: true,
}).extend({
  price: z.string().min(1, "Cena je povinn\u00e1"),
  wholesalePrice: z.string().optional(),
  unitPrice: z.string().optional(),
  livePrice: z.string().optional(),
  weight: z.string().optional(),
  width: z.string().optional(),
  height: z.string().optional(),
  depth: z.string().optional(),
  stockQuantity: z.string().optional(),
  minimalQuantity: z.string().optional(),
  // SEO fields
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  linkRewrite: z.string().optional(),
});

type ProductFormData = z.infer<typeof formSchema>;

export default function Products() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const { toast } = useToast();

  // Fetch products
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  // Create product mutation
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
      };
      const response = await apiRequest("POST", "/api/products", productData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsDialogOpen(false);
      setEditingProduct(null);
      form.reset();
      toast({
        title: "Success",
        description: "Product created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create product",
        variant: "destructive",
      });
    },
  });

  // Update product mutation
  const updateProductMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<ProductFormData> }) => {
      const productData = {
        ...data.updates,
        price: data.updates.price ? parseFloat(data.updates.price) : undefined,
      };
      const response = await apiRequest("PUT", `/api/products/${data.id}`, productData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsDialogOpen(false);
      setEditingProduct(null);
      form.reset();
      toast({
        title: "Success",
        description: "Product updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update product",
        variant: "destructive",
      });
    },
  });

  // Delete product mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Success",
        description: "Product deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete product",
        variant: "destructive",
      });
    },
  });

  // Form setup
  const form = useForm<ProductFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      shortDescription: "",
      reference: "",
      price: "0.00",
      active: true,
    },
  });

  // Handle edit
  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    form.reset({
      name: product.name,
      description: product.description || "",
      shortDescription: product.shortDescription || "",
      reference: product.reference || "",
      price: product.price.toString(),
      active: product.active,
      wholesalePrice: product.wholesalePrice?.toString() || "",
      unitPrice: product.unitPrice?.toString() || "",
      livePrice: product.livePrice?.toString() || "",
      ean13: product.ean13 || "",
      upc: product.upc || "",
      weight: product.weight?.toString() || "",
      width: product.width?.toString() || "",
      height: product.height?.toString() || "",
      depth: product.depth?.toString() || "",
      stockQuantity: product.stockQuantity?.toString() || "0",
      minimalQuantity: product.minimalQuantity?.toString() || "1",
      metaTitle: product.metaTitle || "",
      metaDescription: product.metaDescription || "",
      linkRewrite: product.linkRewrite || "",
    });
    setIsDialogOpen(true);
  };

  // Handle form submission
  const onSubmit = (values: ProductFormData) => {
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, updates: values });
    } else {
      createProductMutation.mutate(values);
    }
  };

  // Filter products based on search
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.reference && product.reference.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 p-6 overflow-auto">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
                Products
              </h1>
              <p className="text-muted-foreground">
                Manage your product catalog and inventory
              </p>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-product">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Product
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    {editingProduct ? "Editovať produkt" : "Nový produkt"}
                  </DialogTitle>
                </DialogHeader>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Tabs defaultValue="basic" className="w-full">
                      <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="basic" className="flex items-center gap-2">
                          <Package className="h-4 w-4" />
                          Základné
                        </TabsTrigger>
                        <TabsTrigger value="pricing" className="flex items-center gap-2">
                          <Euro className="h-4 w-4" />
                          Ceny
                        </TabsTrigger>
                        <TabsTrigger value="seo" className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          SEO
                        </TabsTrigger>
                        <TabsTrigger value="stock" className="flex items-center gap-2">
                          <Tag className="h-4 w-4" />
                          Sklady
                        </TabsTrigger>
                        <TabsTrigger value="dimensions" className="flex items-center gap-2">
                          <Ruler className="h-4 w-4" />
                          Rozmery
                        </TabsTrigger>
                      </TabsList>

                      {/* Základné informácie */}
                      <TabsContent value="basic" className="space-y-4 mt-6">
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Názov produktu *</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="Názov produktu" 
                                    data-testid="input-product-name"
                                    {...field} 
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="reference"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Reference/SKU</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="PROD-001"
                                      data-testid="input-product-reference"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="active"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                  <div className="space-y-0.5">
                                    <FormLabel>Aktívny produkt</FormLabel>
                                    <div className="text-sm text-muted-foreground">
                                      Zapnúť/vypnúť produkt
                                    </div>
                                  </div>
                                  <FormControl>
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                          </div>

                          <FormField
                            control={form.control}
                            name="shortDescription"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Krátky popis</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="Stručný popis produktu"
                                    rows={2}
                                    data-testid="input-product-short-description"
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
                              <FormItem>
                                <FormLabel>Podrobný popis</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="Detailný popis produktu"
                                    rows={6}
                                    data-testid="input-product-description"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="ean13"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>EAN13 čiarový kód</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="1234567890123"
                                      maxLength={13}
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="upc"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>UPC kód</FormLabel>
                                  <FormControl>
                                    <Input
                                      placeholder="123456789012"
                                      maxLength={12}
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </TabsContent>

                      {/* Ceny */}
                      <TabsContent value="pricing" className="space-y-4 mt-6">
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="price"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Predajná cena (€) *</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    data-testid="input-product-price"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="wholesalePrice"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Veľkoobchodná cena (€)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      placeholder="0.00"
                                      {...field}
                                    />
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
                                  <FormLabel>Jednotková cena (€)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      placeholder="0.00"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <FormField
                            control={form.control}
                            name="livePrice"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Live cena (€)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    {...field}
                                  />
                                </FormControl>
                                <div className="text-sm text-muted-foreground">
                                  Špeciálna cena pre live vysielania
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </TabsContent>

                      {/* SEO */}
                      <TabsContent value="seo" className="space-y-4 mt-6">
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="metaTitle"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Meta Titulok</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="SEO titulok pre vyhľadávače"
                                    maxLength={70}
                                    {...field}
                                  />
                                </FormControl>
                                <div className="text-sm text-muted-foreground">
                                  Maximálne 70 znakov
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="metaDescription"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Meta popis</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="SEO popis pre vyhľadávače"
                                    maxLength={160}
                                    rows={3}
                                    {...field}
                                  />
                                </FormControl>
                                <div className="text-sm text-muted-foreground">
                                  Maximálne 160 znakov
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="linkRewrite"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Priateľská URL</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="elegantne-vecerne-saty"
                                    {...field}
                                  />
                                </FormControl>
                                <div className="text-sm text-muted-foreground">
                                  Automaticky sa vygeneruje z názvu produktu ak necháte prázdne
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </TabsContent>

                      {/* Sklady */}
                      <TabsContent value="stock" className="space-y-4 mt-6">
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="stockQuantity"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Množstvo na sklade</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    {...field}
                                  />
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
                                <FormLabel>Minimálne množstvo na objednávku</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min="1"
                                    placeholder="1"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </TabsContent>

                      {/* Rozmery */}
                      <TabsContent value="dimensions" className="space-y-4 mt-6">
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="weight"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Hmotnosť (kg)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.001"
                                    placeholder="0.000"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-3 gap-4">
                            <FormField
                              control={form.control}
                              name="width"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Šírka (cm)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="0.0"
                                      {...field}
                                    />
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
                                  <FormLabel>Výška (cm)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="0.0"
                                      {...field}
                                    />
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
                                  <FormLabel>Hĺbka (cm)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      step="0.1"
                                      placeholder="0.0"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>

                    <Separator />

                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsDialogOpen(false);
                          setEditingProduct(null);
                          form.reset();
                        }}
                      >
                        Zrušiť
                      </Button>
                      <Button
                        type="submit"
                        disabled={createProductMutation.isPending || updateProductMutation.isPending}
                      >
                        {createProductMutation.isPending || updateProductMutation.isPending
                          ? "Ukladám..."
                          : editingProduct
                          ? "Aktualizovať"
                          : "Vytvoriť"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Search Section */}
          <div className="mb-6">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Hľadať produkty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-product-search"
              />
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, index) => (
                <Card key={index} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2 mb-4"></div>
                    <div className="h-8 bg-gray-200 rounded"></div>
                  </CardContent>
                </Card>
              ))
            ) : filteredProducts.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Žiadne produkty
                </h3>
                <p className="text-gray-500">
                  {searchTerm ? "Žiadne produkty sa nezhodujú s hľadaním." : "Začnite pridaním prvého produktu."}
                </p>
              </div>
            ) : (
              filteredProducts.map((product) => (
                <Card key={product.id} className="group hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-base font-medium leading-tight mb-1" data-testid={`text-product-name-${product.id}`}>
                          {product.name}
                        </CardTitle>
                        {product.reference && (
                          <p className="text-sm text-muted-foreground" data-testid={`text-product-reference-${product.id}`}>
                            SKU: {product.reference}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <Badge
                          variant={product.active ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {product.active ? "Aktívny" : "Neaktívny"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-0">
                    {product.shortDescription && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {product.shortDescription}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <div className="text-lg font-bold text-primary" data-testid={`text-product-price-${product.id}`}>
                        €{product.price.toFixed(2)}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(product)}
                          data-testid={`button-edit-product-${product.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteProductMutation.mutate(product.id)}
                          disabled={deleteProductMutation.isPending}
                          data-testid={`button-delete-product-${product.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Additional product info */}
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Skladom: {product.stockQuantity || 0}</span>
                        {product.livePrice && (
                          <span className="text-red-600 font-medium">
                            Live: €{product.livePrice.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
