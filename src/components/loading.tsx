import LoadingSpinner from "#/components/loading-spinner";

export default function Loading() {
  return (
    <div className={"grid size-full place-content-center py-20"} role={"status"} aria-label={"Loading"}>
      <LoadingSpinner size={"lg"} />
    </div>
  );
}
