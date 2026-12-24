import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MapPinIcon, MessageCircleIcon, UserPlusIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { useRequireUser, useSession } from "#/components/providers/session";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { RichViewer } from "#/components/ui/rich-viewer";
import StatusBadge from "#/components/ui/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import useBackend from "#/hooks/use-backend";
import { CommunityPost, CommunityProposal } from "#/lib/client/community";
import { User } from "#/lib/client/schema";
import { formatAmount, formatCount, formatDate } from "#/lib/utils";
import ProfileHeader from "#/routes/(platform)/-components/profile-header";
import Section from "#/routes/(platform)/-components/section";

export const Route = createFileRoute("/(platform)/users/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const session = useSession();
  const params = Route.useParams();
  const requireUser = useRequireUser();
  const navigate = useNavigate();

  const id = params.id as string;

  const [loading, setLoading] = useState<boolean>(true);
  const [user, setUser] = useState<User>();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [proposals, setProposals] = useState<CommunityProposal[]>([]);
  const [postsLoading, setPostsLoading] = useState<boolean>(false);
  const [proposalsLoading, setProposalsLoading] = useState<boolean>(false);

  async function handleFollow() {
    if (!user || !requireUser()) return;

    try {
      setUser(await (user.isFollowing ? backend.user.unfollowUser(id) : backend.user.followUser(id)));
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not update who you follow.");
    }
  }

  async function handleContact() {
    if (!requireUser()) return;

    try {
      const room = await backend.messages.createUserRoom(id);
      navigate({ to: "/messages/$id", params: { id: room.id } });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not start a conversation.");
    }
  }

  const loadUserPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const userPosts = await backend.user.getUserPosts(id, 1, 10);
      setPosts(userPosts);
    } catch (error) {
      console.error("Failed to load user posts:", error);
    } finally {
      setPostsLoading(false);
    }
  }, [backend.user, id]);

  const loadUserProposals = useCallback(async () => {
    setProposalsLoading(true);
    try {
      const userProposals = await backend.user.getUserProposals(id, 1, 10);
      setProposals(userProposals);
    } catch (error) {
      console.error("Failed to load user proposals:", error);
    } finally {
      setProposalsLoading(false);
    }
  }, [backend.user, id]);

  useEffect(() => {
    setLoading(true);
    backend.user
      .getUser(id)
      .then((user) => {
        setUser(user);
        // Load posts and proposals after user is loaded
        loadUserPosts();
        loadUserProposals();
      })
      .catch(console.error)
      .finally(() => {
        setLoading(false);
      });
  }, [id, backend.user, loadUserPosts, loadUserProposals]);

  if (loading) {
    return <Loading />;
  }

  if (!user) {
    return (
      <Empty page title={"Person not found"} description={"The link may be wrong."}>
        <Button asChild>
          <Link to="/community">Go to Community</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className={"advisor-clearance"}>
      <ProfileHeader
        bannerUrl={user.bannerUrl}
        facts={[
          user.location && (
            <span className={"inline-flex items-center gap-1"}>
              <MapPinIcon className={"size-3.5"} aria-hidden={"true"} />
              {user.location}
            </span>
          ),
          formatCount(user.followers, "follower"),
          `${user.following.toLocaleString("en-US")} following`,
        ]}
        imageUrl={user.imageUrl}
        name={user.fullName}
        tagline={user.tagline}
        actions={
          session.user?.id === user.id ? (
            <Button variant={"outline"} asChild>
              <Link to="/manage">Edit Profile</Link>
            </Button>
          ) : (
            <>
              <Button aria-pressed={user.isFollowing} variant={"outline"} onClick={handleFollow}>
                {!user.isFollowing && <UserPlusIcon />}
                <span>{user.isFollowing ? "Following" : "Follow"}</span>
              </Button>
              <Button onClick={handleContact}>
                <MessageCircleIcon />
                <span>Send a Message</span>
              </Button>
            </>
          )
        }
      />

      {user.description && (
        <Section title={"About"} className={"border-b last:border-b"}>
          <div className={"max-w-prose"}>
            <RichViewer content={user.description} />
          </div>
        </Section>
      )}

      <Tabs className={"gap-0"} defaultValue={"posts"}>
        <TabsList variant={"line"} aria-label={"Activity"}>
          <TabsTrigger value={"posts"}>Posts</TabsTrigger>
          <TabsTrigger value={"proposals"}>Proposals</TabsTrigger>
        </TabsList>
        <TabsContent value={"posts"}>
          {postsLoading ? (
            <Loading />
          ) : posts.length > 0 ? (
            <ul className={"divide-y"}>
              {posts.map((post) => (
                <li key={post.id}>
                  <Link
                    className={"block px-4 py-4 transition-colors hover:bg-muted/50 sm:px-6"}
                    to="/community/$id"
                    params={{ id: post.id }}
                  >
                    <h3 className={"font-semibold"}>{post.title}</h3>
                    {post.excerpt && (
                      <p className={"mt-1 line-clamp-2 max-w-prose text-sm text-muted-foreground"}>{post.excerpt}</p>
                    )}
                    <div className={"mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"}>
                      <Badge variant={"outline"}>
                        {post.type === "problem" ? "Problem statement" : "General discussion"}
                      </Badge>
                      <span>{formatDate(post.createdAt)}</span>
                      <span>{formatCount(post.comments, "comment")}</span>
                      <span>{formatCount(post.likes, "like")}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`${user.firstName} has not posted yet`} />
          )}
        </TabsContent>
        <TabsContent value={"proposals"}>
          {proposalsLoading ? (
            <Loading />
          ) : proposals.length > 0 ? (
            <ul className={"divide-y"}>
              {proposals.map((proposal) => (
                <li key={proposal.id} className={"px-4 py-4 sm:px-6"}>
                  <div className={"flex items-start justify-between gap-4"}>
                    <h3 className={"font-semibold"}>{proposal.title}</h3>
                    <StatusBadge kind={"proposal"} status={proposal.status} />
                  </div>
                  <div className={"mt-1 line-clamp-2 max-w-prose text-sm text-muted-foreground"}>
                    {proposal.content}
                  </div>
                  <div className={"mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"}>
                    <span>{formatDate(proposal.createdAt)}</span>
                    {!!proposal.duration && <span>{formatCount(proposal.duration, "day")}</span>}
                    {!!proposal.cost && <span>{formatAmount(proposal.cost * 100, "sgd")}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`${user.firstName} has not made any proposals yet`} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
