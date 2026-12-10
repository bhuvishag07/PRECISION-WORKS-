import { ROOT_CAUSE_DATA } from '../data/caseStudyData';

export default function RootCauseAnalysisSection() {
  const maxCount = Math.max(...ROOT_CAUSE_DATA.map((d) => d.count));
  const topThreeSum = ROOT_CAUSE_DATA.filter((d) => d.isTopThree).reduce(
    (acc, d) => acc + d.count,
    0
  );

  let runningTotal = 0;

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Root Cause Analysis</h2>
        <p className="section-desc">
          Verified category ranking across all 100 complaints. The top three causes account for{' '}
          <strong>{topThreeSum}%</strong> of all complaints.
        </p>
      </div>

      <div className="notice">
        <strong>Top Three Root Causes ({topThreeSum}% combined):</strong> Tool Wear / Tool Breakage
        (22%) + Fixture / Clamping Issue (17%) + Coolant System Failure (14%) ={' '}
        <strong>53 of 100 complaints</strong>.
      </div>

      <div className="card">
        <h3 className="card-title">Ranked Cause Distribution</h3>
        <p className="card-subtitle">
          Horizontal bar chart of saved ChatGPT Free classifications (Top 3 highlighted in blue).
        </p>

        <div className="bar-list">
          {ROOT_CAUSE_DATA.map((item) => (
            <div className="bar-row" key={item.cause}>
              <div className="bar-label">
                <span className="mono" style={{ color: 'var(--text-muted)', minWidth: 22 }}>
                  #{item.rank}
                </span>
                <span>{item.cause}</span>
                {item.isTopThree && <span className="badge badge-blue">Top 3</span>}
              </div>
              <div className="bar-track">
                <div
                  className={`bar-fill ${item.isTopThree ? 'top3' : ''}`}
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </div>
              <div className="bar-value">
                {item.count} ({item.count}%)
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Ranked Cause Table</h3>
        <p className="card-subtitle">
          Comparison of saved AI category counts against dataset ground truth (single mismatch on
          PW-C-0015).
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Cause Category</th>
                <th>AI Count</th>
                <th>Share</th>
                <th>Cumulative %</th>
                <th>Ground Truth</th>
                <th>Tier</th>
              </tr>
            </thead>
            <tbody>
              {ROOT_CAUSE_DATA.map((row) => {
                runningTotal += row.count;
                return (
                  <tr key={row.cause} className={row.isTopThree ? 'row-top3' : ''}>
                    <td className="mono">{row.rank}</td>
                    <td>
                      <strong>{row.cause}</strong>
                    </td>
                    <td className="mono">{row.count}</td>
                    <td className="mono">{row.count}%</td>
                    <td className="mono">{runningTotal}%</td>
                    <td className="mono">{row.groundTruthCount}</td>
                    <td>
                      {row.isTopThree ? (
                        <span className="badge badge-blue">Top 3 (53% group)</span>
                      ) : (
                        <span className="badge badge-neutral">Remaining 47%</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td />
                <td>
                  <strong>Total</strong>
                </td>
                <td className="mono">
                  <strong>100</strong>
                </td>
                <td className="mono">
                  <strong>100%</strong>
                </td>
                <td className="mono">100%</td>
                <td className="mono">
                  <strong>100</strong>
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
