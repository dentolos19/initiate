import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftRightIcon, HeartIcon, MessageCircleIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { useRequireUser } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { RichViewer } from "#/components/ui/rich-viewer";
import useBackend from "#/hooks/use-backend";
import { getListing } from "#/lib/client/listing.functions";
import type { Organization, Service, ServicePlan } from "#/lib/client/schema";
import domains from "#/lib/options/domains";
import { pageHead, publicHead } from "#/lib/seo";
import { cn, formatCount, formatPrice, formatPriceModel, getLabel } from "#/lib/utils";
import ProfileHeader from "#/routes/(platform)/-components/profile-header";
import Reviews, { type ReviewActions } from "#/routes/(platform)/-components/reviews";
import Section from "#/routes/(platform)/-components/section";
import SimilarSection from "#/routes/(platform)/services/$id/-components/similar-section";

export const Route = createFileRoute("/(platform)/services/$id/")({
  loader: ({ params }) => getListing({ data: { kind: "service", id: params.id } }).catch(() => null),
  component: Page,
  head: ({ loaderData, params }) =>
    loaderData ? publicHead(`/services/${params.id}`, loaderData.title, loaderData.description) : pageHead("Service"),
});

function Page() {
  const backend = useBackend();
  const params = Route.useParams();
  const requireUser = useRequireUser();
  const navigate = useNavigate();

  const id = params.id;

  const [loading, setLoading] = useState<boolean>(true);
  const [service, setService] = useState<Service>();
  const [provider, setProvider] = useState<Organization>();
  const [serviceLiked, setServiceLiked] = useState<boolean>(false);
  const [servicePlans, setPlans] = useState<ServicePlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>();
  const [loadedFor, setLoadedFor] = useState<{ id: string; backend: typeof backend.service }>();

  const reviewActions = useMemo<ReviewActions>(
    () => ({
      create: (values) => backend.service.createServiceReview(id, values),
      list: () => backend.service.getServiceReviews(id),
      remove: (reviewId) => backend.service.deleteServiceReview(id, reviewId),
      update: (reviewId, values) => backend.service.updateServiceReview(id, reviewId, values),
    }),
    [backend.service, id],
  );

  async function handleContact() {
    if (!service || !requireUser()) return;

    try {
      const room = await backend.messages.createOrganizationRoom(service.organizationId);
      navigate({ to: "/messages/$id", params: { id: room.id } });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not start a conversation.");
    }
  }

  async function handleLike() {
    if (!requireUser()) return;

    const liked = !serviceLiked;
    try {
      await (liked ? backend.service.likeService(id) : backend.service.unlikeService(id));
      setServiceLiked(liked);
      setService((current) => current && { ...current, likes: current.likes + (liked ? 1 : -1) });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not update your like.");
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setService(undefined);
    setProvider(undefined);
    setPlans([]);
    setSelectedPlanId(undefined);
    Promise.allSettled([backend.service.getService(id), backend.service.getServicePlans(id)])
      .then(([serviceResult, plansResult]) => {
        if (!active) return;
        if (serviceResult.status === "fulfilled") {
          setService(serviceResult.value);
          setServiceLiked(serviceResult.value.isLiked);
          backend.organization
            .getOrganization(serviceResult.value.organizationId)
            .then((organization) => {
              if (active) setProvider(organization);
            })
            .catch(console.error);
        } else {
          console.error(serviceResult.reason);
          toast.error(serviceResult.reason instanceof Error ? serviceResult.reason.message : "Could not load service.");
        }
        if (plansResult.status === "fulfilled") {
          setPlans(plansResult.value);
          setSelectedPlanId(plansResult.value[0]?.id);
        } else {
          console.error(plansResult.reason);
          toast.error(plansResult.reason instanceof Error ? plansResult.reason.message : "Could not load plans.");
        }
      })
      .finally(() => {
        if (!active) return;
        setLoadedFor({ id, backend: backend.service });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backend.organization, backend.service, id]);

  if (loading || loadedFor?.id !== id || loadedFor.backend !== backend.service) {
    return <Loading />;
  }

  if (!service) {
    return (
      <Empty page title={"Service not found"} description={"It may have been removed, or the link may be wrong."}>
        <Button asChild>
          <Link to="/market">Browse Services</Link>
        </Button>
      </Empty>
    );
  }

  return (
    <div className={"advisor-clearance"}>
      <ProfileHeader
        bannerUrl={service.bannerUrl}
        facts={[
          provider && (
            <Link
              className={"font-medium text-foreground underline-offset-4 hover:underline"}
              to="/organizations/$id"
              params={{ id: provider.id }}
            >
              {provider.name}
            </Link>
          ),
          formatCount(service.orders, "order"),
          formatCount(service.likes, "like"),
        ]}
        imageUrl={service.imageUrl}
        name={service.name}
        tagline={service.tagline}
        tags={service.tags.map((tag) => getLabel(domains, tag, tag))}
        verified={service.verified}
        actions={
          <>
            <Button aria-pressed={serviceLiked} variant={"outline"} onClick={handleLike}>
              <HeartIcon className={cn(serviceLiked && "fill-primary text-primary")} />
              <span>{serviceLiked ? "Liked" : "Like"}</span>
            </Button>
            <Button variant={"outline"} asChild>
              <Link to="/services/compare" search={{ id }}>
                <ArrowLeftRightIcon />
                <span>Compare</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* On phones the plans come first, since people came here to buy. */}
      <div className={"grid lg:grid-cols-[minmax(0,1fr)_22rem]"}>
        <aside className={"border-b lg:order-last lg:border-b-0 lg:border-l"}>
          <div className={"p-4 sm:p-6 lg:sticky lg:top-0"}>
            {servicePlans.length > 0 ? (
              <fieldset>
                <legend className={"text-lg font-semibold tracking-tight"}>
                  {servicePlans.length > 1 ? "Choose a Plan" : "Price"}
                </legend>
                <div className={"mt-3 grid gap-2 sm:max-lg:grid-cols-2"}>
                  {servicePlans.map((plan) => (
                    <label
                      key={plan.id}
                      className={cn(
                        "relative flex cursor-pointer flex-col rounded-lg border p-4 transition-colors has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                        plan.id === selectedPlanId ? "border-primary bg-accent/40" : "hover:bg-muted",
                      )}
                    >
                      <input
                        checked={plan.id === selectedPlanId}
                        className={"absolute inset-0 cursor-pointer opacity-0"}
                        name={"plan"}
                        onChange={() => setSelectedPlanId(plan.id)}
                        type={"radio"}
                        value={plan.id}
                      />
                      <span className={"flex items-baseline justify-between gap-3"}>
                        <span className={"text-sm font-medium"}>{plan.name}</span>
                        <span className={"font-semibold tabular-nums"}>
                          {plan.priceData ? formatPrice(plan.priceData) : "Price on request"}
                        </span>
                      </span>
                      <span className={"mt-1 text-sm text-muted-foreground"}>
                        {plan.description || (plan.priceData && formatPriceModel(plan.priceData))}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <>
                <h2 className={"text-lg font-semibold tracking-tight"}>No Plans Yet</h2>
                <p className={"mt-1 text-sm text-muted-foreground"}>Ask the provider for a price.</p>
              </>
            )}
            <div className={"mt-4 grid gap-2 sm:max-lg:grid-cols-2"}>
              {selectedPlanId && (
                <Button size={"lg"} asChild>
                  <Link to="/services/$id/order" params={{ id }} search={{ planId: selectedPlanId }}>
                    Order Now
                  </Link>
                </Button>
              )}
              <Button size={"lg"} variant={"outline"} onClick={handleContact}>
                <MessageCircleIcon />
                <span>Message the Provider</span>
              </Button>
            </div>
          </div>
        </aside>

        <div className={"min-w-0"}>
          <Section title={"About This Service"}>
            {service.description ? (
              <div className={"max-w-prose"}>
                <RichViewer content={service.description} />
              </div>
            ) : (
              <p className={"text-sm text-muted-foreground"}>The provider has not added a description.</p>
            )}
          </Section>
          <Reviews
            actions={reviewActions}
            organizationId={service.organizationId}
            source={"Only people who ordered this service can review it."}
            subject={"service"}
          />
          <SimilarSection serviceId={service.id} />
        </div>
      </div>
    </div>
  );
}
