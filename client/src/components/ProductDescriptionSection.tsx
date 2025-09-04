import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Wand2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { UseFormReturn } from "react-hook-form";

interface ProductDescriptionSectionProps {
  form: UseFormReturn<any>;
}

export function ProductDescriptionSection({ form }: ProductDescriptionSectionProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const { toast } = useToast();

  const optimizeAllContent = async () => {
    const name = form.watch("name");
    const shortDesc = form.watch("shortDescription");
    const desc = form.watch("description");
    const price = form.watch("price");

    if (!name && !desc) {
      toast({
        title: "⚠️ Pridajte aspoň názov produktu",
        description: "Potrebujem základné info pre optimalizáciu",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);
    try {
      // Optimalizuj názov
      if (name) {
        const titleRes = await apiRequest("POST", "/api/ai/seo-optimize", {
          title: name,
          description: desc || "",
          targetAudience: "slovenský zákazník",
          industry: "e-commerce"
        });
        const titleData = await titleRes.json();
        if (titleData.optimizedTitle) {
          form.setValue("name", titleData.optimizedTitle, { shouldValidate: true });
        }
      }

      // Vygeneruj krátky popis ak chýba
      if (!shortDesc && name) {
        const shortRes = await apiRequest("POST", "/api/ai/generate-description", {
          productName: name,
          currentDescription: desc || "",
          style: "short",
          maxLength: 160
        });
        const shortData = await shortRes.json();
        if (shortData.description) {
          form.setValue("shortDescription", shortData.description, { shouldValidate: true });
        }
      }

      // Optimalizuj dlhý popis
      if (desc) {
        const descRes = await apiRequest("POST", "/api/ai/enhance-description", {
          originalText: desc,
          productName: name,
          productPrice: price,
          style: "professional",
          stylePrompt: "Vytvor profesionálny, predajný popis pre slovenský e-shop",
          language: "slovak"
        });
        const descData = await descRes.json();
        if (descData.enhancedText) {
          form.setValue("description", descData.enhancedText, { shouldValidate: true });
        }
      }

      toast({
        title: "✨ Všetko optimalizované!",
        description: "Názov, krátky aj dlhý popis sú teraz TOP",
      });
    } catch (error) {
      toast({
        title: "❌ Chyba optimalizácie",
        description: "Skúste to znova",
        variant: "destructive"
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  const generateFromScratch = async () => {
    const name = form.watch("name");
    const price = form.watch("price");
    
    if (!name) {
      toast({
        title: "⚠️ Zadajte názov produktu",
        description: "Aspoň názov potrebujem",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);
    try {
      const response = await apiRequest("POST", "/api/ai/generate-full-description", {
        productName: name,
        price: price,
        style: "engaging",
        includeFeatures: true,
        language: "slovak"
      });
      
      const data = await response.json();
      
      if (data.shortDescription) {
        form.setValue("shortDescription", data.shortDescription, { shouldValidate: true });
      }
      if (data.fullDescription) {
        form.setValue("description", data.fullDescription, { shouldValidate: true });
      }
      
      toast({
        title: "🚀 Vygenerované!",
        description: "Kompletné popisy vytvorené od nuly",
      });
    } catch (error) {
      toast({
        title: "❌ Chyba generovania",
        description: "Nepodarilo sa vygenerovať popisy",
        variant: "destructive"
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            📝 Názov a popisy produktu
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={generateFromScratch}
              disabled={isOptimizing}
            >
              <Wand2 className="w-4 h-4 mr-2" />
              Vygeneruj všetko
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={optimizeAllContent}
              disabled={isOptimizing}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isOptimizing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Optimalizujem...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  ✨ AI Optimalizácia
                </>
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Názov produktu */}
        <div>
          <Label htmlFor="name" className="flex items-center justify-between mb-2">
            <span>🏷️ Názov produktu *</span>
            {form.watch("name") && (
              <Badge variant="secondary" className="text-xs">
                {form.watch("name").length} znakov
              </Badge>
            )}
          </Label>
          <Input
            id="name"
            {...form.register("name")}
            placeholder="Napr: Elegantné večerné šaty"
            className="text-lg font-semibold"
          />
          {form.formState.errors.name && (
            <p className="text-red-500 text-sm mt-1">{String(form.formState.errors.name.message)}</p>
          )}
        </div>

        {/* Referencia/SKU */}
        <div>
          <Label htmlFor="reference">📋 Referencia/SKU</Label>
          <Input
            id="reference"
            {...form.register("reference")}
            placeholder="PROD-001"
          />
        </div>

        {/* Krátky popis */}
        <div>
          <Label htmlFor="shortDescription" className="flex items-center justify-between mb-2">
            <span>📋 Krátky popis (pre náhľady)</span>
            {form.watch("shortDescription") && (
              <Badge variant="secondary" className="text-xs">
                {form.watch("shortDescription").length}/160
              </Badge>
            )}
          </Label>
          <Textarea
            id="shortDescription"
            {...form.register("shortDescription")}
            placeholder="Stručný popis produktu pre zobrazenie v katalógu (max 160 znakov)"
            rows={2}
            maxLength={160}
            className="resize-none"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Zobrazuje sa v katalógu a výsledkoch vyhľadávania
          </p>
        </div>

        {/* Dlhý popis */}
        <div>
          <Label htmlFor="description" className="flex items-center justify-between mb-2">
            <span>📄 Detailný popis produktu</span>
            {form.watch("description") && (
              <Badge variant="secondary" className="text-xs">
                {form.watch("description").length} znakov
              </Badge>
            )}
          </Label>
          <Textarea
            id="description"
            {...form.register("description")}
            placeholder="Kompletný popis produktu s vlastnosťami, výhodami a detailami..."
            rows={8}
            className="resize-none"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Hlavný popis zobrazený na stránke produktu
          </p>
        </div>

        {/* AI Helper Info */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <h4 className="font-medium mb-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            💡 Ako funguje AI optimalizácia
          </h4>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• <strong>Vygeneruj všetko</strong> - vytvorí kompletné popisy od nuly</li>
            <li>• <strong>AI Optimalizácia</strong> - vylepší existujúce texty pre lepšie SEO a predaje</li>
            <li>• Automaticky optimalizuje pre slovenský trh</li>
            <li>• Pridá kľúčové slová a emočné výzvy</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}