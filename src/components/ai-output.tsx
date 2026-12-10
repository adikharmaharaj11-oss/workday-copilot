import { Check, Copy, Pencil, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  } catch {
    toast.error("Copying isn't allowed in this browser. Select the text and copy it manually.");
  }
}

interface AiOutputProps {
  content: string;
  /** Still being written by the AI: editing and copying are disabled. */
  streaming?: boolean;
  onSave: (content: string) => void;
  label?: string;
}

/** AI-generated text the person can read, copy and edit. */
export function AiOutput({ content, streaming = false, onSave, label = "AI-generated" }: AiOutputProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(content);

  return (
    <div className="rounded-xl border bg-background/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" />
          {streaming ? "AI is writing…" : label}
        </span>
        {!streaming && (
          <div className="flex items-center gap-1">
            {editing ? (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setValue(content);
                  }}
                >
                  <X /> Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    onSave(value);
                    setEditing(false);
                    toast.success("Changes saved");
                  }}
                >
                  <Check /> Save
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => copyText(content)}>
                  <Copy /> Copy
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setValue(content);
                    setEditing(true);
                  }}
                >
                  <Pencil /> Edit
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      <div className="p-4 sm:p-5">
        {editing ? (
          <Textarea
            aria-label="Edit AI output"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-96 font-mono text-sm"
          />
        ) : (
          <Markdown>{content}</Markdown>
        )}
        {streaming && (
          <span className="mt-2 inline-block h-4 w-2 animate-pulse rounded-sm bg-primary align-middle" />
        )}
      </div>
    </div>
  );
}
