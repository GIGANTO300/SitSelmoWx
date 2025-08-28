import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { Product, Customer, CommentWithDetails } from "@shared/schema";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  comment?: CommentWithDetails | null;
}

export default function OrderModal({ isOpen, onClose, comment }: OrderModalProps) {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [variant, setVariant] = useState("");
  const [notes, setNotes] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const { toast } = useToast();

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: customers = [] } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const response = await apiRequest("POST", "/api/orders", orderData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/social-comments"] });
      toast({
        title: "Success",
        description: "Order created successfully",
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to create order",
        variant: "destructive",
      });
    },
  });

  // Extract product code from comment content
  useEffect(() => {
    if (comment?.content) {
      const productCodes = products.map(p => p.code);
      const foundCode = productCodes.find(code => 
        comment.content.toLowerCase().includes(code.toLowerCase())
      );
      if (foundCode) {
        const product = products.find(p => p.code === foundCode);
        if (product) {
          setSelectedProduct(product.id);
        }
      }
      
      // Extract size/variant info
      const sizeMatch = comment.content.match(/size\s+(\w+)/i);
      if (sizeMatch) {
        setVariant(`Size ${sizeMatch[1]}`);
      }
    }
  }, [comment, products]);

  const handleClose = () => {
    setSelectedProduct("");
    setQuantity(1);
    setVariant("");
    setNotes("");
    setShippingAddress("");
    onClose();
  };

  const handleCreateOrder = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product) {
      toast({
        title: "Error",
        description: "Please select a product",
        variant: "destructive",
      });
      return;
    }

    const customer = comment?.customer || customers[0];
    if (!customer) {
      toast({
        title: "Error", 
        description: "Customer information not found",
        variant: "destructive",
      });
      return;
    }

    const totalAmount = (parseFloat(product.price) * quantity).toFixed(2);

    createOrderMutation.mutate({
      customerId: customer.id,
      productId: product.id,
      quantity,
      totalAmount,
      platform: comment?.platform || customer.platform || "direct",
      status: "pending",
      paymentStatus: "pending",
      shippingAddress: shippingAddress || "To be provided",
      notes: variant ? `${variant}${notes ? ` - ${notes}` : ""}` : notes,
    });
  };

  const selectedProductData = products.find(p => p.id === selectedProduct);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="order-modal">
        <DialogHeader>
          <DialogTitle>Create Order from Comment</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {comment?.customer && (
            <div data-testid="order-customer-info">
              <Label className="text-sm font-medium">Customer</Label>
              <p className="text-sm text-muted-foreground">
                {comment.customer.name} ({comment.customer.socialHandle})
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="product" className="text-sm font-medium">Product</Label>
            <Select value={selectedProduct} onValueChange={setSelectedProduct}>
              <SelectTrigger data-testid="select-order-product">
                <SelectValue placeholder="Select a product" />
              </SelectTrigger>
              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.code} - {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="quantity" className="text-sm font-medium">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              data-testid="input-order-quantity"
            />
          </div>

          <div>
            <Label htmlFor="variant" className="text-sm font-medium">Size/Variant</Label>
            <Input
              id="variant"
              placeholder="e.g., Size M, Color Blue"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              data-testid="input-order-variant"
            />
          </div>

          <div>
            <Label htmlFor="shipping" className="text-sm font-medium">Shipping Address</Label>
            <Textarea
              id="shipping"
              placeholder="Enter shipping address..."
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              className="min-h-[60px] resize-none"
              data-testid="textarea-order-address"
            />
          </div>

          <div>
            <Label htmlFor="notes" className="text-sm font-medium">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[60px] resize-none"
              data-testid="textarea-order-notes"
            />
          </div>

          {selectedProductData && (
            <div className="p-3 bg-muted rounded-lg" data-testid="order-total">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total Amount:</span>
                <span className="text-lg font-bold" data-testid="text-order-total">
                  ${(parseFloat(selectedProductData.price) * quantity).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <Button
              className="flex-1"
              onClick={handleCreateOrder}
              disabled={!selectedProduct || createOrderMutation.isPending}
              data-testid="button-create-order"
            >
              {createOrderMutation.isPending ? "Creating..." : "Create Order"}
            </Button>
            <Button
              className="flex-1"
              variant="outline"
              onClick={handleClose}
              data-testid="button-cancel-order"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
