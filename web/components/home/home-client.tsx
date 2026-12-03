"use client";

import { useSession } from "next-auth/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

import { ProfileWidget } from "@/components/home/profile-widget";
import { useHomeEditMode } from "@/lib/home-edit-mode";

type GridSize = "sm" | "md" | "lg";
type HomeWidget = {
  id: string;
  type: "profile";
  col: number;
  row: number;
};

type MeJson = {
  name: string | null;
  image: string | null;
};

const CELL_PX: Record<GridSize, number> = {
  sm: 44,
  md: 60,
  lg: 76,
};

/** Profile widget spans this many cells. */
const PROFILE_SPAN = { w: 2, h: 2 } as const;

const sizeLabel: Record<GridSize, string> = {
  sm: "작음",
  md: "중간",
  lg: "큼",
};

function PencilIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function WidgetAddIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 19.5c1.5-3.2 3.8-4.8 6.5-4.8s5 1.6 6.5 4.8" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  );
}

const panelBtn =
  "flex h-12 w-12 items-center justify-center rounded-2xl text-ink transition hover:bg-accent-soft hover:text-accent-foreground";

function profileSizeForCell(cell: number): "sm" | "md" | "lg" {
  if (cell <= 70) return "sm";
  if (cell <= 96) return "md";
  return "lg";
}

function rectsOverlap(
  a: { col: number; row: number; w: number; h: number },
  b: { col: number; row: number; w: number; h: number },
) {
  return (
    a.col < b.col + b.w &&
    a.col + a.w > b.col &&
    a.row < b.row + b.h &&
    a.row + a.h > b.row
  );
}

function PlusGrid({
  width,
  height,
  cell,
}: {
  width: number;
  height: number;
  cell: number;
}) {
  if (width <= 0 || height <= 0 || cell <= 0) return null;
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  const r = Math.max(1.25, Math.min(1.75, cell * 0.02));
  const nodes: ReactNode[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let c = 0; c <= cols; c++) {
      nodes.push(
        <circle
          key={`${c}-${row}`}
          cx={c * cell}
          cy={row * cell}
          r={r}
        />,
      );
    }
  }
  return (
    <svg
      className="pointer-events-none absolute inset-0 text-ink/20 dark:text-white/20"
      width={width}
      height={height}
      aria-hidden
    >
      <g fill="currentColor">{nodes}</g>
    </svg>
  );
}

type DragState = {
  id: string;
  offsetX: number;
  offsetY: number;
  col: number;
  row: number;
};

