import { useCallback } from "react";

import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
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
import { useRequest } from "#/lib/hooks/use-request";
import { formatDate } from "#/lib/utils";

export default function MilestonesTab({ orderId }: { orderId: string }) {
  const backend = useBackend();
  const load = useCallback(() => backend.orders.getOrderMilestones(orderId), [backend.orders, orderId]);
  const milestones = useRequest(load);

  return (
    <Table className={"border-b"} stacked>
      <TableHeader>
        <TableRow>
          <TableHead>Milestone</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Due</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {milestones.loading && <TableSkeleton columns={3} />}
        {milestones.failed && (
          <TableMessage columns={3}>
            <Empty title={"We couldn't load the milestones."}>
              <Button variant={"outline"} onClick={milestones.reload}>
                Try Again
              </Button>
            </Empty>
          </TableMessage>
        )}
        {milestones.data?.length === 0 && (
          <TableMessage columns={3}>
            <Empty description={"The seller adds milestones to show progress."} title={"No Milestones Yet"} />
          </TableMessage>
        )}
        {milestones.data?.map((milestone) => (
          <TableRow key={milestone.id}>
            <TableCell className={"max-w-prose whitespace-normal"}>
              <p className={"font-medium"}>{milestone.name}</p>
              {milestone.content && (
                <p className={"mt-0.5 wrap-anywhere whitespace-pre-line text-muted-foreground"}>{milestone.content}</p>
              )}
            </TableCell>
            <TableCell data-label={"Status"}>
              <StatusBadge kind={"milestone"} status={milestone.status} />
            </TableCell>
            <TableCell data-label={"Due"}>{milestone.dueAt ? formatDate(milestone.dueAt) : "No date"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
