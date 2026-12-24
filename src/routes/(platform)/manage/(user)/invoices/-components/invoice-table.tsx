import PathLink from "#/components/path-link";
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
import type { OrderInvoice } from "#/lib/client/orders";
import { formatAmount, formatDate, getOrderTitle } from "#/lib/utils";

/** Invoices a buyer received. Set `showOrder` where they come from more than one order. */
export default function InvoiceTable({
  emptyDescription,
  emptyTitle,
  request,
  showOrder,
}: {
  emptyDescription?: string;
  emptyTitle: string;
  request: { data?: OrderInvoice[]; failed: boolean; loading: boolean; reload: () => void };
  showOrder?: boolean;
}) {
  const columns = showOrder ? 6 : 5;

  return (
    <Table className={"border-b"} stacked>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          {showOrder && <TableHead>Order</TableHead>}
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
          <TableHead className={"text-right"}>Amount</TableHead>
          <TableHead>
            <span className={"sr-only"}>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {request.loading && <TableSkeleton columns={columns} />}
        {request.failed && (
          <TableMessage columns={columns}>
            <Empty title={"We couldn't load the invoices."}>
              <Button variant={"outline"} onClick={request.reload}>
                Try Again
              </Button>
            </Empty>
          </TableMessage>
        )}
        {request.data?.length === 0 && (
          <TableMessage columns={columns}>
            <Empty description={emptyDescription} title={emptyTitle} />
          </TableMessage>
        )}
        {request.data?.map((invoice) => {
          const url = `/manage/invoices/${invoice.id}`;
          const seller = invoice.order?.service?.organization?.name;
          return (
            <TableRow key={invoice.id}>
              <TableCell>
                <PathLink className={"font-medium hover:underline"} href={url}>
                  {invoice.reference}
                </PathLink>
                {invoice.description && (
                  <p className={"max-w-80 text-muted-foreground md:truncate"}>{invoice.description}</p>
                )}
              </TableCell>
              {showOrder && (
                <TableCell data-label={"Order"}>
                  <div className={"min-w-0"}>
                    <p>{invoice.order ? getOrderTitle(invoice.order) : "Not available"}</p>
                    {seller && <p className={"text-muted-foreground"}>{seller}</p>}
                  </div>
                </TableCell>
              )}
              <TableCell data-label={"Status"}>
                <StatusBadge kind={"invoice"} status={invoice.status} />
              </TableCell>
              <TableCell className={"md:text-muted-foreground"} data-label={"Created"}>
                {formatDate(invoice.createdAt)}
              </TableCell>
              <TableCell className={"font-medium tabular-nums md:text-right"} data-label={"Amount"}>
                {formatAmount(invoice.amount, invoice.currency)}
              </TableCell>
              <TableCell>
                <div className={"flex max-md:mt-2 md:justify-end"}>
                  <Button asChild size={"sm"} variant={invoice.status === "open" ? "default" : "outline"}>
                    <PathLink href={url}>
                      {invoice.status === "open"
                        ? "Pay Invoice"
                        : invoice.status === "paid" || invoice.status === "refunded"
                          ? "View Receipt"
                          : "View Invoice"}
                      <span className={"sr-only"}> {invoice.reference}</span>
                    </PathLink>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
