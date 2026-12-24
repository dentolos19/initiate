import { createFileRoute, Link } from "@tanstack/react-router";
import { type FormEvent, useCallback, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import { Button } from "#/components/ui/button";
import { Detail, Details } from "#/components/ui/details";
import Empty from "#/components/ui/empty";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { PageDescription, PageHeader, PageHeading, PageShell, PageTitle } from "#/components/ui/page";
import StatusBadge from "#/components/ui/status-badge";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { formatCard, formatExpiry, isValidCard, isValidExpiry } from "#/lib/card";
import { pageHead } from "#/lib/seo";
import { formatAmount, formatDate, getOrderTitle } from "#/lib/utils";

export const Route = createFileRoute("/(platform)/manage/(user)/invoices/$id/")({
  component: Page,
  head: () => pageHead("Invoice"),
});

const outcomes: Record<string, { amount: string; text: string; title: string }> = {
  draft: {
    amount: "Amount",
    text: "The seller hasn't finalized this invoice, so you can't pay it yet.",
    title: "Draft",
  },
  open: { amount: "Amount Due", text: "", title: "Pay Invoice" },
  paid: { amount: "Amount Paid", text: "Your payment went through. Keep this page as your receipt.", title: "Paid" },
  refunded: { amount: "Amount Refunded", text: "The seller returned the full amount.", title: "Refunded" },
  void: { amount: "Amount", text: "The seller voided this invoice, so there is nothing to pay.", title: "Void" },
};

type Problem = { field?: "card" | "cardholder" | "cvc" | "expiry"; message: string };

function Page() {
  const backend = useBackend();
  const { id } = Route.useParams();
  const [processing, setProcessing] = useState(false);
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cvc, setCvc] = useState("");
  const [expiry, setExpiry] = useState("");
  const [problem, setProblem] = useState<Problem>();

  const load = useCallback(() => backend.payments.getInvoice(id), [backend.payments, id]);
  const { data: invoice, loading, setData } = useRequest(load);

  const findProblem = (): Problem | undefined => {
    if (!isValidCard(cardNumber)) return { field: "card", message: "Enter a valid card number." };
    if (!isValidExpiry(expiry)) return { field: "expiry", message: "Enter an expiration date that hasn't passed." };
    if (!/^\d{3,4}$/.test(cvc)) return { field: "cvc", message: "Enter the 3 or 4 digit security code." };
    if (cardholder.trim().length < 2) return { field: "cardholder", message: "Enter the name on the card." };
  };

  const handlePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!invoice) return;
    const found = findProblem();
    setProblem(found);
    if (found) {
      if (found.field) document.getElementById(found.field)?.focus();
      return;
    }

    setProcessing(true);
    try {
      const outcome = cardNumber.replace(/\D/g, "").endsWith("0002") ? "declined" : "approved";
      const result = await backend.payments.payInvoice(invoice.id, outcome);
      setData((current) => ({ ...current, ...result.invoice, order: current.order }));
      if (result.outcome === "declined") setProblem({ message: result.message });
      else toast.success("Invoice paid.");
    } catch (error) {
      console.error("Failed to pay the invoice.", error);
      toast.error(error instanceof Error ? error.message : "We couldn't process the payment.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <Loading />;

  if (!invoice) {
    return (
      <Empty
        description={"It may belong to another account, or the link may be wrong."}
        page
        title={"Invoice not found"}
      >
        <Button asChild>
          <Link to="/manage/invoices">All Invoices</Link>
        </Button>
      </Empty>
    );
  }

  const amount = formatAmount(invoice.amount, invoice.currency);
  const outcome = outcomes[invoice.status] ?? { amount: "Amount", text: "", title: "Invoice" };
  const seller = invoice.order?.organization ?? invoice.order?.service?.organization;
  const getInvalid = (field: Problem["field"]) =>
    problem?.field === field ? ({ "aria-describedby": "payment-problem", "aria-invalid": true } as const) : {};

  return (
    <PageShell>
      <PageHeader>
        <PageHeading>
          <div className={"flex flex-wrap items-center gap-x-3 gap-y-1"}>
            <PageTitle>Invoice {invoice.reference}</PageTitle>
            <StatusBadge kind={"invoice"} status={invoice.status} />
          </div>
          <PageDescription>{getOrderTitle(invoice.order ?? {})}</PageDescription>
        </PageHeading>
        <div className={"sm:text-right"}>
          <p className={"text-sm text-muted-foreground"}>{outcome.amount}</p>
          <p className={"text-2xl font-semibold tracking-tight tabular-nums"}>{amount}</p>
        </div>
      </PageHeader>

      <div className={"grid border-b lg:grid-cols-2 lg:divide-x"}>
        <section className={"min-w-0 px-4 py-6 sm:px-6"}>
          <h2 className={"mb-3 font-semibold"}>Details</h2>
          <Details>
            {seller && (
              <Detail label={"Seller"}>
                <Link className={"hover:underline"} to="/organizations/$id" params={{ id: seller.id }}>
                  {seller.name}
                </Link>
              </Detail>
            )}
            <Detail label={"Order"}>
              <Link className={"hover:underline"} to="/manage/orders/$id" params={{ id: invoice.orderId }}>
                {invoice.order ? getOrderTitle(invoice.order) : "View Order"}
              </Link>
            </Detail>
            {invoice.description && <Detail label={"Description"}>{invoice.description}</Detail>}
            <Detail label={"Created"}>{formatDate(invoice.createdAt)}</Detail>
            {invoice.dueAt && <Detail label={"Due"}>{formatDate(invoice.dueAt)}</Detail>}
            {invoice.paidAt && <Detail label={"Paid"}>{formatDate(invoice.paidAt)}</Detail>}
          </Details>
        </section>

        <section className={"min-w-0 px-4 py-6 max-lg:border-t sm:px-6"}>
          <h2 className={"font-semibold"}>{outcome.title}</h2>
          {invoice.status !== "open" && <p className={"mt-1 text-sm text-muted-foreground"}>{outcome.text}</p>}
          {invoice.status === "open" && (
            <>
              <p className={"mt-1 text-sm leading-6 text-pretty text-muted-foreground"}>
                Payments are simulated, so use a test card such as 4242 4242 4242 4242. A number that ends in 0002 is
                declined. What you type stays on this page.
              </p>
              <form className={"mt-5 grid max-w-md grid-cols-2 gap-4"} noValidate onSubmit={handlePayment}>
                <div className={"col-span-2 grid gap-2"}>
                  <Label htmlFor={"card"}>Card Number</Label>
                  <Input
                    {...getInvalid("card")}
                    autoComplete={"off"}
                    disabled={processing}
                    id={"card"}
                    inputMode={"numeric"}
                    placeholder={"4242 4242 4242 4242"}
                    value={cardNumber}
                    onChange={(event) => setCardNumber(formatCard(event.target.value))}
                  />
                </div>
                <div className={"grid gap-2"}>
                  <Label htmlFor={"expiry"}>Expiration Date</Label>
                  <Input
                    {...getInvalid("expiry")}
                    autoComplete={"off"}
                    disabled={processing}
                    id={"expiry"}
                    inputMode={"numeric"}
                    placeholder={"MM / YY"}
                    value={expiry}
                    onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                  />
                </div>
                <div className={"grid gap-2"}>
                  <Label htmlFor={"cvc"}>Security Code</Label>
                  <Input
                    {...getInvalid("cvc")}
                    autoComplete={"off"}
                    disabled={processing}
                    id={"cvc"}
                    inputMode={"numeric"}
                    placeholder={"123"}
                    value={cvc}
                    onChange={(event) => setCvc(event.target.value.replace(/\D/g, "").slice(0, 4))}
                  />
                </div>
                <div className={"col-span-2 grid gap-2"}>
                  <Label htmlFor={"cardholder"}>Name on Card</Label>
                  <Input
                    {...getInvalid("cardholder")}
                    autoComplete={"off"}
                    disabled={processing}
                    id={"cardholder"}
                    value={cardholder}
                    onChange={(event) => setCardholder(event.target.value)}
                  />
                </div>
                {problem && (
                  <Alert className={"col-span-2"} variant={"destructive"}>
                    {!problem.field && <AlertTitle>Payment Declined</AlertTitle>}
                    <AlertDescription id={"payment-problem"}>{problem.message}</AlertDescription>
                  </Alert>
                )}
                <Button className={"col-span-2"} disabled={processing} size={"lg"} type={"submit"}>
                  {processing ? "Paying…" : `Pay ${amount}`}
                </Button>
              </form>
            </>
          )}
          {invoice.status !== "open" && (
            <div className={"mt-4 flex flex-wrap gap-2"}>
              <Button asChild variant={invoice.status === "paid" ? "default" : "outline"}>
                <Link to="/manage/orders/$id" params={{ id: invoice.orderId }}>
                  View Order
                </Link>
              </Button>
              <Button asChild variant={invoice.status === "paid" ? "outline" : "ghost"}>
                <Link to="/manage/invoices">All Invoices</Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
