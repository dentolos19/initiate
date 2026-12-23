import EmojiPicker, { Theme } from "emoji-picker-react";
import { MicIcon, SendIcon, SmilePlusIcon, SquareIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { Textarea } from "#/components/ui/textarea";
import useBackend from "#/lib/backend/client";
import type { Attachment, Message } from "#/lib/backend/connectors/messages";
import { useTheme } from "#/lib/providers/theme";

import { AttachmentChip } from "./message-attachment";
import { MessageUpload } from "./message-upload";
import { useVoiceRecorder } from "./use-voice-recorder";

/** Writes a message, or changes the one in `editing`. `onSend` returns whether it left, so a failed one stays here. */
export function MessageComposer(props: {
  disabled: boolean;
  editing?: Message;
  onCancelEdit: () => void;
  onSend: (content: string, attachments: Attachment[]) => boolean;
  roomId: string;
}) {
  const { disabled, editing, onCancelEdit, onSend, roomId } = props;
  const backend = useBackend();
  const { resolvedTheme } = useTheme();
  const input = useRef<HTMLTextAreaElement>(null);

  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [text, setText] = useState("");

  // An edit changes only the text. The files of a message stay with it.
  useEffect(() => {
    if (!editing) return;
    setAttachments([]);
    setText(editing.content ?? "");
    input.current?.focus();
  }, [editing]);

  const addAttachment = (attachment: Attachment) => setAttachments((current) => [...current, attachment]);

  const clear = () => {
    setAttachments([]);
    setText("");
  };

  const recorder = useVoiceRecorder(async (file) => {
    const id = toast.loading("Uploading your recording…");
    try {
      const asset = await backend.assets.uploadFile(file, roomId);
      addAttachment({ fileType: "audio", id: asset.id, name: asset.name, size: asset.size, type: asset.type });
    } catch (error) {
      console.error("Failed to upload the voice message.", error);
      toast.error("We couldn't upload your recording. Try again.");
    } finally {
      toast.dismiss(id);
    }
  });

  const isEmpty = !text.trim() && attachments.length === 0;

  const send = () => {
    if (isEmpty || disabled) return;
    if (onSend(text.trim(), attachments)) clear();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape" && editing) {
      onCancelEdit();
      clear();
      return;
    }
    // Phone keyboards have no Shift+Enter, so Enter adds a line there. It also confirms text being composed.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    send();
  };

  return (
    <form
      className={"border-t bg-background p-2 sm:px-4 sm:py-3"}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {editing && (
        <div className={"mb-2 flex items-center gap-2 pl-2 text-sm"}>
          <span className={"flex-1 font-medium"}>Editing your message</span>
          <Button
            size={"sm"}
            type={"button"}
            variant={"ghost"}
            onClick={() => {
              onCancelEdit();
              clear();
            }}
          >
            Cancel
          </Button>
        </div>
      )}

      {attachments.length > 0 && (
        <ul className={"mb-2 flex flex-wrap gap-2"}>
          {attachments.map((attachment) => (
            <li key={attachment.id} className={"flex max-w-full items-center rounded-md border"}>
              <AttachmentChip attachment={attachment} />
              <Button
                aria-label={`Remove ${attachment.name}`}
                size={"icon"}
                type={"button"}
                variant={"ghost"}
                onClick={() => setAttachments((current) => current.filter((item) => item.id !== attachment.id))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div
        className={
          "rounded-lg border border-input transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30"
        }
      >
        <Textarea
          ref={input}
          aria-label={"Message"}
          className={
            "max-h-40 min-h-11 resize-none border-0 bg-transparent px-3 pt-2.5 pb-1 shadow-none focus-visible:ring-0 dark:bg-transparent"
          }
          name={"message"}
          placeholder={"Write a message"}
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className={"flex items-center gap-0.5 p-1"}>
          <Popover>
            <PopoverTrigger asChild>
              <Button aria-label={"Add Emoji"} size={"icon"} type={"button"} variant={"ghost"}>
                <SmilePlusIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent align={"start"} className={"w-auto max-w-[calc(100vw-1rem)] p-0"}>
              <EmojiPicker
                theme={resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT}
                width={"min(350px, calc(100vw - 1rem))"}
                onEmojiClick={(emoji) => setText((current) => current + emoji.emoji)}
              />
            </PopoverContent>
          </Popover>
          {!editing && (
            <>
              <MessageUpload roomId={roomId} variant={"image"} onUpload={addAttachment} />
              <MessageUpload roomId={roomId} variant={"file"} onUpload={addAttachment} />
              <Button
                aria-label={recorder.recording ? "Stop Recording" : "Record Voice Message"}
                size={"icon"}
                type={"button"}
                variant={recorder.recording ? "destructive" : "ghost"}
                onClick={recorder.recording ? recorder.stop : recorder.start}
              >
                {recorder.recording ? <SquareIcon /> : <MicIcon />}
              </Button>
              {recorder.recording && (
                <span className={"ml-1 text-sm text-destructive tabular-nums"} role={"timer"}>
                  {Math.floor(recorder.seconds / 60)}:{String(recorder.seconds % 60).padStart(2, "0")}
                </span>
              )}
            </>
          )}
          <Button
            aria-label={editing ? "Save Message" : "Send Message"}
            className={"ml-auto"}
            disabled={isEmpty || disabled || recorder.recording}
            size={"icon"}
            type={"submit"}
          >
            <SendIcon />
          </Button>
        </div>
      </div>
    </form>
  );
}
