import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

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
import { Order, OrderInvoice } from "#/lib/backend/connectors/orders";
import { useRequest } from "#/lib/hooks/use-request";
import { usePrompt } from "#/lib/providers/prompt";
import { formatAmount } from "#/lib/utils";
import InvoiceDialog from "#/routes/_platform/manage/organization/orders/$id/-components/invoice-dialog";

type Action = "delete" | "finalize" | "refund" | "void";

const copy: Record<Action, { destructive?: string; done: string; message: string; title: string }> = {
  delete: {
    destructive: "Delete",
    done: "Invoice deleted.",
    message: "This cannot be undone.",
    title: "Delete Invoice?",
  },
  finalize: {
    done: "Invoice finalized.",
    message: "The buyer can then pay it, and you can no longer edit it.",
    title: "Finalize Invoice?",
  },
  refund: {
    destructive: "Refund",
    done: "Invoice refunded.",
    message: "The full amount goes back to the buyer. This cannot be undone.",
    title: "Refund Invoice?",
  },
  void: {
    destructive: "Void Invoice",
    done: "Invoice voided.",
    message: "The buyer can no longer pay it. This cannot be undone.",
    title: "Void Invoice?",
  },
};

export default function InvoicesTab({ order }: { order: Order }) {
  const backend = useBackend();
  const { confirm } = usePrompt();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<OrderInvoice>();

  const load = useCallback(async () => {
    const [invoices, milestones] = await Promise.all([
      backend.orders.getOrderInvoices(order.id),
      backend.orders.getOrderMilestones(order.id),
    ]);
    return { invoices, milestones };
  }, [backend.orders, order.id]);
  const { data, failed, loading, reload } = useRequest(load);

  const requests: Record<Action, (id: string) => Promise<unknown>> = {
    delete: backend.orders.deleteOrderInvoice,
    finalize: backend.orders.finalizeOrderInvoice,
    refund: backend.payments.refundInvoice,
    void: backend.orders.deleteOrderInvoice,
  };

  const handleOpen = (invoice?: OrderInvoice) => {
    setSelected(invoice);
    setOpen(true);
  };

  const handleAction = async (invoice: OrderInvoice, action: Action) => {
    const text = copy[action];
    if (!(await confirm(text.message, text.title, text.destructive))) return;
    try {
      await requests[action](invoice.id);
      toast.success(text.done);
    } catch (error) {
      console.error("Failed to change the invoice.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't change the invoice.");
    }
    reload();
  };

  return (
    <>
      {!!data?.invoices.length && (
        <div className={"border-b px-4 py-3 sm:px-6"}>
          <Button size={"sm"} variant={"outline"} onClick={() => handleOpen()}>
            <PlusIcon />
            New Invoice
          </Button>
        </div>
      )}
      <Table className={"border-b"} stacked>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Milestone</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className={"text-right"}>Amount</TableHead>
            <TableHead>
              <span className={"sr-only"}>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && <TableSkeleton columns={5} />}
          {failed && (
            <TableMessage columns={5}>
              <Empty title={"We couldn't load the invoices."}>
                <Button variant={"outline"} onClick={reload}>
                  Try Again
                </Button>
              </Empty>
            </TableMessage>
          )}
          {data?.invoices.length === 0 && (
            <TableMessage columns={5}>
              <Empty
                description={"Bill the buyer for this order, all at once or per milestone."}
                title={"No Invoices Yet"}
              >
                <Button onClick={() => handleOpen()}>
                  <PlusIcon />
                  New Invoice
                </Button>
              </Empty>
            </TableMessage>
          )}
          {data?.invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className={"max-w-prose whitespace-normal"}>
                <p className={"font-medium"}>{invoice.reference}</p>
                {invoice.description && (
                  <p className={"mt-0.5 wrap-anywhere text-muted-foreground"}>{invoice.description}</p>
                )}
              </TableCell>
              <TableCell data-label={"Milestone"}>
                {data.milestones.find((milestone) => milestone.id === invoice.milestoneId)?.name ?? "None"}
              </TableCell>
              <TableCell data-label={"Status"}>
                <StatusBadge kind={"invoice"} status={invoice.status} />
              </TableCell>
              <TableCell className={"font-medium tabular-nums md:text-right"} data-label={"Amount"}>
                {formatAmount(invoice.amount, invoice.currency)}
              </TableCell>
              <TableCell>
                <div className={"flex flex-wrap gap-2 max-md:mt-2 max-md:empty:hidden md:justify-end"}>
                  {invoice.status === "draft" && (
                    <>
                      <Button size={"sm"} onClick={() => handleAction(invoice, "finalize")}>
                        Finalize
                      </Button>
                      <Button size={"sm"} variant={"outline"} onClick={() => handleOpen(invoice)}>
                        <PencilIcon />
                        Edit
                      </Button>
                      <Button size={"sm"} variant={"ghost"} onClick={() => handleAction(invoice, "delete")}>
                        <TrashIcon />
                        Delete
                      </Button>
                    </>
                  )}
                  {invoice.status === "open" && (
                    <Button size={"sm"} variant={"outline"} onClick={() => handleAction(invoice, "void")}>
                      Void
                    </Button>
                  )}
                  {invoice.status === "paid" && (
                    <Button size={"sm"} variant={"outline"} onClick={() => handleAction(invoice, "refund")}>
                      Refund
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <InvoiceDialog
        invoice={selected}
        milestones={data?.milestones ?? []}
        open={open}
        orderId={order.id}
        onOpenChange={setOpen}
        onSave={reload}
      />
    </>
  );
}
