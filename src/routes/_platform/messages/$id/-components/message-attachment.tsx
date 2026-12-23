import {
  ArchiveIcon,
  DownloadIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  ImageOffIcon,
  MicIcon,
  PresentationIcon,
  VideoIcon,
} from "lucide-react";
import { useState } from "react";

import { Button } from "#/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "#/components/ui/dialog";
import type { Attachment } from "#/lib/backend/connectors/messages";

const icons: Record<string, typeof FileIcon> = {
  archive: ArchiveIcon,
  audio: MicIcon,
  document: FileTextIcon,
  image: ImageIcon,
  pdf: FileTextIcon,
  presentation: PresentationIcon,
  spreadsheet: FileSpreadsheetIcon,
  text: FileTextIcon,
  video: VideoIcon,
};

function formatSize(bytes: number) {
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** Names a file on one line. */
export function AttachmentChip({ attachment }: { attachment: Attachment }) {
  const Icon = icons[attachment.fileType ?? ""] ?? FileIcon;

  return (
    <span className={"flex min-w-0 items-center gap-2 px-3 py-2 text-sm"}>
      <Icon aria-hidden={"true"} className={"size-4 shrink-0 text-muted-foreground"} />
      <span className={"truncate"}>{attachment.name}</span>
      {attachment.size !== undefined && (
        <span className={"shrink-0 text-xs text-muted-foreground"}>{formatSize(attachment.size)}</span>
      )}
    </span>
  );
}

export function MessageAttachment({ attachment }: { attachment: Attachment }) {
  const { fileType, id, name, type } = attachment;
  const [failed, setFailed] = useState(false);
  const url = `/assets/${id}`;

  if (fileType === "image" && !failed) {
    return (
      <Dialog>
        <DialogTrigger
          aria-label={`Open ${name}`}
          className={
            "overflow-hidden rounded-lg border bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          }
        >
          <img
            alt={name}
            className={"max-h-72 min-h-16 max-w-full min-w-16 object-contain sm:max-w-80"}
            loading={"lazy"}
            src={url}
            onError={() => setFailed(true)}
          />
        </DialogTrigger>
        <DialogContent aria-describedby={undefined} className={"w-fit max-w-[95vw] gap-3 p-4 sm:max-w-[90vw]"}>
          <DialogTitle className={"truncate pr-10 text-sm"}>{name}</DialogTitle>
          <img alt={name} className={"max-h-[75dvh] max-w-full rounded-md object-contain"} src={url} />
        </DialogContent>
      </Dialog>
    );
  }

  if (fileType === "video") {
    return (
      <video aria-label={name} className={"max-h-80 max-w-full rounded-lg"} controls preload={"metadata"}>
        <source src={url} type={type} />
      </video>
    );
  }

  if (fileType === "audio") {
    return (
      <audio aria-label={name} className={"w-72 max-w-full"} controls preload={"metadata"}>
        <source src={url} type={type} />
      </audio>
    );
  }

  return (
    <div className={"flex max-w-full items-center rounded-lg border bg-background"}>
      {failed ? (
        <span className={"flex min-w-0 items-center gap-2 px-3 py-2 text-sm"}>
          <ImageOffIcon aria-hidden={"true"} className={"size-4 shrink-0 text-muted-foreground"} />
          <span className={"truncate"}>{name}</span>
        </span>
      ) : (
        <AttachmentChip attachment={attachment} />
      )}
      {fileType === "pdf" && (
        <Button asChild size={"sm"} variant={"ghost"}>
          <a href={url} rel={"noreferrer"} target={"_blank"}>
            View
          </a>
        </Button>
      )}
      <Button asChild size={"icon"} variant={"ghost"}>
        <a aria-label={`Download ${name}`} download={name} href={url}>
          <DownloadIcon />
        </a>
      </Button>
    </div>
  );
}
