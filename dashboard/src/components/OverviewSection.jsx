import { PROJECT_META, ROOT_CAUSE_DATA } from '../data/caseStudyData';

export default function OverviewSection() {
  const maxCount = Math.max(...ROOT_CAUSE_DATA.map((d) => d.count));

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Overview</h2>
        <p className="section-desc">
          Summary of 100 synthetic machining complaints analysed across three Pune plants (run{' '}
          <span className="mono">{PROJECT_META.runId}</span>).
        </p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Complaints Analysed</div>
          <div className="kpi-value">100</div>
          <div className="kpi-note">PW-C-0001 to PW-C-0100</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Plants</div>
          <div className="kpi-value">3</div>
          <div className="kpi-note">Chakan (31) · Bhosari (37) · Talegaon (32)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Classified Complaints</div>
          <div className="kpi-value">96</div>
          <div className="kpi-note">Assigned to 9 specific root causes</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Uncertain Complaints</div>
          <div className="kpi-value">4</div>
          <div className="kpi-note">PW-C-0015, 0027, 0038, 0099</div>
        </div>

        <div className="kpi-card highlight">
          <div className="kpi-label">Top Three Causes</div>
          <div className="kpi-value">53%</div>
          <div className="kpi-note">53 of 100 complaints (22 + 17 + 14)</div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Root-Cause Distribution (100 Complaints)</h3>
        <p className="card-subtitle">
          Saved ChatGPT Free classification (<span className="mono">CLS-v2.0</span>), verified
          against Excel PivotTable and COUNTIF formulas. Top three causes are highlighted in blue.
        </p>

        <div className="bar-list">
          {ROOT_CAUSE_DATA.map((item) => (
            <div className="bar-row" key={item.cause}>
              <div className="bar-label">
                <span>{item.cause}</span>
                {item.isTopThree && <span className="badge badge-blue">Top 3</span>}
              </div>
              <div className="bar-track" aria-label={`${item.cause}: ${item.count}`}>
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

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Complaints by Plant</h3>
          <p className="card-subtitle">Distribution across the three Pune manufacturing plants.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Plant</th>
                  <th>Complaints</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {PROJECT_META.plants.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td>{p.count}</td>
                    <td>{p.count}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Recorded Severity &amp; Safety Flags</h3>
          <p className="card-subtitle">
            25 of 100 records carry a safety flag; 5 are Critical severity.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Count</th>
                  <th>Safety Review Note</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <span className="badge badge-danger">Critical</span>
                  </td>
                  <td>5</td>
                  <td>PW-C-0007, 0061, 0068, 0069, 0083</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-warn">High</span>
                  </td>
                  <td>26</td>
                  <td>Includes broken tools &amp; fixture failures</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-neutral">Medium</span>
                  </td>
                  <td>66</td>
                  <td>Parts affected / rework needed</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-neutral">Low</span>
                  </td>
                  <td>3</td>
                  <td>Minor or impact not described</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
