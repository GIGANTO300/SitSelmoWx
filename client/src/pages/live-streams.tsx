import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLiveStreamSchema } from "@shared/schema";
import type { LiveStream, InsertLiveStream } from "@shared/schema";
import { Plus, Video, Eye, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const formSchema = insertLiveStreamSchema;

export default function LiveStreams() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: streams = [], isLoading } = useQuery<LiveStream[]>({
    queryKey: ["/api/live-streams"],
  });

  const createStreamMutation = useMutation({
    mutationFn: async (data: InsertLiveStream) => {
      const response = await apiRequest("POST", "/api/live-streams", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-streams"] });
      setIsDialogOpen(false);
      toast({
        title: "Success",
        description: "Live stream created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create live stream",
        variant: "destructive",
      });
    },
  });

  const updateStreamMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/live-streams/${id}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/live-streams"] });
      toast({
        title: "Success",
        description: "Stream status updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update stream status",
        variant: "destructive",
      });
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      platform: "",
      title: "",
      isActive: false,
      viewerCount: 0,
      orderCount: 0,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createStreamMutation.mutate(values);
  };

  const toggleStream = (id: string, currentStatus: boolean) => {
    updateStreamMutation.mutate({ id, isActive: !currentStatus });
  };

  const activeStreams = streams.filter(stream => stream.isActive);
  const inactiveStreams = streams.filter(stream => !stream.isActive);

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold">Live Stream Management</CardTitle>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-create-stream">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Stream
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Live Stream</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="platform"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Platform</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-platform">
                                    <SelectValue placeholder="Select platform" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="facebook">Facebook</SelectItem>
                                  <SelectItem value="instagram">Instagram</SelectItem>
                                  <SelectItem value="tiktok">TikTok</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Stream Title</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Stream title" 
                                  {...field}
                                  data-testid="input-stream-title"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="flex justify-end space-x-2">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsDialogOpen(false)}
                            data-testid="button-cancel-stream"
                          >
                            Cancel
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createStreamMutation.isPending}
                            data-testid="button-submit-stream"
                          >
                            {createStreamMutation.isPending ? "Creating..." : "Create Stream"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
          </Card>

          {/* Active Streams */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <span>Active Streams ({activeStreams.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">Loading streams...</div>
              ) : activeStreams.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No active streams. Start a new stream to begin selling live!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeStreams.map((stream) => (
                    <Card key={stream.id} className="border-red-200 bg-red-50 dark:bg-red-950" data-testid={`card-stream-${stream.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <Badge variant="destructive" className="animate-pulse">
                            <Video className="h-3 w-3 mr-1" />
                            LIVE
                          </Badge>
                          <Badge variant="outline" data-testid={`text-platform-${stream.id}`}>
                            {stream.platform}
                          </Badge>
                        </div>
                        <h3 className="font-medium mb-2" data-testid={`text-title-${stream.id}`}>
                          {stream.title}
                        </h3>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <Eye className="h-4 w-4" />
                            <span data-testid={`text-viewers-${stream.id}`}>{stream.viewerCount} viewers</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Users className="h-4 w-4" />
                            <span data-testid={`text-orders-${stream.id}`}>{stream.orderCount} orders</span>
                          </div>
                        </div>
                        <Button
                          className="w-full mt-3"
                          variant="outline"
                          onClick={() => toggleStream(stream.id, stream.isActive)}
                          disabled={updateStreamMutation.isPending}
                          data-testid={`button-stop-${stream.id}`}
                        >
                          Stop Stream
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Inactive Streams */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Streams ({inactiveStreams.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {inactiveStreams.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No recent streams found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {inactiveStreams.map((stream) => (
                    <Card key={stream.id} data-testid={`card-inactive-stream-${stream.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <Badge variant="secondary">
                            Ended
                          </Badge>
                          <Badge variant="outline" data-testid={`text-inactive-platform-${stream.id}`}>
                            {stream.platform}
                          </Badge>
                        </div>
                        <h3 className="font-medium mb-2" data-testid={`text-inactive-title-${stream.id}`}>
                          {stream.title}
                        </h3>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <Eye className="h-4 w-4" />
                            <span data-testid={`text-inactive-viewers-${stream.id}`}>{stream.viewerCount} viewers</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Users className="h-4 w-4" />
                            <span data-testid={`text-inactive-orders-${stream.id}`}>{stream.orderCount} orders</span>
                          </div>
                        </div>
                        <Button
                          className="w-full mt-3"
                          onClick={() => toggleStream(stream.id, stream.isActive)}
                          disabled={updateStreamMutation.isPending}
                          data-testid={`button-restart-${stream.id}`}
                        >
                          Restart Stream
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
