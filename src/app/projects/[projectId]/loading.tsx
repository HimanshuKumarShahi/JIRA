import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectBoardLoading() {
  return (
    <div className="space-y-6 p-6">
      <div className="space-y-2 border-b border-border pb-4">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-8 w-64" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[500px] w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
