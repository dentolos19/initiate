import { ImagePlus, Paperclip } from "lucide-react";
import { type ChangeEvent, useRef } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import useBackend from "#/hooks/use-backend";
import type { Attachment } from "#/lib/client/messages";

const maxFileSize = 50 * 1024 * 1024;

/** Checked in order: the first kind that knows the content type or the file extension wins. */
const fileKinds = [
  { kind: "image", types: ["image/"], extensions: ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "ico"] },
  { kind: "video", types: ["video/"], extensions: ["mp4", "webm", "avi", "mov", "wmv", "flv", "mkv"] },
  { kind: "audio", types: ["audio/"], extensions: ["mp3", "wav", "ogg", "aac", "flac", "m4a", "wma"] },
  { kind: "pdf", types: ["pdf"], extensions: ["pdf"] },
  { kind: "spreadsheet", types: ["spreadsheet", "excel"], extensions: ["xls", "xlsx", "ods", "csv"] },
  { kind: "presentation", types: ["presentation", "powerpoint"], extensions: ["ppt", "pptx", "odp"] },
  // Every Office content type contains "document", so this one comes after the other two.
  { kind: "document", types: ["document", "word"], extensions: ["doc", "docx", "odt", "rtf"] },
  {
    kind: "archive",
    types: ["zip", "rar", "archive"],
    extensions: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"],
  },
  { kind: "text", types: ["text"], extensions: ["txt", "md", "json", "xml", "yml", "yaml", "ini", "cfg"] },
];

function getFileKind(type: string, name: string) {
  const extension = name.toLowerCase().split(".").pop() ?? "";
  const match = fileKinds.find(
    ({ extensions, types }) => types.some((part) => type.includes(part)) || extensions.includes(extension),
  );
  return match?.kind ?? "file";
}

export function MessageUpload(props: {
  onUpload: (attachment: Attachment) => void;
  roomId: string;
  variant: "file" | "image";
}) {
  const { onUpload, roomId, variant } = props;
  const backend = useBackend();
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > maxFileSize) {
      toast.error("That file is larger than 50 MB. Choose a smaller one.");
      return;
    }

    const loadingToast = toast.loading("Uploading file…");
    try {
      const { id, name, size, type } = await backend.assets.uploadFile(file, roomId);
      onUpload({ fileType: getFileKind(type, name), id, name, size, type });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not upload that file.");
    } finally {
      toast.dismiss(loadingToast);
      // Lets the person choose the same file again.
      input.value = "";
    }
  }

  const Icon = variant === "image" ? ImagePlus : Paperclip;

  return (
    <>
      <input
        ref={inputRef}
        className={"hidden"}
        type={"file"}
        accept={variant === "image" ? "image/*" : "*"}
        onChange={handleFileChange}
      />
      <Button
        aria-label={variant === "image" ? "Attach Image" : "Attach File"}
        type={"button"}
        variant={"ghost"}
        size={"icon"}
        onClick={() => inputRef.current?.click()}
      >
        <Icon />
      </Button>
    </>
  );
}
