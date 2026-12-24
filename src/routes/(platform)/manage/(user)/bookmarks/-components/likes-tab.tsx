import { Link } from "@tanstack/react-router";
import { HeartIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/hooks/use-backend";
import type { Service } from "#/lib/client/schema";
import ServiceStack from "#/routes/(platform)/-components/service-stack";

export default function LikesTab() {
  const backend = useBackend();

  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [services, setServices] = useState<Service[]>();

  useEffect(() => {
    setFailed(false);
    backend.user
      .getUserServices("current", 1, 100)
      .then(setServices)
      .catch((error: Error) => {
        console.error("Failed to load the liked services.", error);
        setFailed(true);
      });
  }, [attempt, backend.user]);

  if (failed) {
    return (
      <Empty title={"We couldn't load your bookmarks."}>
        <Button variant={"outline"} onClick={() => setAttempt((value) => value + 1)}>
          Try Again
        </Button>
      </Empty>
    );
  }

  if (!services) {
    return (
      <div aria-label={"Loading Bookmarks"} className={"divide-y"} role={"status"}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className={"flex gap-4 p-4 sm:px-6"}>
            <Skeleton className={"size-20"} />
            <div className={"flex-1 space-y-2"}>
              <Skeleton className={"h-4 w-1/3"} />
              <Skeleton className={"h-4 w-2/3"} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <Empty description={"Press the heart on a service to keep it here."} icon={HeartIcon} title={"No Bookmarks Yet"}>
        <Button asChild>
          <Link to="/market">Browse Services</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className={"divide-y border-b"}>
      <h2 className={"sr-only"}>Liked Services</h2>
      {services.map((service) => (
        <ServiceStack key={service.id} data={service} />
      ))}
    </div>
  );
}
