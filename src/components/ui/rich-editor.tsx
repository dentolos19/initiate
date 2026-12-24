import Blockquote from "@tiptap/extension-blockquote";
import Bold from "@tiptap/extension-bold";
import BulletList from "@tiptap/extension-bullet-list";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";
import Document from "@tiptap/extension-document";
import Dropcursor from "@tiptap/extension-dropcursor";
import Gapcursor from "@tiptap/extension-gapcursor";
import HardBreak from "@tiptap/extension-hard-break";
import Heading from "@tiptap/extension-heading";
import History from "@tiptap/extension-history";
import Image from "@tiptap/extension-image";
import Italic from "@tiptap/extension-italic";
import ListItem from "@tiptap/extension-list-item";
import OrderedList from "@tiptap/extension-ordered-list";
import Paragraph from "@tiptap/extension-paragraph";
import Strike from "@tiptap/extension-strike";
import Text from "@tiptap/extension-text";
import Youtube from "@tiptap/extension-youtube";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  BoldIcon,
  CodeIcon,
  CodeSquareIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ImageIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  QuoteIcon,
  RedoIcon,
  StrikethroughIcon,
  UndoIcon,
  VideoIcon,
} from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

import { usePrompt } from "#/components/providers/prompt";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader } from "#/components/ui/card";
import { Toggle } from "#/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import useBackend from "#/hooks/use-backend";
import { cn } from "#/lib/utils";

type Format = {
  icon: LucideIcon;
  label: string;
  isActive: (editor: Editor) => boolean;
  toggle: (editor: Editor) => void;
};

/** The formats that also show in the menu over selected text. */
const selectionFormats: Format[] = [
  ...([1, 2, 3] as const).map((level) => ({
    icon: [Heading1Icon, Heading2Icon, Heading3Icon][level - 1],
    label: `Heading ${level}`,
    isActive: (editor: Editor) => editor.isActive("heading", { level }),
    toggle: (editor: Editor) => editor.chain().focus().toggleHeading({ level }).run(),
  })),
  {
    icon: BoldIcon,
    label: "Bold",
    isActive: (editor) => editor.isActive("bold"),
    toggle: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    icon: ItalicIcon,
    label: "Italic",
    isActive: (editor) => editor.isActive("italic"),
    toggle: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    icon: StrikethroughIcon,
    label: "Strikethrough",
    isActive: (editor) => editor.isActive("strike"),
    toggle: (editor) => editor.chain().focus().toggleStrike().run(),
  },
];

const formats: Format[] = [
  ...selectionFormats,
  {
    icon: CodeIcon,
    label: "Inline Code",
    isActive: (editor) => editor.isActive("code"),
    toggle: (editor) => editor.chain().focus().toggleCode().run(),
  },
  {
    icon: CodeSquareIcon,
    label: "Code Block",
    isActive: (editor) => editor.isActive("codeBlock"),
    toggle: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    icon: QuoteIcon,
    label: "Blockquote",
    isActive: (editor) => editor.isActive("blockquote"),
    toggle: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    icon: ListIcon,
    label: "Bullet List",
    isActive: (editor) => editor.isActive("bulletList"),
    toggle: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    icon: ListOrderedIcon,
    label: "Ordered List",
    isActive: (editor) => editor.isActive("orderedList"),
    toggle: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
];

function FormatToggle({ className, editor, format }: { className?: string; editor: Editor; format: Format }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Toggle
          aria-label={format.label}
          className={className}
          pressed={format.isActive(editor)}
          onPressedChange={() => format.toggle(editor)}
        >
          <format.icon />
        </Toggle>
      </TooltipTrigger>
      <TooltipContent>{format.label}</TooltipContent>
    </Tooltip>
  );
}

