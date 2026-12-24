import { createFileRoute } from "@tanstack/react-router";
import { HeartIcon, MessageCircleIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { useRequireUser } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import Empty from "#/components/ui/empty";
import useBackend from "#/hooks/use-backend";
import { Organization, Service } from "#/lib/client/schema";
import Link, { useParams, useRouter } from "#/lib/navigation";
import domains from "#/lib/options/domains";
import { cn, formatCount, getLabel } from "#/lib/utils";
import ProfileHeader from "#/routes/(platform)/-components/profile-header";
import Reviews, { type ReviewActions } from "#/routes/(platform)/-components/reviews";
import Section from "#/routes/(platform)/-components/section";
import ServiceGrid, { ServiceGridSkeleton } from "#/routes/(platform)/-components/service-grid";

export const Route = createFileRoute("/(platform)/organizations/$id/")({ component: Page });

function Page() {
  const backend = useBackend();
  const params = useParams();
  const requireUser = useRequireUser();
  const router = useRouter();

  const id = params.id as string;

  const [loading, setLoading] = useState<boolean>(true);
  const [organization, setOrganization] = useState<Organization>();
  const [organizationLiked, setOrganizationLiked] = useState<boolean>(false);
  const [services, setServices] = useState<Service[]>();
  const [loadedFor, setLoadedFor] = useState<{ id: string; backend: typeof backend.organization }>();

  const reviewActions = useMemo<ReviewActions>(
    () => ({
      create: (values) => backend.organization.createOrganizationReview(id, values),
      list: () => backend.organization.getOrganizationReviews(id),
      remove: (reviewId) => backend.organization.deleteOrganizationReview(id, reviewId),
      update: (reviewId, values) => backend.organization.updateOrganizationReview(id, reviewId, values),
    }),
    [backend.organization, id],
  );

  async function handleContact() {
    if (!organization || !requireUser()) return;

    try {
      const room = await backend.messages.createOrganizationRoom(organization.id);
      router.push(`/messages/${room.id}`);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not start a conversation.");
    }
  }

  async function handleLike() {
    if (!requireUser()) return;

    const liked = !organizationLiked;
    try {
      await (liked ? backend.organization.likeOrganization(id) : backend.organization.unlikeOrganization(id));
      setOrganizationLiked(liked);
      setOrganization((current) => current && { ...current, likes: current.likes + (liked ? 1 : -1) });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not update your like.");
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setOrganization(undefined);
    setServices(undefined);
    backend.organization
      .getOrganization(id)
      .then((org) => {
        if (!active) return;
        setOrganization(org);
        setOrganizationLiked(org.isLiked);
      })
      .catch((error: Error) => {
        if (!active) return;
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        if (!active) return;
        setLoadedFor({ id, backend: backend.organization });
        setLoading(false);
      });
    backend.organization
      .getOrganizationServices(id)
      .then((services) => {
        if (active) setServices(services);
      })
      .catch((error: Error) => {
        console.error(error);
        if (active) setServices([]);
      });
    return () => {
      active = false;
    };
  }, [backend.organization, id]);

  if (loading || loadedFor?.id !== id || loadedFor.backend !== backend.organization) {
    return <Loading />;
  }

  if (!organization) {
    return (
      <Empty page title={"Organization not found"} description={"It may have been removed, or the link may be wrong."}>
        <Button asChild>
          <Link href={"/market"}>Browse Services</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className={"advisor-clearance"}>
      <ProfileHeader
        bannerUrl={organization.bannerUrl}
        facts={[services && formatCount(services.length, "service"), formatCount(organization.likes, "like")]}
        imageUrl={organization.imageUrl}
        name={organization.name}
        tagline={organization.tagline}
        tags={organization.tags.map((tag) => getLabel(domains, tag, tag))}
        verified={organization.verified}
        actions={
          <>
            <Button aria-pressed={organizationLiked} variant={"outline"} onClick={handleLike}>
              <HeartIcon className={cn(organizationLiked && "fill-primary text-primary")} />
              <span>{organizationLiked ? "Liked" : "Like"}</span>
            </Button>
            <Button onClick={handleContact}>
              <MessageCircleIcon />
              <span>Send a Message</span>
            </Button>
          </>
        }
      />

      {organization.description && (
        <Section title={"About"}>
          <div className={"max-w-prose"}>
            <RichViewer content={organization.description} />
          </div>
        </Section>
      )}
      <Section title={"Services"}>
        {!services ? (
          <ServiceGridSkeleton />
        ) : services.length > 0 ? (
          <ServiceGrid hideSimilarityScore services={services} />
        ) : (
          <Empty className={"py-8"} title={"No services published yet"} />
        )}
      </Section>
      <Reviews
        actions={reviewActions}
        organizationId={organization.id}
        source={"Anyone with an account can review an organization."}
        subject={"organization"}
      />
    </div>
  );
}
