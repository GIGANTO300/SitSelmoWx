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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Edit, Trash2, Tag, Palette, Settings2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// Types for our attribute system
type AttributeGroup = {
  id: string;
  tenantId: string;
  name: string;
  publicName: string;
  isColorGroup: boolean;
  groupType: "select" | "radio" | "color";
  position: number;
};

type Attribute = {
  id: string;
  tenantId: string;
  attributeGroupId: string;
  name: string;
  color?: string | null;
  position: number;
};

// Form schemas
const attributeGroupSchema = z.object({
  name: z.string().min(1, "Name is required"),
  publicName: z.string().min(1, "Public name is required"),
  isColorGroup: z.boolean().optional(),
  groupType: z.enum(["select", "radio", "color"]),
  position: z.number().min(0).optional(),
});

const attributeSchema = z.object({
  attributeGroupId: z.string().min(1, "Attribute group is required"),
  name: z.string().min(1, "Name is required"), 
  color: z.string().optional(),
  position: z.number().min(0).optional(),
});

type AttributeGroupFormData = z.infer<typeof attributeGroupSchema>;
type AttributeFormData = z.infer<typeof attributeSchema>;

export default function Attributes() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [isAttributeDialogOpen, setIsAttributeDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AttributeGroup | null>(null);
  const [editingAttribute, setEditingAttribute] = useState<Attribute | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const { toast } = useToast();

  // Fetch attribute groups
  const { data: attributeGroups = [], isLoading: isLoadingGroups } = useQuery<AttributeGroup[]>({
    queryKey: ["/api/attribute-groups"],
  });

  // Fetch attributes
  const { data: attributes = [], isLoading: isLoadingAttributes } = useQuery<Attribute[]>({
    queryKey: ["/api/attributes"],
  });

  // Mutations for Attribute Groups
  const createGroupMutation = useMutation({
    mutationFn: async (data: AttributeGroupFormData) => {
      const response = await apiRequest("POST", "/api/attribute-groups", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attribute-groups"] });
      setIsGroupDialogOpen(false);
      setEditingGroup(null);
      groupForm.reset();
      toast({
        title: "Success",
        description: "Attribute group created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create attribute group",
        variant: "destructive",
      });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/attribute-groups/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attribute-groups"] });
      toast({
        title: "Success",
        description: "Attribute group deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete attribute group",
        variant: "destructive",
      });
    },
  });

  // Mutations for Attributes
  const createAttributeMutation = useMutation({
    mutationFn: async (data: AttributeFormData) => {
      const response = await apiRequest("POST", "/api/attributes", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attributes"] });
      setIsAttributeDialogOpen(false);
      setEditingAttribute(null);
      attributeForm.reset();
      toast({
        title: "Success",
        description: "Attribute created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create attribute",
        variant: "destructive",
      });
    },
  });

  const deleteAttributeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/attributes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attributes"] });
      toast({
        title: "Success",
        description: "Attribute deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete attribute",
        variant: "destructive",
      });
    },
  });

  // Forms setup
  const groupForm = useForm<AttributeGroupFormData>({
    resolver: zodResolver(attributeGroupSchema),
    defaultValues: {
      name: "",
      publicName: "",
      isColorGroup: false,
      groupType: "select",
      position: 0,
    },
  });

  const attributeForm = useForm<AttributeFormData>({
    resolver: zodResolver(attributeSchema),
    defaultValues: {
      attributeGroupId: "",
      name: "",
      color: "",
      position: 0,
    },
  });

  // Handle group form submission
  const onGroupSubmit = (values: AttributeGroupFormData) => {
    createGroupMutation.mutate(values);
  };

  // Handle attribute form submission  
  const onAttributeSubmit = (values: AttributeFormData) => {
    createAttributeMutation.mutate(values);
  };

  // Filter functions
  const filteredGroups = attributeGroups.filter(group =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.publicName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getAttributesForGroup = (groupId: string) => {
    return attributes.filter(attr => attr.attributeGroupId === groupId);
  };

  const getGroupName = (groupId: string): string => {
    const group = attributeGroups.find(g => g.id === groupId);
    return group ? group.publicName : "Unknown";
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
                Product Attributes
              </h1>
              <p className="text-muted-foreground">
                Manage attribute groups (Size, Color) and their values
              </p>
            </div>
            
            <div className="flex gap-2">
              <Dialog open={isAttributeDialogOpen} onOpenChange={setIsAttributeDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" data-testid="button-add-attribute">
                    <Tag className="mr-2 h-4 w-4" />
                    Add Attribute
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Attribute</DialogTitle>
                  </DialogHeader>
                  
                  <Form {...attributeForm}>
                    <form onSubmit={attributeForm.handleSubmit(onAttributeSubmit)} className="space-y-4">
                      <FormField
                        control={attributeForm.control}
                        name="attributeGroupId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Attribute Group</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-attribute-group">
                                  <SelectValue placeholder="Select attribute group" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {attributeGroups.map((group) => (
                                  <SelectItem key={group.id} value={group.id}>
                                    {group.publicName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={attributeForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Attribute Name</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="e.g. Red, Large, Cotton" 
                                data-testid="input-attribute-name"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={attributeForm.control}
                        name="color"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Color (for color attributes)</FormLabel>
                            <FormControl>
                              <Input
                                type="color"
                                placeholder="#FF0000"
                                data-testid="input-attribute-color"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          disabled={createAttributeMutation.isPending}
                          data-testid="button-save-attribute"
                          className="flex-1"
                        >
                          Create
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsAttributeDialogOpen(false);
                            attributeForm.reset();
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
              
              <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-group">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Group
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Attribute Group</DialogTitle>
                  </DialogHeader>
                  
                  <Form {...groupForm}>
                    <form onSubmit={groupForm.handleSubmit(onGroupSubmit)} className="space-y-4">
                      <FormField
                        control={groupForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Internal Name</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="color" 
                                data-testid="input-group-name"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={groupForm.control}
                        name="publicName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Display Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Color"
                                data-testid="input-group-public-name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={groupForm.control}
                        name="groupType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Group Type</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-group-type">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="select">Select (Dropdown)</SelectItem>
                                <SelectItem value="radio">Radio buttons</SelectItem>
                                <SelectItem value="color">Color picker</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          disabled={createGroupMutation.isPending}
                          data-testid="button-save-group"
                          className="flex-1"
                        >
                          Create
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsGroupDialogOpen(false);
                            groupForm.reset();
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
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search attribute groups..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-attributes"
              />
            </div>
          </div>

          {/* Tabs for Groups and Attributes */}
          <Tabs defaultValue="groups" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="groups">Attribute Groups</TabsTrigger>
              <TabsTrigger value="attributes">All Attributes</TabsTrigger>
            </TabsList>
            
            <TabsContent value="groups">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings2 className="h-5 w-5" />
                    Attribute Groups
                    <Badge variant="secondary" data-testid="text-groups-count">
                      {filteredGroups.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingGroups ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Loading groups...</div>
                    </div>
                  ) : filteredGroups.length === 0 ? (
                    <div className="text-center py-8">
                      <Settings2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <div className="text-muted-foreground mb-2">
                        {searchTerm ? "No groups found" : "No attribute groups yet"}
                      </div>
                      {!searchTerm && (
                        <p className="text-sm text-muted-foreground">
                          Create groups like "Color", "Size", "Material"
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredGroups.map((group) => {
                        const groupAttributes = getAttributesForGroup(group.id);
                        return (
                          <Card key={group.id} data-testid={`card-group-${group.id}`}>
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center gap-2">
                                    {group.isColorGroup ? (
                                      <Palette className="h-5 w-5 text-purple-500" />
                                    ) : (
                                      <Tag className="h-5 w-5 text-blue-500" />
                                    )}
                                    <div>
                                      <h3 className="font-medium" data-testid={`text-group-name-${group.id}`}>
                                        {group.publicName}
                                      </h3>
                                      <p className="text-sm text-muted-foreground">
                                        {group.name} • {group.groupType}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" data-testid={`text-attributes-count-${group.id}`}>
                                    {groupAttributes.length} attributes
                                  </Badge>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      if (confirm("Are you sure you want to delete this group?")) {
                                        deleteGroupMutation.mutate(group.id);
                                      }
                                    }}
                                    data-testid={`button-delete-group-${group.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                              
                              {/* Show attributes in this group */}
                              {groupAttributes.length > 0 && (
                                <div className="border-t pt-3">
                                  <div className="flex flex-wrap gap-2">
                                    {groupAttributes.map((attr) => (
                                      <div key={attr.id} className="flex items-center gap-1">
                                        <Badge 
                                          variant="secondary" 
                                          className="flex items-center gap-1"
                                          data-testid={`badge-attribute-${attr.id}`}
                                        >
                                          {attr.color && (
                                            <div 
                                              className="w-3 h-3 rounded-full border"
                                              style={{ backgroundColor: attr.color }}
                                            />
                                          )}
                                          {attr.name}
                                        </Badge>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-6 w-6 p-0"
                                          onClick={() => {
                                            if (confirm("Delete this attribute?")) {
                                              deleteAttributeMutation.mutate(attr.id);
                                            }
                                          }}
                                          data-testid={`button-delete-attribute-${attr.id}`}
                                        >
                                          <Trash2 className="h-3 w-3 text-destructive" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="attributes">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="h-5 w-5" />
                    All Attributes
                    <Badge variant="secondary" data-testid="text-attributes-count">
                      {attributes.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingAttributes ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Loading attributes...</div>
                    </div>
                  ) : attributes.length === 0 ? (
                    <div className="text-center py-8">
                      <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <div className="text-muted-foreground mb-2">No attributes yet</div>
                      <p className="text-sm text-muted-foreground">
                        Create attribute groups first, then add attributes
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left p-2 font-medium">Name</th>
                            <th className="text-left p-2 font-medium">Group</th>
                            <th className="text-left p-2 font-medium">Color</th>
                            <th className="text-right p-2 font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attributes.map((attribute) => (
                            <tr key={attribute.id} className="border-b hover:bg-muted/50" data-testid={`row-attribute-${attribute.id}`}>
                              <td className="p-2">
                                <span className="font-medium" data-testid={`text-attribute-name-${attribute.id}`}>
                                  {attribute.name}
                                </span>
                              </td>
                              <td className="p-2">
                                <span className="text-sm text-muted-foreground">
                                  {getGroupName(attribute.attributeGroupId)}
                                </span>
                              </td>
                              <td className="p-2">
                                {attribute.color ? (
                                  <div className="flex items-center gap-2">
                                    <div 
                                      className="w-4 h-4 rounded-full border"
                                      style={{ backgroundColor: attribute.color }}
                                      data-testid={`color-${attribute.id}`}
                                    />
                                    <span className="text-xs font-mono">{attribute.color}</span>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="p-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    if (confirm("Are you sure you want to delete this attribute?")) {
                                      deleteAttributeMutation.mutate(attribute.id);
                                    }
                                  }}
                                  data-testid={`button-delete-attribute-${attribute.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}