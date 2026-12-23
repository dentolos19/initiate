import { ImagePlus, Paperclip } from "lucide-react";
import { ChangeEvent, useRef } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import useBackend from "#/lib/backend/client";
import { Attachment } from "#/lib/backend/connectors/messages";

interface MessageUploadProps {
  roomId: string;
  onUpload: (attachment: Attachment) => void;
  variant?: "image" | "file";
}

export function MessageUpload({ roomId, onUpload, variant = "file" }: MessageUploadProps) {
  const backend = useBackend();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    // File size validation (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      toast.error("That file is larger than 50 MB. Choose a smaller one.");
      return;
    }

    // Determine file type category with enhanced detection
    const getFileTypeCategory = (mimeType: string, fileName: string): string => {
      const ext = fileName.toLowerCase().split(".").pop() || "";

      // Images
      if (mimeType.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "ico"].includes(ext)) {
        return "image";
      }

      // Videos
      if (mimeType.startsWith("video/") || ["mp4", "webm", "ogg", "avi", "mov", "wmv", "flv", "mkv"].includes(ext)) {
        return "video";
      }

      // Audio
      if (mimeType.startsWith("audio/") || ["mp3", "wav", "ogg", "aac", "flac", "m4a", "wma"].includes(ext)) {
        return "audio";
      }

      // PDFs
      if (mimeType.includes("pdf") || ext === "pdf") {
        return "pdf";
      }

      // Documents
      if (mimeType.includes("document") || mimeType.includes("word") || ["doc", "docx", "odt", "rtf"].includes(ext)) {
        return "document";
      }

      // Spreadsheets
      if (
        mimeType.includes("spreadsheet") ||
        mimeType.includes("excel") ||
        ["xls", "xlsx", "ods", "csv"].includes(ext)
      ) {
        return "spreadsheet";
      }

      // Presentations
      if (
        mimeType.includes("presentation") ||
        mimeType.includes("powerpoint") ||
        ["ppt", "pptx", "odp"].includes(ext)
      ) {
        return "presentation";
      }

      // Archives
      if (
        mimeType.includes("zip") ||
        mimeType.includes("rar") ||
        mimeType.includes("archive") ||
        ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"].includes(ext)
      ) {
        return "archive";
      }

      // Text files
      if (mimeType.includes("text") || ["txt", "md", "json", "xml", "yml", "yaml", "ini", "cfg"].includes(ext)) {
        return "text";
      }

      return "file";
    };

    // Show loading toast
    const loadingToast = toast.loading("Uploading file…");

    backend.assets
      .uploadFile(file, roomId)
      .then((asset) => {
        const attachment: Attachment = {
          id: asset.id,
          name: asset.name,
          type: asset.type,
          fileType: getFileTypeCategory(asset.type, asset.name),
          size: asset.size,
        };
        onUpload(attachment);
        toast.dismiss(loadingToast);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.dismiss(loadingToast);
        toast.error(error.message);
      })
      .finally(() => {
        // Reset the file input
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      });
  };

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const acceptTypes = variant === "image" ? "image/*" : "*";
  const Icon = variant === "image" ? ImagePlus : Paperclip;

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <input ref={fileInputRef} className="hidden" type="file" accept={acceptTypes} onChange={handleFileUpload} />
      <Button
        aria-label={variant === "image" ? "Attach Image" : "Attach File"}
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleClick}
      >
        <Icon />
      </Button>
    </>
  );
}
