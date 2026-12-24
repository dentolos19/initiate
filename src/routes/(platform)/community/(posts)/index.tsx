import { createFileRoute, Link } from "@tanstack/react-router";
import { XIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { useRequireUser, useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import useBackend from "#/hooks/use-backend";
import { useStateUrl } from "#/hooks/use-state-url";
import type { CommunityPost } from "#/lib/client/community";
import { publicHead } from "#/lib/seo";
import ProfileCard from "#/routes/(platform)/community/(posts)/-components/profile-card";
import TopicsCard from "#/routes/(platform)/community/(posts)/-components/topics-card";
import PostList from "#/routes/(platform)/community/-components/post-list";

export const Route = createFileRoute("/(platform)/community/(posts)/")({
  component: Page,
  head: () =>
    publicHead(
      "/community",
      "Community",
      "Questions, lessons, and problems from people who run and build for small businesses.",
    ),
});

const feeds: Record<string, { description: string; empty: string; title: string }> = {
  following: {
    description: "Posts from the people and topics you follow.",
    empty: "Follow people or topics to see their posts here",
    title: "Following",
  },
  latest: {
    description: "Questions, lessons, and problems from people who run businesses.",
    empty: "No posts yet",
    title: "Community",
  },
  trending: { description: "The posts people like most.", empty: "No posts yet", title: "Trending" },
};

function Page() {
  const backend = useBackend();
  const requireUser = useRequireUser();
  const { user } = useSession();
  const signedIn = !!user;

  const [loading, setLoading] = useState<boolean>(true);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [isFollowingTopic, setIsFollowingTopic] = useState<boolean>(false);
  const [followLoading, setFollowLoading] = useState<boolean>(false);

  const [sort] = useStateUrl("sort", "latest");
  const [topic] = useStateUrl("topic", "");
  const feed = feeds[sort] ?? feeds.latest;

  const loadFollowing = useCallback(async () => {
    if (!topic || !signedIn) return setIsFollowingTopic(false);
    try {
      setIsFollowingTopic(await backend.community.isFollowingTopic(topic));
    } catch (error) {
      console.error("Failed to check following status:", error);
    }
  }, [backend.community, signedIn, topic]);

  async function handleFollowToggle() {
    if (!topic || !requireUser()) return;

    setFollowLoading(true);
    try {
      await (isFollowingTopic ? backend.community.unfollowTopic(topic) : backend.community.followTopic(topic));
      setIsFollowingTopic(!isFollowingTopic);
    } catch (error) {
      console.error("Failed to toggle follow:", error);
      toast.error("Could not update the topics you follow.");
    } finally {
      setFollowLoading(false);
    }
  }

  useEffect(() => {
    void loadFollowing();
  }, [loadFollowing]);

  useEffect(() => {
    let active = true;
    const request = topic
      ? backend.community.getPostsByTopic(topic)
      : sort === "trending"
        ? backend.community.popularPosts()
        : sort === "following"
          ? backend.community.followedPosts()
          : backend.community.latestPosts();

    setLoading(true);
    setPosts([]);
    request
      .then((posts) => {
        if (active) setPosts(posts);
      })
      .catch((error: Error) => {
        console.error(error);
        if (active) toast.error(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sort, topic, backend.community]);

  return (
    <PageShell className={"grid flex-1 xl:grid-cols-[minmax(0,1fr)_20rem]"}>
      <div className={"min-w-0"}>
        <PageHeader>
          <PageHeading>
            <PageTitle>{topic || feed.title}</PageTitle>
            <PageDescription>{topic ? "Posts with this topic." : feed.description}</PageDescription>
          </PageHeading>
          {topic ? (
            <div className={"flex shrink-0 gap-2"}>
              <Button
                aria-pressed={isFollowingTopic}
                variant={isFollowingTopic ? "secondary" : "default"}
                disabled={followLoading}
                onClick={handleFollowToggle}
              >
                {isFollowingTopic ? "Following" : "Follow Topic"}
              </Button>
              <Button variant={"outline"} asChild>
                <Link to="/community">
                  <XIcon />
                  <span>Show All</span>
                </Link>
              </Button>
            </div>
          ) : (
            <div className={"flex shrink-0 gap-2 max-sm:*:flex-1"}>
              <Button variant={"outline"} asChild>
                <Link to="/community/manage/$id" params={{ id: "new" }} search={{ type: "problem" }}>
                  Post a Problem
                </Link>
              </Button>
              <Button asChild>
                <Link to="/community/manage/$id" params={{ id: "new" }}>
                  New Post
                </Link>
              </Button>
            </div>
          )}
        </PageHeader>
        <PostList loading={loading} posts={posts} empty={topic ? `No posts about ${topic} yet` : feed.empty} />
      </div>
      <aside className={"border-l max-xl:hidden"}>
        <div className={"sticky top-0"}>
          <ProfileCard />
          <TopicsCard />
        </div>
      </aside>
    </PageShell>
  );
}