export function HomeClient() {
  const { data: session } = useSession();
  const [editing, setEditing] = useHomeEditMode();
  const [gridSize, setGridSize] = useState<GridSize>("md");
  const [panel, setPanel] = useState<"grid" | "widget" | null>(null);
  const [widgets, setWidgets] = useState<HomeWidget[]>([]);
  const [me, setMe] = useState<MeJson | null>(null);
  const [boardSize, setBoardSize] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<DragState | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const cell = CELL_PX[gridSize];
  const maxCol = Math.max(0, Math.floor(boardSize.w / cell) - PROFILE_SPAN.w);
  const maxRow = Math.max(0, Math.floor(boardSize.h / cell) - PROFILE_SPAN.h);

  useEffect(() => {
    if (!editing) setPanel(null);
  }, [editing]);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      setBoardSize({ w: r.width, h: r.height });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/me", { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as MeJson | null;
        if (!cancelled && data) setMe(data);
      } catch {
        void 0;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const displayName =
    me?.name?.trim() ||
    session?.user?.name?.trim() ||
    session?.user?.email?.split("@")[0] ||
    "회원";
  const avatarImage = me?.image ?? session?.user?.image ?? null;
  const profileVisualSize = profileSizeForCell(cell);

  const clampPos = useCallback(
    (col: number, row: number) => ({
      col: Math.max(0, Math.min(maxCol, col)),
      row: Math.max(0, Math.min(maxRow, row)),
    }),
    [maxCol, maxRow],
  );

  const isFree = useCallback(
    (col: number, row: number, ignoreId?: string) => {
      const next = { col, row, w: PROFILE_SPAN.w, h: PROFILE_SPAN.h };
      return widgets.every(
        (w) =>
          w.id === ignoreId ||
          !rectsOverlap(next, {
            col: w.col,
            row: w.row,
            w: PROFILE_SPAN.w,
            h: PROFILE_SPAN.h,
          }),
      );
    },
    [widgets],
  );

  const findFreeSpot = useCallback(() => {
    const cols = Math.max(1, Math.floor(boardSize.w / cell) - PROFILE_SPAN.w + 1);
    const rows = Math.max(1, Math.floor(boardSize.h / cell) - PROFILE_SPAN.h + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (isFree(c, r)) return { col: c, row: r };
      }
    }
    return { col: 0, row: 0 };
  }, [boardSize.w, boardSize.h, cell, isFree]);

  const addProfileWidget = useCallback(() => {
    setWidgets((prev) => {
      if (prev.some((w) => w.type === "profile")) return prev;
      const spot = findFreeSpot();
      return [
        ...prev,
        {
          id: `profile-${Date.now()}`,
          type: "profile",
          col: spot.col,
          row: spot.row,
        },
      ];
    });
    setPanel(null);
  }, [findFreeSpot]);

  const removeWidget = useCallback((id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const onWidgetPointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    widget: HomeWidget,
  ) => {
    if (!editing || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    const left = widget.col * cell;
    const top = widget.row * cell;
    setDrag({
      id: widget.id,
      offsetX: e.clientX - rect.left - left,
      offsetY: e.clientY - rect.top - top,
      col: widget.col,
      row: widget.row,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onWidgetPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    const x = e.clientX - rect.left - drag.offsetX;
    const y = e.clientY - rect.top - drag.offsetY;
    const raw = clampPos(Math.round(x / cell), Math.round(y / cell));
    setDrag((d) => (d ? { ...d, col: raw.col, row: raw.row } : null));
  };

  const onWidgetPointerUp = () => {
    if (!drag) return;
    const { id, col, row } = drag;
    setDrag(null);
    if (!isFree(col, row, id)) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, col, row } : w)),
    );
  };

  const emptyHint = useMemo(
    () => editing && widgets.length === 0,
    [editing, widgets.length],
  );

  return (
    <div className="relative h-[calc(100dvh-var(--app-header-height)-0.75rem)] w-full">
      <div
        ref={boardRef}
        className={`relative h-full w-full overflow-hidden ${
          editing ? "pr-[5.25rem]" : ""
        }`}
      >
        {editing ? (
          <PlusGrid width={boardSize.w} height={boardSize.h} cell={cell} />
        ) : null}

        {emptyHint ? (
          <p className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 text-sm text-muted">
            오른쪽에서 위젯을 추가한 뒤 끌어 배치하세요
          </p>
        ) : null}

        {widgets.map((w) => {
          const live = drag?.id === w.id;
          const col = live ? drag.col : w.col;
          const row = live ? drag.row : w.row;
          const blocked = live && !isFree(col, row, w.id);
          return (
            <div
              key={w.id}
              onPointerDown={(e) => onWidgetPointerDown(e, w)}
              onPointerMove={onWidgetPointerMove}
              onPointerUp={onWidgetPointerUp}
              onPointerCancel={onWidgetPointerUp}
              style={{
                left: col * cell,
                top: row * cell,
                width: PROFILE_SPAN.w * cell,
                height: PROFILE_SPAN.h * cell,
              }}
              className={`absolute overflow-hidden rounded-[1.75rem] border border-line/80 bg-surface shadow-[0_8px_24px_-12px_rgba(28,25,23,0.18)] ${
                editing ? "cursor-grab touch-none active:cursor-grabbing" : ""
              } ${
                editing
                  ? blocked
                    ? "ring-2 ring-red-400/70"
                    : "ring-2 ring-accent/45"
                  : ""
              } ${live ? "z-20 opacity-95" : "z-10"}`}
            >
              {w.type === "profile" ? (
                <ProfileWidget
                  name={displayName}
                  image={avatarImage}
                  size={profileVisualSize}
                />
              ) : null}
              {editing ? (
                <button
                  type="button"
                  onClick={() => removeWidget(w.id)}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-white transition hover:bg-ink"
                  aria-label="위젯 삭제"
                >
                  <TrashIcon />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {editing ? (
        <aside className="fixed bottom-6 right-4 top-[calc(var(--app-header-height)+1.25rem)] z-30 flex w-[4.25rem] flex-col items-center gap-3 rounded-[1.75rem] border border-line bg-surface/95 py-4 shadow-[0_12px_32px_-16px_rgba(28,25,23,0.28)] backdrop-blur-md sm:right-6">
          <div className="relative">
            <button
              type="button"
              onClick={() => setPanel((p) => (p === "grid" ? null : "grid"))}
              className={`${panelBtn} ${panel === "grid" ? "bg-accent-soft" : ""}`}
              aria-label="격자 크기"
              aria-expanded={panel === "grid"}
            >
              <GridIcon />
            </button>
            {panel === "grid" ? (
              <div className="absolute right-full top-0 mr-3 flex items-center gap-2 rounded-2xl border border-line bg-surface px-2.5 py-2 shadow-lg">
                {(["sm", "md", "lg"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setGridSize(s);
                      setPanel(null);
                    }}
                    title={sizeLabel[s]}
                    aria-label={`격자 ${sizeLabel[s]}`}
                    className={`flex items-end justify-center rounded-xl border transition ${
                      gridSize === s
                        ? "border-accent bg-accent-soft"
                        : "border-line hover:bg-bg"
                    } ${
                      s === "sm"
                        ? "h-9 w-9"
                        : s === "md"
                          ? "h-11 w-11"
                          : "h-14 w-14"
                    }`}
                  >
                    <span className="mb-1 text-[10px] font-medium text-muted">
                      {s === "sm" ? "S" : s === "md" ? "M" : "L"}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setPanel((p) => (p === "widget" ? null : "widget"))
              }
              className={`${panelBtn} ${panel === "widget" ? "bg-accent-soft" : ""}`}
              aria-label="위젯 추가"
              aria-expanded={panel === "widget"}
            >
              <WidgetAddIcon />
            </button>
            {panel === "widget" ? (
              <div className="absolute right-full top-0 mr-3 flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 shadow-lg">
                <button
                  type="button"
                  onClick={addProfileWidget}
                  className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-accent-soft"
                  aria-label="프로필 위젯 추가"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-soft text-ink">
                    <PersonIcon />
                  </span>
                  프로필
                </button>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setEditing(false)}
            className={`${panelBtn} mt-auto text-muted`}
            aria-label="편집 닫기"
          >
            <PencilIcon />
          </button>
        </aside>
      ) : null}
    </div>
  );
}
