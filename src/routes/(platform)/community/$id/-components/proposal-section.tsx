import { Link } from "@tanstack/react-router";

import { useSession } from "#/components/providers/session";
import { Button } from "#/components/ui/button";
import type { CommunityPost } from "#/lib/client/community";
import Section from "#/routes/(platform)/-components/section";
import ProposalItems from "#/routes/(platform)/community/$id/-components/proposal-items";

export default function ProposalSection(props: { data: CommunityPost }) {
  const { data: post } = props;
  const { user } = useSession();
  const isProblemOwner = user?.id === post.user.id;

  return (
    <Section
      title={"Proposals"}
      description={
        isProblemOwner
          ? "Accept a proposal to start an order with its provider."
          : "Can you solve this? Say how, how long it takes, and what it costs."
      }
      action={
        !isProblemOwner && (
          <Button asChild>
            <Link to="/community/$id/offer" params={{ id: post.id }}>
              Submit a Proposal
            </Link>
          </Button>
        )
      }
    >
      <ProposalItems problemId={post.id} isProblemOwner={isProblemOwner} />
    </Section>
  );
}
