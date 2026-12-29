import { categories, type Category } from "../domain/model";
import { format, type Analysis } from "../engine/analyze";

export const color = (category?: Category) =>
  category ? "var(--" + category.toLowerCase() + ")" : "var(--other)";
export function Ring({
  groups,
  total,
  label,
}: {
  groups: Analysis["groups"];
  total: number | null;
  label: string;
}) {
  let offset = 0;
  return (
    <div className="ring">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <circle
          cx="110"
          cy="110"
          r="92"
          fill="none"
          stroke="var(--track)"
          strokeWidth="32"
        />
        {groups.map(({ size }, i) => {
          if (!size || !total) return null;
          const arc = (size / total) * 100,
            gap = Math.min(0.38, arc * 0.15),
            start = offset;
          offset += arc;
          return (
            <circle
              key={i}
              cx="110"
              cy="110"
              r="92"
              fill="none"
              stroke={color(categories[i])}
              strokeWidth="32"
              pathLength="100"
              strokeDasharray={size === total ? "100 0" : arc - gap + " 100"}
              strokeDashoffset={-start - gap / 2}
              transform="rotate(-90 110 110)"
            />
          );
        })}
      </svg>
      <div>
        <strong>{format(total)}</strong>
        {label}
      </div>
    </div>
  );
}
