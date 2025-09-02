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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Edit, Trash2, FolderOpen, Folder } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// Category schema for form validation
const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  parentId: z.string().optional(),
  position: z.number().min(0).optional(),
  active: z.boolean().optional(),
});

type Category = {
  id: string;
  tenantId: string;
  parentId?: string | null;
  name: string;
  description?: string | null;
  position: number;
  active: boolean;
  dateAdd: Date;
  dateUpd: Date;
};

type CategoryFormData = z.infer<typeof categorySchema>;

export default function Categories() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const { toast } = useToast();

  // Fetch categories
  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async (data: CategoryFormData) => {
      const response = await apiRequest("POST", "/api/categories", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setIsDialogOpen(false);
      setEditingCategory(null);
      toast({
        title: "Success",
        description: "Category created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create category",
        variant: "destructive",
      });
    },
  });

  // Update category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<CategoryFormData> }) => {
      const response = await apiRequest("PUT", `/api/categories/${data.id}`, data.updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setIsDialogOpen(false);
      setEditingCategory(null);
      toast({
        title: "Success", 
        description: "Category updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update category",
        variant: "destructive",
      });
    },
  });

  // Delete category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Success",
        description: "Category deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to delete category",
        variant: "destructive",
      });
    },
  });

  // Form setup
  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      description: "",
      parentId: "",
      position: 0,
      active: true,
    },
  });

  // Reset form when editing
  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    form.reset({
      name: category.name,
      description: category.description || "",
      parentId: category.parentId || "",
      position: category.position,
      active: category.active,
    });
    setIsDialogOpen(true);
  };

  // Handle form submission
  const onSubmit = (values: CategoryFormData) => {
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, updates: values });
    } else {
      createCategoryMutation.mutate(values);
    }
  };

  // Filter categories based on search
  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Helper to get category hierarchy level
  const getCategoryLevel = (category: Category): number => {
    if (!category.parentId) return 0;
    const parent = categories.find(c => c.id === category.parentId);
    return parent ? getCategoryLevel(parent) + 1 : 0;
  };

  // Helper to get parent category name
  const getParentName = (parentId?: string | null): string => {
    if (!parentId) return "Root";
    const parent = categories.find(c => c.id === parentId);
    return parent ? parent.name : "Unknown";
  };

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
                Product Categories
              </h1>
              <p className="text-muted-foreground">
                Manage your product categories and organize your catalog
              </p>
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-category">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingCategory ? "Edit Category" : "Create New Category"}
                  </DialogTitle>
                </DialogHeader>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Category name" 
                              data-testid="input-category-name"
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
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Category description"
                              rows={3}
                              data-testid="input-category-description"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="parentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Parent Category</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-parent-category">
                                <SelectValue placeholder="Select parent category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="root">Root Category</SelectItem>
                              {categories
                                .filter(c => c.id !== editingCategory?.id)
                                .map((category) => (
                                  <SelectItem key={category.id} value={category.id}>
                                    {category.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                        data-testid="button-save-category"
                        className="flex-1"
                      >
                        {editingCategory ? "Update" : "Create"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsDialogOpen(false);
                          setEditingCategory(null);
                          form.reset();
                        }}
                        data-testid="button-cancel"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-categories"
              />
            </div>
          </div>

          {/* Categories Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5" />
                Categories
                <Badge variant="secondary" data-testid="text-categories-count">
                  {filteredCategories.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground">Loading categories...</div>
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="text-center py-8">
                  <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="text-muted-foreground mb-2">
                    {searchTerm ? "No categories found" : "No categories yet"}
                  </div>
                  {!searchTerm && (
                    <p className="text-sm text-muted-foreground">
                      Create your first category to organize products
                    </p>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2 font-medium">Name</th>
                        <th className="text-left p-2 font-medium">Parent</th>
                        <th className="text-left p-2 font-medium">Status</th>
                        <th className="text-left p-2 font-medium">Position</th>
                        <th className="text-left p-2 font-medium">Created</th>
                        <th className="text-right p-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCategories
                        .sort((a, b) => a.position - b.position)
                        .map((category) => {
                          const level = getCategoryLevel(category);
                          return (
                            <tr key={category.id} className="border-b hover:bg-muted/50" data-testid={`row-category-${category.id}`}>
                              <td className="p-2">
                                <div className="flex items-center gap-2" style={{ paddingLeft: `${level * 20}px` }}>
                                  {category.parentId ? (
                                    <Folder className="h-4 w-4 text-muted-foreground" />
                                  ) : (
                                    <FolderOpen className="h-4 w-4 text-blue-500" />
                                  )}
                                  <div>
                                    <div className="font-medium" data-testid={`text-category-name-${category.id}`}>
                                      {category.name}
                                    </div>
                                    {category.description && (
                                      <div className="text-sm text-muted-foreground">
                                        {category.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-2">
                                <span className="text-sm text-muted-foreground" data-testid={`text-parent-${category.id}`}>
                                  {getParentName(category.parentId)}
                                </span>
                              </td>
                              <td className="p-2">
                                <Badge variant={category.active ? "default" : "secondary"} data-testid={`status-${category.id}`}>
                                  {category.active ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                              <td className="p-2">
                                <span className="text-sm" data-testid={`text-position-${category.id}`}>
                                  {category.position}
                                </span>
                              </td>
                              <td className="p-2">
                                <span className="text-sm text-muted-foreground">
                                  {new Date(category.dateAdd).toLocaleDateString()}
                                </span>
                              </td>
                              <td className="p-2">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(category)}
                                    data-testid={`button-edit-${category.id}`}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      if (confirm("Are you sure you want to delete this category?")) {
                                        deleteCategoryMutation.mutate(category.id);
                                      }
                                    }}
                                    data-testid={`button-delete-${category.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}