import { useEffect, useState } from "react";

import Loading from "#/components/loading";
import { RichViewer } from "#/components/ui/custom/rich";
import Empty from "#/components/ui/empty";
import useBackend from "#/lib/backend/client";
import { ResourceDocumentation } from "#/lib/backend/schema";
import { formatDate } from "#/lib/utils";

export default function DocumentationTab() {
  const backend = useBackend();
  const [docs, setDocs] = useState<ResourceDocumentation[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    backend.resources
      .getDocumentation()
      .then((docs) => {
        if (active) setDocs(docs);
      })
      .catch((error) => {
        console.error("Failed to fetch documentation:", error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [backend.resources]);

  if (failed) {
    return <Empty title={"Guides could not load"} description={"Check your connection, then refresh the page."} />;
  }
  if (!docs) return <Loading />;
  if (docs.length === 0) return <Empty title={"No guides yet"} />;

  return (
    <ul className={"divide-y"}>
      {docs.map((doc) => (
        <li key={doc.id} className={"px-4 py-6 sm:px-6"}>
          <article className={"max-w-prose"}>
            <h2 className={"text-lg font-semibold tracking-tight"}>{doc.name}</h2>
            <p className={"mt-0.5 text-sm text-muted-foreground"}>Added {formatDate(doc.createdAt)}</p>
            {doc.description && (
              <div className={"mt-3"}>
                <RichViewer content={doc.description} />
              </div>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}
