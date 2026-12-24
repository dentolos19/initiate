import { type FormEvent, useState } from "react";

import { Button } from "#/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";

export type DeleteTarget = { type: "documentation" | "grant"; item: { id: string; name: string } };

export default function DeleteDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: DeleteTarget;
  onCancel: () => void;
  onConfirm: (target: DeleteTarget, confirmation: string) => Promise<void>;
}) {
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const valid = confirmation === "delete";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    setDeleting(true);
    await onConfirm(target, confirmation);
    setDeleting(false);
  };

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogContent>
        <form className={"contents"} onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{target.type === "grant" ? "Delete Grant?" : "Delete Document?"}</DialogTitle>
            <DialogDescription>
              “{target.item.name}” leaves Resources for everyone. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className={"grid gap-2"}>
            <Label htmlFor={"confirmation"}>Type “delete” to confirm.</Label>
            <Input
              autoComplete={"off"}
              disabled={deleting}
              id={"confirmation"}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button disabled={deleting} type={"button"} variant={"outline"} onClick={onCancel}>
              Cancel
            </Button>
            <Button disabled={!valid || deleting} type={"submit"} variant={"destructive"}>
              Delete
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
