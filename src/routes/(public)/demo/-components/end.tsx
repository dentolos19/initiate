import { Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";

export default function End() {
  const target = useRef(null);

  const { scrollYProgress } = useScroll({ target, offset: ["start end", "end end"] });

  const opacity = useTransform(scrollYProgress, [0, 0.6], ["0%", "100%"]);

  return (
    <motion.section ref={target} className={"h-[100%]"} style={{ opacity }}>
      <div className={cn("sticky top-1/2 -translate-y-1/2", "flex justify-center")}>
        <div className={"max-w-2xl px-4 text-center"}>
          <h2 className={"mb-2 text-3xl font-semibold tracking-tight sm:text-4xl"}>Start with the problem you have</h2>
          <p className={"text-muted-foreground"}>Search the market, or post the problem and let providers answer.</p>
          <div className={"mt-4 flex justify-center gap-2"}>
            <Button variant={"default"} asChild>
              <Link to="/auth/new">Create an Account</Link>
            </Button>
            <Button variant={"outline"} asChild>
              <Link to="/market">Browse Services</Link>
            </Button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
