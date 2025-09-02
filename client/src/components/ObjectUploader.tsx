import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
// Note: Uppy CSS imports removed to fix build issues
// Add these CSS files manually if styling is needed:
// - @uppy/core/dist/style.min.css
// - @uppy/dashboard/dist/style.min.css
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";
import { Upload, Image, X } from "lucide-react";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children?: ReactNode;
  uploadedImages?: string[];
  onRemoveImage?: (imageUrl: string) => void;
}

/**
 * 🔥 BRUTÁLNY live commerce image uploader pre produkty 
 * 
 * Features:
 * - Okamžité zobrazenie fotiek v galérii
 * - Slovenská lokalizácia
 * - Drag & drop s progress bármi
 * - Brutálny UI design pre live predaj
 * - Múltiple súbory naraz
 * - Messenger-ready obrázky
 */
export function ObjectUploader({
  maxNumberOfFiles = 5,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
  uploadedImages = [],
  onRemoveImage,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes: ['image/*'],
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: onGetUploadParameters,
      })
      .on("complete", (result) => {
        onComplete?.(result);
        setShowModal(false);
      })
  );

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      <Button 
        onClick={() => setShowModal(true)} 
        className={`${buttonClassName} bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700`}
        size="lg"
      >
        <Upload className="mr-2 h-5 w-5" />
        {children || "📸 Nahrať brutálne fotky"}
      </Button>

      {/* Uploaded Images Gallery */}
      {uploadedImages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {uploadedImages.map((imageUrl, index) => (
            <div key={index} className="relative group">
              <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-purple-200 hover:border-purple-500 transition-all duration-200">
                <img
                  src={imageUrl}
                  alt={`Produktový obrázok ${index + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              {onRemoveImage && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0 rounded-full"
                  onClick={() => onRemoveImage(imageUrl)}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
              <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded-md text-xs">
                #{index + 1}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
        plugins={['ImageEditor']}
        metaFields={[
          { id: 'name', name: 'Názov', placeholder: 'Názov obrázka' },
          { id: 'alt', name: 'Alt text', placeholder: 'Popis obrázka' }
        ]}
        note="📸 Podporované formáty: JPG, PNG, GIF. Max veľkosť: 10MB. Brutálna kvalita!"
        showProgressDetails={true}
        showSelectedFiles={true}
        theme="dark"
        width="80%"
        height="80%"
      />
    </div>
  );
}