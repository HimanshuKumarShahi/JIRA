"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Loader2, MessageSquare, Save, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type {
  IssueType,
  Priority,
  ProjectRole,
  Status,
} from "@/generated/prisma/enums";
import {
  createComment,
  deleteComment,
  getTaskComments,
} from "@/actions/comment-actions";
import { deleteTask, updateTask } from "@/actions/task-actions";
import {
  DESIGNATION_MAP,
  ISSUE_TYPE_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  getInitials,
} from "@/lib/constants";
import type {
  BoardTask,
  MemberItem,
  TaskCommentItem,
  UserSummary,
  WorkspaceUserOption,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import {
  DesignationBadge,
  IssueTypeIcon,
} from "@/components/shared/issue-badges";

function TaskDetailContent({
  task,
  projectId,
  projectKey,
  members,
  workspaceUsers,
  currentUser,
  currentRole,
  onClose,
  onUpdated,
  onDeleted,
  onCommentCountChange,
}: {
  task: BoardTask;
  projectId: string;
  projectKey: string;
  members: MemberItem[];
  workspaceUsers: WorkspaceUserOption[];
  currentUser: UserSummary;
  currentRole: ProjectRole;
  onClose: () => void;
  onUpdated: (task: BoardTask) => void;
  onDeleted: (taskId: string) => void;
  onCommentCountChange: (taskId: string, count: number) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState(task.title);
  const [description, setDescription] = React.useState(task.description ?? "");
  const [type, setType] = React.useState<IssueType>(task.type);
  const [status, setStatus] = React.useState<Status>(task.status);
  const [priority, setPriority] = React.useState<Priority>(task.priority);
  const [assigneeId, setAssigneeId] = React.useState(
    task.assigneeId ?? "UNASSIGNED"
  );
  const [dueDate, setDueDate] = React.useState(
    task.dueDate ? task.dueDate.slice(0, 10) : ""
  );
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);

  const [comments, setComments] = React.useState<TaskCommentItem[]>([]);
  const [loadingComments, setLoadingComments] = React.useState(true);
  const [commentText, setCommentText] = React.useState("");
  const [postingComment, setPostingComment] = React.useState(false);

  const canAssignAllUsers =
    currentRole === "ADMIN" || currentRole === "PROJECT_MANAGER";

  const canEdit =
    canAssignAllUsers ||
    (currentRole === "DEVELOPER" &&
      (task.assigneeId === currentUser.id || task.assigneeId === null));

  const canChangeStatusOnly = !canEdit && currentRole === "DEVELOPER";
  const canDelete = canAssignAllUsers;

  const memberIds = React.useMemo(
    () => new Set(members.map((m) => m.userId)),
    [members]
  );

  const nonMemberUsers = React.useMemo(() => {
    if (!canAssignAllUsers) return [];
    return workspaceUsers.filter((u) => !memberIds.has(u.id));
  }, [canAssignAllUsers, workspaceUsers, memberIds]);

  React.useEffect(() => {
    let cancelled = false;
    getTaskComments(projectId, task.id).then((res) => {
      if (cancelled) return;
      setLoadingComments(false);
      if (res.success) {
        setComments(res.data);
      } else {
        toast.error(res.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [projectId, task.id]);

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
    for (const u of nonMemberUsers) map[u.id] = `${u.name} (Workspace)`;
    return map;
  }, [members, nonMemberUsers]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const assignedExternal =
      canEdit && assigneeId !== "UNASSIGNED" && !memberIds.has(assigneeId);

    setSaving(true);
    const payload = canEdit
      ? {
          projectId,
          taskId: task.id,
          title,
          description,
          type,
          status,
          priority,
          assigneeId: assigneeId === "UNASSIGNED" ? null : assigneeId,
          dueDate: dueDate || null,
        }
      : {
          projectId,
          taskId: task.id,
          status,
        };

    const result = await updateTask(payload);
    setSaving(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    onUpdated(result.data);
    if (assignedExternal) {
      toast.success("Issue updated and assignee added to project");
      router.refresh();
    } else {
      toast.success("Issue updated");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const result = await deleteTask(projectId, task.id);
    setDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setDeleteDialogOpen(false);
    toast.success(`Deleted ${projectKey}-${task.issueNumber}`);
    onDeleted(task.id);
    onClose();
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: TaskCommentItem = {
      id: tempId,
      content: trimmed,
      createdAt: new Date().toISOString(),
      authorId: currentUser.id,
      author: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        image: currentUser.image,
        designation: currentUser.designation,
      },
    };

    const prevComments = comments;
    setComments((prev) => [...prev, optimistic]);
    setCommentText("");
    setPostingComment(true);

    const result = await createComment({
      projectId,
      taskId: task.id,
      content: trimmed,
    });
    setPostingComment(false);

    if (!result.success) {
      setComments(prevComments);
      setCommentText(trimmed);
      toast.error(result.error);
      return;
    }

    setComments((prev) => {
      const next = prev.map((c) => (c.id === tempId ? result.data : c));
      onCommentCountChange(task.id, next.length);
      return next;
    });
  };

  const handleDeleteComment = async (commentId: string) => {
    const prevComments = comments;
    const nextComments = comments.filter((c) => c.id !== commentId);
    setComments(nextComments);

    const result = await deleteComment(projectId, commentId);
    if (!result.success) {
      setComments(prevComments);
      toast.error(result.error);
      return;
    }

    onCommentCountChange(task.id, nextComments.length);
    toast.success("Comment deleted");
  };

  return (
    <>
      <SheetHeader className="border-b border-border px-6 py-4">
        <div className="flex items-center justify-between gap-3 pr-8">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-primary">
            <IssueTypeIcon type={task.type} />
            <span>
              {projectKey}-{task.issueNumber}
            </span>
          </div>
        </div>
        <SheetTitle className="text-left text-lg leading-snug">
          {task.title}
        </SheetTitle>
        <SheetDescription className="text-left text-xs">
          {canEdit
            ? "Edit fields inline and save changes to update the board."
            : canChangeStatusOnly
            ? "Assigned to another member — you can update status only."
            : "Read-only view. You can still post and delete your own comments."}
        </SheetDescription>
      </SheetHeader>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="detail-title">Title</Label>
            <Input
              id="detail-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEdit}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-description">Description</Label>
            <Textarea
              id="detail-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, context, or acceptance criteria..."
              disabled={!canEdit}
              rows={4}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) => v && setStatus(v as Status)}
                disabled={!canEdit && !canChangeStatusOnly}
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
                disabled={!canEdit}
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
              <Label>Type</Label>
              <Select
                value={type}
                onValueChange={(v) => v && setType(v as IssueType)}
                disabled={!canEdit}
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select
                value={assigneeId}
                onValueChange={(v) => v && setAssigneeId(v)}
                disabled={!canEdit}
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

            <div className="space-y-1.5">
              <Label htmlFor="detail-due-date">Due Date</Label>
              <Input
                id="detail-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={!canEdit}
              />
            </div>
          </div>

          {(canDelete || canEdit || canChangeStatusOnly) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {canDelete ? (
                <AlertDialog
                  open={deleteDialogOpen}
                  onOpenChange={setDeleteDialogOpen}
                >
                  <AlertDialogTrigger
                    render={
                      <Button type="button" variant="destructive" size="sm" />
                    }
                  >
                    <Trash2 className="size-3.5" />
                    Delete Issue
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Delete {projectKey}-{task.issueNumber}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently deletes the issue and all of its comments. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={deleting}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={deleting}
                      >
                        {deleting && (
                          <Loader2 className="size-4 animate-spin" />
                        )}
                        Delete Issue
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : (
                <div />
              )}

              {(canEdit || canChangeStatusOnly) && (
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  Save changes
                </Button>
              )}
            </div>
          )}
        </form>

        <Separator />

        {/* Comments Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <MessageSquare className="size-4 text-muted-foreground" />
            <span>Comments</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {comments.length}
            </span>
          </div>

          <form onSubmit={handlePostComment} className="space-y-2">
            <Textarea
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={2}
              maxLength={2000}
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={postingComment || !commentText.trim()}
              >
                {postingComment ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                Comment
              </Button>
            </div>
          </form>

          {loadingComments ? (
            <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No comments yet. Start the discussion above.
            </p>
          ) : (
            <div className="space-y-3">
              {comments.map((comment) => {
                const isOwn = comment.authorId === currentUser.id;
                const isTemp = comment.id.startsWith("temp-");
                return (
                  <div
                    key={comment.id}
                    className="rounded-lg border border-border/70 bg-muted/30 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar size="sm">
                          {comment.author.image && (
                            <AvatarImage
                              src={comment.author.image}
                              alt={comment.author.name}
                            />
                          )}
                          <AvatarFallback className="text-[10px]">
                            {getInitials(
                              comment.author.name,
                              comment.author.email
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold">
                            {comment.author.name}
                          </span>
                          <DesignationBadge
                            designation={comment.author.designation}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                          {formatDistanceToNow(new Date(comment.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                        {isOwn && !isTemp && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="text-destructive/80 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleDeleteComment(comment.id)}
                          >
                            <Trash2 className="size-3" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">
                      {comment.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function TaskDetailSheet({
  task,
  projectId,
  projectKey,
  members,
  workspaceUsers = [],
  currentUser,
  currentRole,
  onClose,
  onUpdated,
  onDeleted,
  onCommentCountChange,
}: {
  task: BoardTask | null;
  projectId: string;
  projectKey: string;
  members: MemberItem[];
  workspaceUsers?: WorkspaceUserOption[];
  currentUser: UserSummary;
  currentRole: ProjectRole;
  onClose: () => void;
  onUpdated: (task: BoardTask) => void;
  onDeleted: (taskId: string) => void;
  onCommentCountChange: (taskId: string, count: number) => void;
}) {
  return (
    <Sheet open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        {task && (
          <TaskDetailContent
            key={`${task.id}-${task.updatedAt}`}
            task={task}
            projectId={projectId}
            projectKey={projectKey}
            members={members}
            workspaceUsers={workspaceUsers}
            currentUser={currentUser}
            currentRole={currentRole}
            onClose={onClose}
            onUpdated={onUpdated}
            onDeleted={onDeleted}
            onCommentCountChange={onCommentCountChange}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
