import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";

import PathLink from "#/components/path-link";
import { Button } from "#/components/ui/button";
import Empty from "#/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMessage,
  TableRow,
  TableSkeleton,
} from "#/components/ui/table";
import { formatDate } from "#/lib/utils";

type Item = { createdAt: string; id: string; name: string; note?: string };

export default function ResourceTable({
  items,
  noun,
  path,
  onDelete,
}: {
  items?: Item[];
  noun: "Document" | "Grant";
  path: string;
  onDelete: (item: Item) => void;
}) {
  const add = (
    <Button asChild size={"sm"} variant={"outline"}>
      <PathLink href={`${path}/new`}>
        <PlusIcon />
        Add {noun}
      </PathLink>
    </Button>
  );

  return (
    <>
      {!!items?.length && <div className={"border-b px-4 py-3 sm:px-6"}>{add}</div>}
      <Table className={"border-b"} stacked>
        <TableHeader>
          <TableRow>
            <TableHead>{noun}</TableHead>
            <TableHead>Added</TableHead>
            <TableHead>
              <span className={"sr-only"}>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!items && <TableSkeleton columns={3} />}
          {items?.length === 0 && (
            <TableMessage columns={3}>
              <Empty title={`No ${noun}s Yet`}>{add}</Empty>
            </TableMessage>
          )}
          {items?.map((item) => (
            <TableRow key={item.id}>
              <TableCell className={"whitespace-normal"}>
                <PathLink className={"font-medium hover:underline"} href={`${path}/${item.id}`}>
                  {item.name}
                </PathLink>
                {item.note && <p className={"text-muted-foreground"}>{item.note}</p>}
              </TableCell>
              <TableCell className={"md:text-muted-foreground"} data-label={"Added"}>
                {formatDate(item.createdAt)}
              </TableCell>
              <TableCell>
                <div className={"flex gap-2 max-md:mt-2 md:justify-end"}>
                  <Button asChild size={"sm"} variant={"outline"}>
                    <PathLink aria-label={`Edit ${item.name}`} href={`${path}/${item.id}`}>
                      <PencilIcon />
                      Edit
                    </PathLink>
                  </Button>
                  <Button
                    aria-label={`Delete ${item.name}`}
                    size={"sm"}
                    variant={"ghost"}
                    onClick={() => onDelete(item)}
                  >
                    <TrashIcon />
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
