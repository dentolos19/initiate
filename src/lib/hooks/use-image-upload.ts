import { type ChangeEvent, useState } from "react";
import { toast } from "sonner";

import useBackend from "#/lib/backend/client";

const maxSize = 5 * 1024 * 1024;

/** Uploads the image chosen in a file input. `upload` returns its address, or nothing when it was refused. */
export function useImageUpload<Target extends string>() {
  const backend = useBackend();
  const [uploading, setUploading] = useState<Target>();

  const upload = async (event: ChangeEvent<HTMLInputElement>, target: Target) => {
    const file = event.target.files?.[0];
    // Choosing the same file again only fires a change once the input is empty.
    event.target.value = "";
    if (!file) return undefined;

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return undefined;
    }
    if (file.size > maxSize) {
      toast.error("Choose an image smaller than 5 MB.");
      return undefined;
    }

    setUploading(target);
    try {
      const asset = await backend.assets.uploadFile(file);
      return `/assets/${asset.id}`;
    } catch (error) {
      console.error(`Failed to upload the ${target}.`, error);
      toast.error(error instanceof Error ? error.message : "We couldn't upload that image.");
      return undefined;
    } finally {
      setUploading(undefined);
    }
  };

  return { upload, uploading };
}
