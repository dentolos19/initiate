import { MessagesSquareIcon } from "lucide-react";
import type { ReactNode } from "react";

import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import type { CommunityPost } from "#/lib/backend/connectors/community";
import PostCard from "#/routes/_platform/community/-components/post-card";

export default function PostList(props: {
  empty: { action?: ReactNode; description?: string; title: string };
  loading: boolean;
  posts: CommunityPost[];
}) {
  if (props.loading) {
    return (
      <div role={"status"} aria-label={"Loading posts"}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className={"space-y-3 border-b px-4 py-5 sm:px-6"}>
            <Skeleton className={"h-5 w-40"} />
            <Skeleton className={"h-6 w-3/5"} />
            <Skeleton className={"h-16 w-full max-w-prose"} />
          </div>
        ))}
      </div>
    );
  }

  if (props.posts.length === 0) {
    return (
      <Empty icon={MessagesSquareIcon} title={props.empty.title} description={props.empty.description}>
        {props.empty.action}
      </Empty>
    );
  }

  return props.posts.map((post) => <PostCard key={post.id} post={post} />);
}
