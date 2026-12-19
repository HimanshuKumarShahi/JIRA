import { Suspense } from "react";
import { getProjectWithTasks } from "@/app/actions/task-actions";
import Board from "@/components/kanban/Board";
import { notFound } from "next/navigation";

async function ProjectBoardLoader({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await getProjectWithTasks(projectId);

  if (!project) return notFound();

  return (
    <>
      <div className="mb-6">
        <span className="text-xs font-mono text-muted-foreground">
          {project.key}
        </span>
        <h1 className="text-2xl font-bold">{project.name}</h1>
      </div>

      <Board projectId={project.id} initialTasks={project.tasks} />
    </>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return (
    <main className="p-6 max-w-7xl mx-auto">
      <Suspense fallback={<div className="p-6 text-muted-foreground">Loading board...</div>}>
        <ProjectBoardLoader params={params} />
      </Suspense>
    </main>
  );
}
