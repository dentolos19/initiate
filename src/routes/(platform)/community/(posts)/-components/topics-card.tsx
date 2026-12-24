import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useRequireUser, useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/hooks/use-backend";

export default function TopicsCard() {
  const backend = useBackend();
  const requireUser = useRequireUser();
  const { loading: sessionLoading, user } = useSession();
  const userId = user?.id;

  const [topics, setTopics] = useState<string[]>();
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (sessionLoading) return;
    let active = true;
    Promise.all([
      backend.community.getTopTopics(),
      userId ? backend.community.getFollowedTopics() : Promise.resolve<string[]>([]),
    ])
      .then(([topics, followed]) => {
        if (!active) return;
        setTopics(topics);
        setFollowed(new Set(followed));
      })
      .catch((error: Error) => {
        console.error(error);
        if (active) setTopics([]);
      });
    return () => {
      active = false;
    };
  }, [backend.community, sessionLoading, userId]);

  async function toggleFollow(topic: string) {
    if (!requireUser()) return;

    const following = followed.has(topic);
    try {
      await (following ? backend.community.unfollowTopic(topic) : backend.community.followTopic(topic));
      setFollowed((current) => {
        const next = new Set(current);
        if (following) next.delete(topic);
        else next.add(topic);
        return next;
      });
    } catch (error) {
      console.error(error);
      toast.error("Could not update the topics you follow.");
    }
  }

  if (topics?.length === 0) return null;

  return (
    <section className={"p-5"} aria-labelledby={"topics-title"}>
      <h2 id={"topics-title"} className={"font-semibold"}>
        Topics
      </h2>
      <p className={"mt-0.5 text-sm text-muted-foreground"}>Posts from topics you follow appear under Following.</p>
      {topics ? (
        <ul className={"mt-3 -mb-2 divide-y"}>
          {topics.map((topic) => (
            <li key={topic} className={"flex items-center justify-between gap-3 py-2"}>
              <Link
                className={"min-w-0 truncate py-1 text-sm font-medium hover:underline"}
                to="/community"
                search={{ topic }}
              >
                {topic}
              </Link>
              <Button
                aria-label={`${followed.has(topic) ? "Unfollow" : "Follow"} ${topic}`}
                size={"sm"}
                variant={followed.has(topic) ? "secondary" : "outline"}
                onClick={() => toggleFollow(topic)}
              >
                {followed.has(topic) ? "Following" : "Follow"}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={"mt-3 space-y-3"}>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className={"h-8 w-full"} />
          ))}
        </div>
      )}
    </section>
  );
}
