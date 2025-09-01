import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@shared/schema";
import { Search, Plus, Edit } from "lucide-react";
import { Link } from "wouter";

export default function ProductCatalog() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
    refetchInterval: 30000, // Refresh every 30 seconds (less frequent for products)
    staleTime: 15000, // Cache for 15 seconds
    cacheTime: 60000, // Cache for 60 seconds
  });

  const filteredProducts = products
    .filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.code.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .slice(0, 4); // Show only first 4 for dashboard overview

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Product Catalog</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="bg-muted rounded-lg p-4">
                  <div className="w-full h-40 bg-muted-foreground/20 rounded-lg mb-3"></div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <div className="h-4 bg-muted-foreground/20 rounded w-16"></div>
                      <div className="h-4 bg-muted-foreground/20 rounded w-20"></div>
                    </div>
                    <div className="h-5 bg-muted-foreground/20 rounded w-3/4"></div>
                    <div className="h-4 bg-muted-foreground/20 rounded w-full"></div>
                    <div className="flex justify-between items-center">
                      <div className="h-6 bg-muted-foreground/20 rounded w-16"></div>
                      <div className="h-8 bg-muted-foreground/20 rounded w-8"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Product Catalog</CardTitle>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
                data-testid="input-search-catalog"
              />
            </div>
            <Link href="/products">
              <Button data-testid="button-add-product-catalog">
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </Link>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredProducts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchTerm 
              ? "No products found matching your search." 
              : "No products found. Create your first product to get started."}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <Card key={product.id} className="overflow-hidden" data-testid={`catalog-product-${product.id}`}>
                <div className="aspect-square">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      data-testid={`catalog-img-${product.id}`}
                    />
                  ) : (
                    <div className="w-full h-full bg-muted flex items-center justify-center">
                      <span className="text-muted-foreground">No Image</span>
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="font-mono text-xs" data-testid={`catalog-code-${product.id}`}>
                        {product.code}
                      </Badge>
                      <Badge 
                        variant={product.stock < 5 ? "destructive" : "default"}
                        className="text-xs"
                        data-testid={`catalog-stock-${product.id}`}
                      >
                        {product.stock < 5 ? "Low Stock: " : "In Stock: "}{product.stock}
                      </Badge>
                    </div>
                    <h3 className="font-medium" data-testid={`catalog-name-${product.id}`}>
                      {product.name}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`catalog-description-${product.id}`}>
                      {product.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold" data-testid={`catalog-price-${product.id}`}>
                        ${product.price}
                      </span>
                      <Button size="sm" variant="ghost" data-testid={`catalog-edit-${product.id}`}>
                        <Edit className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {filteredProducts.length > 0 && (
          <div className="mt-6 text-center">
            <Link href="/products">
              <Button variant="outline" data-testid="button-view-all-products">
                View All Products
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
