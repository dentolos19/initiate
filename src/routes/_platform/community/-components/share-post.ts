import { toast } from "sonner";

import type { CommunityPost } from "#/lib/backend/connectors/community";

/** Opens the device's share sheet, or copies the link where there is none. */
export async function sharePost(post: Pick<CommunityPost, "id" | "title">) {
  const url = `${window.location.origin}/community/${post.id}`;

  try {
    if (navigator.share) {
      await navigator.share({ title: post.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    console.error(error);
    toast.error("Could not share the post.");
  }
}
