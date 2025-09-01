import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { LiveStream, CommentWithDetails } from "@shared/schema";
import { useState } from "react";
import OrderModal from "@/components/orders/order-modal";

export default function LiveOrderCollection() {
  const [selectedComment, setSelectedComment] = useState<CommentWithDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: activeStreams = [] } = useQuery<LiveStream[]>({
    queryKey: ["/api/live-streams/active"],
    refetchInterval: 15000, // Refresh every 15 seconds
    staleTime: 8000, // Cache for 8 seconds
    cacheTime: 30000, // Cache for 30 seconds
  });

  const { data: comments = [] } = useQuery<CommentWithDetails[]>({
    queryKey: ["/api/social-comments/unconverted"],
    refetchInterval: 12000, // Refresh every 12 seconds
    staleTime: 6000, // Cache for 6 seconds
    cacheTime: 25000, // Cache for 25 seconds
  });

  const recentComments = [
    {
      id: "1",
      customer: { name: "Emma Wilson", platform: "facebook" },
      content: "dress01 size M please!",
      canConvert: true,
    },
    {
      id: "2", 
      customer: { name: "Mike Chen", platform: "instagram" },
      content: "How much for the blue jacket?",
      canConvert: false,
    },
    {
      id: "3",
      customer: { name: "Lisa Rodriguez", platform: "facebook" },
      content: "shoes02 white size 8",
      canConvert: true,
      isConverted: true,
      amount: "$89",
    },
  ];

  const handleConvertComment = (comment: any) => {
    setSelectedComment(comment);
    setIsModalOpen(true);
  };

  const getPlatformData = () => {
    const platforms = [
      { 
        name: "facebook", 
        icon: "fab fa-facebook", 
        color: "text-blue-600",
        viewers: activeStreams.filter(s => s.platform === "facebook").reduce((sum, s) => sum + s.viewerCount, 0) || 147,
        orders: activeStreams.filter(s => s.platform === "facebook").reduce((sum, s) => sum + s.orderCount, 0) || 8,
        isActive: activeStreams.some(s => s.platform === "facebook" && s.isActive)
      },
      {
        name: "instagram",
        icon: "fab fa-instagram",
        color: "text-pink-500", 
        viewers: activeStreams.filter(s => s.platform === "instagram").reduce((sum, s) => sum + s.viewerCount, 0) || 87,
        orders: activeStreams.filter(s => s.platform === "instagram").reduce((sum, s) => sum + s.orderCount, 0) || 4,
        isActive: activeStreams.some(s => s.platform === "instagram" && s.isActive)
      },
      {
        name: "tiktok",
        icon: "fab fa-tiktok",
        color: "text-black",
        viewers: activeStreams.filter(s => s.platform === "tiktok").reduce((sum, s) => sum + s.viewerCount, 0) || 0,
        orders: activeStreams.filter(s => s.platform === "tiktok").reduce((sum, s) => sum + s.orderCount, 0) || 0,
        isActive: activeStreams.some(s => s.platform === "tiktok" && s.isActive)
      },
    ];
    
    return platforms;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Live Order Collection</CardTitle>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-destructive rounded-full live-pulse"></div>
                <span className="text-sm text-muted-foreground">LIVE</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Platform Status */}
            <div className="grid grid-cols-3 gap-3">
              {getPlatformData().map((platform) => (
                <div key={platform.name} className="bg-muted p-3 rounded-lg text-center" data-testid={`platform-${platform.name}`}>
                  <div className="flex items-center justify-center space-x-1 mb-1">
                    <i className={`${platform.icon} ${platform.color}`}></i>
                    <div className={`w-2 h-2 rounded-full ${platform.isActive ? 'bg-chart-2' : 'bg-muted-foreground'}`}></div>
                  </div>
                  <p className="text-sm font-medium" data-testid={`${platform.name}-viewers`}>
                    {platform.isActive ? `${platform.viewers} viewers` : "Offline"}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid={`${platform.name}-orders`}>
                    {platform.isActive ? `${platform.orders} orders` : "Not streaming"}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Comments */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">Recent Comments</h3>
              {recentComments.map((comment) => (
                <div 
                  key={comment.id} 
                  className={`flex items-start space-x-3 p-3 rounded-lg border ${
                    comment.isConverted ? 'bg-chart-2/10 border-chart-2/20' : 'bg-muted/50'
                  }`}
                  data-testid={`comment-${comment.id}`}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {comment.customer.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium" data-testid={`comment-author-${comment.id}`}>
                        {comment.customer.name}
                      </span>
                      <i className={`${comment.customer.platform === 'facebook' ? 'fab fa-facebook text-blue-600' : 'fab fa-instagram text-pink-500'} text-xs`}></i>
                      {comment.isConverted && (
                        <Badge className="bg-chart-2 text-white text-xs">Order Created</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground" data-testid={`comment-content-${comment.id}`}>
                      "{comment.content}"
                    </p>
                  </div>
                  <div className="flex items-center">
                    {comment.isConverted ? (
                      <span className="text-chart-2 text-sm font-medium">{comment.amount}</span>
                    ) : comment.canConvert ? (
                      <Button 
                        size="sm" 
                        onClick={() => handleConvertComment(comment)}
                        data-testid={`button-convert-${comment.id}`}
                      >
                        Convert
                      </Button>
                    ) : (
                      <Button 
                        size="sm" 
                        variant="outline"
                        data-testid={`button-reply-${comment.id}`}
                      >
                        Reply
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <OrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        comment={selectedComment}
      />
    </>
  );
}
