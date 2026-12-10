import { createFileRoute } from "@tanstack/react-router";
import { Save, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { ResponsibleAiCard } from "@/components/responsible-ai";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pageHead } from "@/lib/seo";
import { actions, useAppState, type Tone } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "Settings",
      "Personalise the assistant with your name, role, working hours and preferred tone, and manage your saved data.",
    ),
  component: SettingsPage,
});

const TONES: { value: Tone; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "concise", label: "Concise" },
];

function SettingsPage() {
  const state = useAppState();
  const [form, setForm] = useState(state.settings);

  // Saved settings arrive from the browser after the first render.
  useEffect(() => setForm(state.settings), [state.settings]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (form.workStart >= form.workEnd) {
      toast.error("Your working day must end after it starts.");
      return;
    }
    actions.updateSettings({ ...form, name: form.name.trim(), role: form.role.trim() });
    toast.success("Settings saved");
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Settings"
        description="These details shape every AI response, so schedules and drafts fit you."
      />

      <form onSubmit={save} className="space-y-5 rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold">Profile & preferences</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input
              id="name"
              maxLength={80}
              value={form.name}
              placeholder="e.g. Thandi"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role">Role</Label>
            <Input
              id="role"
              maxLength={120}
              value={form.role}
              placeholder="e.g. HR Manager"
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="work-start">Working day starts</Label>
            <Input
              id="work-start"
              type="time"
              required
              value={form.workStart}
              onChange={(e) => setForm({ ...form, workStart: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="work-end">Working day ends</Label>
            <Input
              id="work-end"
              type="time"
              required
              value={form.workEnd}
              onChange={(e) => setForm({ ...form, workEnd: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tone">AI writing tone</Label>
            <Select value={form.tone} onValueChange={(v) => setForm({ ...form, tone: v as Tone })}>
              <SelectTrigger id="tone" className="w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button type="submit">
          <Save /> Save settings
        </Button>
      </form>

      <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold">Your data</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Tasks, schedules, research, chats and settings are saved only in this browser on this
          device. There is no account, and clearing your browser data removes them.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Saved here: {state.tasks.length} tasks · {state.research.length} research briefs ·{" "}
          {state.chat.length} chat messages
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="mt-4">
              <Trash2 /> Clear all data
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear all saved data?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes your tasks, schedules, research, chats and settings from
                this browser. It can't be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  actions.clearAll();
                  toast.success("All data cleared");
                }}
              >
                Clear everything
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <ResponsibleAiCard />
    </div>
  );
}
