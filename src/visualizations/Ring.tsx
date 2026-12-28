import type { analyze } from "../engine/analyze";
export const colors = [
  "#4378f5",
  "#8859ee",
  "#ed68ad",
  "#ff8652",
  "#f6bd41",
  "#32bf8d",
  "#23bcd4",
  "#93a1b8",
];
export function Ring({ data }: { data: ReturnType<typeof analyze> }) {
  const { groups, capacity, used, free } = data;
  let offset = 0;
  const percent =
    capacity && used !== null ? Math.round((100 * used) / capacity) + "%" : "—";
  return (
    <div className="ring">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        {[...groups.map((g) => g.size), free].map((size, i) => {
          if (!size || !capacity || free === null) return null;
          const arc = (size / capacity) * 100,
            gap = Math.min(0.38, arc * 0.15);
          const start = offset;
          offset += arc;
          return (
            <circle
              key={i}
              cx="110"
              cy="110"
              r="94"
              fill="none"
              stroke={colors[i] ?? "var(--track)"}
              strokeWidth="29"
              pathLength="100"
              strokeDasharray={size === capacity ? "100 0" : arc - gap + " 100"}
              strokeDashoffset={-start - gap / 2}
              transform="rotate(-90 110 110)"
            />
          );
        })}
      </svg>
      <div>
        <strong>{percent}</strong>Used
      </div>
    </div>
  );
}
