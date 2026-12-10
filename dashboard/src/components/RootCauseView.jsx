import { useMemo, useState } from 'react';
import { computeDatasetAnalytics } from '../utils/analytics';

const CHERRY_DONUT_COLORS = [
  '#8F414F', // Deep Cherry
  '#C77D82', // Dusty Cherry
  '#E9C9C6', // Soft Rose
  '#38252B', // Dark Cocoa
  '#A85C66',
  '#D69B9B',
  '#6E323D',
  '#B88488',
  '#E3B7B4',
  '#563B42',
];

function DonutChart({ items, total }) {
  const size = 210;
  const stroke = 34;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Root cause donut chart">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F6ECE8"
          strokeWidth={stroke}
        />
        {items.map((item, idx) => {
          const sliceLen = total > 0 ? (item.count / total) * circumference : 0;
          const dashArray = `${sliceLen} ${circumference - sliceLen}`;
          const dashOffset = -offset;
          offset += sliceLen;
          return (
            <circle
              key={item.cause}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={CHERRY_DONUT_COLORS[idx % CHERRY_DONUT_COLORS.length]}
              strokeWidth={stroke}
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
        <text
          x="50%"
          y="48%"
          textAnchor="middle"
          fontSize="24"
          fontWeight="600"
          fontFamily="'Playfair Display', Georgia, serif"
          fill="#38252B"
        >
          {total}
        </text>
        <text
          x="50%"
          y="61%"
          textAnchor="middle"
          fontSize="11"
          fontFamily="'Manrope', sans-serif"
          fill="#634B52"
        >
          Complaints
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minWidth: 200 }}>
        {items.slice(0, 6).map((item, idx) => (
          <div
            key={item.cause}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.82rem',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 2,
                  background: CHERRY_DONUT_COLORS[idx % CHERRY_DONUT_COLORS.length],
                  display: 'inline-block',
                }}
              />
              <span>{item.cause}</span>
            </span>
            <span className="mono" style={{ fontWeight: 600 }}>
              {item.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RootCauseView({ records }) {
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [causeFilter, setCauseFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('count_desc');

  const allPlants = useMemo(
    () => Array.from(new Set(records.map((r) => r.plant).filter(Boolean))).sort(),
    [records]
  );

  const allCauses = useMemo(
    () =>
      Array.from(
        new Set(records.map((r) => r.root_cause_category || r.cause_category).filter(Boolean))
      ).sort(),
    [records]
  );

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const cause = r.root_cause_category || r.cause_category || 'Uncertain';
      if (plantFilter !== 'ALL' && r.plant !== plantFilter) return false;
      if (causeFilter !== 'ALL' && cause !== causeFilter) return false;
      return true;
    });
  }, [records, plantFilter, causeFilter]);

  const analytics = useMemo(() => computeDatasetAnalytics(filteredRecords), [filteredRecords]);
  const fullAnalytics = useMemo(() => computeDatasetAnalytics(records), [records]);

  const sortedCauses = useMemo(() => {
    const list = [...analytics.rootCauses];
    if (sortBy === 'count_asc') {
      return list.sort((a, b) => a.count - b.count || a.cause.localeCompare(b.cause));
    }
    if (sortBy === 'name_asc') {
      return list.sort((a, b) => a.cause.localeCompare(b.cause));
    }
    return list; // default count_desc
  }, [analytics.rootCauses, sortBy]);

  const maxCount = Math.max(1, ...analytics.rootCauses.map((d) => d.count));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Root Cause Intelligence</h2>
          <p className="page-subtitle">
            Ranked root causes, top-three share ({analytics.topThreePercent}%), uncertain cases (
            {analytics.uncertain}), and plant-wise comparisons.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
            aria-label="Filter by plant"
          >
            <option value="ALL">All Plants ({allPlants.length})</option>
            {allPlants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={causeFilter}
            onChange={(e) => setCauseFilter(e.target.value)}
            aria-label="Filter by root cause"
          >
            <option value="ALL">All Root Causes ({allCauses.length})</option>
            {allCauses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort root causes"
          >
            <option value="count_desc">Sort: Highest Count</option>
            <option value="count_asc">Sort: Lowest Count</option>
            <option value="name_asc">Sort: Cause Name (A–Z)</option>
          </select>

          {(plantFilter !== 'ALL' || causeFilter !== 'ALL' || sortBy !== 'count_desc') && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setPlantFilter('ALL');
                setCauseFilter('ALL');
                setSortBy('count_desc');
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="editorial-card">
          <h3 className="card-title">Ranked Root Causes</h3>
          <p className="card-subtitle">
            Filtered view: <strong>{analytics.total}</strong> complaints. Top 3 causes highlighted.
          </p>
          <div className="bar-list">
            {sortedCauses.map((item) => (
              <div className="bar-row" key={item.cause}>
                <div className="bar-label">
                  <span className="mono" style={{ color: 'var(--text-muted)', minWidth: 24 }}>
                    #{item.rank}
                  </span>
                  <span>{item.cause}</span>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${item.rank === 1 ? 'rank1' : item.isTopThree ? 'top3' : ''}`}
                    style={{ width: `${(item.count / maxCount) * 100}%` }}
                  />
                </div>
                <div className="bar-value">
                  {item.count} ({item.percent}%)
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="editorial-card">
          <h3 className="card-title">Category Share Distribution</h3>
          <p className="card-subtitle">
            Top 3 combined: <strong>{analytics.topThreeCount}</strong> of{' '}
            <strong>{analytics.total}</strong> ({analytics.topThreePercent}%).
          </p>
          <DonutChart items={analytics.rootCauses} total={analytics.total} />
        </div>
      </div>

      <div className="editorial-card">
        <h3 className="card-title">Plant-Wise Cause Comparison</h3>
        <p className="card-subtitle">
          Cross-plant breakdown of root-cause categories across all facilities.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Root Cause</th>
                {fullAnalytics.plants.map((p) => (
                  <th key={p.name}>{p.shortName}</th>
                ))}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {fullAnalytics.rootCauses.map((rc) => (
                <tr key={rc.cause}>
                  <td>
                    <strong>{rc.cause}</strong>
                    {rc.isTopThree && (
                      <span className="badge badge-cherry" style={{ marginLeft: 8 }}>
                        Top 3
                      </span>
                    )}
                  </td>
                  {fullAnalytics.plants.map((p) => (
                    <td key={p.name} className="mono">
                      {fullAnalytics.plantCauseMatrix[p.name]?.[rc.cause] || 0}
                    </td>
                  ))}
                  <td className="mono">
                    <strong>{rc.count}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
