import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import type { CommunityPost } from "#/lib/client/community";
import { publicHead } from "#/lib/seo";
import PostList from "#/routes/(platform)/community/-components/post-list";

export const Route = createFileRoute("/(platform)/community/problems/")({
  component: Page,
  head: () =>
    publicHead(
      "/community/problems",
      "Problem Statements",
      "Business problems that people want solved. Read one and send a proposal.",
    ),
});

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
      <Link to="/community/manage/$id" params={{ id: "new" }} search={{ type: "problem" }}>
        Post a Problem
      </Link>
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
      <PostList loading={loading} posts={posts} empty={"No problems posted yet"} />
    </PageShell>
  );
}
