import { useMemo, useState } from 'react';

const WEEKS = 53;
const DAY_MS = 24 * 60 * 60 * 1000;

function toKey(date) {
  return date.toISOString().slice(0, 10);
}

// Three-tier shading:
//  - boundary (a milestone's start or end date)        -> darkest
//  - collision (more than one milestone's period overlaps this day) -> medium
//  - between (a single milestone's period, not the edge) -> lightest
function colorFor(entry) {
  if (!entry || !entry.count) return null;
  if (entry.boundary) return 'rgba(198, 73, 29, 0.9)';
  if (entry.collision) return 'rgba(198, 73, 29, 0.55)';
  return 'rgba(198, 73, 29, 0.28)';
}

function labelFor(entry) {
  if (entry.boundary) return 'Milestone start/end date';
  if (entry.collision) return 'Overlapping achievement periods';
  return 'Achievement period';
}

export default function ContributionHeatmap({ dailyActivity }) {
  const [hovered, setHovered] = useState(null);

  const lookup = useMemo(() => {
    const map = new Map();
    (dailyActivity || []).forEach((d) => map.set(d.date, d));
    return map;
  }, [dailyActivity]);

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
    const totalDays = WEEKS * 7;
    const start = new Date(endOfWeek.getTime() - (totalDays - 1) * DAY_MS);

    const cols = [];
    const labels = [];
    let lastMonth = null;
    for (let w = 0; w < WEEKS; w += 1) {
      const col = [];
      for (let d = 0; d < 7; d += 1) {
        col.push(new Date(start.getTime() + (w * 7 + d) * DAY_MS));
      }
      const firstOfCol = col[0];
      const monthName = firstOfCol.toLocaleString('en-US', { month: 'short' });
      if (monthName !== lastMonth && firstOfCol <= today) {
        labels.push({ week: w, label: monthName });
        lastMonth = monthName;
      }
      cols.push(col);
    }
    return { weeks: cols, monthLabels: labels };
  }, []);

  const activeDays = (dailyActivity || []).length;

  return (
    <div>
      <p className="text-soft" style={{ margin: '0 0 8px', fontSize: '0.85rem' }}>
        Each square marks a day covered by one of your milestones' achievement periods — not literal
        daily work. Dark squares are the milestone's start/end date; medium squares are where two or
        more achievement periods overlap; light squares are the time in between.
      </p>
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <p className="text-soft" style={{ margin: 0, fontSize: '0.85rem' }}>
          {activeDays > 0
            ? `${activeDays} day${activeDays === 1 ? '' : 's'} covered by an achievement period in the last year`
            : 'No dated milestones yet — add a start date when logging one to light up the map.'}
        </p>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <div style={{ position: 'relative', minWidth: WEEKS * 13, marginBottom: 4, height: 16 }}>
          {monthLabels.map((m) => (
            <span
              key={`${m.label}-${m.week}`}
              className="card-meta mono"
              style={{ position: 'absolute', left: m.week * 13, fontSize: '0.68rem' }}
            >
              {m.label}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 3, minWidth: WEEKS * 13 }}>
          {weeks.map((col, wi) => (
            <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {col.map((date, di) => {
                const key = toKey(date);
                const entry = lookup.get(key);
                const isFuture = date > new Date();
                const fill = colorFor(entry);
                return (
                  <div
                    key={di}
                    onMouseEnter={() => entry && setHovered({ ...entry, date: key })}
                    onMouseLeave={() => setHovered(null)}
                    title={entry ? `${key} — ${labelFor(entry)}: ${entry.titles.join(', ')}` : key}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      opacity: isFuture ? 0.25 : 1,
                      background: isFuture ? 'transparent' : fill || 'var(--line)',
                      border: fill ? 'none' : '1px solid var(--line-strong)',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex" style={{ gap: 10, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        <span className="flex" style={{ gap: 4, alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--line)', border: '1px solid var(--line-strong)' }} />
          <span className="card-meta" style={{ fontSize: '0.72rem' }}>No activity</span>
        </span>
        <span className="flex" style={{ gap: 4, alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(198, 73, 29, 0.28)' }} />
          <span className="card-meta" style={{ fontSize: '0.72rem' }}>Achievement period</span>
        </span>
        <span className="flex" style={{ gap: 4, alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(198, 73, 29, 0.55)' }} />
          <span className="card-meta" style={{ fontSize: '0.72rem' }}>Overlapping periods</span>
        </span>
        <span className="flex" style={{ gap: 4, alignItems: 'center' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'rgba(198, 73, 29, 0.9)' }} />
          <span className="card-meta" style={{ fontSize: '0.72rem' }}>Start / end date</span>
        </span>
      </div>

      {hovered && (
        <p className="card-meta mt-16" style={{ marginBottom: 0 }}>
          <strong>{hovered.date}</strong> — {labelFor(hovered)}: {hovered.titles.join(', ')}
        </p>
      )}
    </div>
  );
}
