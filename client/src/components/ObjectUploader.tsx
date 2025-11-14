import { useState, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, File as FileIcon, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (result: { successful: Array<{ name: string; size: number; type: string; uploadURL: string }> }) => void;
  buttonClassName?: string;
  children: ReactNode;
}

export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760,
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    const validFiles = files.filter((file) => {
      if (file.size > maxFileSize) {
        toast({
          title: "Ficheiro muito grande",
          description: `${file.name} excede o tamanho máximo de ${(maxFileSize / 1024 / 1024).toFixed(1)}MB`,
          variant: "destructive",
        });
        return false;
      }
      return true;
    });

    setSelectedFiles((prev) => {
      const newFiles = [...prev, ...validFiles];
      if (newFiles.length > maxNumberOfFiles) {
        toast({
          title: "Limite excedido",
          description: `Pode apenas enviar ${maxNumberOfFiles} ficheiro(s)`,
          variant: "destructive",
        });
        return newFiles.slice(0, maxNumberOfFiles);
      }
      return newFiles;
    });
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    const successful: Array<{ name: string; size: number; type: string; uploadURL: string }> = [];

    try {
      for (const file of selectedFiles) {
        const params = await onGetUploadParameters();
        const response = await fetch(params.url, {
          method: params.method,
          body: file,
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
        });

        if (response.ok) {
          successful.push({
            name: file.name,
            size: file.size,
            type: file.type,
            uploadURL: params.url.split('?')[0],
          });
        } else {
          throw new Error(`Failed to upload ${file.name}`);
        }
      }

      onComplete?.({ successful });
      setSelectedFiles([]);
      setShowModal(false);
      toast({
        title: "Sucesso",
        description: `${successful.length} ficheiro(s) enviado(s)`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Erro",
        description: "Falha ao enviar ficheiros",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <>
      <Button onClick={() => setShowModal(true)} className={buttonClassName} data-testid="button-upload">
        {children}
      </Button>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload de Ficheiros</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">
                Clique para selecionar ficheiros
              </p>
              <p className="text-xs text-muted-foreground">
                Máximo {maxNumberOfFiles} ficheiro(s), até {(maxFileSize / 1024 / 1024).toFixed(1)}MB cada
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple={maxNumberOfFiles > 1}
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-file"
            />

            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Ficheiros selecionados:</h4>
                {selectedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                    data-testid={`file-item-${index}`}
                  >
                    <FileIcon className="w-5 h-5 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFile(index)}
                      data-testid={`button-remove-${index}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowModal(false)}
                disabled={uploading}
                data-testid="button-cancel-upload"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleUpload}
                disabled={selectedFiles.length === 0 || uploading}
                data-testid="button-confirm-upload"
              >
                {uploading ? "A enviar..." : `Enviar ${selectedFiles.length} ficheiro(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
