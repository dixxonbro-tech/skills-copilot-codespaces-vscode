import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef } from "react";
import { Upload, Check } from "lucide-react";

interface BrandUploadZoneProps {
  onUpload: (file: File, dataUrl: string) => void;
}

export function BrandUploadZone({ onUpload }: BrandUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploaded, setIsUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      processFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setPreview(dataUrl);
      setIsUploaded(true);
      onUpload(file, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      <motion.div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        whileHover={{ scale: 1.01 }}
        className={`
          relative overflow-hidden
          min-h-[300px] rounded-2xl cursor-pointer
          border-2 border-dashed transition-all duration-300
          ${isDragging
            ? "border-[var(--emerald)] bg-[var(--emerald)]/5"
            : isUploaded
            ? "border-[var(--emerald)] bg-white/5"
            : "border-white/20 bg-white/5 hover:border-white/40"
          }
        `}
      >
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full min-h-[300px] gap-4 p-8"
            >
              <motion.div
                animate={{
                  y: isDragging ? -10 : 0,
                }}
                transition={{ duration: 0.2 }}
              >
                <Upload className="w-12 h-12 text-white/40" />
              </motion.div>
              <div className="text-center">
                <p className="text-white text-lg mb-2">Drop your logo here</p>
                <p className="text-white/50 text-sm">or click to browse</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative h-full min-h-[300px] p-8"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
              <div className="relative flex items-center justify-center h-full">
                <div className="flex flex-col items-center gap-6">
                  <motion.img
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    src={preview}
                    alt="Brand preview"
                    className="max-w-[200px] max-h-[200px] object-contain"
                  />
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3, type: "spring" }}
                    className="flex items-center gap-2 text-[var(--emerald)]"
                  >
                    <Check className="w-5 h-5" />
                    <span className="text-sm">Logo uploaded</span>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
