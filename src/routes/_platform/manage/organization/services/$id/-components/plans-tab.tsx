import { PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Loading from "#/components/loading";
import { Badge } from "#/components/ui/badge";
import useBackend from "#/lib/backend/client";
import { Service, ServicePlan } from "#/lib/backend/schema";
import { formatPrice } from "#/lib/utils";
import PlanDialog from "#/routes/_platform/manage/organization/services/$id/-components/plan-dialog";

export default function PlansTab(props: { data: Service }) {
  const backend = useBackend();

  const [loading, setLoading] = useState<boolean>(true);
  const [plans, setPlans] = useState<ServicePlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ServicePlan>();
  const [open, setOpen] = useState<boolean>(false);

  function loadPlans() {
    setLoading(true);
    backend.service
      .getServicePlans(props.data.id)
      .then((plans) => {
        setPlans(plans);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(loadPlans, [backend.service, props.data.id]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className={"grid auto-rows-fr grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4"}>
      {/* Plans */}
      {plans.map((plan) => (
        <button
          key={plan.id}
          type="button"
          className={"flex cursor-pointer flex-col rounded-lg border bg-card p-4 text-left transition hover:bg-card/80"}
          onClick={() => {
            setSelectedPlan(plan);
            setOpen(true);
          }}
        >
          <div className={"mb-2 flex w-full justify-between gap-2"}>
            <div className={"flex items-center gap-2"}>
              <h3 className={"font-medium"}>{plan.name}</h3>
              {plan.default && <Badge variant={"default"}>Default</Badge>}
            </div>
            <p className={"flex flex-col items-end text-sm"}>
              {plan.priceData ? formatPrice(plan.priceData) : "Unknown"}
            </p>
          </div>

          {/* Description */}
          <div className={"text-sm text-muted-foreground"}>{plan.description ?? "No description available."}</div>
        </button>
      ))}

      {/* Action */}
      <button
        type="button"
        className={"cursor-pointer rounded-lg border bg-card transition hover:bg-card/80"}
        onClick={() => {
          setSelectedPlan(undefined);
          setOpen(true);
        }}
      >
        <div className={"my-20 flex flex-col items-center"}>
          <PlusIcon />
          <span>New Plan</span>
        </div>
      </button>

      {/* Dialogs */}
      <PlanDialog service={props.data} plan={selectedPlan} open={open} setOpen={setOpen} reloadCallback={loadPlans} />
    </div>
  );
}
