"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteProject, updateProject } from "@/actions/project-actions";
import type { ProjectDetail } from "@/lib/types";
import { getFirstZodError, updateProjectSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { ProjectHeader } from "@/components/layout/ProjectHeader";

export function ProjectSettingsForm({ project }: { project: ProjectDetail }) {
  const router = useRouter();
  const [name, setName] = React.useState(project.name);
  const [key, setKey] = React.useState(project.key);
  const [description, setDescription] = React.useState(project.description ?? "");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmKey, setConfirmKey] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = updateProjectSchema.safeParse({
      projectId: project.id,
      name,
      key,
      description,
    });
    if (!parsed.success) {
      setError(getFirstZodError(parsed.error));
      return;
    }

    setSaving(true);
    const res = await updateProject(parsed.data);
    setSaving(false);

    if (!res.success) {
      setError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success("Project settings updated");
    router.refresh();
  };

  const handleDelete = async () => {
    if (confirmKey.trim().toUpperCase() !== project.key) {
      toast.error(`Type "${project.key}" to confirm deletion.`);
      return;
    }

    setDeleting(true);
    const res = await deleteProject(project.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success(`Project "${project.name}" deleted`);
    router.push("/projects");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <ProjectHeader project={project} />

      <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>
              Update your project name, ticket key prefix, and description.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Project Name</Label>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-key">Project Key</Label>
                <Input
                  id="settings-key"
                  value={key}
                  onChange={(e) =>
                    setKey(
                      e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6)
                    )
                  }
                  className="max-w-[200px] font-mono uppercase tracking-wider"
                  maxLength={6}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  2–6 uppercase letters or digits. Existing issue numbers remain intact.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-description">Description</Label>
                <Textarea
                  id="settings-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  maxLength={500}
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" />
              Danger Zone
            </CardTitle>
            <CardDescription>
              Permanently delete this project along with all issues, comments, and member associations. This cannot be undone.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-end">
            <AlertDialog
              open={deleteOpen}
              onOpenChange={(next) => {
                setDeleteOpen(next);
                if (!next) setConfirmKey("");
              }}
            >
              <AlertDialogTrigger render={<Button variant="destructive" />}>
                <Trash2 className="size-4" />
                Delete Project
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Delete &ldquo;{project.name}&rdquo;?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes all tasks, comments, and team memberships for this project. Type{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {project.key}
                    </span>{" "}
                    to confirm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Input
                  placeholder={project.key}
                  value={confirmKey}
                  onChange={(e) => setConfirmKey(e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                />
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deleting}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={
                      deleting || confirmKey.trim().toUpperCase() !== project.key
                    }
                  >
                    {deleting && <Loader2 className="size-4 animate-spin" />}
                    Permanently Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
