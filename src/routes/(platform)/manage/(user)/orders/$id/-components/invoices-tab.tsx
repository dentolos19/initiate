import { useCallback } from "react";

import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import InvoiceTable from "#/routes/(platform)/manage/(user)/invoices/-components/invoice-table";

export default function InvoicesTab({ orderId }: { orderId: string }) {
  const backend = useBackend();
  const load = useCallback(() => backend.orders.getOrderInvoices(orderId), [backend.orders, orderId]);
  const invoices = useRequest(load);

  return (
    <InvoiceTable
      emptyDescription={"The seller creates invoices for this order. You pay them here."}
      emptyTitle={"No Invoices Yet"}
      request={invoices}
    />
  );
}
