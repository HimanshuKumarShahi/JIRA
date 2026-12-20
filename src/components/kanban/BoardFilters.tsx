"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import type { IssueType, Priority } from "@/generated/prisma/enums";
import { ISSUE_TYPE_OPTIONS, PRIORITY_OPTIONS } from "@/lib/constants";
import type { MemberItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface BoardFilterState {
  search: string;
  priority: "ALL" | Priority;
  type: "ALL" | IssueType;
  assigneeId: "ALL" | "UNASSIGNED" | string;
}

export function BoardFilters({
  filters,
  members,
  onChange,
  onClear,
  hasActiveFilters,
}: {
  filters: BoardFilterState;
  members: MemberItem[];
  onChange: (next: Partial<BoardFilterState>) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
}) {
  const priorityItems = React.useMemo(() => {
    const map: Record<string, string> = { ALL: "All priorities" };
    for (const p of PRIORITY_OPTIONS) map[p.value] = p.label;
    return map;
  }, []);

  const typeItems = React.useMemo(() => {
    const map: Record<string, string> = { ALL: "All types" };
    for (const t of ISSUE_TYPE_OPTIONS) map[t.value] = t.label;
    return map;
  }, []);

  const assigneeItems = React.useMemo(() => {
    const map: Record<string, string> = {
      ALL: "All assignees",
      UNASSIGNED: "Unassigned",
    };
    for (const m of members) map[m.userId] = m.user.name;
    return map;
  }, [members]);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search key or title..."
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          className="pl-8"
          aria-label="Search issues"
        />
      </div>

      <Select
        value={filters.priority}
        onValueChange={(val) => {
          if (val) onChange({ priority: val as BoardFilterState["priority"] });
        }}
        items={priorityItems}
      >
        <SelectTrigger className="w-[145px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All priorities</SelectItem>
          {PRIORITY_OPTIONS.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.type}
        onValueChange={(val) => {
          if (val) onChange({ type: val as BoardFilterState["type"] });
        }}
        items={typeItems}
      >
        <SelectTrigger className="w-[130px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All types</SelectItem>
          {ISSUE_TYPE_OPTIONS.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.assigneeId}
        onValueChange={(val) => {
          if (val) onChange({ assigneeId: val });
        }}
        items={assigneeItems}
      >
        <SelectTrigger className="w-[165px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All assignees</SelectItem>
          <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
          {members.map((m) => (
            <SelectItem key={m.userId} value={m.userId}>
              {m.user.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="size-3.5" />
          Clear Filters
        </Button>
      )}
    </div>
  );
}
