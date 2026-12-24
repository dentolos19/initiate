import { Link } from "@tanstack/react-router";
import { EditIcon, StarIcon, TrashIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import Stars from "#/components/stars";
import { Avatar, AvatarFallback } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import ImageWrapper from "#/components/ui/wrappers/image";
import { OrganizationReview, ServiceReview } from "#/lib/client/schema";
import { formatCount, formatDate, notifyLoading } from "#/lib/utils";
import ReviewDialog, { type ReviewValues } from "#/routes/(platform)/-components/review-dialog";
import Section from "#/routes/(platform)/-components/section";

type Review = OrganizationReview | ServiceReview;

/** The calls behind a list of reviews. Keep the object stable between renders. */
export type ReviewActions = {
  create: (values: ReviewValues) => Promise<unknown>;
  list: () => Promise<Review[]>;
  remove: (reviewId: string) => Promise<unknown>;
  update: (reviewId: string, values: ReviewValues) => Promise<unknown>;
};

export default function Reviews(props: {
  actions: ReviewActions;
  /** The organization that receives the reviews. Its members cannot write one. */
  organizationId: string;
  source: string;
  subject: "organization" | "service";
}) {
  const { actions } = props;
  const { organization, user } = useSession();
  const { confirm } = usePrompt();

  const [status, setStatus] = useState<"error" | "loading" | "ready">("loading");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [editingReview, setEditingReview] = useState<Review>();

  const loadReviews = useCallback(async () => {
    try {
      setReviews(await actions.list());
      setStatus("ready");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }, [actions]);

  async function deleteReview(reviewId: string) {
    if (!(await confirm("This cannot be undone.", "Delete Review?", "Delete"))) return;
    try {
      await notifyLoading("Deleting review…", actions.remove(reviewId));
      toast.success("Review deleted.");
      await loadReviews();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not delete your review.");
    }
  }

  function openDialog(review?: Review) {
    setEditingReview(review);
    setDialogOpen(true);
  }

  useEffect(() => {
    setStatus("loading");
    void loadReviews();
  }, [loadReviews]);

  // The page is still loading when a link to #reviews opens it, so the browser finds nothing to scroll to.
  useEffect(() => {
    if (status === "ready" && window.location.hash === "#reviews") document.getElementById("reviews")?.scrollIntoView();
  }, [status]);

  const average = reviews.reduce((total, review) => total + review.stars, 0) / (reviews.length || 1);
  const canReview =
    status === "ready" &&
    !!user &&
    organization?.id !== props.organizationId &&
    !reviews.some((review) => review.userId === user.id);

  return (
    <Section
      id={"reviews"}
      title={"Reviews"}
      description={
        reviews.length > 0
          ? `${average.toFixed(1)} out of 5 from ${formatCount(reviews.length, "review")}. ${props.source}`
          : props.source
      }
      action={
        canReview && (
          <Button variant={"outline"} onClick={() => openDialog()}>
            Write a Review
          </Button>
        )
      }
    >
      {status === "loading" && (
        <div className={"space-y-3"} role={"status"} aria-label={"Loading reviews"}>
          <Skeleton className={"h-5 w-48"} />
          <Skeleton className={"h-16 w-full"} />
        </div>
      )}

      {status === "error" && (
        <Empty className={"py-8"} title={"Reviews could not load"}>
          <Button variant={"outline"} onClick={() => void loadReviews()}>
            Try Again
          </Button>
        </Empty>
      )}

      {status === "ready" && reviews.length === 0 && (
        <Empty className={"py-8"} icon={StarIcon} title={"No reviews yet"} />
      )}

      {status === "ready" && reviews.length > 0 && (
        <ul className={"-my-4 divide-y"}>
          {reviews.map((review) => (
            <li key={review.id} className={"flex gap-3 py-4"}>
              <Avatar className={"size-10"}>
                <ImageWrapper src={review.user.imageUrl} avatar />
                <AvatarFallback>{review.user.firstName[0]}</AvatarFallback>
              </Avatar>
              <div className={"min-w-0 flex-1"}>
                <div className={"flex flex-wrap items-center gap-x-3 gap-y-1"}>
                  <Link
                    className={"text-sm font-medium hover:underline"}
                    to="/users/$id"
                    params={{ id: review.userId }}
                  >
                    {review.user.fullName}
                  </Link>
                  <Stars value={review.stars} />
                  <span className={"text-xs text-muted-foreground"}>{formatDate(review.createdAt)}</span>
                </div>
                {review.title && <h3 className={"mt-2 font-semibold"}>{review.title}</h3>}
                {review.message && (
                  <p className={"mt-1 max-w-prose text-sm leading-relaxed whitespace-pre-line"}>{review.message}</p>
                )}
              </div>
              {review.userId === user?.id && (
                <div className={"flex shrink-0"}>
                  <Button aria-label={"Edit Review"} variant={"ghost"} size={"icon"} onClick={() => openDialog(review)}>
                    <EditIcon />
                  </Button>
                  <Button
                    aria-label={"Delete Review"}
                    variant={"ghost"}
                    size={"icon"}
                    onClick={() => deleteReview(review.id)}
                  >
                    <TrashIcon />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ReviewDialog
        open={dialogOpen}
        review={editingReview}
        subject={props.subject}
        onOpenChange={setDialogOpen}
        onSubmit={async (values) => {
          if (editingReview) await actions.update(editingReview.id, values);
          else await actions.create(values);
          toast.success(editingReview ? "Review updated." : "Review posted.");
          await loadReviews();
        }}
      />
    </Section>
  );
}
