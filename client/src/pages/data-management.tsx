import { ImportExportManager } from "@/components/ImportExportManager";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { FileUp, FileDown, Link, Database, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function DataManagement() {
  const { user } = useAuth();
  const tenantId = user?.tenantId || "test-tenant";

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Správa dát</h1>
        <p className="text-lg text-muted-foreground">
          Import, export a synchronizácia produktov, objednávok a zákazníkov
        </p>
      </div>

      <div className="grid gap-6 mb-8 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <FileUp className="h-5 w-5 text-blue-500" />
              <Badge variant="secondary">CSV, XLSX, XML</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <h3 className="font-semibold mb-1">Import dát</h3>
            <p className="text-sm text-muted-foreground">
              Hromadný import z rôznych formátov
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <FileDown className="h-5 w-5 text-green-500" />
              <Badge variant="secondary">Multi-formát</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <h3 className="font-semibold mb-1">Export dát</h3>
            <p className="text-sm text-muted-foreground">
              Stiahnite vaše dáta v požadovanom formáte
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Link className="h-5 w-5 text-purple-500" />
              <Badge variant="secondary">WebService</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <h3 className="font-semibold mb-1">PrestaShop</h3>
            <p className="text-sm text-muted-foreground">
              Prepojenie s PrestaShop API
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Database className="h-5 w-5 text-orange-500" />
              <Badge variant="secondary">Real-time</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <h3 className="font-semibold mb-1">Synchronizácia</h3>
            <p className="text-sm text-muted-foreground">
              Automatická synchronizácia dát
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Prehľad</TabsTrigger>
          <TabsTrigger value="import-export">Import/Export</TabsTrigger>
          <TabsTrigger value="help">Pomocník</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Rýchly prehľad funkcií</CardTitle>
              <CardDescription>
                Všetky nástroje pre správu vašich dát na jednom mieste
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <h4 className="font-semibold">Import produktov</h4>
                    <p className="text-sm text-muted-foreground">
                      Hromadný import z CSV, Excel alebo XML súborov. Podporuje PrestaShop formát.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <h4 className="font-semibold">Export dát</h4>
                    <p className="text-sm text-muted-foreground">
                      Exportujte produkty, objednávky a zákazníkov do viacerých formátov.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <h4 className="font-semibold">PrestaShop integrácia</h4>
                    <p className="text-sm text-muted-foreground">
                      Kompletná synchronizácia s PrestaShop cez WebService API.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <h4 className="font-semibold">Automatická synchronizácia</h4>
                    <p className="text-sm text-muted-foreground">
                      Nastaviteľná automatická synchronizácia dát každú hodinu.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <div className="flex gap-3">
                  <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div className="space-y-2">
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                      Tip: Začnite s testovacím importom
                    </h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      Pred hromadným importom odporúčame najprv vyskúšať import s malým počtom produktov,
                      aby ste overili správnosť formátu a mapovania polí.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import-export">
          <ImportExportManager tenantId={tenantId} />
        </TabsContent>

        <TabsContent value="help" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Formát CSV súborov</CardTitle>
              <CardDescription>
                Štruktúra CSV súborov pre import
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Produkty CSV</h4>
                  <div className="bg-muted p-3 rounded-lg font-mono text-sm">
                    code,name,description,price,stock,ean13,weight,active<br/>
                    SKU001,"Tričko modré","Bavlnené tričko",19.99,50,8588005123456,0.2,true<br/>
                    SKU002,"Rifle dámske","Strečové rifle",49.99,30,8588005123457,0.5,true
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Zákazníci CSV</h4>
                  <div className="bg-muted p-3 rounded-lg font-mono text-sm">
                    name,email,phone,tags<br/>
                    "Ján Novák",jan@example.com,0901234567,"vip,zlatý"<br/>
                    "Mária Kováčová",maria@example.com,0902345678,"nový"
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>PrestaShop konfigurácia</CardTitle>
              <CardDescription>
                Ako nastaviť PrestaShop WebService
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <Badge>1</Badge>
                <div>
                  <h4 className="font-semibold">Aktivujte WebService</h4>
                  <p className="text-sm text-muted-foreground">
                    V PrestaShop admin → Pokročilé parametre → WebService
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Badge>2</Badge>
                <div>
                  <h4 className="font-semibold">Vytvorte API kľúč</h4>
                  <p className="text-sm text-muted-foreground">
                    Kliknite na "Pridať nový kľúč" a nastavte oprávnenia
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Badge>3</Badge>
                <div>
                  <h4 className="font-semibold">Nastavte oprávnenia</h4>
                  <p className="text-sm text-muted-foreground">
                    Povolte GET, POST, PUT pre products, orders, customers
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Badge>4</Badge>
                <div>
                  <h4 className="font-semibold">Skopírujte API kľúč</h4>
                  <p className="text-sm text-muted-foreground">
                    Použite vygenerovaný kľúč v NEXUS integrácii
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Časté problémy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold">Nesprávne kódovanie znakov</h4>
                  <p className="text-sm text-muted-foreground">
                    Uistite sa, že CSV súbory sú v UTF-8 kódovaní
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold">Duplicitné kódy produktov</h4>
                  <p className="text-sm text-muted-foreground">
                    Každý produkt musí mať unikátny kód (SKU/reference)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                <div>
                  <h4 className="font-semibold">PrestaShop connection timeout</h4>
                  <p className="text-sm text-muted-foreground">
                    Skontrolujte firewall a povolte prístup k WebService
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}