import { PencilIcon, PlusIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import { Skeleton } from "#/components/ui/skeleton";
import useBackend from "#/lib/backend/client";
import { Service, ServicePlan } from "#/lib/backend/schema";
import { useRequest } from "#/lib/hooks/use-request";
import { formatPrice } from "#/lib/utils";
import PlanDialog from "#/routes/_platform/manage/organization/services/$id/-components/plan-dialog";

export default function PlansTab({ data }: { data: Service }) {
  const backend = useBackend();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ServicePlan>();

  const load = useCallback(() => backend.service.getServicePlans(data.id), [backend.service, data.id]);
  const plans = useRequest(load);

  const handleOpen = (plan?: ServicePlan) => {
    setSelected(plan);
    setOpen(true);
  };

  return (
    <>
      {plans.loading && (
        <div className={"flex flex-col gap-4 border-b px-4 py-6 sm:px-6"} aria-hidden={"true"}>
          <Skeleton className={"h-5 w-48"} />
          <Skeleton className={"h-5 w-64"} />
        </div>
      )}
      {plans.failed && (
        <Empty className={"border-b"} title={"We couldn't load the plans."}>
          <Button type={"button"} variant={"outline"} onClick={plans.reload}>
            Try Again
          </Button>
        </Empty>
      )}
      {plans.data?.length === 0 && (
        <Empty
          className={"border-b"}
          description={"People choose a plan when they order. Without one, they can only message you."}
          title={"No Plans Yet"}
        >
          <Button type={"button"} onClick={() => handleOpen()}>
            <PlusIcon />
            New Plan
          </Button>
        </Empty>
      )}
      {!!plans.data?.length && (
        <>
          <ul className={"divide-y border-b"}>
            {plans.data.map((plan) => (
              <li key={plan.id} className={"flex items-start gap-4 px-4 py-4 sm:px-6"}>
                <div className={"min-w-0 flex-1"}>
                  <div className={"flex flex-wrap items-center gap-2"}>
                    <h2 className={"font-medium wrap-anywhere"}>{plan.name}</h2>
                    {plan.default && <Badge variant={"secondary"}>Default</Badge>}
                  </div>
                  <p className={"mt-1 max-w-prose text-sm wrap-anywhere text-muted-foreground"}>
                    {plan.description || "No description."}
                  </p>
                </div>
                <div className={"flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4"}>
                  <p className={"font-medium tabular-nums"}>
                    {plan.priceData ? formatPrice(plan.priceData) : "Price not set"}
                  </p>
                  <Button
                    aria-label={`Edit ${plan.name}`}
                    size={"sm"}
                    type={"button"}
                    variant={"outline"}
                    onClick={() => handleOpen(plan)}
                  >
                    <PencilIcon />
                    Edit
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className={"border-b px-4 py-3 sm:px-6"}>
            <Button type={"button"} variant={"outline"} onClick={() => handleOpen()}>
              <PlusIcon />
              New Plan
            </Button>
          </div>
        </>
      )}
      <PlanDialog open={open} plan={selected} service={data} onOpenChange={setOpen} onSave={plans.reload} />
    </>
  );
}
