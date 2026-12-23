import { BanknoteIcon, ScrollTextIcon } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { Button } from "#/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#/components/ui/card";
import { cn } from "#/lib/utils";

export default function Messaging() {
  const target = useRef(null);
  const { scrollYProgress } = useScroll({ target });

  const opacity = useTransform(scrollYProgress, [0, 0.1, 0.9, 1], ["0%", "100%", "100%", "0%"]);

  return (
    <motion.section ref={target} className={"h-[500%]"} style={{ opacity }}>
      <div className={cn("sticky top-1/2 -translate-y-1/2", "flex justify-center")}>
        <Card className={"mx-4 w-100 max-w-full"}>
          <CardHeader>
            <CardTitle>Virage POC</CardTitle>
            <CardDescription>Online</CardDescription>
          </CardHeader>
          <CardContent className={"flex-1"}>
            <div className={"flex flex-col gap-2"}>
              <div className={"w-max max-w-[80%] rounded-lg bg-muted p-3"}>Shall we agree on this price?</div>
              <div className={"w-max max-w-[80%] self-end rounded-lg bg-primary p-3 text-primary-foreground"}>
                Yes, please!
              </div>
              <div className={"w-max max-w-[80%] rounded-lg bg-muted p-3"}>
                <div className={"mb-3 text-2xl font-semibold tabular-nums"}>S$1,000</div>
                <div className={"flex gap-2"}>
                  <Button variant={"default"} size={"sm"} disabled title={"Static payment preview"}>
                    <BanknoteIcon />
                    <span>Pay</span>
                  </Button>
                  <Button variant={"outline"} size={"sm"} disabled title={"Static invoice preview"}>
                    <ScrollTextIcon />
                    <span>View Invoice</span>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.section>
  );
}
