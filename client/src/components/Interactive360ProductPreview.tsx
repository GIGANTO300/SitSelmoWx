import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RotateCw, Maximize2, ZoomIn, ZoomOut, RotateCcw, Eye, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Interactive360ProductPreviewProps {
  images: string[];
  productName: string;
  className?: string;
  onImageSelect?: (imageIndex: number) => void;
}

export function Interactive360ProductPreview({
  images,
  productName,
  className,
  onImageSelect
}: Interactive360ProductPreviewProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isRotating, setIsRotating] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout>();
  const containerRef = useRef<HTMLDivElement>(null);

  const currentImage = images[currentImageIndex] || '/placeholder-product.jpg';

  // Auto rotation
  useEffect(() => {
    if (isAutoRotating && images.length > 1) {
      intervalRef.current = setInterval(() => {
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
      }, 200);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isAutoRotating, images.length]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (images.length <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || images.length <= 1) return;
    
    const deltaX = e.clientX - dragStart.x;
    const sensitivity = 5;
    
    if (Math.abs(deltaX) > sensitivity) {
      const direction = deltaX > 0 ? 1 : -1;
      const newIndex = (currentImageIndex + direction + images.length) % images.length;
      setCurrentImageIndex(newIndex);
      setDragStart({ x: e.clientX, y: e.clientY });
      onImageSelect?.(newIndex);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const rotateLeft = () => {
    setRotation((prev) => prev - 90);
  };

  const rotateRight = () => {
    setRotation((prev) => prev + 90);
  };

  const zoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.25, 3));
  };

  const zoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.25, 0.5));
  };

  const resetView = () => {
    setZoom(1);
    setRotation(0);
  };

  const toggleAutoRotate = () => {
    setIsAutoRotating(!isAutoRotating);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const goToImage = (index: number) => {
    setCurrentImageIndex(index);
    onImageSelect?.(index);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Card className="border-2 border-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Eye className="w-5 h-5 text-purple-600" />
            🔄 Interactive 360° Preview - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {images.length} 📸 obrázkov
            </Badge>
            {images.length > 1 && (
              <Badge variant="outline" className="text-xs">
                360° rotácia
              </Badge>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Main Preview Container */}
          <div 
            ref={containerRef}
            className={cn(
              "relative bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-700",
              isFullscreen ? "fixed inset-0 z-50 bg-black" : "aspect-square",
              isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* Image Display */}
            <div className="w-full h-full flex items-center justify-center p-4">
              <img
                src={currentImage}
                alt={`${productName} - ${currentImageIndex + 1}`}
                className="max-w-full max-h-full object-contain transition-all duration-300 ease-in-out select-none"
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                }}
                draggable={false}
                data-testid={`preview-image-${currentImageIndex}`}
              />
            </div>

            {/* Loading Indicator */}
            {isAutoRotating && (
              <div className="absolute top-4 right-4 bg-black/80 text-white px-2 py-1 rounded-full text-xs flex items-center gap-1">
                <RotateCw className="w-3 h-3 animate-spin" />
                AUTO
              </div>
            )}

            {/* Image Counter */}
            <div className="absolute bottom-4 left-4 bg-black/80 text-white px-3 py-1 rounded-full text-sm">
              {currentImageIndex + 1} / {images.length}
            </div>

            {/* Zoom Level */}
            {zoom !== 1 && (
              <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-1 rounded-full text-sm">
                {Math.round(zoom * 100)}%
              </div>
            )}
          </div>

          {/* Control Panel */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            {/* Rotation Controls */}
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={rotateLeft}
                data-testid="rotate-left-button"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={rotateRight}
                data-testid="rotate-right-button"
              >
                <RotateCw className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={resetView}
                data-testid="reset-view-button"
              >
                🔄 Reset
              </Button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={zoomOut}
                disabled={zoom <= 0.5}
                data-testid="zoom-out-button"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={zoomIn}
                disabled={zoom >= 3}
                data-testid="zoom-in-button"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>

            {/* Auto Rotate & Fullscreen */}
            <div className="flex items-center gap-1">
              {images.length > 1 && (
                <Button
                  size="sm"
                  variant={isAutoRotating ? "default" : "outline"}
                  onClick={toggleAutoRotate}
                  data-testid="auto-rotate-button"
                >
                  {isAutoRotating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  Auto
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={toggleFullscreen}
                data-testid="fullscreen-button"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Thumbnail Gallery */}
          {images.length > 1 && (
            <div className="grid grid-cols-6 md:grid-cols-8 gap-2">
              {images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => goToImage(index)}
                  className={cn(
                    "aspect-square rounded-md overflow-hidden border-2 transition-all",
                    currentImageIndex === index
                      ? "border-purple-600 ring-2 ring-purple-200"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-400"
                  )}
                  data-testid={`thumbnail-${index}`}
                >
                  <img
                    src={image}
                    alt={`${productName} thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Usage Instructions */}
          <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="font-semibold">💡 Návod na ovládanie:</p>
            <p>• Potiahni myšou vľavo/vpravo pre otáčanie produktu</p>
            <p>• Použij tlačidlá pre zoom, rotáciu a auto-prehrávanie</p>
            <p>• Klikni na miniatúry pre rýchly prechod medzi obrázkami</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}