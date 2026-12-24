import { createContext, type ReactNode, useCallback, useContext, useState } from "react";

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

interface PromptContextValue {
  /** Asks before an action. Pass `destructive` for an action that deletes, cancels, or refunds something. */
  confirm: (message: string, title?: string, destructive?: string) => Promise<boolean>;
  prompt: (message: string) => Promise<string | null>;
}

type DialogState = { isOpen: boolean; title: string; message: string } & (
  | { type: "confirm"; destructive?: string; resolve: (value: boolean) => void }
  | { type: "prompt"; resolve: (value: string | null) => void }
);

const PromptContext = createContext<PromptContextValue | undefined>(undefined);

export function usePrompt() {
  const context = useContext(PromptContext);
  if (!context) {
    throw new Error("usePrompt must be used within a PromptProvider");
  }
  return context;
}

export function PromptProvider({ children }: { children: ReactNode }) {
  const [dialogState, setDialogState] = useState<DialogState>({
    isOpen: false,
    type: "confirm",
    title: "",
    message: "",
    resolve: () => {},
  });
  const [inputValue, setInputValue] = useState("");

  const confirm = useCallback((message: string, title = "Confirm", destructive?: string) => {
    return new Promise<boolean>((resolve) => {
      setDialogState({ isOpen: true, type: "confirm", title, message, destructive, resolve });
    });
  }, []);

  const prompt = useCallback((message: string) => {
    return new Promise<string | null>((resolve) => {
      setInputValue("");
      setDialogState({ isOpen: true, type: "prompt", title: "Input Required", message, resolve });
    });
  }, []);

  function close(accepted: boolean) {
    if (dialogState.type === "confirm") dialogState.resolve(accepted);
    else dialogState.resolve(accepted ? inputValue : null);
    setDialogState({ ...dialogState, isOpen: false });
  }

  return (
    <PromptContext.Provider value={{ confirm, prompt }}>
      {children}
      <Dialog open={dialogState.isOpen} onOpenChange={(open) => !open && close(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogState.title}</DialogTitle>
            <DialogDescription>{dialogState.message}</DialogDescription>
          </DialogHeader>

          {dialogState.type === "prompt" && (
            <div className={"space-y-2"}>
              <Label htmlFor={"prompt-input"}>Input</Label>
              <Input
                id={"prompt-input"}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                autoFocus
              />
            </div>
          )}

          <DialogFooter>
            <Button variant={"outline"} onClick={() => close(false)}>
              Cancel
            </Button>
            {dialogState.type === "confirm" ? (
              <Button variant={dialogState.destructive ? "destructive" : "default"} onClick={() => close(true)}>
                {dialogState.destructive ?? "Confirm"}
              </Button>
            ) : (
              <Button onClick={() => close(true)}>Submit</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PromptContext.Provider>
  );
}
