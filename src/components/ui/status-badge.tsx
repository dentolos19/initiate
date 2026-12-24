import { Badge } from "#/components/ui/badge";
import invoiceStatus from "#/lib/options/invoice-status";
import milestoneStatus from "#/lib/options/milestone-status";
import orderStatus from "#/lib/options/order-status";
import proposalStatus from "#/lib/options/proposal-status";
import serviceStatus from "#/lib/options/service-status";
import { cn, getLabel } from "#/lib/utils";

const stores = {
  invoice: invoiceStatus,
  milestone: milestoneStatus,
  order: orderStatus,
  proposal: proposalStatus,
  service: serviceStatus,
};

const tones: Record<string, string> = {
  accepted: "bg-success",
  cancelled: "bg-destructive",
  completed: "bg-success",
  confirmed: "bg-primary",
  in_progress: "bg-primary",
  open: "bg-warning",
  paid: "bg-success",
  pending: "bg-warning",
  proposal: "bg-warning",
  proposed: "bg-warning",
  published: "bg-success",
  rejected: "bg-destructive",
};

/** The state of a record in the same words and colors everywhere. */
export default function StatusBadge(props: { className?: string; kind: keyof typeof stores; status: string }) {
  return (
    <Badge variant={"outline"} className={cn("gap-1.5 bg-background", props.className)}>
      <span className={cn("size-1.5 rounded-full bg-muted-foreground", tones[props.status])} aria-hidden={"true"} />
      {getLabel(stores[props.kind], props.status, "Unknown")}
    </Badge>
  );
}
