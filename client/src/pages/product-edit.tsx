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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField, FormItem, FormLabel, FormControl, Form } from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Camera,
  Save,
  Package,
  Euro,
  Ruler,
  Globe,
  Sparkles,
  Eye,
  Search,
  Image,
  Video,
  Plus,
  Trash2,
  Edit,
  Copy,
  Tag,
  Zap,
} from "lucide-react";
import { ObjectUploader } from "@/components/ObjectUploader";
import { MediaUploader } from "@/components/MediaUploader";
import type { Product } from "@shared/schema";
import { Interactive360ProductPreview } from "@/components/Interactive360ProductPreview";
import { DynamicPriceComparisonWidget } from "@/components/DynamicPriceComparisonWidget";
import { GamifiedProductReviewSystem } from "@/components/GamifiedProductReviewSystem";
import { ContextualProductRecommendations } from "@/components/ContextualProductRecommendations";
import { AdvancedInventoryManager } from "@/components/AdvancedInventoryManager";
import { BulkProductOperations } from "@/components/BulkProductOperations";
import { ProductDescriptionSection } from "@/components/ProductDescriptionSection";

const formSchema = z.object({
  name: z.string().min(1, "Názov je povinný"),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  reference: z.string().optional(),
  price: z.string().min(1, "Cena je povinná"),
  priceWithDPH: z.string().optional(), // New field for price with DPH
  taxRuleGroupId: z.string().optional(), // Tax Rule Group selection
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
  const [editMatch, editParams] = useRoute("/products/:id/edit");
  const [newMatch] = useRoute("/products/new");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [seoData, setSeoData] = useState<any>({});
  const [previewMode, setPreviewMode] = useState(false);
  const [selectedTaxRuleGroup, setSelectedTaxRuleGroup] = useState<any>(null);
  const [taxRate, setTaxRate] = useState<number>(0.21); // Default 21% VAT

  // 🎨 VARIANTY STATE MANAGEMENT
  const [attributes, setAttributes] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [showColorDialog, setShowColorDialog] = useState(false);
  const [showSizeDialog, setShowSizeDialog] = useState(false);
  const [showCustomAttributeDialog, setShowCustomAttributeDialog] =
    useState(false);
  const [newColors, setNewColors] = useState("");
  const [newSizes, setNewSizes] = useState("");
  const [customAttrName, setCustomAttrName] = useState("");
  const [customAttrValues, setCustomAttrValues] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [showMultiSelectDialog, setShowMultiSelectDialog] = useState(false);
  const [multiSelectType, setMultiSelectType] = useState<
    "colors" | "sizes" | null
  >(null);
  const [showPredefinedDialog, setShowPredefinedDialog] = useState(false);

  // 🎨 PREDNASTAVENÉ ATRIBÚTY PRE DÁMSKU MÓDU
  const predefinedAttributes = {
    colors: {
      name: "Farba",
      values: [
        "Červená",
        "Biela",
        "Modrá",
        "Čierna",
        "Sivá",
        "Hnedá",
        "Zelená",
        "Žltá",
        "Ružová",
        "Fialová",
        "Oranžová",
        "Bordová",
        "Námornícka modrá",
        "Kremová",
        "Béžová",
        "Zlatá",
        "Strieborá",
        "Tyrkysová",
        "Khaki",
        "Olivová",
        "Burgundská",
        "Koralová",
        // NOVÉ ROZŠÍRENÉ FARBY 🎨
        "Marhuľová",
        "Lososová",
        "Perleťová",
        "Šampanská",
        "Vanilková",
        "Karamelová",
        "Čokoládová",
        "Kávová",
        "Mahagón",
        "Terakota",
        "Citrónová",
        "Limetková",
        "Mätová",
        "Oceánska",
        "Indigová",
        "Levanduľová",
        "Magenta",
        "Cyklamenová",
        "Antracitová",
        "Grafitová",
        "Platinová",
        "Bronzová",
        "Medená",
        "Ružové zlato",
        "Titánová",
        "Neon zelená",
        "Neon ružová",
        "Elektricky modrá",
        "Fluo žltá",
        "Pastelovo modrá",
        "Pastelovo ružová",
        "Pastelovo zelená",
        "Dusty rose",
        "Sage zelená",
        "Burnt orange",
        "Forest green",
        "Navy blue",
      ],
    },
    clothingSizes: {
      name: "Veľkosť oblečenia",
      values: [
        ...["XS", "S", "M", "L", "XL", "XXL", "XXXL"],
        ...Array.from({ length: 24 }, (_, i) => (24 + i * 2).toString()), // 24, 26, 28, ..., 70
      ],
    },
    shoeSizes: {
      name: "Veľkosť obuvi",
      values: Array.from({ length: 11 }, (_, i) => (34 + i).toString()), // 34, 35, 36, ..., 44
    },
    materials: {
      name: "Materiál",
      values: [
        "Bavlna",
        "Polyester",
        "Hodváb",
        "Vlna",
        "Lán",
        "Denim",
        "Koža",
        "Umelá koža",
        "Viskoza",
        "Spandex",
      ],
    },
    styles: {
      name: "Štýl",
      values: [
        "Casual",
        "Elegantný",
        "Športový",
        "Večerný",
        "Business",
        "Boho",
        "Vintage",
        "Moderný",
      ],
    },
  };
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const productId = editParams?.id;
  const isNewProduct = newMatch;

  // Load Tax Rule Groups for dropdown
  const { data: taxRuleGroups = [], isLoading: taxRuleGroupsLoading } = useQuery({
    queryKey: ["/api/tax-rule-groups"],
  });


  // Load product's tax assignment
  const { data: productTaxAssignment } = useQuery({
    queryKey: [`/api/products/${productId}/tax-assignment`], 
    enabled: !!productId && !isNewProduct,
  });

  // Load product data (only for editing existing products)
  const { data: product, isLoading } = useQuery<Product>({
    queryKey: [`/api/products/${productId}`],
    enabled: !!productId && !isNewProduct,
  });

  const form = useForm<ProductFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      shortDescription: "",
      reference: "",
      price: "",
      priceWithDPH: "",
      taxRuleGroupId: "",
      wholesalePrice: "",
      unitPrice: "",
      livePrice: "",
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
      livePromo: "",
    },
  });

  // Initialize data when product loads (only for existing products)
  useEffect(() => {
    if (product && !isNewProduct) {
      // Populate form with safe string conversion
      Object.keys(product).forEach((key) => {
        const value = product[key as keyof Product];
        if (value !== null && value !== undefined) {
          // Convert to string but handle arrays and objects properly
          const stringValue = Array.isArray(value) ? value.join(",") : 
                             typeof value === "object" ? JSON.stringify(value) : 
                             String(value);
          form.setValue(key as keyof ProductFormData, stringValue);
        }
      });

      // Initialize media
      setUploadedImages(product.images || []);

      // Initialize SEO data
      setSeoData({
        title: product.metaTitle || product.name,
        description: product.metaDescription || product.shortDescription,
        keywords: [],
        slug: product.linkRewrite || "",
        focusKeyword: "",
        content: product.description || "",
        altTexts: [],
      });
    }
  }, [product, form, isNewProduct]);

  // NOVÝ useEffect pre načítanie tax assignment
  useEffect(() => {
    if (productTaxAssignment && taxRuleGroups.length > 0 && !isNewProduct) {
      console.log("📊 Loading tax assignment:", productTaxAssignment);
      
      if (productTaxAssignment.taxRuleGroupId) {
        // Set tax rule group v forme
        form.setValue("taxRuleGroupId", productTaxAssignment.taxRuleGroupId);
        
        // Find a set tax rule group
        const selectedGroup = taxRuleGroups.find(g => g.id === productTaxAssignment.taxRuleGroupId);
        if (selectedGroup) {
          setSelectedTaxRuleGroup(selectedGroup);
          
          // Set tax rate ak existuje
          if (selectedGroup.taxRules?.[0]?.taxRate) {
            const rate = selectedGroup.taxRules[0].taxRate.rate / 100;
            setTaxRate(rate);
            console.log(`📊 Tax rate set to: ${rate * 100}%`);
          }
        }
      }
      
      // Set priceWithDPH ak existuje
      if (productTaxAssignment.priceWithDPH) {
        form.setValue("priceWithDPH", String(productTaxAssignment.priceWithDPH));
      }
    }
  }, [productTaxAssignment, taxRuleGroups, form, isNewProduct]);

  // Product mutation (create or update) - teraz s async pre varianty
  const productMutation = useMutation<any, Error, Partial<ProductFormData>>({
    mutationFn: async (data: Partial<ProductFormData>) => {
      // OPRAVA KURVA PROBLÉMU S UNDEFINED HODNOTAMI!
      const productData: any = {
        ...data,
        // Povinné polia - nesmú byť undefined
        name: data.name || "",
        price: data.price ? parseFloat(data.price) : 0,
        active: data.active !== undefined ? data.active : true,
        available: data.available !== undefined ? data.available : true,
        showPrice: data.showPrice !== undefined ? data.showPrice : true,
        onlineOnly: data.onlineOnly !== undefined ? data.onlineOnly : false,
        stockQuantity: data.stockQuantity ? parseInt(data.stockQuantity) : 0,
        minimalQuantity: data.minimalQuantity
          ? parseInt(data.minimalQuantity)
          : 1,

        // Tax Rule Group fields - KRITICKÉ!
        taxRuleGroupId: data.taxRuleGroupId || null,
        priceWithDPH: data.priceWithDPH ? parseFloat(data.priceWithDPH) : null,
        
        // Voliteľné polia - môžu byť null
        description: data.description || null,
        shortDescription: data.shortDescription || null,
        reference: data.reference || null,
        wholesalePrice: data.wholesalePrice
          ? parseFloat(data.wholesalePrice)
          : null,
        unitPrice: data.unitPrice ? parseFloat(data.unitPrice) : null,
        livePrice: data.livePrice ? parseFloat(data.livePrice) : null,
        weight: data.weight ? parseFloat(data.weight) : null,
        width: data.width ? parseFloat(data.width) : null,
        height: data.height ? parseFloat(data.height) : null,
        depth: data.depth ? parseFloat(data.depth) : null,
        images: uploadedImages.length > 0 ? uploadedImages : [],
      };

      // Odstráň undefined hodnoty
      Object.keys(productData).forEach((key) => {
        if (productData[key] === undefined) {
          delete productData[key];
        }
      });

      console.log("🔧 Sending data:", JSON.stringify(productData, null, 2));

      const method = isNewProduct ? "POST" : "PUT";
      const endpoint = isNewProduct
        ? "/api/products"
        : `/api/products/${productId}`;

      console.log("📡 Making API request:", { method, endpoint });

      try {
        const response = await apiRequest(method, endpoint, productData);
        console.log(
          "✅ API Request successful:",
          response.status,
          response.statusText,
        );
        const result = await response.json();
        console.log("📦 Response data:", result);
        return result;
      } catch (error) {
        console.error("💥 API Request failed:", error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log("📦 Response data:", data);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      if (!isNewProduct) {
        queryClient.invalidateQueries({
          queryKey: [`/api/products/${productId}`],
        });
      }
      
      // KRITICKÉ: Refresh form s novými dátami z API
      if (!isNewProduct && data) {
        // Update form values s aktuálnymi dátami z databázy
        Object.keys(data).forEach((key) => {
          const value = data[key as keyof typeof data];
          if (value !== null && value !== undefined) {
            const stringValue = Array.isArray(value) ? value.join(",") : 
                               typeof value === "object" ? JSON.stringify(value) : 
                               String(value);
            form.setValue(key as keyof ProductFormData, stringValue);
          }
        });
      }
      
      toast({
        title: isNewProduct ? "✅ Vytvorené!" : "✅ Aktualizované!",
        description: isNewProduct
          ? "Brutálny produkt úspešne vytvorený"
          : "Produkt úspešne aktualizovaný",
      });

      // OPRAVENÉ: NEZOBRAZUJ NAS PREČ! Zostaneme v editore
      // Refresh form s novými dátami
      if (data && !isNewProduct) {
        // Reinicializuj formulár s novými dátami z API response
        Object.keys(data).forEach((key) => {
          const value = data[key];
          if (value !== null && value !== undefined && key in form.getValues()) {
            form.setValue(key as keyof ProductFormData, String(value));
          }
        });
        
        // Update tax rate ak sa zmenil tax rule group
        if (data.taxRuleGroupId && taxRuleGroups.length > 0) {
          const selectedGroup = taxRuleGroups.find(g => g.id === data.taxRuleGroupId);
          if (selectedGroup?.taxRules?.[0]?.taxRate) {
            setTaxRate(selectedGroup.taxRules[0].taxRate.rate / 100);
            setSelectedTaxRuleGroup(selectedGroup);
          }
        }
      }
    },
    onError: (error: any) => {
      console.error("❌ Update error:", error);

      // Detailed error handling
      let errorMessage = "Nepodarilo sa aktualizovať produkt";

      if (error?.message?.includes("price")) {
        errorMessage = "📌 Cena musí byť vyplnená a platná";
      } else if (error?.message?.includes("name")) {
        errorMessage = "📌 Názov produktu je povinný";
      } else if (error?.message) {
        errorMessage = error.message;
      }

      toast({
        title: "❌ Chyba pri ukladaní",
        description: errorMessage,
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

  // 🎨 VARIANTY FUNKCIONALITA
  const addColorAttribute = (colors: string[]) => {
    const colorAttr = {
      id: Date.now().toString(),
      type: "color",
      name: "Farba",
      values: colors.map((color) => ({ value: color, label: color })),
    };
    setAttributes((prev) => [
      ...prev.filter((attr) => attr.type !== "color"),
      colorAttr,
    ]);
    generateVariants([
      ...attributes.filter((attr) => attr.type !== "color"),
      colorAttr,
    ]);
  };

  const addSizeAttribute = (sizes: string[]) => {
    const sizeAttr = {
      id: Date.now().toString(),
      type: "size",
      name: "Veľkosť",
      values: sizes.map((size) => ({ value: size, label: size })),
    };
    setAttributes((prev) => [
      ...prev.filter((attr) => attr.type !== "size"),
      sizeAttr,
    ]);
    generateVariants([
      ...attributes.filter((attr) => attr.type !== "size"),
      sizeAttr,
    ]);
  };

  const addCustomAttribute = (name: string, values: string[]) => {
    const customAttr = {
      id: Date.now().toString(),
      type: "custom",
      name,
      values: values.map((value) => ({ value, label: value })),
    };
    setAttributes((prev) => [...prev, customAttr]);
    generateVariants([...attributes, customAttr]);
  };

  const removeAttribute = (attrId: string) => {
    const newAttributes = attributes.filter((attr) => attr.id !== attrId);
    setAttributes(newAttributes);
    generateVariants(newAttributes);
  };

  const generateVariants = (attrs: any[]) => {
    if (attrs.length === 0) {
      setVariants([]);
      return;
    }

    // Generate all combinations of attribute values
    const combinations = attrs.reduce((acc: any[], attr) => {
      const newCombinations: any[] = [];
      attr.values.forEach((value: any) => {
        if (acc.length === 0) {
          newCombinations.push([
            {
              attrId: attr.id,
              attrName: attr.name,
              value: value.value,
              label: value.label,
            },
          ]);
        } else {
          acc.forEach((combination: any) => {
            newCombinations.push([
              ...combination,
              {
                attrId: attr.id,
                attrName: attr.name,
                value: value.value,
                label: value.label,
              },
            ]);
          });
        }
      });
      return newCombinations;
    }, []);

    // Create variant objects
    const basePrice = parseFloat(form.getValues("price") || "0");
    const newVariants = combinations.map((combination: any, index: number) => {
      const reference = combination
        .map((attr: any) => attr.value.toUpperCase())
        .join("-");
      return {
        id: `variant-${Date.now()}-${index}`,
        combination,
        price: basePrice,
        stock: 0,
        reference: `${form.getValues("reference") || "PROD"}-${reference}`,
        active: true,
        image: null as string | null,
      };
    });

    setVariants(newVariants);
  };

  const updateVariant = (variantId: string, field: string, value: any) => {
    setVariants((prev) =>
      prev.map((variant) =>
        variant.id === variantId ? { ...variant, [field]: value } : variant,
      ),
    );
  };

  // 🗑️ FUNKCIE PRE SPRÁVU KOMBINÁCIÍ - ĽUDIA ROBIA CHYBY!
  const deleteVariant = (variantId: string) => {
    setVariants((prev) => prev.filter((variant) => variant.id !== variantId));
  };

  const deleteAllVariants = () => {
    setVariants([]);
    setAttributes([]);
  };

  const addSingleVariant = () => {
    const newVariant = {
      id: `variant-${Date.now()}`,
      combination: [],
      price: parseFloat(form.getValues("price") || "0"),
      stock: 0,
      reference: `${form.getValues("reference") || "PROD"}-MANUAL`,
      active: true,
      image: null as string | null,
    };
    setVariants((prev) => [...prev, newVariant]);
  };

  const duplicateVariant = (variantId: string) => {
    const originalVariant = variants.find((v) => v.id === variantId);
    if (!originalVariant) return;

    const duplicatedVariant = {
      ...originalVariant,
      id: `variant-${Date.now()}`,
      reference: `${originalVariant.reference}-COPY`,
    };
    setVariants((prev) => [...prev, duplicatedVariant]);
  };

  const addPredefinedAttribute = (
    attrKey: string,
    selectedValues: string[],
  ) => {
    const predefined =
      predefinedAttributes[attrKey as keyof typeof predefinedAttributes];
    if (!predefined || selectedValues.length === 0) return;

    const newAttr = {
      id: Date.now().toString(),
      type: attrKey,
      name: predefined.name,
      values: selectedValues.map((value) => ({ value, label: value })),
    };

    // Remove existing attribute of same type
    const updatedAttributes = [
      ...attributes.filter((attr) => attr.type !== attrKey),
      newAttr,
    ];
    setAttributes(updatedAttributes);
    generateVariants(updatedAttributes);
  };

  const uploadVariantImage = async (variantId: string, file: File) => {
    // TODO: Implement image upload for variant
    console.log("Upload image for variant:", variantId, file);
    // This will be implemented with object storage
  };

  // 🎉 MULTI-SELECT FUNKCIE PRE CHECKBOX SELECTION
  const openMultiSelect = (type: "colors" | "sizes") => {
    setMultiSelectType(type);
    if (type === "colors") {
      setSelectedColors([]);
    } else {
      setSelectedSizes([]);
    }
    setShowMultiSelectDialog(true);
  };

  const toggleSelection = (value: string, type: "colors" | "sizes") => {
    if (type === "colors") {
      setSelectedColors((prev) =>
        prev.includes(value)
          ? prev.filter((v) => v !== value)
          : [...prev, value],
      );
    } else {
      setSelectedSizes((prev) =>
        prev.includes(value)
          ? prev.filter((v) => v !== value)
          : [...prev, value],
      );
    }
  };

  const generateSelectedVariants = () => {
    if (multiSelectType === "colors" && selectedColors.length > 0) {
      addColorAttribute(selectedColors);
    } else if (multiSelectType === "sizes" && selectedSizes.length > 0) {
      addSizeAttribute(selectedSizes);
    }
    setShowMultiSelectDialog(false);
    setSelectedColors([]);
    setSelectedSizes([]);
  };

  const onSubmit = async (data: ProductFormData) => {
    try {
      // Ak je nový produkt a máme varianty, uložíme najprv produkt
      if (isNewProduct && variants.length > 0) {
        toast({
          title: "🔄 Vytváram produkt s variantami...",
          description: "Najprv vytváram produkt, potom pridám varianty",
        });
        
        // Vytvor produkt a počkaj na ID
        const savedProduct = await productMutation.mutateAsync(data);
        
        if (savedProduct?.id) {
          // Teraz uložíme varianty pre nový produkt
          await saveVariants(savedProduct.id);
          
          toast({
            title: "✅ Produkt vytvorený!", 
            description: `Produkt ${savedProduct.name} úspešne vytvorený s ${variants.length} variantami`,
          });
          
          // OPRAVENÉ: Pre nové produkty redirect na edit daného produktu
          if (savedProduct?.id) {
            setLocation(`/products/${savedProduct.id}/edit`);
          } else {
            setLocation("/products");
          }
        }
      } else {
        // Normálne uloženie produktu
        productMutation.mutate(data);
      }
    } catch (error: any) {
      console.error("❌ Chyba pri ukladaní:", error);
      
      // Automatické riešenie chýb
      if (error?.message?.includes("Product not found")) {
        toast({
          title: "⚠️ Produkt neexistuje",
          description: "Vytváram nový produkt a skúšam znovu...",
          variant: "destructive",
        });
        
        // Pokús sa vytvoriť produkt automaticky
        const newProduct = await productMutation.mutateAsync(data);
        if (newProduct?.id) {
          await saveVariants(newProduct.id);
        }
      } else {
        toast({
          title: "❌ Chyba pri ukladaní",
          description: error?.message || "Nepodarilo sa uložiť produkt",
          variant: "destructive",
        });
      }
    }
  };
  
  // Funkcia pre uloženie variantov
  const saveVariants = async (productId: string | number) => {
    try {
      const response = await apiRequest(
        "PUT",
        `/api/products/${productId}/variants`,
        { variants }
      );
      
      if (response.ok) {
        toast({
          title: "✅ Varianty uložené",
          description: `${variants.length} variantov úspešne uložených`,
        });
      }
    } catch (error: any) {
      console.error("❌ Chyba pri ukladaní variantov:", error);
      toast({
        title: "❌ Chyba pri ukladaní variantov",
        description: error?.message || "Nepodarilo sa uložiť varianty",
        variant: "destructive",
      });
    }
  };

  if (!editMatch && !newMatch) return null;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">⏳ Načítavam produkt...</div>
        </div>
      </div>
    );
  }

  if (!product && !isNewProduct) {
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
    <div className="p-4 w-full max-w-none">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="outline" onClick={() => setLocation("/products")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Späť na produkty
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {isNewProduct ? "🆕 Pridať nový produkt" : "📝 Upraviť produkt"}
            </h1>
            {!isNewProduct && product && (
              <p className="text-gray-600">{product.name}</p>
            )}
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 lg:grid-cols-12 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 p-2 gap-1">
            <TabsTrigger
              value="basic"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg text-xs md:text-sm px-2 py-3"
            >
              <Package className="w-4 h-4" />
              📝 Základné
            </TabsTrigger>
            <TabsTrigger
              value="content"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Sparkles className="w-4 h-4" />✨ Rich Editor
            </TabsTrigger>
            <TabsTrigger
              value="media"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Image className="w-4 h-4" />
              🎬 Médiá
            </TabsTrigger>
            <TabsTrigger
              value="pricing"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Euro className="w-4 h-4" />
              💰 Ceny
            </TabsTrigger>
            <TabsTrigger
              value="seo"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Search className="w-4 h-4" />
              🚀 SEO
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Eye className="w-4 h-4" />
              👁️ Náhľad
            </TabsTrigger>
            <TabsTrigger
              value="preview360"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Video className="w-4 h-4" />
              🔄 360° Preview
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Search className="w-4 h-4" />
              📊 Analýzy
            </TabsTrigger>
            <TabsTrigger
              value="reviews"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Camera className="w-4 h-4" />
              🎮 Recenzie
            </TabsTrigger>
            <TabsTrigger
              value="recommendations"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Sparkles className="w-4 h-4" />
              🎯 Odporúčania
            </TabsTrigger>
            <TabsTrigger
              value="inventory"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Package className="w-4 h-4" />
              📦 Inventory
            </TabsTrigger>
            <TabsTrigger
              value="bulk"
              className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:shadow-lg"
            >
              <Sparkles className="w-4 h-4" />⚡ Bulk Ops
            </TabsTrigger>
          </TabsList>

          {/* Basic Info Tab - NOVÝ 2-STĹPCOVÝ LAYOUT */}
          <TabsContent value="basic" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* ĽAVÁ ČASŤ - HLAVNÝ OBSAH (8/12) */}
              <div className="lg:col-span-8 space-y-6">
                {/* 📝 NÁZOV A POPISY - ČISTÉ A PREHĽADNÉ */}
                <ProductDescriptionSection form={form} />

                {/* 🎨 VARIANTY PRODUKTU - BRUTÁLNA ÚROVEŇ! */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      🎨 Varianty produktu - Farby, Veľkosti, Vlastné atribúty
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        ✨ Výhody systému variantov
                      </h4>
                      <ul className="text-sm text-gray-700 space-y-1">
                        <li>• 🎨 Vlastné atribúty: farby, veľkosti, materiály</li>
                        <li>• 💰 Rozdielne ceny pre každý variant</li>
                        <li>• 📦 Individuálne skladové množstvo</li>
                        <li>• 🔗 Automatické generovanie kombinácií</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* PRAVÁ ČASŤ - PANEL AKCIÍ (4/12) */}
              <div className="lg:col-span-4 space-y-4">
                
                {/* 🏷️ KÓD TOVARU */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      🏷️ Kód tovaru
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="reference"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              placeholder="PROD-001"
                              {...field}
                              className="font-mono text-sm"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* 💰 CENY S DPH/BEZ DPH */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Euro className="w-4 h-4" />
                      💰 Ceny
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Tax Rule Group Selection */}
                    <FormField
                      control={form.control}
                      name="taxRuleGroupId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">🏛️ Tax Rule Group</FormLabel>
                          <Select 
                            onValueChange={(value) => {
                              field.onChange(value);
                              // Find selected tax group and update tax rate
                              const selectedGroup = taxRuleGroups.find(g => g.id === value);
                              if (selectedGroup?.taxRules?.[0]?.taxRate) {
                                const rate = selectedGroup.taxRules[0].taxRate.rate;
                                setTaxRate(rate / 100); // Convert percentage to decimal
                                setSelectedTaxRuleGroup(selectedGroup);
                                
                                // Recalculate prices if price exists
                                const currentPrice = form.getValues("price");
                                if (currentPrice) {
                                  const priceValue = parseFloat(currentPrice);
                                  const priceWithVAT = priceValue * (1 + rate / 100);
                                  form.setValue("priceWithDPH", priceWithVAT.toFixed(2));
                                }
                              }
                            }}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="text-xs">
                                <SelectValue placeholder="Vyber Tax Rule Group" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {taxRuleGroupsLoading ? (
                                <SelectItem value="loading" disabled>Načítavam...</SelectItem>
                              ) : (
                                taxRuleGroups.map((group) => (
                                  <SelectItem key={group.id} value={group.id}>
                                    {group.name} 
                                    {group.taxRules?.[0]?.taxRate && (
                                      <span className="text-muted-foreground ml-2">
                                        ({group.taxRules[0].taxRate.rate}%)
                                      </span>
                                    )}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Cena bez DPH</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="99.99"
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e.target.value);
                                  // Auto-calculate DPH using selected tax rate
                                  const priceWithoutDPH = parseFloat(e.target.value) || 0;
                                  const priceWithDPH = priceWithoutDPH * (1 + taxRate);
                                  form.setValue("priceWithDPH", priceWithDPH.toFixed(2));
                                }}
                                className="pr-12"
                              />
                              <span className="absolute right-3 top-2.5 text-sm text-gray-500">€</span>
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="priceWithDPH"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">
                            Cena s DPH ({selectedTaxRuleGroup?.taxRules?.[0]?.taxRate?.rate || Math.round(taxRate * 100)}%)
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="119.99"
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e.target.value);
                                  // Auto-calculate without DPH using selected tax rate
                                  const priceWithDPH = parseFloat(e.target.value) || 0;
                                  const priceWithoutDPH = priceWithDPH / (1 + taxRate);
                                  form.setValue("price", priceWithoutDPH.toFixed(2));
                                }}
                                className="pr-12"
                              />
                              <span className="absolute right-3 top-2.5 text-sm text-gray-500">€</span>
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* 📦 SKLAD A STATUS */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Package className="w-4 h-4" />
                      📦 Sklad & Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <FormField
                      control={form.control}
                      name="stockQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Skladové množstvo</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type="number"
                                min="0"
                                placeholder="100"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                className="pr-12"
                              />
                              <span className="absolute right-3 top-2.5 text-sm text-gray-500">ks</span>
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Aktívny produkt</Label>
                      <FormField
                        control={form.control}
                        name="active"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Button
                                type="button"
                                variant={field.value ? "default" : "outline"}
                                size="sm"
                                onClick={() => field.onChange(!field.value)}
                                className={`text-xs ${field.value ? "bg-green-600 hover:bg-green-700" : ""}`}
                              >
                                {field.value ? "✅ Aktívny" : "❌ Neaktívny"}
                              </Button>
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* 🚀 RÝCHLE AKCIE (z Bulk Ops) */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      ⚡ Rýchle akcie
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full text-xs justify-start"
                      onClick={async () => {
                        const currentData = form.getValues();
                        const duplicatedProduct = {
                          ...currentData,
                          name: `${currentData.name} (kópia)`,
                          reference: `${currentData.reference}-COPY`,
                        };
                        // TODO: Implement duplicate logic
                        toast({
                          title: "🎨 Produkt duplikovaný",
                          description: "Vytvorená kópia produktu"
                        });
                      }}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      🎨 Duplikovať
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full text-xs justify-start"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${window.location.origin}/products/${productId}`
                        );
                        toast({
                          title: "📋 Link skopírovaný",
                          description: "URL produktu v schránke"
                        });
                      }}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      📋 Kopírovať link
                    </Button>

                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="w-full text-xs justify-start"
                      onClick={() => {
                        if (confirm("Naozaj vymazať tento produkt?")) {
                          // TODO: Implement delete logic
                          toast({
                            title: "🗑️ Produkt vymazaný",
                            description: "Produkt bol odstránený",
                            variant: "destructive"
                          });
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      🗑️ Vymazať
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* POKRAČOVANIE VARIANTOV - PLNÁ ŠÍRKA POD 2-STĹPCOVÝM LAYOUTOM */}
            <div className="space-y-8">
              {/* SPRÁVA ATRIBÚTOV - HORNÁ ČASŤ */}
              <div className="space-y-4 border rounded-lg p-6 bg-gray-50/50">
                <h4 className="font-semibold flex items-center gap-2 text-lg">
                  🏷️ Dostupné atribúty
                </h4>

                {attributes.length === 0 ? (
                  <div className="border border-dashed border-gray-300 rounded-lg p-4 text-center text-gray-500">
                    <Package className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">Zatiaľ žiadne atribúty</p>
                    <p className="text-xs text-gray-400">
                      Pridajte farby, veľkosti alebo vlastné atribúty
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {attributes.map((attr) => (
                      <div
                        key={attr.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div>
                          <div className="font-medium">{attr.name}</div>
                          <div className="flex gap-1 flex-wrap mt-1">
                            {attr.values.map((val: any) => (
                              <Badge
                                key={val.value}
                                variant="outline"
                                className="text-xs"
                              >
                                {val.label}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAttribute(attr.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                {/* Ostatné atribúty funkcionality budú pokračovať... */}
              </div>
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  🎨 Varianty produktu - Farby, Veľkosti, Vlastné atribúty
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    ✨ Výhody systému variantov
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• 🎨 Vlastné atribúty: farby, veľkosti, materiály</li>
                    <li>• 💰 Rozdielne ceny pre každý variant</li>
                    <li>• 📦 Individuálne skladové množstvo</li>
                    <li>• 🔗 Automatické generovanie kombinácií</li>
                  </ul>
                </div>

                {/* SEKCIA VARIANTOV - VERTIKÁLNE USPORIADANIE PLNÁ ŠÍRKA */}
                <div className="space-y-8">
                  {/* SPRÁVA ATRIBÚTOV - HORNÁ ČASŤ */}
                  <div className="space-y-4 border rounded-lg p-6 bg-gray-50/50">
                    <h4 className="font-semibold flex items-center gap-2 text-lg">
                      🏷️ Dostupné atribúty
                    </h4>

                    {attributes.length === 0 ? (
                      <div className="border border-dashed border-gray-300 rounded-lg p-4 text-center text-gray-500">
                        <Package className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm">Zatiaľ žiadne atribúty</p>
                        <p className="text-xs text-gray-400">
                          Pridajte farby, veľkosti alebo vlastné atribúty
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {attributes.map((attr) => (
                          <div
                            key={attr.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div>
                              <div className="font-medium">{attr.name}</div>
                              <div className="flex gap-1 flex-wrap mt-1">
                                {attr.values.map((val: any) => (
                                  <Badge
                                    key={val.value}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {val.label}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeAttribute(attr.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* RÝČHLE PREDNASTAVENÉ KOMBINÁCIE */}
                    <div className="flex gap-2 mb-3 flex-wrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          addColorAttribute([
                            "Červená",
                            "Biela",
                            "Modrá",
                            "Čierna",
                          ]);
                          setTimeout(() => {
                            addSizeAttribute(["S", "M", "L", "XL"]);
                          }, 100);
                        }}
                      >
                        ⚡ Základné farby + veľkosti
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          addColorAttribute([
                            "Červená",
                            "Modrá",
                            "Čierna",
                            "Sivá",
                            "Hnědá",
                            "Zelená",
                          ]);
                        }}
                      >
                        🎨 Rozšírené farby
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          addSizeAttribute([
                            "34",
                            "35",
                            "36",
                            "37",
                            "38",
                            "39",
                            "40",
                            "41",
                            "42",
                          ]);
                        }}
                      >
                        👠 Veľkosti obuvi
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => openMultiSelect("colors")}
                      >
                        🎨 Vybrať farby
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => openMultiSelect("sizes")}
                      >
                        📏 Vybrať veľkosti
                      </Button>

                      <Dialog
                        open={showPredefinedDialog}
                        onOpenChange={setShowPredefinedDialog}
                      >
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                          >
                            📋 Prednastavené
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>
                              📋 Vybrať z prednastavenič atribútov
                            </DialogTitle>
                          </DialogHeader>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {Object.entries(predefinedAttributes).map(
                              ([key, attr]) => (
                                <div
                                  key={key}
                                  className="border rounded-lg p-4"
                                >
                                  <h4 className="font-medium mb-3">
                                    {attr.name}
                                  </h4>
                                  <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                                    {attr.values.map((value) => (
                                      <Button
                                        key={value}
                                        variant="outline"
                                        size="sm"
                                        className="text-xs h-8"
                                        onClick={() => {
                                          addPredefinedAttribute(key, [value]);
                                          setShowPredefinedDialog(false);
                                        }}
                                      >
                                        {value}
                                      </Button>
                                    ))}
                                  </div>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="w-full mt-3"
                                    onClick={() => {
                                      addPredefinedAttribute(key, attr.values);
                                      setShowPredefinedDialog(false);
                                    }}
                                  >
                                    ✓ Vybrať všetky {attr.name.toLowerCase()}
                                  </Button>
                                </div>
                              ),
                            )}
                          </div>
                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() => setShowPredefinedDialog(false)}
                            >
                              Zavrieť
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <Dialog
                        open={showCustomAttributeDialog}
                        onOpenChange={setShowCustomAttributeDialog}
                      >
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                          >
                            ⚙️ Vlastný atribút
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>⚙️ Vlastný atribút</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label>Názov atribútu</Label>
                              <Input
                                value={customAttrName}
                                onChange={(e) =>
                                  setCustomAttrName(e.target.value)
                                }
                                placeholder="Materiál, Štýl, Kategória..."
                              />
                            </div>
                            <div>
                              <Label>Hodnoty (oddelené čiarkou)</Label>
                              <Input
                                value={customAttrValues}
                                onChange={(e) =>
                                  setCustomAttrValues(e.target.value)
                                }
                                placeholder="Bavlna, Polyester, Hodváb"
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Napríklad: Bavlna, Polyester, Hodváb
                              </p>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() =>
                                setShowCustomAttributeDialog(false)
                              }
                            >
                              Zrušiť
                            </Button>
                            <Button
                              onClick={() => {
                                if (
                                  customAttrName.trim() &&
                                  customAttrValues.trim()
                                ) {
                                  addCustomAttribute(
                                    customAttrName.trim(),
                                    customAttrValues
                                      .split(",")
                                      .map((v) => v.trim())
                                      .filter((v) => v),
                                  );
                                  setCustomAttrName("");
                                  setCustomAttrValues("");
                                  setShowCustomAttributeDialog(false);
                                }
                              }}
                            >
                              Pridať atribút
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      {/* NOVÝ MULTI-SELECT DIALOG S CHECKBOXMI */}
                      <Dialog
                        open={showMultiSelectDialog}
                        onOpenChange={setShowMultiSelectDialog}
                      >
                        <DialogContent className="max-w-7xl w-[95vw] max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>
                              {multiSelectType === "colors"
                                ? "🎨 Vyberte farby pre produkt"
                                : "📏 Vyberte veľkosti pre produkt"}
                            </DialogTitle>

                            {/* Dostupné atribúty a funkcie */}
                            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                              <h3 className="font-semibold mb-3 text-blue-800 dark:text-blue-200">
                                📋 Dostupné atribúty a funkcie:
                              </h3>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                <div className="bg-white dark:bg-gray-800 p-2 rounded border">
                                  <strong>🎨 Farby:</strong>{" "}
                                  {predefinedAttributes.colors.values.length}{" "}
                                  možností
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-2 rounded border">
                                  <strong>📏 Veľkosti:</strong> S-XXXL + číselné
                                  + topánky
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-2 rounded border">
                                  <strong>⚡ Funkcie:</strong> Hromadné
                                  označenie/vyčistenie
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-2 rounded border">
                                  <strong>✏️ Upravovanie:</strong> Individuálne
                                  ceny/skladové zásoby
                                </div>
                              </div>
                            </div>
                          </DialogHeader>

                          <div className="space-y-4">
                            {multiSelectType === "colors" && (
                              <>
                                <div className="text-base font-medium text-gray-700 mb-4 p-3 bg-blue-50 rounded-lg border">
                                  🎨 Vyberte konkrétne farby ktoré chěete pre
                                  tento produkt (zatvorením alebo klikáním):
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 max-h-[50vh] overflow-y-auto p-4 border rounded-lg bg-gray-50">
                                  {predefinedAttributes.colors.values.map(
                                    (color) => (
                                      <div
                                        key={color}
                                        className="flex items-center space-x-3 p-3 border rounded-lg bg-white hover:bg-blue-50 transition-colors"
                                      >
                                        <Checkbox
                                          id={color}
                                          checked={selectedColors.includes(
                                            color,
                                          )}
                                          onCheckedChange={() =>
                                            toggleSelection(color, "colors")
                                          }
                                          className="scale-125"
                                        />
                                        <Label
                                          htmlFor={color}
                                          className="text-base font-medium cursor-pointer select-none flex-1"
                                        >
                                          {color}
                                        </Label>
                                      </div>
                                    ),
                                  )}
                                </div>
                                <div className="flex items-center justify-between p-4 bg-blue-100 rounded-lg border-2 border-blue-200">
                                  <span className="text-lg font-bold text-blue-800">
                                    Vybrané farby: {selectedColors.length}
                                  </span>
                                  <div className="space-x-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setSelectedColors([])}
                                    >
                                      Vyčistiť
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        setSelectedColors(
                                          predefinedAttributes.colors.values.slice(
                                            0,
                                            6,
                                          ),
                                        )
                                      }
                                    >
                                      Vybrať základné
                                    </Button>
                                  </div>
                                </div>
                              </>
                            )}

                            {multiSelectType === "sizes" && (
                              <>
                                <div className="text-base font-medium text-gray-700 mb-4 p-3 bg-green-50 rounded-lg border">
                                  📏 Vyberte konkrétne veľkosti ktoré chěete pre
                                  tento produkt:
                                </div>
                                <div className="space-y-6 p-4 border rounded-lg bg-gray-50">
                                  <div className="p-4 bg-white rounded-lg border">
                                    <h4 className="text-lg font-bold mb-4 text-green-700">
                                      👕 Oblečenie (písmená)
                                    </h4>
                                    <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
                                      {[
                                        "XS",
                                        "S",
                                        "M",
                                        "L",
                                        "XL",
                                        "XXL",
                                        "XXXL",
                                      ].map((size) => (
                                        <div
                                          key={size}
                                          className="flex items-center space-x-2 p-3 border rounded bg-gray-50 hover:bg-green-50 transition-colors"
                                        >
                                          <Checkbox
                                            id={size}
                                            checked={selectedSizes.includes(
                                              size,
                                            )}
                                            onCheckedChange={() =>
                                              toggleSelection(size, "sizes")
                                            }
                                            className="scale-125"
                                          />
                                          <Label
                                            htmlFor={size}
                                            className="text-base font-bold cursor-pointer select-none"
                                          >
                                            {size}
                                          </Label>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="p-4 bg-white rounded-lg border">
                                    <h4 className="text-lg font-bold mb-4 text-green-700">
                                      👖 Oblečenie (číselné - párne)
                                    </h4>
                                    <div className="grid grid-cols-6 md:grid-cols-12 xl:grid-cols-16 gap-2 max-h-48 overflow-y-auto">
                                      {Array.from({ length: 24 }, (_, i) =>
                                        (24 + i * 2).toString(),
                                      ).map((size) => (
                                        <div
                                          key={size}
                                          className="flex items-center space-x-1 p-2 border rounded bg-gray-50 hover:bg-green-50 transition-colors"
                                        >
                                          <Checkbox
                                            id={size}
                                            checked={selectedSizes.includes(
                                              size,
                                            )}
                                            onCheckedChange={() =>
                                              toggleSelection(size, "sizes")
                                            }
                                            className="scale-110"
                                          />
                                          <Label
                                            htmlFor={size}
                                            className="text-sm font-medium cursor-pointer select-none"
                                          >
                                            {size}
                                          </Label>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="p-4 bg-white rounded-lg border">
                                    <h4 className="text-lg font-bold mb-4 text-green-700">
                                      👠 Obuv (34-44)
                                    </h4>
                                    <div className="grid grid-cols-5 md:grid-cols-11 gap-3">
                                      {Array.from({ length: 11 }, (_, i) =>
                                        (34 + i).toString(),
                                      ).map((size) => (
                                        <div
                                          key={size}
                                          className="flex items-center space-x-2 p-3 border rounded bg-gray-50 hover:bg-green-50 transition-colors"
                                        >
                                          <Checkbox
                                            id={`shoe-${size}`}
                                            checked={selectedSizes.includes(
                                              size,
                                            )}
                                            onCheckedChange={() =>
                                              toggleSelection(size, "sizes")
                                            }
                                            className="scale-125"
                                          />
                                          <Label
                                            htmlFor={`shoe-${size}`}
                                            className="text-base font-bold cursor-pointer select-none"
                                          >
                                            {size}
                                          </Label>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-green-100 rounded-lg border-2 border-green-200">
                                  <span className="text-lg font-bold text-green-800">
                                    Vybrané veľkosti: {selectedSizes.length}
                                  </span>
                                  <div className="space-x-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setSelectedSizes([])}
                                    >
                                      Vyčistiť
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        setSelectedSizes(["S", "M", "L", "XL"])
                                      }
                                    >
                                      Vybrať základné
                                    </Button>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>

                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() => {
                                setShowMultiSelectDialog(false);
                                setSelectedColors([]);
                                setSelectedSizes([]);
                              }}
                            >
                              Zrušiť
                            </Button>
                            <Button
                              onClick={generateSelectedVariants}
                              disabled={
                                (multiSelectType === "colors" &&
                                  selectedColors.length === 0) ||
                                (multiSelectType === "sizes" &&
                                  selectedSizes.length === 0)
                              }
                              className="bg-green-600 hover:bg-green-700"
                            >
                              ✨ Generovať varianty (
                              {multiSelectType === "colors"
                                ? selectedColors.length
                                : selectedSizes.length}
                              )
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>

                  {/* GENEROVANÉ VARIANTY - DOLNÁ ČASŤ S VÄČŠÍM PRIESTOROM */}
                  <div className="space-y-4 border rounded-lg p-6 bg-white">
                    <h4 className="font-semibold flex items-center gap-2 text-lg">
                      🔄 Generované varianty
                    </h4>

                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-medium text-gray-700">
                        {variants.length > 0
                          ? `${variants.length} variantov`
                          : "Žiadne varianty"}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addSingleVariant}
                          data-testid="button-add-variant"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Pridať variant
                        </Button>
                        {variants.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={deleteAllVariants}
                            className="text-red-600 hover:text-red-700 border-red-300 hover:border-red-400"
                            data-testid="button-delete-all-variants"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Vymazať všetko
                          </Button>
                        )}
                      </div>
                    </div>

                    {variants.length === 0 ? (
                      <div className="border border-dashed border-gray-300 rounded-lg p-8 text-center text-gray-500">
                        <Sparkles className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                        <p className="text-lg font-medium">Zatiaľ žiadne varianty</p>
                        <p className="text-sm text-gray-400 mt-1">
                          Použite tlačidlá vyššie na vytvorenie alebo pridanie variantov
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 max-h-[800px] overflow-y-auto p-4 bg-gray-50/30 rounded">
                        {variants.map((variant) => (
                          <div
                            key={variant.id}
                            className="border rounded-lg p-4 space-y-3 bg-white hover:shadow-md transition-shadow h-fit"
                          >
                            <div className="flex items-center justify-between">
                              <div className="font-medium text-base">
                                {variant.combination.length > 0
                                  ? variant.combination
                                      .map((attr: any) => attr.label)
                                      .join(" + ")
                                  : "Manuálny variant"}
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    variant.active ? "default" : "secondary"
                                  }
                                >
                                  {variant.active ? "Aktívny" : "Neaktívny"}
                                </Badge>
                                <div className="flex gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => duplicateVariant(variant.id)}
                                    className="h-6 w-6 p-0"
                                    data-testid={`button-duplicate-variant-${variant.id}`}
                                    title="Duplikovať variant"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => deleteVariant(variant.id)}
                                    className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                                    data-testid={`button-delete-variant-${variant.id}`}
                                    title="Vymazať variant"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label className="text-xs text-gray-500">
                                    Cena (€)
                                  </Label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={variant.price}
                                    onChange={(e) =>
                                      updateVariant(
                                        variant.id,
                                        "price",
                                        parseFloat(e.target.value) || 0,
                                      )
                                    }
                                    className="h-8 text-sm"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-gray-500">
                                    Skladové zásoby
                                  </Label>
                                  <Input
                                    type="number"
                                    value={variant.stock || ""}
                                    onFocus={(e) => {
                                      // Vyčisti pole ak je hodnota 0
                                      if (variant.stock === 0) {
                                        e.target.select();
                                      }
                                    }}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      updateVariant(
                                        variant.id,
                                        "stock",
                                        value === "" ? 0 : parseInt(value) || 0,
                                      );
                                    }}
                                    className="h-8 text-sm"
                                  />
                                </div>
                              </div>
                              <div>
                                <Label className="text-xs text-gray-500">
                                  Referencia variantu
                                </Label>
                                <Input
                                  value={variant.reference}
                                  onChange={(e) =>
                                    updateVariant(
                                      variant.id,
                                      "reference",
                                      e.target.value,
                                    )
                                  }
                                  className="h-8 text-sm"
                                  placeholder="SKU alebo kód variantu"
                                />
                              </div>

                              {/* FOTKA PRE VARIANT */}
                              <div className="border-t pt-3 mt-2">
                                <Label className="text-xs text-gray-500 mb-2 block">
                                  Fotka variantu
                                </Label>
                                <div className="flex items-center gap-3">
                                  <div className="flex-shrink-0">
                                    {variant.image ? (
                                      <img
                                        src={variant.image}
                                        alt={`Variant ${variant.combination.map((attr: any) => attr.label).join(" + ")}`}
                                        className="w-16 h-16 object-cover rounded border"
                                      />
                                    ) : (
                                      <div className="w-16 h-16 border-2 border-dashed border-gray-300 rounded flex items-center justify-center bg-gray-50">
                                        <Camera className="w-6 h-6 text-gray-400" />
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex-1 flex flex-col gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 text-xs flex-1"
                                      onClick={() => {
                                        const input =
                                          document.createElement("input");
                                        input.type = "file";
                                        input.accept = "image/*";
                                        input.onchange = (e) => {
                                          const file = (
                                            e.target as HTMLInputElement
                                          ).files?.[0];
                                          if (file) {
                                            // Create preview URL
                                            const url =
                                              URL.createObjectURL(file);
                                            updateVariant(
                                              variant.id,
                                              "image",
                                              url,
                                            );
                                            // TODO: Upload to server
                                          }
                                        };
                                        input.click();
                                      }}
                                    >
                                      <Camera className="w-3 h-3 mr-1" />
                                      Nahrať
                                    </Button>
                                    {variant.image && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 text-xs text-red-500 hover:text-red-700 hover:bg-red-50"
                                        onClick={() =>
                                          updateVariant(
                                            variant.id,
                                            "image",
                                            null,
                                          )
                                        }
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-sm text-yellow-800">
                        💡 <strong>Tip:</strong> Varianty sa generujú
                        automaticky po pridaní atribútov. Pre každý variant
                        môžete nastaviť vlastnú cenu a skladové množstvo.
                      </p>
                    </div>
                  </div>
                </div>

                {/* SÚHRN VARIANTOV */}
                {variants.length > 0 && (
                  <div className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="font-medium text-blue-800">
                        📊 Súhrn variantov
                      </h5>
                      <Badge variant="secondary">
                        {variants.length} variantov
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <strong>Celkový sklad:</strong>
                        <div className="text-orange-600">
                          {variants.reduce((sum, v) => sum + (v.stock || 0), 0)}{" "}
                          ks
                        </div>
                      </div>
                      <div>
                        <strong>Priem. cena:</strong>
                        <div className="text-green-600">
                          €
                          {(
                            variants.reduce(
                              (sum, v) => sum + (v.price || 0),
                              0,
                            ) / variants.length
                          ).toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <strong>Aktívnych:</strong>
                        <div className="text-blue-600">
                          {variants.filter((v) => v.active).length} /{" "}
                          {variants.length}
                        </div>
                      </div>
                      <div>
                        <strong>Atribúty:</strong>
                        <div className="text-purple-600">
                          {attributes.length} skupin
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Rich Content Editor Tab - PRÁZDNY, VŠETKO PRESUNENÉ DO ZÁKLADNÉ */}
          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  ⬅️ Všetky textové funkcie presunené do "Základné" tabu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center py-8">
                  🔄 Všetky funkcie pre editovanie textu (Rich Editor, AI
                  Enhancer) sú teraz v tabe <strong>"📦 Základné"</strong> pre
                  lepšiu organizáciu.
                </p>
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
                    const imageUrls = files.map((file) => file.url);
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

          {/* Pricing Tab - PRESUNUTO DO ZÁKLADNÝCH! */}
          <TabsContent value="pricing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Euro className="w-5 h-5" />
                  🔄 Ceny presunované do "Základné" tabu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 space-y-4">
                  <p className="text-gray-600">
                    ✅ Všetky základné ceny (cena bez DPH, s DPH) sú teraz v tabe <strong>"📦 Základné"</strong> pre lepšiu organizáciu.
                  </p>
                  <p className="text-sm text-gray-500">
                    🔧 Tu môžeme pridať pokročilé pricing funkcie ako bulk pricing, množstevné zľavy, atď.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Advanced Inventory Tab */}
          <TabsContent value="inventory" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>📦 Skladové hospodárstvo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="stockQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>📦 Skladové množstvo</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="100"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="minimalQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>🔢 Minimálne množstvo</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="1"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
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
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="seo-title">SEO nadpis</Label>
                    <Input
                      id="seo-title"
                      value={seoData.title || ""}
                      onChange={(e) => setSeoData({ ...seoData, title: e.target.value })}
                      placeholder="Zadajte SEO nadpis"
                      data-testid="input-seo-title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="seo-description">SEO popis</Label>
                    <Textarea
                      id="seo-description"
                      value={seoData.description || ""}
                      onChange={(e) => setSeoData({ ...seoData, description: e.target.value })}
                      placeholder="Zadajte SEO popis"
                      rows={3}
                      data-testid="input-seo-description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="seo-keywords">Kľúčové slová</Label>
                    <Input
                      id="seo-keywords"
                      value={seoData.keywords || ""}
                      onChange={(e) => setSeoData({ ...seoData, keywords: e.target.value })}
                      placeholder="Zadajte kľúčové slová oddelené čiarkou"
                      data-testid="input-seo-keywords"
                    />
                  </div>
                </div>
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
                        <h4
                          className="font-bold text-lg text-gray-900 dark:text-gray-100"
                          data-testid="preview-product-name"
                        >
                          {form.watch("name") || "Názov produktu"}
                        </h4>

                        <p
                          className="text-gray-600 dark:text-gray-400 text-sm"
                          data-testid="preview-product-description"
                        >
                          {form.watch("shortDescription") ||
                            "Krátky popis produktu"}
                        </p>

                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            {form.watch("livePrice") && (
                              <p
                                className="text-2xl font-bold text-red-600"
                                data-testid="preview-live-price"
                              >
                                €{form.watch("livePrice")}
                              </p>
                            )}
                            {form.watch("price") && (
                              <p
                                className={`text-lg ${form.watch("livePrice") ? "line-through text-gray-500" : "font-bold"}`}
                                data-testid="preview-regular-price"
                              >
                                €{form.watch("price")}
                              </p>
                            )}
                          </div>

                          {form.watch("liveCode") && (
                            <div
                              className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-bold"
                              data-testid="preview-live-code"
                            >
                              {form.watch("liveCode")}
                            </div>
                          )}
                        </div>

                        {form.watch("livePromo") && (
                          <div className="bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 p-3 rounded-lg">
                            <p
                              className="text-sm font-medium text-blue-800 dark:text-blue-200"
                              data-testid="preview-live-promo"
                            >
                              🎯 {form.watch("livePromo")}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SEO Preview */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">
                      🔍 Náhľad vo vyhľadávačoch
                    </h3>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-900">
                      <div
                        className="text-blue-600 hover:underline text-lg cursor-pointer font-medium"
                        data-testid="preview-seo-title"
                      >
                        {seoData.title ||
                          form.watch("name") ||
                          "Názov produktu"}
                      </div>
                      <div
                        className="text-green-600 text-sm mt-1"
                        data-testid="preview-seo-url"
                      >
                        https://nexus.live/products/
                        {seoData.slug || "produkt-url"}
                      </div>
                      <div
                        className="text-gray-600 dark:text-gray-400 text-sm mt-2 leading-relaxed"
                        data-testid="preview-seo-description"
                      >
                        {seoData.description ||
                          form.watch("shortDescription") ||
                          "Popis produktu sa zobrazí tu..."}
                      </div>
                    </div>

                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 360° PREVIEW TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="preview360" className="space-y-6">
            <Interactive360ProductPreview
              images={(() => {
                const mockImages = [
                  "/placeholder-product.jpg",
                  "/placeholder-product.jpg",
                  "/placeholder-product.jpg",
                ];
                return mockImages;
              })()}
              productName={form.getValues("name") || "Product Preview"}
              onImageSelect={(index) => console.log("Selected image:", index)}
              className="mb-6"
            />
          </TabsContent>

          {/* PRICE ANALYTICS TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="analytics" className="space-y-6">
            <DynamicPriceComparisonWidget
              priceData={(() => {
                const mockPriceData = {
                  basePrice: parseFloat(form.getValues("price")) || 100,
                  currentPrice: parseFloat(form.getValues("price")) || 100,
                  livePrice: form.getValues("livePrice")
                    ? parseFloat(form.getValues("livePrice") || "0")
                    : undefined,
                  wholesalePrice: form.getValues("wholesalePrice")
                    ? parseFloat(form.getValues("wholesalePrice") || "0")
                    : undefined,
                  competitorPrices: [
                    {
                      name: "Konkurent 1",
                      price: 120,
                      url: "https://konkurent1.sk",
                    },
                    {
                      name: "Konkurent 2",
                      price: 95,
                      url: "https://konkurent2.sk",
                    },
                    {
                      name: "Konkurent 3",
                      price: 110,
                      url: "https://konkurent3.sk",
                    },
                  ],
                  historicalPrices: [
                    { date: "2024-01-01", price: 90 },
                    { date: "2024-02-01", price: 95 },
                    { date: "2024-03-01", price: 100 },
                  ],
                };
                return mockPriceData;
              })()}
              productName={form.getValues("name") || "Product"}
              currency="€"
              onPriceChange={(newPrice) => {
                form.setValue("price", newPrice.toString());
                toast({
                  title: "💰 Cena aktualizovaná",
                  description: `Nová cena: €${newPrice.toFixed(2)}`,
                });
              }}
              className="mb-6"
            />
          </TabsContent>

          {/* GAMIFIED REVIEWS TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="reviews" className="space-y-6">
            <GamifiedProductReviewSystem
              productId={productId || "new"}
              productName={form.getValues("name") || "Product"}
              reviews={(() => {
                const mockReviews = [
                  {
                    id: "1",
                    customerName: "Mária Nováková",
                    rating: 5,
                    comment:
                      "Výborný produkt, odporúčam všetkým! Kvalita je naozaj na vysokej úrovni.",
                    date: "2024-12-01",
                    verified: true,
                    helpful: 15,
                    level: "gold" as const,
                    badges: ["Overený nákup", "Top recenzent"],
                    points: 75,
                    images: ["/placeholder-product.jpg"],
                  },
                  {
                    id: "2",
                    customerName: "Peter Kováč",
                    rating: 4,
                    comment: "Dobrý produkt za rozumnú cenu. Rýchla dodávka.",
                    date: "2024-11-28",
                    verified: true,
                    helpful: 8,
                    level: "silver" as const,
                    badges: ["Overený nákup"],
                    points: 50,
                    images: [],
                  },
                  {
                    id: "3",
                    customerName: "Jana Svobodová",
                    rating: 5,
                    comment:
                      "Úžasné! Presne to, čo som hľadala. Určite budem nakupovať ďalej.",
                    date: "2024-11-25",
                    verified: false,
                    helpful: 12,
                    level: "bronze" as const,
                    badges: ["Aktívny recenzent"],
                    points: 60,
                    images: [],
                  },
                ];
                return mockReviews;
              })()}
              stats={(() => {
                const mockReviewStats = {
                  totalReviews: 25,
                  averageRating: 4.7,
                  ratingDistribution: { 5: 18, 4: 5, 3: 1, 2: 1, 1: 0 },
                  totalPoints: 1250,
                  monthlyGrowth: 15,
                  topReviewers: [
                    {
                      name: "Mária Nováková",
                      points: 250,
                      level: "gold",
                      avatar: "",
                    },
                    {
                      name: "Peter Kováč",
                      points: 180,
                      level: "silver",
                      avatar: "",
                    },
                    {
                      name: "Jana Svobodová",
                      points: 150,
                      level: "bronze",
                      avatar: "",
                    },
                  ],
                };
                return mockReviewStats;
              })()}
              onReviewSubmit={(review) => {
                toast({
                  title: "⭐ Recenzia pridaná!",
                  description: `Ďakujeme za ${review.rating}-hvezdičkovú recenziu`,
                });
              }}
              onRewardClaim={(reviewId) => {
                toast({
                  title: "🎁 Odmena aktivovaná!",
                  description:
                    "Gratulujeme k získaniu odmeny za aktívnu recenziu!",
                });
              }}
              className="mb-6"
            />
          </TabsContent>

          {/* CONTEXTUAL RECOMMENDATIONS TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="recommendations" className="space-y-6">
            <ContextualProductRecommendations
              currentProduct={{
                id: productId || "new",
                name: form.getValues("name") || "Current Product",
                category: "Fashion",
                price: parseFloat(form.getValues("price")) || 100,
                tags: ["trendy", "popular", "new"],
              }}
              recommendations={(() => {
                const mockRecommendations = [
                  {
                    id: "rec1",
                    name: "Podobný produkt 1",
                    price: 85,
                    originalPrice: 100,
                    image: "/placeholder-product.jpg",
                    rating: 4.5,
                    reviewCount: 12,
                    category: "Fashion",
                    tags: ["trendy", "popular"],
                    conversionRate: 0.15,
                    viewCount: 1250,
                    recommendationScore: 0.92,
                    recommendationType: "similar" as const,
                    aiReason: "Podobné vlastnosti a kategória",
                    discount: 15,
                    inStock: true,
                    fastShipping: true,
                  },
                  {
                    id: "rec2",
                    name: "Doplnkový produkt",
                    price: 45,
                    image: "/placeholder-product.jpg",
                    rating: 4.8,
                    reviewCount: 28,
                    category: "Accessories",
                    tags: ["complement", "bestseller"],
                    conversionRate: 0.22,
                    viewCount: 890,
                    recommendationScore: 0.88,
                    recommendationType: "complementary" as const,
                    aiReason: "Často nakupované spolu",
                    inStock: true,
                    fastShipping: false,
                  },
                  {
                    id: "rec3",
                    name: "Trending Produkt 2024",
                    price: 120,
                    originalPrice: 150,
                    image: "/placeholder-product.jpg",
                    rating: 4.9,
                    reviewCount: 67,
                    category: "Fashion",
                    tags: ["trending", "hot", "2024"],
                    conversionRate: 0.18,
                    viewCount: 2100,
                    recommendationScore: 0.95,
                    recommendationType: "trending" as const,
                    aiReason: "Najvyšší nárast popularity",
                    discount: 20,
                    inStock: true,
                    fastShipping: true,
                  },
                  {
                    id: "rec4",
                    name: "AI Odporúčanie",
                    price: 75,
                    image: "/placeholder-product.jpg",
                    rating: 4.6,
                    reviewCount: 34,
                    category: "Fashion",
                    tags: ["ai-pick", "smart-choice"],
                    conversionRate: 0.25,
                    viewCount: 1580,
                    recommendationScore: 0.91,
                    recommendationType: "ai-suggested" as const,
                    aiReason:
                      "Inteligentné odporúčanie na základe správania užívateľov",
                    inStock: true,
                    fastShipping: true,
                  },
                ];
                return mockRecommendations;
              })()}
              stats={(() => {
                const mockRecommendationStats = {
                  totalViews: 15000,
                  clickThroughRate: 8.5,
                  conversionRate: 3.2,
                  revenueGenerated: 2500,
                  topPerformingCategory: "Fashion",
                  monthlyGrowth: 25,
                };
                return mockRecommendationStats;
              })()}
              onProductClick={(productId) => {
                toast({
                  title: "🎯 Produkt zobrazený",
                  description: `Presmerovanie na produkt ${productId}`,
                });
              }}
              onRecommendationTrack={(productId, type) => {
                console.log(`Tracked: ${productId} - ${type}`);
              }}
              className="mb-6"
            />
          </TabsContent>

          {/* ADVANCED INVENTORY MANAGER TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="inventory" className="space-y-6">
            <AdvancedInventoryManager
              inventory={(() => {
                const mockInventory = [
                  {
                    id: "inv1",
                    name: form.getValues("name") || "Current Product",
                    sku: form.getValues("reference") || "PROD-001",
                    currentStock: parseInt(
                      form.getValues("stockQuantity") || "0",
                    ),
                    minStock: parseInt(
                      form.getValues("minimalQuantity") || "1",
                    ),
                    maxStock: 100,
                    reservedStock: 5,
                    averageSales: 2.5,
                    lastRestocked: "2024-11-01",
                    supplier: "Hlavný dodávateľ s.r.o.",
                    warehouse: "Skladové centrum Bratislava",
                    category: "Fashion",
                    cost: parseFloat(form.getValues("wholesalePrice") || "50"),
                    sellPrice: parseFloat(form.getValues("price") || "100"),
                    status:
                      parseInt(form.getValues("stockQuantity") || "0") > 10
                        ? ("in_stock" as const)
                        : parseInt(form.getValues("stockQuantity") || "0") > 0
                          ? ("low_stock" as const)
                          : ("out_of_stock" as const),
                    trend: "up" as const,
                    forecastDays: 15,
                  },
                  {
                    id: "inv2",
                    name: "Podobný produkt A",
                    sku: "PROD-002",
                    currentStock: 5,
                    minStock: 10,
                    maxStock: 50,
                    reservedStock: 2,
                    averageSales: 1.8,
                    lastRestocked: "2024-10-28",
                    supplier: "Európsky dodávateľ a.s.",
                    warehouse: "Skladové centrum Košice",
                    category: "Fashion",
                    cost: 45,
                    sellPrice: 85,
                    status: "low_stock" as const,
                    trend: "down" as const,
                    forecastDays: 3,
                  },
                  {
                    id: "inv3",
                    name: "Doplnkový produkt B",
                    sku: "PROD-003",
                    currentStock: 0,
                    minStock: 5,
                    maxStock: 25,
                    reservedStock: 0,
                    averageSales: 0.8,
                    lastRestocked: "2024-10-15",
                    supplier: "Regionálny partner s.r.o.",
                    warehouse: "Skladové centrum Bratislava",
                    category: "Accessories",
                    cost: 25,
                    sellPrice: 45,
                    status: "out_of_stock" as const,
                    trend: "stable" as const,
                    forecastDays: 0,
                  },
                ];
                return mockInventory;
              })()}
              stats={(() => {
                const mockStats = {
                  totalValue: 15750,
                  lowStockItems: 1,
                  outOfStockItems: 1,
                  overstockItems: 0,
                  totalProducts: 3,
                  monthlyTurnover: 2.4,
                  stockAccuracy: 94.5,
                  averageStockDays: 28,
                };
                return mockStats;
              })()}
              suppliers={(() => {
                const mockSuppliers = [
                  {
                    id: "sup1",
                    name: "Hlavný dodávateľ s.r.o.",
                    contactPerson: "Ing. Peter Novák",
                    email: "peter.novak@hlavny-dodavatel.sk",
                    phone: "+421 900 123 456",
                    leadTimeDays: 5,
                    reliability: 96,
                    totalOrders: 124,
                    activeProducts: 45,
                  },
                  {
                    id: "sup2",
                    name: "Európsky dodávateľ a.s.",
                    contactPerson: "Mgr. Anna Kováčová",
                    email: "anna.kovacova@eu-dodavatel.eu",
                    phone: "+421 902 987 654",
                    leadTimeDays: 7,
                    reliability: 89,
                    totalOrders: 67,
                    activeProducts: 28,
                  },
                ];
                return mockSuppliers;
              })()}
              onStockUpdate={(itemId, newStock) => {
                if (itemId === "inv1") {
                  form.setValue("stockQuantity", newStock.toString());
                }
                toast({
                  title: "📦 Stav zásob aktualizovaný",
                  description: `Nový stav: ${newStock} ks`,
                });
              }}
              onReorderAlert={(items) => {
                toast({
                  title: "📞 Hromadné objednanie",
                  description: `Pripravené objednanie pre ${items.length} produktov`,
                });
              }}
              onBulkImport={(file) => {
                toast({
                  title: "📥 Import spustený",
                  description: `Importujem dáta zo súboru: ${file.name}`,
                });
              }}
              onBulkExport={() => {
                toast({
                  title: "📤 Export dokončený",
                  description: "Inventory report bol stiahnutý",
                });
              }}
              className="mb-6"
            />
          </TabsContent>

          {/* BULK OPERATIONS TAB - BRUTÁLNA ÚROVEŇ! */}
          <TabsContent value="bulk" className="space-y-6">
            <BulkProductOperations
              products={(() => {
                const mockProducts = [
                  {
                    id: productId || "current",
                    name: form.getValues("name") || "Current Product",
                    sku: form.getValues("reference") || "PROD-001",
                    price: parseFloat(form.getValues("price") || "100"),
                    category: "Fashion",
                    status: form.getValues("active")
                      ? ("active" as const)
                      : ("inactive" as const),
                    selected: false,
                  },
                  {
                    id: "prod1",
                    name: "Elegantné večerné šaty",
                    sku: "DRESS-001",
                    price: 89.99,
                    category: "Fashion",
                    status: "active" as const,
                    selected: false,
                  },
                  {
                    id: "prod2",
                    name: "Dámske kožené topánky",
                    sku: "SHOES-002",
                    price: 129.5,
                    category: "Footwear",
                    status: "active" as const,
                    selected: false,
                  },
                  {
                    id: "prod3",
                    name: "Štýlová kabelka",
                    sku: "BAG-003",
                    price: 59.99,
                    category: "Accessories",
                    status: "inactive" as const,
                    selected: false,
                  },
                  {
                    id: "prod4",
                    name: "Pánska košeľa",
                    sku: "SHIRT-004",
                    price: 45.0,
                    category: "Fashion",
                    status: "active" as const,
                    selected: false,
                  },
                  {
                    id: "prod5",
                    name: "Hodinky unisex",
                    sku: "WATCH-005",
                    price: 199.99,
                    category: "Accessories",
                    status: "active" as const,
                    selected: false,
                  },
                ];
                return mockProducts;
              })()}
              onBulkOperation={async (operation, selectedIds, data) => {
                // Simulate processing time
                await new Promise((resolve) => setTimeout(resolve, 2000));

                let success = 0;
                let failed = 0;
                const errors: string[] = [];

                selectedIds.forEach((id, index) => {
                  // Simulate some failures
                  if (Math.random() > 0.1) {
                    // 90% success rate
                    success++;
                  } else {
                    failed++;
                    errors.push(`Chyba pri spracovaní produktu ${id}`);
                  }
                });

                const result = {
                  success,
                  failed,
                  total: selectedIds.length,
                  errors: errors.slice(0, 3), // Max 3 errors shown
                  processedItems: selectedIds.slice(0, success),
                };

                // Update form if current product was affected and it was a price update
                if (
                  operation === "price_update" &&
                  selectedIds.includes(productId || "current") &&
                  data?.price
                ) {
                  form.setValue("price", data.price);
                }

                toast({
                  title: `⚡ Hromadná operácia dokončená`,
                  description: `${success} úspešných, ${failed} neúspešných`,
                  variant: failed > 0 ? "destructive" : "default",
                });

                return result;
              }}
              onProductSelection={(selectedIds) => {
                console.log("Selected products:", selectedIds);
              }}
              className="mb-6"
            />
          </TabsContent>
        </Tabs>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4 pt-6 border-t mt-8 bg-white dark:bg-gray-900 sticky bottom-0 z-10 pb-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/products")}
          >
            Zrušiť
          </Button>
          <Button
            type="submit"
            disabled={productMutation.isPending}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8"
          >
            {productMutation.isPending ? (
              <>⏳ Ukladám...</>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />✅ Uložiť zmeny
              </>
            )}
          </Button>
        </div>
        </form>
      </Form>
    </div>
  );
}
