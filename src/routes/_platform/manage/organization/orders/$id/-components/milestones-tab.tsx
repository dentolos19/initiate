import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select";
import StatusBadge from "#/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMessage,
  TableRow,
  TableSkeleton,
} from "#/components/ui/table";
import useBackend from "#/lib/backend/client";
import { Order, OrderMilestone } from "#/lib/backend/connectors/orders";
import { useRequest } from "#/lib/hooks/use-request";
import { usePrompt } from "#/lib/providers/prompt";
import milestoneStatus from "#/lib/store/milestone-status";
import { formatDate } from "#/lib/utils";
import MilestoneDialog from "#/routes/_platform/manage/organization/orders/$id/-components/milestone-dialog";

export default function MilestonesTab({ order }: { order: Order }) {
  const backend = useBackend();
  const { confirm } = usePrompt();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<OrderMilestone>();

  const load = useCallback(async () => {
    const [milestones, invoices] = await Promise.all([
      backend.orders.getOrderMilestones(order.id),
      backend.orders.getOrderInvoices(order.id),
    ]);
    return { invoices, milestones };
  }, [backend.orders, order.id]);
  const { data, failed, loading, reload, setData } = useRequest(load);

  // The plan of work is settled once the buyer has seen it; from then on only its progress changes.
  const canPlan = order.status === "draft" || order.status === "pending";
  const columns = canPlan ? 5 : 4;

  const handleOpen = (milestone?: OrderMilestone) => {
    setSelected(milestone);
    setOpen(true);
  };

  const setMilestones = (update: (milestones: OrderMilestone[]) => OrderMilestone[]) =>
    setData((current) => ({ ...current, milestones: update(current.milestones) }));

  const handleStatus = async (milestone: OrderMilestone, status: string) => {
    try {
      const updated = await backend.orders.updateOrderMilestoneStatus(order.id, milestone.id, status);
      setMilestones((milestones) => milestones.map((item) => (item.id === updated.id ? updated : item)));
      toast.success("Milestone saved.");
    } catch (error) {
      console.error("Failed to change the milestone.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't change the milestone.");
    }
  };

  const handleDelete = async (milestone: OrderMilestone) => {
    if (!(await confirm(`“${milestone.name}” is removed for good.`, "Delete Milestone?", "Delete"))) return;
    try {
      await backend.orders.deleteOrderMilestone(order.id, milestone.id);
      setMilestones((milestones) => milestones.filter((item) => item.id !== milestone.id));
      toast.success("Milestone deleted.");
    } catch (error) {
      console.error("Failed to delete the milestone.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't delete the milestone.");
    }
  };

  return (
    <>
      {canPlan && !!data?.milestones.length && (
        <div className={"border-b px-4 py-3 sm:px-6"}>
          <Button size={"sm"} variant={"outline"} onClick={() => handleOpen()}>
            <PlusIcon />
            Add Milestone
          </Button>
        </div>
      )}
      <Table className={"border-b"} stacked>
        <TableHeader>
          <TableRow>
            <TableHead>Milestone</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Due</TableHead>
            <TableHead>Invoices</TableHead>
            {canPlan && (
              <TableHead>
                <span className={"sr-only"}>Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && <TableSkeleton columns={columns} />}
          {failed && (
            <TableMessage columns={columns}>
              <Empty title={"We couldn't load the milestones."}>
                <Button variant={"outline"} onClick={reload}>
                  Try Again
                </Button>
              </Empty>
            </TableMessage>
          )}
          {data?.milestones.length === 0 && (
            <TableMessage columns={columns}>
              <Empty
                description={
                  canPlan
                    ? "Split the work into steps the buyer can follow."
                    : "Milestones are added before an order is confirmed."
                }
                title={"No Milestones"}
              >
                {canPlan && (
                  <Button onClick={() => handleOpen()}>
                    <PlusIcon />
                    Add Milestone
                  </Button>
                )}
              </Empty>
            </TableMessage>
          )}
          {data?.milestones.map((milestone) => (
            <TableRow key={milestone.id}>
              <TableCell className={"max-w-prose whitespace-normal"}>
                <p className={"font-medium"}>{milestone.name}</p>
                {milestone.content && (
                  <p className={"mt-0.5 wrap-anywhere whitespace-pre-line text-muted-foreground"}>
                    {milestone.content}
                  </p>
                )}
              </TableCell>
              <TableCell data-label={"Status"}>
                {canPlan ? (
                  <StatusBadge kind={"milestone"} status={milestone.status} />
                ) : (
                  <Select value={milestone.status} onValueChange={(status) => handleStatus(milestone, status)}>
                    <SelectTrigger aria-label={`Status of ${milestone.name}`} className={"w-40"} size={"sm"}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {milestoneStatus
                        .filter((status) => status.value !== "draft" || milestone.status === "draft")
                        .map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              </TableCell>
              <TableCell data-label={"Due"}>{milestone.dueAt ? formatDate(milestone.dueAt) : "No date"}</TableCell>
              <TableCell className={"tabular-nums"} data-label={"Invoices"}>
                {data.invoices.filter((invoice) => invoice.milestoneId === milestone.id).length}
              </TableCell>
              {canPlan && (
                <TableCell>
                  <div className={"flex gap-2 max-md:mt-2 md:justify-end"}>
                    <Button
                      aria-label={`Edit ${milestone.name}`}
                      size={"sm"}
                      variant={"outline"}
                      onClick={() => handleOpen(milestone)}
                    >
                      <PencilIcon />
                      Edit
                    </Button>
                    <Button
                      aria-label={`Delete ${milestone.name}`}
                      size={"sm"}
                      variant={"ghost"}
                      onClick={() => handleDelete(milestone)}
                    >
                      <TrashIcon />
                      Delete
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <MilestoneDialog
        milestone={selected}
        open={open}
        orderId={order.id}
        onOpenChange={setOpen}
        onSave={(milestone) =>
          setMilestones((milestones) =>
            milestones.some((item) => item.id === milestone.id)
              ? milestones.map((item) => (item.id === milestone.id ? milestone : item))
              : [...milestones, milestone],
          )
        }
      />
    </>
  );
}
