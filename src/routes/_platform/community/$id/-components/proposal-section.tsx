import { Button } from "#/components/ui/button";
import { CommunityPost } from "#/lib/backend/connectors/community";
import Link from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import Section from "#/routes/_platform/-components/section";
import ProposalItems from "#/routes/_platform/community/$id/-components/proposal-items";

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
            <Link href={`/community/${post.id}/offer`}>Submit a Proposal</Link>
          </Button>
        )
      }
    >
      <ProposalItems problemId={post.id} isProblemOwner={isProblemOwner} />
    </Section>
  );
}
