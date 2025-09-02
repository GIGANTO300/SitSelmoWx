import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { 
  Image, 
  Video, 
  FileText, 
  Upload, 
  X, 
  Play,
  Pause,
  Download,
  Smartphone,
  Monitor,
  Tablet
} from 'lucide-react';

interface AttachmentFile {
  id: string;
  file: File;
  type: 'image' | 'video' | 'document' | 'audio';
  preview?: string;
  uploadURL?: string;
  uploadProgress?: number;
  isUploading?: boolean;
}

export default function TestUpload() {
  const { toast } = useToast();
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');

  const getFileType = (file: File): AttachmentFile['type'] => {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const newAttachments: AttachmentFile[] = [];

    for (const file of files) {
      const attachment: AttachmentFile = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        type: getFileType(file),
        uploadProgress: 0,
        isUploading: false
      };

      // Vytvor preview pre obrázky a videá
      if (attachment.type === 'image' || attachment.type === 'video') {
        attachment.preview = URL.createObjectURL(file);
      }

      newAttachments.push(attachment);
    }

    setAttachments(prev => [...prev, ...newAttachments]);
    
    // Reset input
    if (event.target) {
      event.target.value = '';
    }

    toast({
      title: "✅ Súbory pripravené",
      description: `${files.length} súborov je pripravených na upload`,
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => {
      const updated = prev.filter(att => att.id !== id);
      // Cleanup preview URLs
      const removed = prev.find(att => att.id === id);
      if (removed?.preview) {
        URL.revokeObjectURL(removed.preview);
      }
      return updated;
    });
  };

  const uploadAttachment = async (attachment: AttachmentFile) => {
    setAttachments(prev => prev.map(att => 
      att.id === attachment.id 
        ? { ...att, isUploading: true, uploadProgress: 0 }
        : att
    ));

    try {
      const formData = new FormData();
      formData.append('file', attachment.file);

      // Simulácia progress uploadu
      const progressInterval = setInterval(() => {
        setAttachments(prev => prev.map(att => 
          att.id === attachment.id 
            ? { ...att, uploadProgress: Math.min((att.uploadProgress || 0) + 10, 90) }
            : att
        ));
      }, 100); // Rýchlejší progress pre lepší UX

      console.log('📤 Sending upload request...');
      console.log('📤 FormData details:', formData);
      console.log('📤 FormData entries:', Array.from(formData.entries()));
      
      // Najprv otestujeme server connectivity
      console.log('🔔 Testing server ping...');
      try {
        const pingResponse = await fetch('/api/test-ping');
        const pingData = await pingResponse.json();
        console.log('🔔 Server ping successful:', pingData);
      } catch (pingError) {
        console.error('🔔 Server ping failed:', pingError);
        throw new Error('Server is not reachable');
      }

      // Najprv skúsime test endpoint bez auth
      console.log('📤 Testing auth-free endpoint first...');
      try {
        const testResponse = await fetch('/api/test-upload', {
          method: 'POST',
          body: formData,
        });
        console.log('📤 Test endpoint response:', {
          status: testResponse.status,
          ok: testResponse.ok
        });
        if (testResponse.ok) {
          const testData = await testResponse.json();
          console.log('📤 Test endpoint data:', testData);
        }
      } catch (testError) {
        console.error('📤 Test endpoint failed:', testError);
      }

      // Teraz skúsime skutočný endpoint
      console.log('📤 Trying real messenger endpoint...');
      const response = await fetch('/api/upload/messenger', {
        method: 'POST',
        body: formData,
        // Nevyužívame Content-Type header pre FormData - browser ho nastaví automaticky
      }).catch(fetchError => {
        console.error('📤 Fetch error caught:', fetchError);
        throw new Error(`Network error: ${fetchError.message}`);
      });

      clearInterval(progressInterval);

      console.log('📤 Response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (!response.ok) {
        let errorText;
        try {
          errorText = await response.text();
        } catch (e) {
          errorText = 'Could not read response';
        }
        
        console.error('📤 Upload failed with response:', {
          status: response.status,
          statusText: response.statusText,
          errorText: errorText
        });
        
        throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      let responseData;
      try {
        responseData = await response.json();
        console.log('📤 Response data:', responseData);
      } catch (e) {
        console.error('📤 Failed to parse JSON response:', e);
        throw new Error('Server returned invalid JSON response');
      }

      const { uploadURL } = responseData;

      setAttachments(prev => prev.map(att => 
        att.id === attachment.id 
          ? { 
              ...att, 
              isUploading: false, 
              uploadProgress: 100, 
              uploadURL 
            }
          : att
      ));

      toast({
        title: "✅ Upload úspešný",
        description: `${attachment.file.name} bol nahraný`,
      });

    } catch (error) {
      console.error('Upload error details:', {
        error: error,
        errorType: typeof error,
        message: error instanceof Error ? error.message : 'Unknown error',
        status: error instanceof Error && 'status' in error ? (error as any).status : 'No status',
        response: error instanceof Error && 'response' in error ? (error as any).response : 'No response',
        stack: error instanceof Error ? error.stack : 'No stack',
        fileName: attachment.file.name,
        fileSize: attachment.file.size,
        fileType: attachment.file.type,
        errorToString: String(error),
        errorJSON: JSON.stringify(error, null, 2)
      });
      
      setAttachments(prev => prev.map(att => 
        att.id === attachment.id 
          ? { ...att, isUploading: false, uploadProgress: 0 }
          : att
      ));

      // Pokúsime sa získať detaily z response
      let errorMessage = `${attachment.file.name} sa nepodarilo nahrať`;
      if (error instanceof Error) {
        errorMessage = error.message;
      }

      toast({
        title: "❌ Upload zlyhal",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const uploadAllAttachments = async () => {
    setIsUploading(true);
    
    const unuploadedAttachments = attachments.filter(att => !att.uploadURL && !att.isUploading);
    
    // Upload súbory paralelne (max 3 naraz)
    const chunks = [];
    for (let i = 0; i < unuploadedAttachments.length; i += 3) {
      chunks.push(unuploadedAttachments.slice(i, i + 3));
    }

    for (const chunk of chunks) {
      await Promise.all(chunk.map(uploadAttachment));
    }

    setIsUploading(false);
  };

  const clearAll = () => {
    // Cleanup preview URLs
    attachments.forEach(att => {
      if (att.preview) {
        URL.revokeObjectURL(att.preview);
      }
    });
    setAttachments([]);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getDeviceClass = () => {
    switch (deviceMode) {
      case 'mobile': return 'max-w-sm mx-auto';
      case 'tablet': return 'max-w-2xl mx-auto';
      case 'desktop': return 'max-w-4xl mx-auto';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className={`transition-all duration-300 ${getDeviceClass()}`}>
        
        {/* Device Mode Selector */}
        <div className="mb-6">
          <div className="flex justify-center space-x-2">
            <Button
              variant={deviceMode === 'mobile' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDeviceMode('mobile')}
              className="flex items-center space-x-1"
            >
              <Smartphone className="h-4 w-4" />
              <span>Mobile</span>
            </Button>
            <Button
              variant={deviceMode === 'tablet' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDeviceMode('tablet')}
              className="flex items-center space-x-1"
            >
              <Tablet className="h-4 w-4" />
              <span>Tablet</span>
            </Button>
            <Button
              variant={deviceMode === 'desktop' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDeviceMode('desktop')}
              className="flex items-center space-x-1"
            >
              <Monitor className="h-4 w-4" />
              <span>Desktop</span>
            </Button>
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Upload className="h-5 w-5" />
              <span>Test Upload Príloh</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            
            {/* File Input */}
            <div className="mb-6">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload-input"
              />
              
              <div 
                className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 sm:p-8 text-center cursor-pointer hover:border-blue-500 transition-colors touch-manipulation"
                onClick={() => fileInputRef.current?.click()}
                style={{ minHeight: deviceMode === 'mobile' ? '120px' : '150px' }}
              >
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Kliknite pre výber súborov
                </p>
                <p className="text-sm text-gray-500">
                  Podporované: Obrázky, videá, dokumenty (max 10MB)
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Môžete vybrať viac súborov naraz
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 mb-6">
              <Button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="flex-1 sm:flex-none"
              >
                <Upload className="h-4 w-4 mr-2" />
                Vybrať súbory
              </Button>
              
              {attachments.length > 0 && (
                <>
                  <Button 
                    onClick={uploadAllAttachments}
                    disabled={isUploading || attachments.every(att => att.uploadURL)}
                    className="flex-1 sm:flex-none"
                  >
                    {isUploading ? 'Nahrávam...' : 'Nahrať všetko'}
                  </Button>
                  
                  <Button 
                    variant="outline"
                    onClick={clearAll}
                    disabled={isUploading}
                    className="flex-1 sm:flex-none"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Vyčistiť
                  </Button>
                </>
              )}
            </div>

            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Pripravené súbory ({attachments.length})
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {attachments.map((attachment) => (
                    <div key={attachment.id} className="relative bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                      
                      {/* Remove Button */}
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute top-2 right-2 z-10 h-6 w-6 p-0"
                        onClick={() => removeAttachment(attachment.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>

                      {/* Preview Content */}
                      <div className="p-3">
                        {attachment.type === 'image' && attachment.preview && (
                          <div className="aspect-square mb-3">
                            <img
                              src={attachment.preview}
                              alt={attachment.file.name}
                              className="w-full h-full object-cover rounded"
                            />
                          </div>
                        )}

                        {attachment.type === 'video' && attachment.preview && (
                          <div className="aspect-video mb-3 relative">
                            <video
                              src={attachment.preview}
                              className="w-full h-full object-cover rounded"
                              controls={false}
                              muted
                              preload="metadata"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 rounded">
                              <div className="bg-white bg-opacity-90 rounded-full p-3">
                                <Video className="h-6 w-6 text-gray-700" />
                              </div>
                            </div>
                            <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                              VIDEO
                            </div>
                          </div>
                        )}

                        {(attachment.type === 'document' || attachment.type === 'audio') && (
                          <div className="aspect-square mb-3 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded">
                            <FileText className="h-12 w-12 text-gray-400" />
                          </div>
                        )}

                        {/* File Info */}
                        <div className="space-y-1">
                          <p className="text-sm font-medium truncate" title={attachment.file.name}>
                            {attachment.file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(attachment.file.size)}
                          </p>
                          
                          {/* Upload Progress */}
                          {attachment.isUploading && (
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${attachment.uploadProgress || 0}%` }}
                              />
                            </div>
                          )}
                          
                          {/* Upload Status */}
                          {attachment.uploadURL && (
                            <div className="flex items-center space-x-1 text-green-600">
                              <Download className="h-3 w-3" />
                              <span className="text-xs">Nahraný</span>
                            </div>
                          )}
                          
                          {/* Individual Upload Button */}
                          {!attachment.uploadURL && !attachment.isUploading && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => uploadAttachment(attachment)}
                              className="w-full mt-2"
                            >
                              Nahrať
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload Statistics */}
            {attachments.length > 0 && (
              <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-500">Celkom</p>
                    <p className="text-lg font-semibold">{attachments.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Nahraných</p>
                    <p className="text-lg font-semibold text-green-600">
                      {attachments.filter(att => att.uploadURL).length}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Nahrávam</p>
                    <p className="text-lg font-semibold text-blue-600">
                      {attachments.filter(att => att.isUploading).length}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Celková veľkosť</p>
                    <p className="text-lg font-semibold">
                      {formatFileSize(attachments.reduce((sum, att) => sum + att.file.size, 0))}
                    </p>
                  </div>
                </div>
              </div>
            )}

          </CardContent>
        </Card>

        {/* Device Test Info */}
        <Card>
          <CardHeader>
            <CardTitle>Testovanie na zariadeniach</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p><strong>Mobile:</strong> Touch friendly, single column layout</p>
              <p><strong>Tablet:</strong> Two column grid, larger previews</p>
              <p><strong>Desktop:</strong> Three column grid, full features</p>
              <p className="text-gray-500 text-xs mt-4">
                Všetky formáty súborov sú podporované. Upload je optimalizovaný pre všetky zariadenia.
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}