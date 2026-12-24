import { ExternalLinkIcon, SparklesIcon } from "lucide-react";
import { useState } from "react";
import Markdown from "react-markdown";

import { useSession } from "#/components/providers/session";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import useBackend from "#/hooks/use-backend";
import type { ResourceGrant } from "#/lib/client/schema";
import { formatDate, formatFunding, toWebUrl } from "#/lib/utils";

const day = 24 * 60 * 60 * 1000;

export default function GrantCard({ grant }: { grant: ResourceGrant }) {
  const backend = useBackend();
  const { organization } = useSession();

  const [analysis, setAnalysis] = useState<{ score: number; text: string }>();
  const [failed, setFailed] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [open, setOpen] = useState<boolean>(false);

  const applyUrl = toWebUrl(grant.applyUrl) ?? toWebUrl(grant.websiteUrl);
  const websiteUrl = toWebUrl(grant.websiteUrl);
  const daysLeft = grant.deadlineAt ? Math.ceil((new Date(grant.deadlineAt).getTime() - Date.now()) / day) : undefined;
  const closed = !!grant.deadlineAt && new Date(grant.deadlineAt).getTime() < Date.now();

  async function handleAskAi() {
    setOpen(true);
    setFailed(false);
    setLoading(true);
    try {
      const { result, similarityScore } = await backend.ai.getGrantSuitability(grant);
      setAnalysis({ score: similarityScore || 0, text: result });
    } catch (error) {
      console.error("Error getting AI result:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  const deadline = grant.deadlineAt ? (
    <span className={"flex flex-wrap items-center gap-2"}>
      {formatDate(grant.deadlineAt)}
      {closed ? (
        <Badge variant={"secondary"}>Closed</Badge>
      ) : (
        daysLeft !== undefined &&
        daysLeft <= 30 && (
          <Badge variant={"outline"}>
            <span className={"size-1.5 rounded-full bg-warning"} aria-hidden={"true"} />
            {daysLeft <= 1 ? "Closes soon" : `${daysLeft} days left`}
          </Badge>
        )
      )}
    </span>
  ) : (
    "Not stated"
  );

  return (
    <li className={"grid gap-x-8 gap-y-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_16rem_auto] lg:items-center"}>
      <div className={"min-w-0"}>
        <h2 className={"text-lg leading-snug font-semibold tracking-tight"}>{grant.name}</h2>
        <p className={"mt-0.5 text-sm text-muted-foreground"}>
          {[grant.provider, grant.location].filter(Boolean).join(", ")}
        </p>
        {grant.description && <p className={"mt-2 line-clamp-2 max-w-prose text-sm"}>{grant.description}</p>}
      </div>

      <dl className={"flex gap-x-8 gap-y-2 text-sm max-sm:flex-col lg:flex-col"}>
        <div>
          <dt className={"text-muted-foreground"}>Funding</dt>
          <dd className={"font-medium"}>{formatFunding(grant.grant)}</dd>
        </div>
        <div>
          <dt className={"text-muted-foreground"}>Deadline</dt>
          <dd className={"font-medium"}>{deadline}</dd>
        </div>
      </dl>

      <div className={"flex flex-wrap gap-2 lg:justify-end"}>
        {organization && !closed && (
          <Button variant={"ghost"} disabled={loading} onClick={handleAskAi}>
            <SparklesIcon />
            Check My Fit
          </Button>
        )}
        <Button variant={"outline"} onClick={() => setOpen(true)} aria-label={`View details of ${grant.name}`}>
          View Details
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={"sm:max-w-2xl"}>
          <DialogHeader>
            <DialogTitle className={"pr-6 text-xl"}>{grant.name}</DialogTitle>
            <DialogDescription>{[grant.provider, grant.location].filter(Boolean).join(", ")}</DialogDescription>
          </DialogHeader>

          <dl className={"grid gap-4 border-y py-4 text-sm sm:grid-cols-2"}>
            <div>
              <dt className={"text-muted-foreground"}>Funding</dt>
              <dd className={"mt-0.5 font-semibold"}>{formatFunding(grant.grant)}</dd>
            </div>
            <div>
              <dt className={"text-muted-foreground"}>Deadline</dt>
              <dd className={"mt-0.5 font-semibold"}>{deadline}</dd>
            </div>
          </dl>

          <div className={"space-y-5 text-sm leading-relaxed"}>
            {(loading || failed || analysis) && (
              <section className={"rounded-lg border bg-muted p-4"} aria-live={"polite"}>
                <h3 className={"flex items-center justify-between gap-2 font-semibold"}>
                  AI Fit Check
                  {!loading && !failed && !!analysis?.score && (
                    <Badge variant={"outline"}>{analysis.score}% match</Badge>
                  )}
                </h3>
                {loading ? (
                  <p className={"mt-1 text-muted-foreground"}>Comparing this grant with your organization…</p>
                ) : failed ? (
                  <p className={"mt-1 text-muted-foreground"}>The check did not work. Wait a moment, then try again.</p>
                ) : (
                  <div className={"prose prose-sm mt-2 max-w-none dark:prose-invert"}>
                    <Markdown>{analysis?.text}</Markdown>
                  </div>
                )}
              </section>
            )}

            {grant.description && <p>{grant.description}</p>}

            <section>
              <h3 className={"font-semibold"}>Who Can Apply</h3>
              {grant.criteria.length > 0 ? (
                <ul className={"mt-2 list-disc space-y-1 pl-5"}>
                  {grant.criteria.map((criterion, index) => (
                    <li key={index}>{criterion}</li>
                  ))}
                </ul>
              ) : (
                <p className={"mt-1 text-muted-foreground"}>Not stated. Ask the provider.</p>
              )}
            </section>

            <section>
              <h3 className={"font-semibold"}>How to Apply</h3>
              {grant.process.length > 0 ? (
                <ol className={"mt-2 list-decimal space-y-1 pl-5"}>
                  {grant.process.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p className={"mt-1 text-muted-foreground"}>Not stated. Ask the provider.</p>
              )}
            </section>

            {(websiteUrl || grant.providerEmail || grant.providerPhone) && (
              <section>
                <h3 className={"font-semibold"}>Contact</h3>
                <div
                  className={
                    "mt-1 flex flex-wrap gap-x-5 [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center [&>a]:text-primary [&>a]:hover:underline"
                  }
                >
                  {websiteUrl && (
                    <a href={websiteUrl} target={"_blank"} rel={"noopener noreferrer"}>
                      Website
                    </a>
                  )}
                  {grant.providerEmail && <a href={`mailto:${grant.providerEmail}`}>{grant.providerEmail}</a>}
                  {grant.providerPhone && <a href={`tel:${grant.providerPhone}`}>{grant.providerPhone}</a>}
                </div>
              </section>
            )}
          </div>

          <DialogFooter>
            {organization && !closed && (
              <Button variant={"outline"} disabled={loading} onClick={handleAskAi}>
                <SparklesIcon />
                {analysis || failed ? "Check Again" : "Check My Fit"}
              </Button>
            )}
            {applyUrl && (
              <Button asChild>
                <a href={applyUrl} target={"_blank"} rel={"noopener noreferrer"}>
                  {closed ? "Visit Website" : "Apply on Their Website"}
                  <ExternalLinkIcon />
                </a>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}
