import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/lib/backend/client";
import { CommunityPost } from "#/lib/backend/connectors/community";
import Link from "#/lib/navigation";
import PostList from "#/routes/_platform/community/-components/post-list";

export const Route = createFileRoute("/_platform/community/problems/")({ component: Page });

function Page() {
  const backend = useBackend();

  const [loading, setLoading] = useState<boolean>(true);
  const [posts, setPosts] = useState<CommunityPost[]>([]);

  useEffect(() => {
    setLoading(true);
    setPosts([]);
    backend.community
      .problemPosts()
      .then((posts) => {
        setPosts(posts);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [backend.community]);

  const action = (
    <Button asChild>
      <Link href={"/community/manage/new?type=problem"}>Post a Problem</Link>
    </Button>
  );

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <PageTitle>Problem Statements</PageTitle>
          <PageDescription>Problems people want solved. Send a proposal if you can help.</PageDescription>
        </PageHeading>
        {action}
      </PageHeader>
      <PostList loading={loading} posts={posts} empty={{ title: "No problems posted yet" }} />
    </PageShell>
  );
}
