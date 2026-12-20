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
import type { BoardTask, MemberItem, WorkspaceUserOption } from "@/lib/types";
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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function CreateTaskModal({
  open,
  onOpenChange,
  projectId,
  projectKey,
  defaultStatus = "TODO",
  members,
  workspaceUsers = [],
  canAssignAllUsers = false,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectKey: string;
  defaultStatus?: Status;
  members: MemberItem[];
  workspaceUsers?: WorkspaceUserOption[];
  canAssignAllUsers?: boolean;
  onCreated: (task: BoardTask) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [type, setType] = React.useState<IssueType>("TASK");
  const [status, setStatus] = React.useState<Status>(defaultStatus);
  const [priority, setPriority] = React.useState<Priority>("MEDIUM");
  const [assigneeId, setAssigneeId] = React.useState<string>("UNASSIGNED");
  const [dueDate, setDueDate] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, setIsPending] = React.useState(false);

  const memberIds = React.useMemo(
    () => new Set(members.map((m) => m.userId)),
    [members]
  );

  const nonMemberUsers = React.useMemo(() => {
    if (!canAssignAllUsers) return [];
    return workspaceUsers.filter((u) => !memberIds.has(u.id));
  }, [canAssignAllUsers, workspaceUsers, memberIds]);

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
  const assigneeItems = React.useMemo(() => {
    const map: Record<string, string> = { UNASSIGNED: "Unassigned" };
    for (const m of members) map[m.userId] = m.user.name;
    for (const u of nonMemberUsers) {
      map[u.id] = `${u.name} (Workspace)`;
    }
    return map;
  }, [members, nonMemberUsers]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setType("TASK");
    setPriority("MEDIUM");
    setAssigneeId("UNASSIGNED");
    setDueDate("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const assignedExternal =
      assigneeId !== "UNASSIGNED" && !memberIds.has(assigneeId);

    const payload = {
      projectId,
      title,
      description,
      type,
      status,
      priority,
      assigneeId: assigneeId === "UNASSIGNED" ? "" : assigneeId,
      dueDate: dueDate || "",
    };

    const parsed = createTaskSchema.safeParse(payload);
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

    toast.success(
      assignedExternal
        ? `Created ${projectKey}-${result.data.issueNumber} and added assignee to project`
        : `Created ${projectKey}-${result.data.issueNumber}`
    );
    onCreated(result.data);
    if (assignedExternal) {
      router.refresh();
    }
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) resetForm();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create Issue</DialogTitle>
          <DialogDescription>
            Add a new ticket to <span className="font-mono">{projectKey}</span>.{" "}
            {canAssignAllUsers
              ? "You can assign to project members or any registered workspace user."
              : "An issue number is assigned automatically."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="e.g. Add rate limiting to login endpoint"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              placeholder="Include acceptance criteria, repro steps, or links..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={5000}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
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

            <div className="space-y-2">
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

            <div className="space-y-2">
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Assignee</Label>
              <Select
                value={assigneeId}
                onValueChange={(v) => v && setAssigneeId(v)}
                items={assigneeItems}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                  <SelectGroup>
                    <SelectLabel>Project Members</SelectLabel>
                    {members.map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.user.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  {nonMemberUsers.length > 0 && (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>
                          Other Workspace Users (auto-adds as Developer)
                        </SelectLabel>
                        {nonMemberUsers.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} · {DESIGNATION_MAP[u.designation]}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-due-date">Due Date</Label>
              <Input
                id="task-due-date"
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
              Create Issue
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
