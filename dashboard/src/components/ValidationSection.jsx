import { VALIDATION_RESULTS } from '../data/caseStudyData';

export default function ValidationSection() {
  const {
    thirtyCaseEvaluation,
    groundTruthAgreement,
    uncertainCases,
    pivotCrossCheck,
    reliabilityStatus,
    evidenceQuality,
  } = VALIDATION_RESULTS;

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Validation</h2>
        <p className="section-desc">
          Recorded project validation results from <span className="mono">Validation Evidence.docx</span>,{' '}
          <span className="mono">PrecisionWorks_30_Test_Cases.xlsx</span>, and{' '}
          <span className="mono">PrecisionWorks_Pivot_Cross_Check.xlsx</span>.
        </p>
      </div>

      <div className="notice-warn">
        <strong>Recorded Project Results &amp; Scope Notice:</strong> All figures below are
        recorded project results. <strong>A 10-run reliability experiment was NOT completed</strong>{' '}
        ({reliabilityStatus.recordedOutputs} of {reliabilityStatus.plannedTotalOutputs} planned
        outputs recorded; {reliabilityStatus.pendingOutputs} pending, and Claude comparison is
        pending).
      </div>

      <div className="kpi-grid-4">
        <div className="kpi-card">
          <div className="kpi-label">30-Case Evaluation</div>
          <div className="kpi-value">24 / 30</div>
          <div className="kpi-note">24 Correct · 6 Partly Correct · 0 Wrong</div>
        </div>

        <div className="kpi-card highlight">
          <div className="kpi-label">Ground-Truth Agreement</div>
          <div className="kpi-value">99 / 100</div>
          <div className="kpi-note">1 mismatch (PW-C-0015)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Uncertain Cases</div>
          <div className="kpi-value">4</div>
          <div className="kpi-note">Confidence 0.25, no quote</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Pivot-Table Cross-Check</div>
          <div className="kpi-value">0 Diff</div>
          <div className="kpi-note">100 unique IDs · 0 duplicates</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">30-Case Evaluation Breakdown (Recorded Draft Scores)</h3>
          <p className="card-subtitle">{thirtyCaseEvaluation.note}</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Outcome</th>
                  <th>Count</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <span className="badge badge-ok">Correct</span>
                  </td>
                  <td className="mono">{thirtyCaseEvaluation.correct}</td>
                  <td>Classification and evidence satisfy expected outcome</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-warn">Partly Correct</span>
                  </td>
                  <td className="mono">{thirtyCaseEvaluation.partlyCorrect}</td>
                  <td className="mono">{thirtyCaseEvaluation.partlyCorrectIds.join(', ')}</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-neutral">Wrong</span>
                  </td>
                  <td className="mono">{thirtyCaseEvaluation.wrong}</td>
                  <td>None recorded</td>
                </tr>
                <tr>
                  <td>
                    <span className="badge badge-neutral">Unverifiable</span>
                  </td>
                  <td className="mono">{thirtyCaseEvaluation.unverifiable}</td>
                  <td>None recorded</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Pivot-Table &amp; Integrity Cross-Check</h3>
          <p className="card-subtitle">{pivotCrossCheck.summary}</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Recorded Result</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Total records</td>
                  <td className="mono">{pivotCrossCheck.totalRecords}</td>
                </tr>
                <tr>
                  <td>Unique complaint IDs</td>
                  <td className="mono">{pivotCrossCheck.uniqueIds}</td>
                </tr>
                <tr>
                  <td>Duplicate IDs</td>
                  <td className="mono">{pivotCrossCheck.duplicateIds}</td>
                </tr>
                <tr>
                  <td>Missing categories</td>
                  <td className="mono">{pivotCrossCheck.missingCategories}</td>
                </tr>
                <tr>
                  <td>Native Excel PivotTable vs reported counts</td>
                  <td className="mono">Difference {pivotCrossCheck.pivotVsReportedDiff}</td>
                </tr>
                <tr>
                  <td>COUNTIF formula vs reported counts</td>
                  <td className="mono">Difference {pivotCrossCheck.formulaVsReportedDiff}</td>
                </tr>
                <tr>
                  <td>Evidence quotes of &le; 2 words</td>
                  <td className="mono">
                    {evidenceQuality.shortQuotesTwoWordsOrFewer} of {evidenceQuality.recordsWithQuote} ({evidenceQuality.shortQuoteBreakdown})
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">
          Ground-Truth Mismatch ({groundTruthAgreement.matched}/{groundTruthAgreement.total}) &amp;
          Uncertain Cases (4)
        </h3>
        <p className="card-subtitle">
          Single mismatch: <span className="mono">{groundTruthAgreement.mismatch.complaintId}</span>{' '}
          (AI: {groundTruthAgreement.mismatch.aiCategory}; Ground truth:{' '}
          {groundTruthAgreement.mismatch.groundTruthCategory}).
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Recorded Symptom</th>
                <th>AI Category</th>
                <th>Dataset Ground Truth</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              {uncertainCases.map((u) => (
                <tr key={u.complaintId}>
                  <td className="mono">{u.complaintId}</td>
                  <td>{u.symptom}</td>
                  <td>
                    <span className="badge badge-warn">Uncertain</span>
                  </td>
                  <td>
                    {u.groundTruth}
                    {u.complaintId === 'PW-C-0015' && (
                      <span className="badge badge-danger" style={{ marginLeft: 6 }}>
                        Mismatch
                      </span>
                    )}
                  </td>
                  <td className="mono">{u.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
