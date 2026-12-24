import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";

import { Button } from "#/components/ui/button";
import { PageShell } from "#/components/ui/page";
import { publicHead } from "#/lib/seo";

const team = [
  {
    name: "Keshuram Ramani",
    imageUrl: "/assets/people/keshu.jpg",
    profileUrl: "https://linkedin.com/in/keshuramramani",
  },
  {
    name: "Iqbal Amran",
    imageUrl: "/assets/people/iqbal.jpg",
    profileUrl: "https://linkedin.com/in/iqbal-amran-b0842131b",
  },
  {
    name: "Dennise Catolos",
    imageUrl: "/assets/people/dennise.jpg",
    profileUrl: "https://dennise.me/go/linkedin",
  },
  {
    name: "Zuhair Hussain",
    imageUrl: "/assets/people/zuhair.jpg",
    profileUrl: "https://linkedin.com/in/mohammed-zuhair-hussain-689606350",
  },
  {
    name: "Aryan Desai",
    imageUrl: "/assets/people/aryan.jpg",
    profileUrl: "https://linkedin.com/in/aryan-d-781b08317",
  },
  {
    name: "Ivan Dochev",
    imageUrl: "/assets/people/ivan.jpg",
    profileUrl: "https://linkedin.com/in/ivan-dochev-961957319",
  },
];

const sides = [
  {
    title: "For Businesses",
    points: [
      "Search services by what you need, not by product name.",
      "Compare up to five services side by side.",
      "Post a problem and receive proposals from providers.",
      "Message a provider, place an order, and follow its milestones.",
    ],
  },
  {
    title: "For Solution Providers",
    points: [
      "List services with plans and prices.",
      "Answer open problems with a proposal.",
      "Manage orders, invoices, and team members in one place.",
      "See how your services perform.",
    ],
  },
];

export const Route = createFileRoute("/(platform)/about/")({
  component: Page,
  head: () =>
    publicHead(
      "/about",
      "About",
      "Why Initiate exists, and how businesses and service providers use it to get work done.",
    ),
});

function Page() {
  return (
    <PageShell>
      <section className={"border-b px-4 py-12 sm:px-6 sm:py-20"}>
        <h1 className={"max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl"}>
          A shorter path from a business problem to a working solution.
        </h1>
        <p className={"mt-5 max-w-2xl leading-7 text-pretty text-muted-foreground sm:text-lg sm:leading-8"}>
          Initiate is a marketplace where small and medium-sized businesses find, compare, and buy AI and digital
          services from the companies that build them.
        </p>
        <div className={"mt-7 flex flex-wrap gap-2"}>
          <Button asChild>
            <Link to="/market">Browse Services</Link>
          </Button>
          <Button asChild variant={"outline"}>
            <Link to="/community/problems">See Open Problems</Link>
          </Button>
        </div>
      </section>

      <section aria-label={"What You Can Do"} className={"grid gap-px border-b bg-border md:grid-cols-2"}>
        {sides.map((side) => (
          <div key={side.title} className={"bg-background px-4 py-8 sm:px-6 sm:py-10"}>
            <h2 className={"text-lg font-semibold tracking-tight sm:text-xl"}>{side.title}</h2>
            <ul className={"mt-4 divide-y"}>
              {side.points.map((point) => (
                <li key={point} className={"py-3 text-sm leading-6 text-pretty first:pt-0 last:pb-0"}>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className={"border-b px-4 py-8 sm:px-6 sm:py-10"}>
        <h2 className={"text-lg font-semibold tracking-tight sm:text-xl"}>Where AI Helps</h2>
        <p className={"mt-3 max-w-2xl text-sm leading-6 text-pretty text-muted-foreground"}>
          AI helps you search, understand, and compare services. Choosing a provider, agreeing on terms, and approving
          payments stay with you.
        </p>
      </section>

      <section className={"px-4 py-8 sm:px-6 sm:py-10"}>
        <h2 className={"text-lg font-semibold tracking-tight sm:text-xl"}>The Team</h2>
        <ul className={"mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6"}>
          {team.map((member) => (
            <li key={member.name} className={"min-w-0"}>
              <a
                className={
                  "group block rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                }
                href={member.profileUrl}
              >
                <img
                  alt={""}
                  className={"aspect-square w-full rounded-lg bg-muted object-cover"}
                  height={320}
                  loading={"lazy"}
                  src={member.imageUrl}
                  width={320}
                />
                <span className={"mt-3 flex items-start justify-between gap-2 text-sm font-medium"}>
                  <span className={"group-hover:underline"}>{member.name}</span>
                  <ArrowUpRightIcon aria-hidden={"true"} className={"mt-0.5 size-4 shrink-0 text-muted-foreground"} />
                </span>
                <span className={"sr-only"}>on LinkedIn</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
