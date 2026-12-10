import { useMemo } from 'react';

/**
 * Computes all Overview, Root Cause Intelligence, and Validation metrics
 * dynamically from any complaint record list (baseline or live Zapier + Gemini results).
 */
export function computeDatasetAnalytics(records) {
  const total = records.length;
  if (total === 0) {
    return {
      total: 0,
      classified: 0,
      uncertain: 0,
      plants: [],
      rootCauses: [],
      topThree: [],
      topThreeCount: 0,
      topThreePercent: 0,
      severityBreakdown: {},
      safetyFlaggedCount: 0,
      plantCauseMatrix: {},
      discrepancies: [],
      uncertainRecords: [],
    };
  }

  const causeCounts = {};
  const plantCounts = {};
  const severityCounts = {};
  const plantCauseMatrix = {};

  let classified = 0;
  let uncertain = 0;
  let safetyFlaggedCount = 0;
  const discrepancies = [];
  const uncertainRecords = [];

  for (const r of records) {
    const cause = (r.root_cause_category || r.cause_category || 'Uncertain').trim() || 'Uncertain';
    const status = (r.classification_status || (cause === 'Uncertain' ? 'Uncertain' : 'Classified')).trim();
    const plant = (r.plant || 'Unknown').trim() || 'Unknown';
    const severity = (r.severity || 'Medium').trim() || 'Medium';
    const isSafety = ['1', 'true', 'yes', true].includes(
      typeof r.safety_concern === 'string' ? r.safety_concern.toLowerCase() : r.safety_concern
    );

    causeCounts[cause] = (causeCounts[cause] || 0) + 1;
    plantCounts[plant] = (plantCounts[plant] || 0) + 1;
    severityCounts[severity] = (severityCounts[severity] || 0) + 1;

    if (!plantCauseMatrix[plant]) plantCauseMatrix[plant] = {};
    plantCauseMatrix[plant][cause] = (plantCauseMatrix[plant][cause] || 0) + 1;

    if (isSafety) safetyFlaggedCount += 1;

    if (status === 'Uncertain' || cause === 'Uncertain') {
      uncertain += 1;
      uncertainRecords.push({
        complaint_id: r.complaint_id,
        plant,
        complaint_date: r.complaint_date,
        symptom: r.symptom || r.ai_symptom_summary || r.description || 'Insufficient defect details',
        ground_truth_cause: r.ground_truth_cause || null,
        confidence: r.confidence || '0.25',
      });
    } else {
      classified += 1;
    }

    if (r.ground_truth_cause && r.ground_truth_cause.trim() && r.ground_truth_cause.trim() !== cause) {
      discrepancies.push({
        complaint_id: r.complaint_id,
        ai_cause: cause,
        ground_truth_cause: r.ground_truth_cause.trim(),
        confidence: r.confidence,
        note: 'AI classification differs from ground truth; requires human review.',
      });
    }
  }

  const rootCauses = Object.entries(causeCounts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cause, count], idx) => ({
      rank: idx + 1,
      cause,
      count,
      percent: Number(((count / total) * 100).toFixed(1)),
      isTopThree: idx < 3,
    }));

  const topThree = rootCauses.slice(0, 3);
  const topThreeCount = topThree.reduce((sum, item) => sum + item.count, 0);
  const topThreePercent = Number(((topThreeCount / total) * 100).toFixed(1));

  const plants = Object.entries(plantCounts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, count]) => ({
      name,
      shortName: name.replace(/^Pune Plant \d+\s*-\s*/i, ''),
      count,
      percent: Number(((count / total) * 100).toFixed(1)),
    }));

  return {
    total,
    classified,
    uncertain,
    plants,
    rootCauses,
    topThree,
    topThreeCount,
    topThreePercent,
    severityBreakdown: severityCounts,
    safetyFlaggedCount,
    plantCauseMatrix,
    discrepancies,
    uncertainRecords,
  };
}

export function useDatasetAnalytics(records) {
  return useMemo(() => computeDatasetAnalytics(records), [records]);
}
