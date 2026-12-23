import { MessageCircleIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { RichViewer } from "#/components/ui/custom/rich";
import useBackend from "#/lib/backend/client";
import { Order } from "#/lib/backend/connectors/orders";
import { useRouter } from "#/lib/navigation";
import { useSession } from "#/lib/providers/session";
import { formatDateTime } from "#/lib/utils";

export default function OverviewTab(props: { order: Order; onOrderUpdate?: () => void }) {
  const backend = useBackend();
  const session = useSession();
  const router = useRouter();

  async function handleContact() {
    if (!session.user) return;

    await backend.messages
      .createRoom(props.order.userId!, props.order.service!.organizationId!)
      .then((room) => {
        router.push(`/messages/${room.id}?context=organization&act=organization`);
      })
      .catch((error) => {
        console.error(error);
        toast.error(error.message);
      });
  }

  return (
    <div className={"space-y-4 p-4"}>
      <div className={"flex gap-4 max-lg:flex-col"}>
        <Card className={"min-w-0 flex-1"}>
          <CardHeader>
            <CardTitle>Order Information</CardTitle>
          </CardHeader>
          <CardContent className={"space-y-2"}>
            <div className={"flex items-center justify-between gap-4"}>
              <span className={"shrink-0 text-muted-foreground"}>Order ID</span>
              <span className={"min-w-0 text-right font-medium break-words"}>{props.order.id}</span>
            </div>
            <div className={"flex items-center justify-between gap-4"}>
              <span className={"shrink-0 text-muted-foreground"}>Service Name</span>
              <span className={"min-w-0 text-right font-medium break-words"}>{props.order.service?.name}</span>
            </div>
            {props.order.plan && (
              <div className={"flex items-center justify-between gap-4"}>
                <span className={"shrink-0 text-muted-foreground"}>Plan Name</span>
                <span className={"min-w-0 text-right font-medium break-words"}>{props.order.plan?.name}</span>
              </div>
            )}
            <div className={"flex items-center justify-between gap-4"}>
              <span className={"shrink-0 text-muted-foreground"}>Duration</span>
              <span className={"min-w-0 text-right font-medium break-words"}>Immediate</span>
            </div>
            <div className={"flex items-center justify-between gap-4"}>
              <span className={"shrink-0 text-muted-foreground"}>Ordered On</span>
              <span className={"min-w-0 text-right font-medium break-words"}>
                {formatDateTime(props.order.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className={"lg:min-w-80"}>
          <CardHeader>
            <CardTitle>Buyer Information</CardTitle>
          </CardHeader>
          <CardContent className={"flex-1 space-y-2"}>
            <div className={"flex items-center justify-between gap-4"}>
              <span className={"shrink-0 text-muted-foreground"}>Name</span>
              <span className={"min-w-0 text-right font-medium break-words"}>
                {props.order.user?.firstName} {props.order.user?.lastName}
              </span>
            </div>
          </CardContent>
          <CardFooter>
            <Button className={"w-full"} variant={"outline"} onClick={handleContact}>
              <MessageCircleIcon />
              <span>Contact Buyer</span>
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle>Order Description</CardTitle>
        </CardHeader>
        <CardContent>
          <RichViewer content={props.order.description || "No description available."} />
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Custom Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <RichViewer content={props.order.instructions || "No custom instructions."} />
        </CardContent>
      </Card>
    </div>
  );
}
