import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  Image,
  Video,
  Upload,
  X,
  Play,
  Pause,
  RotateCcw,
  Crop,
  Palette,
  Sparkles,
  Settings,
  Eye,
  Download,
  Trash2,
  FileText,
  Zap,
  ImageIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MediaFile {
  id: string;
  file: File;
  url: string;
  type: 'image' | 'video';
  thumbnail?: string;
  compressed?: boolean;
  watermarked?: boolean;
  originalSize: number;
  compressedSize?: number;
  duration?: number; // pre video
  dimensions?: { width: number; height: number };
}

interface MediaUploaderProps {
  onFilesChange?: (files: MediaFile[]) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
  maxFileSize?: number; // v MB
  autoCompress?: boolean;
  enableWatermark?: boolean;
  className?: string;
}

export function MediaUploader({
  onFilesChange,
  maxFiles = 10,
  acceptedTypes = ['image/*', 'video/*'],
  maxFileSize = 100,
  autoCompress = true,
  enableWatermark = false,
  className
}: MediaUploaderProps) {
  
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // 🎯 Nastavenia kompresie
  const [compressionSettings, setCompressionSettings] = useState({
    quality: 80,
    maxWidth: 1920,
    maxHeight: 1080,
    format: 'webp' as 'webp' | 'jpeg' | 'png',
    videoQuality: 'medium' as 'low' | 'medium' | 'high',
    videoBitrate: 1000
  });

  // 🎨 Nastavenia vodoznaku
  const [watermarkSettings, setWatermarkSettings] = useState({
    enabled: enableWatermark,
    text: 'NEXUS LIVE',
    position: 'bottom-right' as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center',
    opacity: 0.7,
    size: 0.1 // % z rozmerov obrázka
  });

  // 🔧 Spracovanie a kompresia obrázkov
  const compressImage = useCallback(async (file: File): Promise<{ blob: Blob; dimensions: { width: number; height: number } }> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Výpočet nových rozmerov
        let { width, height } = img;
        const maxWidth = compressionSettings.maxWidth;
        const maxHeight = compressionSettings.maxHeight;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Kreslenie obrázka
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Pridanie vodoznaku ak je povolený
        if (watermarkSettings.enabled && ctx) {
          addWatermark(ctx, width, height);
        }
        
        canvas.toBlob((blob) => {
          resolve({ 
            blob: blob!, 
            dimensions: { width, height } 
          });
        }, `image/${compressionSettings.format}`, compressionSettings.quality / 100);
      };
      
      img.src = URL.createObjectURL(file);
    });
  }, [compressionSettings, watermarkSettings]);

  // 🎨 Pridanie vodoznaku
  const addWatermark = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const text = watermarkSettings.text;
    const fontSize = Math.max(width, height) * watermarkSettings.size;
    
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.fillStyle = `rgba(255, 255, 255, ${watermarkSettings.opacity})`;
    ctx.strokeStyle = `rgba(0, 0, 0, ${watermarkSettings.opacity * 0.5})`;
    ctx.lineWidth = fontSize * 0.05;
    
    const textMetrics = ctx.measureText(text);
    const textWidth = textMetrics.width;
    const textHeight = fontSize;
    
    let x: number, y: number;
    
    switch (watermarkSettings.position) {
      case 'top-left':
        x = 20;
        y = textHeight + 20;
        break;
      case 'top-right':
        x = width - textWidth - 20;
        y = textHeight + 20;
        break;
      case 'bottom-left':
        x = 20;
        y = height - 20;
        break;
      case 'bottom-right':
        x = width - textWidth - 20;
        y = height - 20;
        break;
      case 'center':
        x = (width - textWidth) / 2;
        y = (height + textHeight) / 2;
        break;
    }
    
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  };

  // 🎬 Vytvorenie náhľadu pre video
  const createVideoThumbnail = useCallback((file: File): Promise<string> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      video.onloadedmetadata = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        video.currentTime = 1; // Náhľad z 1. sekundy
      };
      
      video.onseeked = () => {
        ctx?.drawImage(video, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      
      video.src = URL.createObjectURL(file);
    });
  }, []);

  // 📁 Spracovanie vybraných súborov
  const handleFileSelect = useCallback(async (selectedFiles: FileList) => {
    if (!selectedFiles.length) return;
    
    setUploading(true);
    const newFiles: MediaFile[] = [];
    
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const fileType = file.type.startsWith('image/') ? 'image' : 'video';
      
      setUploadProgress(((i + 1) / selectedFiles.length) * 100);
      
      let processedFile = file;
      let thumbnail: string | undefined;
      let dimensions: { width: number; height: number } | undefined;
      let compressedSize: number | undefined;
      
      // Spracovanie obrázka
      if (fileType === 'image' && autoCompress) {
        const compressed = await compressImage(file);
        processedFile = new File([compressed.blob], file.name, { 
          type: compressed.blob.type,
          lastModified: Date.now()
        });
        dimensions = compressed.dimensions;
        compressedSize = compressed.blob.size;
      }
      
      // Spracovanie videa
      if (fileType === 'video') {
        thumbnail = await createVideoThumbnail(file);
      }
      
      const mediaFile: MediaFile = {
        id: `${Date.now()}-${i}`,
        file: processedFile,
        url: URL.createObjectURL(processedFile),
        type: fileType,
        thumbnail,
        compressed: autoCompress && fileType === 'image',
        watermarked: watermarkSettings.enabled && fileType === 'image',
        originalSize: file.size,
        compressedSize,
        dimensions
      };
      
      newFiles.push(mediaFile);
    }
    
    const updatedFiles = [...files, ...newFiles].slice(0, maxFiles);
    setFiles(updatedFiles);
    onFilesChange?.(updatedFiles);
    
    setUploading(false);
    setUploadProgress(0);
  }, [files, maxFiles, autoCompress, compressImage, createVideoThumbnail, watermarkSettings.enabled, onFilesChange]);

  // 🗑️ Odstránenie súboru
  const removeFile = useCallback((fileId: string) => {
    const updatedFiles = files.filter(f => f.id !== fileId);
    setFiles(updatedFiles);
    onFilesChange?.(updatedFiles);
  }, [files, onFilesChange]);

  // 📊 Formátovanie veľkosti súboru
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload Area */}
      <Card className="border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-blue-500 transition-colors">
        <CardContent className="p-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <Upload className="w-12 h-12 text-gray-400" />
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-2">🚀 Moderný Media Upload</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Podporuje všetky formáty obrázkov a videí s automatickou kompresiou
              </p>
              
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || files.length >= maxFiles}
                className="mb-2"
                data-testid="button-upload-media"
              >
                <Upload className="w-4 h-4 mr-2" />
                {files.length === 0 ? 'Nahrať médiá' : `Nahrať ďalšie (${files.length}/${maxFiles})`}
              </Button>
              
              <p className="text-xs text-gray-500">
                Max {maxFiles} súborov, do {maxFileSize}MB každý
              </p>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={acceptedTypes.join(',')}
              onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
              className="hidden"
              data-testid="input-file-upload"
            />
          </div>
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {uploading && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-blue-500 animate-pulse" />
              <div className="flex-1">
                <p className="text-sm font-medium mb-2">Spracovávam súbory...</p>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings Panel */}
      {files.length > 0 && (
        <Tabs defaultValue="files" className="w-full">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="files">📁 Súbory ({files.length})</TabsTrigger>
            <TabsTrigger value="compression">⚙️ Kompresia</TabsTrigger>
            <TabsTrigger value="watermark">🎨 Vodoznak</TabsTrigger>
          </TabsList>

          {/* Files Tab */}
          <TabsContent value="files" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {files.map((file) => (
                <Card key={file.id} className="overflow-hidden">
                  <div className="relative aspect-video bg-gray-100 dark:bg-gray-800">
                    {file.type === 'image' ? (
                      <img
                        src={file.url}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {file.thumbnail ? (
                          <img
                            src={file.thumbnail}
                            alt="Video thumbnail"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Video className="w-12 h-12 text-gray-400" />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                          <Play className="w-8 h-8 text-white" />
                        </div>
                      </div>
                    )}
                    
                    {/* File Actions */}
                    <div className="absolute top-2 right-2 flex gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setSelectedFile(file)}
                        data-testid={`button-preview-${file.id}`}
                      >
                        <Eye className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => removeFile(file.id)}
                        data-testid={`button-remove-${file.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                    
                    {/* File Info Badges */}
                    <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                      {file.compressed && (
                        <span className="bg-green-500 text-white text-xs px-1 py-0.5 rounded">
                          Kompresovaný
                        </span>
                      )}
                      {file.watermarked && (
                        <span className="bg-blue-500 text-white text-xs px-1 py-0.5 rounded">
                          Vodoznak
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <CardContent className="p-3">
                    <p className="text-sm font-medium truncate" title={file.file.name}>
                      {file.file.name}
                    </p>
                    <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      <p>Originál: {formatFileSize(file.originalSize)}</p>
                      {file.compressedSize && (
                        <p className="text-green-600">
                          Kompresovaný: {formatFileSize(file.compressedSize)} 
                          ({Math.round(((file.originalSize - file.compressedSize) / file.originalSize) * 100)}% úspora)
                        </p>
                      )}
                      {file.dimensions && (
                        <p>{file.dimensions.width} × {file.dimensions.height}px</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Compression Settings Tab */}
          <TabsContent value="compression" className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-6">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Nastavenia kompresie
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <Label>Kvalita obrázkov: {compressionSettings.quality}%</Label>
                    <Slider
                      value={[compressionSettings.quality]}
                      onValueChange={([value]) => setCompressionSettings(prev => ({ ...prev, quality: value }))}
                      max={100}
                      min={10}
                      step={5}
                      className="mt-2"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="maxWidth">Max šírka (px)</Label>
                      <Input
                        id="maxWidth"
                        type="number"
                        value={compressionSettings.maxWidth}
                        onChange={(e) => setCompressionSettings(prev => ({ 
                          ...prev, 
                          maxWidth: parseInt(e.target.value) || 1920 
                        }))}
                        data-testid="input-max-width"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="maxHeight">Max výška (px)</Label>
                      <Input
                        id="maxHeight"
                        type="number"
                        value={compressionSettings.maxHeight}
                        onChange={(e) => setCompressionSettings(prev => ({ 
                          ...prev, 
                          maxHeight: parseInt(e.target.value) || 1080 
                        }))}
                        data-testid="input-max-height"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Watermark Settings Tab */}
          <TabsContent value="watermark" className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Palette className="w-5 h-5" />
                    Nastavenia vodoznaku
                  </h3>
                  <Switch
                    checked={watermarkSettings.enabled}
                    onCheckedChange={(enabled) => setWatermarkSettings(prev => ({ ...prev, enabled }))}
                    data-testid="switch-watermark-enabled"
                  />
                </div>
                
                {watermarkSettings.enabled && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="watermarkText">Text vodoznaku</Label>
                      <Input
                        id="watermarkText"
                        value={watermarkSettings.text}
                        onChange={(e) => setWatermarkSettings(prev => ({ ...prev, text: e.target.value }))}
                        placeholder="NEXUS LIVE"
                        data-testid="input-watermark-text"
                      />
                    </div>
                    
                    <div>
                      <Label>Priehľadnosť: {Math.round(watermarkSettings.opacity * 100)}%</Label>
                      <Slider
                        value={[watermarkSettings.opacity * 100]}
                        onValueChange={([value]) => setWatermarkSettings(prev => ({ ...prev, opacity: value / 100 }))}
                        max={100}
                        min={10}
                        step={5}
                        className="mt-2"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}