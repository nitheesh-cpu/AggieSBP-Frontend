"use client";

import { useEffect, useId, useState } from "react";
import { Loader2, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { getCourses, type Course } from "@/lib/api";
import { track } from "@/lib/analytics";
import { useSearchTracking } from "@/lib/analytics-hooks";
import { cn } from "@/lib/utils";

interface CourseSearchProps {
  onSelect: (code: string, name: string) => void;
  placeholder?: string;
  /** Codes to mark as already added. */
  existing?: ReadonlySet<string>;
  autoFocus?: boolean;
}

/** Type a code ("csce 31", "CSCE314") or title words; pick from matches. */
export function CourseSearch({ onSelect, placeholder, existing, autoFocus }: CourseSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const expanded = open && results.length > 0;
  const activeId = expanded && active >= 0 ? `${listId}-${active}` : undefined;
  const status = !open || query.trim().length < 2
    ? ""
    : loading
      ? "Searching for courses…"
      : failed
        ? "Could not load courses. Edit the search to try again."
        : results.length === 0
          ? "No courses found."
          : `${results.length} course ${results.length === 1 ? "result" : "results"}.`;

  useEffect(() => {
    // The API matches "CSCE 31" but not "CSCE31".
    const q = query.trim().replace(/^([A-Za-z]{3,4})(\d)/, "$1 $2");
    if (q.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      getCourses({ search: q, limit: 8 })
        .then((r) => {
          if (!cancelled) {
            setResults(r);
            setActive(r.length > 0 ? 0 : -1);
          }
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        })
        .finally(() => !cancelled && setLoading(false));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  useSearchTracking("planner", query, results.length, loading || failed);

  const choose = (course: Course) => {
    track("search-pick", { from: "planner", position: results.indexOf(course) + 1 });
    onSelect(course.code, course.name);
    setQuery("");
    setResults([]);
    close();
  };

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
      <Input
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value);
          setResults([]);
          setFailed(false);
          setActive(-1);
          setLoading(e.target.value.trim().length >= 2);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && expanded) {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
          }
          if (!results.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            const next = Math.min(active + 1, results.length - 1);
            setActive(next);
            document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            const next = active < 0 ? results.length - 1 : Math.max(active - 1, 0);
            setActive(next);
            document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
          } else if (e.key === "Enter" && expanded && active >= 0) {
            e.preventDefault();
            choose(results[active]);
          }
        }}
        placeholder={placeholder ?? "Search by code or title, e.g. CSCE 221 or data structures"}
        className="px-9"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={activeId}
        aria-label="Search courses"
      />
      {loading && (
        <Loader2 aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted motion-safe:animate-spin" />
      )}
      <div
        role="status"
        className={status && !expanded && !loading
          ? "absolute z-30 mt-1 w-full rounded-md border border-border bg-popover px-3 py-2 text-sm text-text-body shadow-lg"
          : "sr-only"}
      >
        {status}
      </div>
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Course results"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-md border border-border bg-popover shadow-lg"
        >
          {results.map((course, i) => {
            const added = existing?.has(course.code);
            return (
              <li
                key={course.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(course)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm",
                  i === active && "bg-raised",
                )}
              >
                <span className="min-w-0">
                  <span className="font-medium text-text-heading">{course.code}</span>
                  <span className="ml-2 truncate text-text-body">{course.name}</span>
                </span>
                {added && <span className="shrink-0 text-xs text-text-muted">in your list</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
