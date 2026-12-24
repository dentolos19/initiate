import Loading from "#/components/loading";
import Empty from "#/components/ui/empty";
import { RichViewer } from "#/components/ui/rich-viewer";
import useBackend from "#/hooks/use-backend";
import { useRequest } from "#/hooks/use-request";
import { formatDate } from "#/lib/utils";

export default function DocumentationTab() {
  const backend = useBackend();
  const { data: docs, failed } = useRequest(backend.resources.getDocumentation);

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
