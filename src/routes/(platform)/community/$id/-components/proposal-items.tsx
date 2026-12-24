import { Link, useNavigate } from "@tanstack/react-router";
import { EditIcon, FileTextIcon, MoreHorizontalIcon, TrashIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { usePrompt } from "#/components/providers/prompt";
import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import { RichViewer } from "#/components/ui/custom/rich";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import StatusBadge from "#/components/ui/status-badge";
import ImageWrapper from "#/components/ui/wrappers/image";
import useBackend from "#/hooks/use-backend";
import { CommunityProposal } from "#/lib/client/community";
import { formatAmount, formatCount, formatDate, notifyLoading } from "#/lib/utils";

export default function ProposalItems(props: { isProblemOwner?: boolean; problemId: string }) {
  const { isProblemOwner = false, problemId } = props;
  const backend = useBackend();
  const { user } = useSession();
  const navigate = useNavigate();
  const { confirm } = usePrompt();

  const [proposals, setProposals] = useState<CommunityProposal[]>([]);
  const [status, setStatus] = useState<"error" | "loading" | "ready">("loading");

  const loadProposals = useCallback(async () => {
    try {
      setProposals(await backend.community.getProposals(problemId));
      setStatus("ready");
    } catch (error) {
      console.error("Error loading proposals:", error);
      setStatus("error");
    }
  }, [backend.community, problemId]);

  useEffect(() => {
    void loadProposals();
  }, [loadProposals]);

  async function run(message: string, action: Promise<unknown>, success: string) {
    try {
      await notifyLoading(message, action);
      toast.success(success);
      await loadProposals();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Could not update the proposal.");
    }
  }

  async function handleAccept(proposal: CommunityProposal) {
    const accepted = await confirm(
      `This creates a draft order with ${proposal.organization.name}. You pay only when they send an invoice.`,
      "Accept This Proposal?",
    );
    if (!accepted) return;
    await run(
      "Accepting proposal…",
      backend.community.acceptProposal(proposal.id),
      "Proposal accepted. Find the draft order under My Orders.",
    );
  }

  async function handleReject(proposal: CommunityProposal) {
    if (!(await confirm("You cannot change this later.", "Reject This Proposal?", "Reject"))) return;
    await run("Rejecting proposal…", backend.community.rejectProposal(proposal.id), "Proposal rejected.");
  }

  async function handleDelete(proposal: CommunityProposal) {
    if (!(await confirm("This cannot be undone.", "Delete Proposal?", "Delete"))) return;
    await run("Deleting proposal…", backend.community.deleteProposal(proposal.id), "Proposal deleted.");
  }

  if (status === "loading") return <Skeleton className={"h-40 w-full"} />;

  if (status === "error") {
    return (
      <Empty className={"py-8"} title={"Proposals could not load"}>
        <Button variant={"outline"} onClick={() => void loadProposals()}>
          Try Again
        </Button>
      </Empty>
    );
  }

  if (proposals.length === 0) {
    return (
      <Empty
        className={"py-8"}
        icon={FileTextIcon}
        title={"No proposals yet"}
        description={isProblemOwner ? "Offers to solve your problem will appear here." : undefined}
      />
    );
  }

  return (
    <ul className={"grid gap-4 xl:grid-cols-2"}>
      {proposals.map((proposal) => (
        <li key={proposal.id} className={"flex min-w-0 flex-col rounded-lg border p-4 sm:p-5"}>
          <div className={"flex items-start gap-3"}>
            <ImageWrapper
              className={"size-10 shrink-0 rounded-md border"}
              src={proposal.organization.imageUrl}
              alt={proposal.organization.name}
            />
            <div className={"min-w-0 flex-1 text-sm"}>
              <Link
                className={"font-medium hover:underline"}
                to="/organizations/$id"
                params={{ id: proposal.organizationId }}
              >
                {proposal.organization.name}
              </Link>
              <p className={"text-muted-foreground"}>
                {proposal.user.fullName}, {formatDate(proposal.createdAt)}
              </p>
            </div>
            {user?.id === proposal.userId && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label={"Proposal Actions"} className={"-my-1.5 -mr-2"} variant={"ghost"} size={"icon"}>
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={"end"}>
                  <DropdownMenuItem
                    onClick={() =>
                      navigate({ to: "/community/$id/offer", params: { id: problemId }, search: { edit: proposal.id } })
                    }
                  >
                    <EditIcon />
                    Edit Proposal
                  </DropdownMenuItem>
                  <DropdownMenuItem variant={"destructive"} onClick={() => handleDelete(proposal)}>
                    <TrashIcon />
                    Delete Proposal
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <StatusBadge className={"mt-4 self-start"} kind={"proposal"} status={proposal.status} />
          <h3 className={"mt-2 text-lg leading-snug font-semibold text-balance"}>{proposal.title}</h3>
          <div className={"mt-2 mb-4"}>
            <RichViewer content={proposal.content} />
          </div>

          <div className={"mt-auto flex flex-wrap items-end justify-between gap-4 border-t pt-4"}>
            <dl className={"flex gap-8 text-sm"}>
              <div>
                <dt className={"text-muted-foreground"}>Cost</dt>
                <dd className={"mt-0.5 text-lg font-semibold tabular-nums"}>
                  {formatAmount((proposal.cost ?? 0) * 100, "usd")}
                </dd>
              </div>
              {!!proposal.duration && (
                <div>
                  <dt className={"text-muted-foreground"}>Duration</dt>
                  <dd className={"mt-0.5 text-lg font-semibold"}>{formatCount(proposal.duration, "day")}</dd>
                </div>
              )}
            </dl>
            {isProblemOwner && proposal.status === "proposal" && (
              <div className={"flex gap-2"}>
                <Button variant={"outline"} onClick={() => handleReject(proposal)}>
                  Reject
                </Button>
                <Button onClick={() => handleAccept(proposal)}>Accept Proposal</Button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