interface RichEditorProps {
  className?: string;
  disabled?: boolean;
  /** Names the editor for screen readers. */
  label?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function RichEditor(props: RichEditorProps) {
  const backend = useBackend();
  const { prompt } = usePrompt();

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      // Base extensions
      Document,
      Paragraph,
      Text,

      // Formatting extensions
      Bold,
      Italic,
      Strike,
      Code,
      CodeBlock,
      Blockquote,
      Heading,

      // List extensions
      BulletList,
      OrderedList,
      ListItem,

      // Other essential extensions
      HardBreak,
      History,
      Dropcursor,
      Gapcursor,

      // Media extensions
      Image,
      Youtube.configure({
        inline: false,
      }),
    ],
    content: props.value,
    editorProps: {
      attributes: { "aria-label": props.label ?? "Description", "aria-multiline": "true", role: "textbox" },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      props.onValueChange?.(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const html = editor.getHTML();
    if (props.value !== html) {
      editor.commands.setContent(props.value || "", { emitUpdate: false });
    }
  }, [editor, props.value]);

  if (!editor) {
    return null;
  }

  async function embedVideo() {
    if (!editor) return;

    const url = await prompt("Paste the address of a YouTube video.");
    if (!url) return;

    const regex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    if (!regex.test(url)) {
      toast.error("That isn't a YouTube video address.");
      return;
    }

    editor.chain().focus().setYoutubeVideo({ src: url }).run();
  }

  async function embedImage(files: FileList) {
    if (!editor) return;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image.`);
        continue;
      }

      backend.assets
        .uploadFile(file)
        .then((asset) => {
          const url = "/assets/" + asset.id;
          editor!.chain().focus().setImage({ src: url }).run();
        })
        .catch((error: Error) => {
          toast.error(error.message);
        });
    }
  }

  return (
    <Card
      className={
        "min-w-0 gap-0 overflow-hidden p-0 transition-[border-color,box-shadow] has-[.ProseMirror-focused]:border-ring has-[.ProseMirror-focused]:ring-[3px] has-[.ProseMirror-focused]:ring-ring/50"
      }
    >
      <CardHeader className={"flex justify-between gap-1 overflow-x-auto border-b bg-muted !p-2"}>
        {/* Left */}
        <div className={"flex shrink-0 gap-1"}>
          {/* Undo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label="Undo"
                type={"button"}
                variant={"ghost"}
                size={"icon"}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <UndoIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo</TooltipContent>
          </Tooltip>

          {/* Redo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label="Redo"
                type={"button"}
                variant={"ghost"}
                size={"icon"}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <RedoIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo</TooltipContent>
          </Tooltip>

          {formats.map((format) => (
            <FormatToggle key={format.label} editor={editor} format={format} />
          ))}
        </div>

        {/* Right */}
        <div className={"flex shrink-0 gap-1"}>
          {/* Embed Video */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button aria-label="Embed Video" type={"button"} variant={"ghost"} size={"icon"} onClick={embedVideo}>
                <VideoIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Embed Video</TooltipContent>
          </Tooltip>

          {/* Upload Image */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type={"button"} variant={"ghost"} size={"icon"} asChild>
                <label aria-label="Upload Image" className="relative">
                  <input
                    accept="image/*"
                    className="sr-only"
                    type={"file"}
                    onChange={(e) => {
                      if (e.target.files) {
                        embedImage(e.target.files);
                      }
                    }}
                  />
                  <ImageIcon />
                </label>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Upload Image</TooltipContent>
          </Tooltip>
        </div>
      </CardHeader>
      <CardContent className={"p-0"}>
        {/* Content */}
        <EditorContent
          className={cn(
            "prose prose-sm max-w-none dark:prose-invert [&_.ProseMirror]:p-4 [&_.ProseMirror]:focus:outline-none [&_.tiptap>*+*]:mt-[0.75em]",
            props.disabled && "pointer-events-none opacity-50",
            props.className,
          )}
          editor={editor}
        />

        {/* Menu */}
        <BubbleMenu className={"overflow-hidden rounded-lg bg-card shadow-lg"} editor={editor}>
          {selectionFormats.map((format) => (
            <FormatToggle key={format.label} className={"rounded-none"} editor={editor} format={format} />
          ))}
        </BubbleMenu>
      </CardContent>
    </Card>
  );
}
