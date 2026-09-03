import { formatTHB } from "@/lib/format";
import type { RevenuePoint } from "@/lib/domain/types";

/**
 * Lightweight dependency-free revenue chart (pure SVG, server-rendered).
 * Renders a 14-day revenue bar chart with y-axis gridlines.
 */
export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const width = 640;
  const height = 200;
  const padding = { top: 12, right: 8, bottom: 28, left: 8 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const max = Math.max(...data.map((d) => d.amount), 1);
  const barWidth = innerWidth / data.length - 6;
  const dayLabels = data.map((d) => d.date.slice(8, 10));

  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full"
        role="img"
        aria-label="Revenue per day over the last 14 days"
      >
        {/* horizontal gridlines at 25/50/75/100% */}
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + innerHeight * (1 - fraction)}
            y2={padding.top + innerHeight * (1 - fraction)}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}
        {data.map((point, index) => {
          const barHeight = point.amount === 0 ? 0 : Math.max((point.amount / max) * innerHeight, 3);
          const x = padding.left + index * (innerWidth / data.length) + 3;
          const y = padding.top + innerHeight - barHeight;
          return (
            <g key={point.date}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="3"
                className="fill-primary-500"
              >
                <title>{`${point.date}: ${formatTHB(point.amount)}`}</title>
              </rect>
              {/* day-of-month label under each bar */}
              <text
                x={x + barWidth / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-gray-500 text-[9px]"
              >
                {dayLabels[index]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-xs text-gray-500">
        รายได้ย้อนหลัง 14 วัน (บาท) · ค่าสูงสุด {formatTHB(max)}
      </figcaption>
    </figure>
  );
}

/**
 * Horizontal proportion bars for appointment status mix — pure CSS, no JS.
 */
export function StatusMixChart({
  data,
  labels,
}: {
  data: Array<{ status: string; count: number }>;
  /** Optional display labels keyed by status value (e.g. Thai translations). */
  labels?: Record<string, string>;
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0) || 1;
  const barColors: Record<string, string> = {
    SCHEDULED: "bg-slate-400",
    CONFIRMED: "bg-sky-400",
    ARRIVED: "bg-amber-400",
    IN_PROGRESS: "bg-violet-400",
    COMPLETED: "bg-emerald-400",
    CANCELLED: "bg-gray-300",
    NO_SHOW: "bg-rose-400",
  };

  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
        {data.map((d) => (
          <div
            key={d.status}
            className={barColors[d.status] ?? "bg-gray-300"}
            style={{ width: `${(d.count / total) * 100}%` }}
            title={`${d.status}: ${d.count}`}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-3 text-sm">
            <span
              className={cnBar(barColors[d.status] ?? "bg-gray-300")}
              aria-hidden
            />
            <span className="text-gray-600">
              {labels?.[d.status] ?? d.status}
            </span>
            <span className="ml-auto font-medium text-gray-900 tabular-nums">
              {d.count}{" "}
              <span className="text-xs text-gray-400">
                ({Math.round((d.count / total) * 100)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function cnBar(color: string) {
  return `inline-block size-2.5 rounded-full ${color}`;
}
