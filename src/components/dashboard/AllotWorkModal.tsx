"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { IssueType, Priority, Status } from "@/generated/prisma/enums";
import { createTask } from "@/actions/task-actions";
import {
  DESIGNATION_MAP,
  ISSUE_TYPE_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
} from "@/lib/constants";
import type { ProjectCardData, WorkspaceUserOption } from "@/lib/types";
import { createTaskSchema, getFirstZodError } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AllotWorkModal({
  open,
  onOpenChange,
  projects,
  users,
  defaultProjectId,
  defaultAssigneeId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: { id: string; name: string; key: string }[];
  users: WorkspaceUserOption[];
  defaultProjectId?: string;
  defaultAssigneeId?: string;
}) {
  const router = useRouter();
  const [projectId, setProjectId] = React.useState(
    defaultProjectId ?? projects[0]?.id ?? ""
  );
  const [assigneeId, setAssigneeId] = React.useState(
    defaultAssigneeId ?? users[0]?.id ?? "UNASSIGNED"
  );
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState<IssueType>("TASK");
  const [status, setStatus] = React.useState<Status>("TODO");
  const [priority, setPriority] = React.useState<Priority>("MEDIUM");
  const [dueDate, setDueDate] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const projectItems = React.useMemo(
    () =>
      Object.fromEntries(projects.map((p) => [p.id, `${p.key} — ${p.name}`])),
    [projects]
  );
  const userItems = React.useMemo(() => {
    const map: Record<string, string> = { UNASSIGNED: "Unassigned" };
    for (const u of users) {
      map[u.id] = `${u.name} (${DESIGNATION_MAP[u.designation]})`;
    }
    return map;
  }, [users]);
  const statusItems = React.useMemo(
    () => Object.fromEntries(STATUS_OPTIONS.map((o) => [o.value, o.label])),
    []
  );
  const typeItems = React.useMemo(
    () => Object.fromEntries(ISSUE_TYPE_OPTIONS.map((o) => [o.value, o.label])),
    []
  );
  const priorityItems = React.useMemo(
    () => Object.fromEntries(PRIORITY_OPTIONS.map((o) => [o.value, o.label])),
    []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = createTaskSchema.safeParse({
      projectId,
      title,
      description,
      type,
      status,
      priority,
      assigneeId: assigneeId === "UNASSIGNED" ? "" : assigneeId,
      dueDate: dueDate || "",
    });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setIsPending(true);
    const result = await createTask(parsed.data);
    setIsPending(false);

    if (!result.success) {
      setError(result.error);
      toast.error(result.error);
      return;
    }

    const proj = projects.find((p) => p.id === projectId);
    toast.success(
      `Allotted ${proj?.key ?? "TICKET"}-${result.data.issueNumber} successfully`
    );
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Allot Ticket to Team Member</DialogTitle>
          <DialogDescription>
            Create and assign an issue to any workspace user. Non-members are automatically added as Developers on the target project.
          </DialogDescription>
        </DialogHeader>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
            Create a project first before allotting tickets.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Project</Label>
                <Select
                  value={projectId}
                  onValueChange={(v) => v && setProjectId(v)}
                  items={projectItems}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.key} — {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Assign To</Label>
                <Select
                  value={assigneeId}
                  onValueChange={(v) => v && setAssigneeId(v)}
                  items={userItems}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({DESIGNATION_MAP[u.designation]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="allot-title">Task Title</Label>
              <Input
                id="allot-title"
                placeholder="e.g. Implement webhook retry policy"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="allot-desc">Description</Label>
              <Textarea
                id="allot-desc"
                placeholder="Scope, acceptance criteria, or context..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={type}
                  onValueChange={(v) => v && setType(v as IssueType)}
                  items={typeItems}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ISSUE_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => v && setStatus(v as Status)}
                  items={statusItems}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={priority}
                  onValueChange={(v) => v && setPriority(v as Priority)}
                  items={priorityItems}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="allot-due">Due Date</Label>
                <Input
                  id="allot-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {error}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Allot Ticket
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export type ManageableProjectLite = Pick<ProjectCardData, "id" | "name" | "key">;
