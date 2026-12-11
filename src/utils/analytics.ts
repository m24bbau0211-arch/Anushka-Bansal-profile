import {
  DatasetAnalytics,
  EmployeeRecord,
  FilterState,
  GroupRateItem,
  ReasonCountItem,
  RecommendedAction,
  StoryReport,
} from '../types/hr';

function mean(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

function median(values: (number | null)[]): number | null {
  const valid = values
    .filter((v): v is number => v !== null && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 !== 0
    ? valid[mid]
    : (valid[mid - 1] + valid[mid]) / 2;
}

function rate(exits: number, total: number): number {
  return total > 0 ? (exits / total) * 100 : 0;
}

function fmtPct(val: number): string {
  return `${val.toFixed(1)}%`;
}

function fmtNum(val: number | null, decimals = 1, fallback = 'N/A'): string {
  return val !== null && Number.isFinite(val) ? val.toFixed(decimals) : fallback;
}

export function filterEmployees(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((rec) => {
    if (filters.department !== 'All' && rec.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && rec.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && rec.Location !== filters.location) {
      return false;
    }
    return true;
  });
}

function groupAttritionRates(
  records: EmployeeRecord[],
  accessor: (rec: EmployeeRecord) => string
): GroupRateItem[] {
  const buckets = new Map<string, { headcount: number; exits: number }>();

  for (const rec of records) {
    const key = accessor(rec) || 'Unspecified';
    const current = buckets.get(key) ?? { headcount: 0, exits: 0 };
    current.headcount += 1;
    if (rec.Attrition === 'Yes') {
      current.exits += 1;
    }
    buckets.set(key, current);
  }

  return Array.from(buckets.entries())
    .map(([label, stats]) => ({
      label,
      headcount: stats.headcount,
      exits: stats.exits,
      attritionRate: rate(stats.exits, stats.headcount),
    }))
    .sort((a, b) => {
      if (b.attritionRate !== a.attritionRate) {
        return b.attritionRate - a.attritionRate;
      }
      return b.exits - a.exits;
    });
}

function buildReasonBreakdown(
  leavers: EmployeeRecord[],
  accessor: (rec: EmployeeRecord) => string
): ReasonCountItem[] {
  if (leavers.length === 0) return [];
  const counts = new Map<string, number>();

  for (const rec of leavers) {
    const key = accessor(rec).trim() || 'Unspecified';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: (count / leavers.length) * 100,
    }))
    .sort((a, b) => b.count - a.count);
}

function buildScopeLabel(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  return parts.length > 0 ? parts.join(' | ') : 'All Departments, Job Levels, and Locations';
}

function buildStory(
  records: EmployeeRecord[],
  filters: FilterState,
  analytics: Omit<DatasetAnalytics, 'story'>
): StoryReport {
  const scopeLabel = buildScopeLabel(filters);
  const { kpis, byDepartment, byJobLevel, exitReasons, driverAverages } = analytics;

  if (kpis.headcount === 0) {
    return {
      headline: 'No employees match the current filter selection',
      scopeLabel,
      context:
        'Your active combination of Department, Job Level, and Location filters returned 0 employee records. Clear or broaden one or more filters to evaluate attrition patterns.',
      insights: [],
      actions: [],
      ethicsNote:
        'Ethical Analytics Guardrail: AttritionLens excludes Gender and Age from action targeting to prevent demographic bias.',
    };
  }

  if (kpis.exits === 0) {
    return {
      headline: `Zero recorded exits across ${kpis.headcount} selected employees`,
      scopeLabel,
      context: `Within the current selection (${scopeLabel}), there are ${kpis.headcount} employees and 0 recorded exits (0.0% attrition rate). While no departures occurred in this slice, monitoring workload, satisfaction, manager ratings, and promotion intervals supports proactive retention.`,
      insights: [
        {
          dimension: 'Overtime Exposure',
          finding: `${driverAverages.overtimeYesCount} of ${kpis.headcount} employees (${fmtPct(
            rate(driverAverages.overtimeYesCount, kpis.headcount)
          )}) report overtime, with 0 exits recorded in this slice.`,
        },
        {
          dimension: 'Engagement & Management',
          finding: `Retained employees report an average Job Satisfaction of ${fmtNum(
            driverAverages.jobSatRetained
          )}/5 and Manager Rating of ${fmtNum(driverAverages.managerRetained)}/5.`,
        },
        {
          dimension: 'High-Performer Retention',
          finding: `All ${kpis.highPerformerTotal} high performers (Performance Rating 4 or 5) in this slice are currently retained (0.0% attrition).`,
        },
      ],
      actions: [
        {
          title: 'Sustain Workload Balance & Preventive Check-Ins',
          rationale: `Monitor the ${driverAverages.overtimeYesCount} employees working overtime in this zero-attrition segment before fatigue accumulates.`,
          owner: 'HR Business Partner & Department Leads',
          timeline: 'Quarterly Pulse (Next 90 Days)',
          indicators: [
            'Maintain attrition rate below 5.0% over the next two quarters',
            'Keep overtime incidence among active staff under 25% or ensure compensatory time-off compliance',
          ],
        },
        {
          title: 'Protect Career Velocity for Long-Tenure Staff',
          rationale: `Track employees approaching ${driverAverages.stalledPromoCount > 0 ? `${driverAverages.stalledPromoCount} peers with 3+ years since promotion` : 'multi-year intervals without role progression'}.`,
          owner: 'Talent Management & Compensation Lead',
          timeline: 'Bi-annual Talent Review',
          indicators: [
            '100% of employees with 3+ years since promotion complete a documented career growth review',
            'Maintain high-performer retention at or above 95%',
          ],
        },
        {
          title: 'Standardize Manager Feedback Cadence',
          rationale: `Preserve strong manager alignment (current average rating ${fmtNum(
            driverAverages.managerRetained
          )}/5) through structured 1:1 coaching.`,
          owner: 'People Operations & L&D',
          timeline: 'Ongoing Monthly Cadence',
          indicators: [
            'Achieve 90%+ participation in structured monthly 1:1 check-ins',
            'Sustain average Job Satisfaction at or above 3.8/5 across pulse surveys',
          ],
        },
      ],
      ethicsNote:
        'Ethical Analytics Guardrail: Findings describe statistical associations only, not proven causation. Gender and Age are never used to recommend action against individuals.',
    };
  }

  // Build Headline from calculated observations
  const topDept = byDepartment[0];
  const topLevel = byJobLevel[0];
  const topReason = exitReasons[0];

  const signalScores: {
    key: 'overtime' | 'satisfaction' | 'manager' | 'promotion' | 'ctc' | 'tenure' | 'highPerf';
    gap: number;
    label: string;
  }[] = [
    {
      key: 'overtime',
      gap: driverAverages.overtimeYesRate - driverAverages.overtimeNoRate,
      label: 'overtime workload',
    },
    {
      key: 'satisfaction',
      gap: driverAverages.lowSatRate - driverAverages.highSatRate,
      label: 'low job satisfaction',
    },
    {
      key: 'manager',
      gap: driverAverages.lowManagerRate - driverAverages.highManagerRate,
      label: 'lower manager ratings',
    },
    {
      key: 'promotion',
      gap: driverAverages.stalledPromoRate - driverAverages.recentPromoRate,
      label: 'longer promotion intervals',
    },
    {
      key: 'ctc',
      gap: driverAverages.belowMedianCtcRate - driverAverages.aboveMedianCtcRate,
      label: 'below-median CTC positioning',
    },
    {
      key: 'tenure',
      gap: driverAverages.earlyTenureRate - driverAverages.establishedTenureRate,
      label: 'early-tenure exits (<2 yrs)',
    },
    {
      key: 'highPerf',
      gap: kpis.highPerformerAttritionRate - kpis.attritionRate,
      label: 'high-performer turnover',
    },
  ];

  const strongestSignal = [...signalScores].sort((a, b) => b.gap - a.gap)[0];

  let headline = '';
  if (filters.department === 'All' && topDept && byDepartment.length > 1) {
    headline = `${topDept.label} leads attrition at ${fmtPct(topDept.attritionRate)}, strongly associated with ${strongestSignal.label}`;
  } else if (filters.jobLevel === 'All' && topLevel && byJobLevel.length > 1) {
    headline = `${topLevel.label} roles show ${fmtPct(topLevel.attritionRate)} attrition, linked with ${strongestSignal.label}`;
  } else {
    headline = `${fmtPct(kpis.attritionRate)} attrition (${kpis.exits} of ${kpis.headcount}) shows strongest association with ${strongestSignal.label}`;
  }

  const context = `Across ${scopeLabel}, ${kpis.exits} of ${kpis.headcount} employees exited, yielding an attrition rate of ${fmtPct(
    kpis.attritionRate
  )} with an average leaver tenure of ${fmtNum(kpis.avgLeaverTenure)} years${
    kpis.avgRetainedTenure !== null
      ? ` (compared to ${fmtNum(kpis.avgRetainedTenure)} years among retained staff)`
      : ''
  }.${
    topReason
      ? ` The most frequently recorded exit reason is "${topReason.reason}" (${topReason.count} exits, ${fmtPct(
          topReason.sharePct
        )} of departures).`
      : ''
  }`;

  // 7 Required Analytical Dimensions (purely calculated, strictly associative, zero gender/age actioning)
  const insights: { dimension: string; finding: string }[] = [
    {
      dimension: 'Overtime Workload',
      finding:
        driverAverages.overtimeYesCount > 0 && driverAverages.overtimeNoCount > 0
          ? `Employees working overtime exhibit an observed attrition rate of ${fmtPct(
              driverAverages.overtimeYesRate
            )} (${driverAverages.overtimeYesExits}/${driverAverages.overtimeYesCount}), compared to ${fmtPct(
              driverAverages.overtimeNoRate
            )} (${driverAverages.overtimeNoExits}/${driverAverages.overtimeNoCount}) among non-overtime peers. Overtime employees account for ${fmtPct(
              driverAverages.leaverShareOvertime
            )} of all exits.`
          : `All selected employees fall into a single overtime category (${
              driverAverages.overtimeYesCount > 0 ? 'Overtime: Yes' : 'Overtime: No'
            }) with an observed attrition rate of ${fmtPct(kpis.attritionRate)}.`,
    },
    {
      dimension: 'Job Satisfaction',
      finding: `Leavers average ${fmtNum(
        driverAverages.jobSatLeavers
      )}/5 in Job Satisfaction versus ${fmtNum(
        driverAverages.jobSatRetained
      )}/5 for retained staff. Low satisfaction (1–2/5) is associated with ${fmtPct(
        driverAverages.lowSatRate
      )} attrition (n=${driverAverages.lowSatCount}), compared to ${fmtPct(
        driverAverages.highSatRate
      )} where satisfaction is 4–5/5 (n=${driverAverages.highSatCount}).`,
    },
    {
      dimension: 'Manager Rating',
      finding: `Average Manager Rating among leavers is ${fmtNum(
        driverAverages.managerLeavers
      )}/5 versus ${fmtNum(
        driverAverages.managerRetained
      )}/5 for retained employees. Teams with Manager Rating below 3.0 show ${fmtPct(
        driverAverages.lowManagerRate
      )} attrition (n=${driverAverages.lowManagerCount}), compared to ${fmtPct(
        driverAverages.highManagerRate
      )} at 3.0 or above (n=${driverAverages.highManagerCount}).`,
    },
    {
      dimension: 'Annual CTC (Lakh)',
      finding: `Leavers earned an average Annual CTC of ₹${fmtNum(
        driverAverages.ctcLeavers
      )}L versus ₹${fmtNum(
        driverAverages.ctcRetained
      )}L for retained employees (slice median ₹${fmtNum(
        driverAverages.medianCtc
      )}L). Employees below the slice median CTC experienced ${fmtPct(
        driverAverages.belowMedianCtcRate
      )} attrition versus ${fmtPct(
        driverAverages.aboveMedianCtcRate
      )} at or above median.`,
    },
    {
      dimension: 'Tenure Distribution',
      finding: `Leavers exited at an average tenure of ${fmtNum(
        kpis.avgLeaverTenure
      )} years. Early-tenure employees (<2 years) show ${fmtPct(
        driverAverages.earlyTenureRate
      )} attrition (n=${driverAverages.earlyTenureCount}), compared to ${fmtPct(
        driverAverages.establishedTenureRate
      )} among staff with 2+ years of tenure (n=${driverAverages.establishedTenureCount}).`,
    },
    {
      dimension: 'Years Since Promotion',
      finding: `Leavers averaged ${fmtNum(
        driverAverages.promoYearsLeavers
      )} years since last promotion versus ${fmtNum(
        driverAverages.promoYearsRetained
      )} years for retained staff. Employees at 3+ years without promotion show ${fmtPct(
        driverAverages.stalledPromoRate
      )} attrition (n=${driverAverages.stalledPromoCount}) versus ${fmtPct(
        driverAverages.recentPromoRate
      )} under 3 years (n=${driverAverages.recentPromoCount}).`,
    },
    {
      dimension: 'High-Performer Departures (Rating 4–5)',
      finding: `${kpis.highPerformerExits} of ${kpis.highPerformerTotal} high performers (Performance Rating 4 or 5) exited, representing a ${fmtPct(
        kpis.highPerformerAttritionRate
      )} attrition rate among top talent and accounting for ${fmtPct(
        kpis.highPerformerShareOfExits
      )} of all recorded exits in this view.`,
    },
  ];

  // Dynamically pick top 3 practical HR actions grounded in the strongest calculated operational gaps
  const candidateActions: { score: number; action: RecommendedAction }[] = [
    {
      score: Math.max(1, driverAverages.overtimeYesRate - driverAverages.overtimeNoRate),
      action: {
        title: 'Rebalance Workload & Overtime Caps in High-Exposure Teams',
        rationale: `Overtime staff currently show ${fmtPct(
          driverAverages.overtimeYesRate
        )} attrition versus ${fmtPct(
          driverAverages.overtimeNoRate
        )} for non-overtime staff, representing ${fmtPct(
          driverAverages.leaverShareOvertime
        )} of departures.`,
        owner: 'Department Heads & Workforce Planning',
        timeline: '30–90 Days',
        indicators: [
          `Reduce overtime-cohort attrition rate from ${fmtPct(
            driverAverages.overtimeYesRate
          )} toward the non-overtime baseline (${fmtPct(driverAverages.overtimeNoRate)}) within 2 quarters`,
          `Cap consecutive weekly overtime sprints and reduce overtime headcount share below 25%`,
          'Achieve ≥0.5-point improvement in Work-Life Balance pulse scores in affected units',
        ],
      },
    },
    {
      score: Math.max(0.8, driverAverages.stalledPromoRate - driverAverages.recentPromoRate),
      action: {
        title: 'Clear Promotion Bottlenecks & Publish Transparent Career Milestones',
        rationale: `Employees with 3+ years since promotion exhibit ${fmtPct(
          driverAverages.stalledPromoRate
        )} attrition compared to ${fmtPct(
          driverAverages.recentPromoRate
        )} for recently promoted peers.`,
        owner: 'Talent Management & Compensation Committee',
        timeline: '60–120 Days',
        indicators: [
          `Complete formal career-pathing and readiness reviews for 100% of the ${driverAverages.stalledPromoCount} employees at 3+ years since promotion`,
          `Reduce stalled-progression cohort attrition from ${fmtPct(
            driverAverages.stalledPromoRate
          )} by at least 5 percentage points over 2 quarters`,
          'Track internal mobility fill rate (target ≥25% of mid/senior openings filled internally)',
        ],
      },
    },
    {
      score: Math.max(0.7, driverAverages.lowManagerRate - driverAverages.highManagerRate),
      action: {
        title: 'Launch Targeted Manager Coaching & Structured 1:1 Enablement',
        rationale: `Teams with Manager Ratings below 3.0 show ${fmtPct(
          driverAverages.lowManagerRate
        )} attrition versus ${fmtPct(
          driverAverages.highManagerRate
        )} where ratings are 3.0+, while low Job Satisfaction (1–2/5) tracks ${fmtPct(
          driverAverages.lowSatRate
        )} attrition.`,
        owner: 'People Operations & L&D',
        timeline: '45–90 Days',
        indicators: [
          `Enroll 100% of managers below 3.0 rating (covering ${driverAverages.lowManagerCount} team members) in coaching and feedback calibration`,
          `Raise low-satisfaction cohort average above 3.2/5 within two quarterly pulse cycles`,
          'Achieve ≥90% documented monthly 1:1 check-in adherence',
        ],
      },
    },
    {
      score: Math.max(0.6, driverAverages.belowMedianCtcRate - driverAverages.aboveMedianCtcRate),
      action: {
        title: 'Conduct Market Compensation & Pay-Parity Benchmarking',
        rationale: `Leavers averaged ₹${fmtNum(
          driverAverages.ctcLeavers
        )}L CTC versus ₹${fmtNum(
          driverAverages.ctcRetained
        )}L for retained employees, with below-median CTC staff exiting at ${fmtPct(
          driverAverages.belowMedianCtcRate
        )}.`,
        owner: 'Total Rewards & Finance',
        timeline: '60 Days',
        indicators: [
          'Audit 100% of below-median CTC roles in high-attrition departments against external comp bands',
          `Close verified compa-ratio gaps below 0.90 and track voluntary "Compensation" exits down by ≥30%`,
          `Reduce below-median CTC attrition from ${fmtPct(
            driverAverages.belowMedianCtcRate
          )} toward ${fmtPct(driverAverages.aboveMedianCtcRate)}`,
        ],
      },
    },
    {
      score: Math.max(0.5, kpis.highPerformerAttritionRate - kpis.attritionRate + 4),
      action: {
        title: 'Run Stay Interviews & Retention Recognition for High Performers',
        rationale: `${kpis.highPerformerExits} high performers (Rating 4–5) exited (${fmtPct(
          kpis.highPerformerAttritionRate
        )} rate), accounting for ${fmtPct(
          kpis.highPerformerShareOfExits
        )} of total exits in this selection.`,
        owner: 'HR Head & Business Unit Leaders',
        timeline: 'Immediate (Next 30 Days)',
        indicators: [
          `Conduct structured stay interviews with 100% of active Rating 4–5 employees (${
            kpis.highPerformerTotal - kpis.highPerformerExits
          } staff)`,
          `Reduce high-performer attrition from ${fmtPct(
            kpis.highPerformerAttritionRate
          )} to ≤10.0% over the next 2 quarters`,
          'Assign stretch projects, skill-training hours, or retention milestones within 45 days of stay interview',
        ],
      },
    },
    {
      score: Math.max(0.4, driverAverages.earlyTenureRate - driverAverages.establishedTenureRate),
      action: {
        title: 'Strengthen 90-Day Onboarding & Early-Tenure Buddy Support',
        rationale: `Early-tenure employees (<2 years) show ${fmtPct(
          driverAverages.earlyTenureRate
        )} attrition compared to ${fmtPct(
          driverAverages.establishedTenureRate
        )} among staff with 2+ years of tenure.`,
        owner: 'Talent Acquisition & Onboarding Team',
        timeline: '30–60 Days',
        indicators: [
          `Reduce <2-year tenure attrition from ${fmtPct(
            driverAverages.earlyTenureRate
          )} by at least 4 percentage points in two quarters`,
          'Achieve 100% completion of 30/60/90-day role clarity and manager alignment check-ins',
          'Raise first-year Job Satisfaction score to ≥3.8/5',
        ],
      },
    },
  ];

  const topActions = candidateActions
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.action);

  return {
    headline,
    scopeLabel,
    context,
    insights,
    actions: topActions,
    ethicsNote:
      'Methodological & Ethical Note: All insights report observed statistical associations within the active filtered dataset—not proven causation. Demographic attributes (Gender, Age) are strictly excluded from targeting or recommending action against individuals.',
  };
}

export function computeAnalytics(
  records: EmployeeRecord[],
  filters: FilterState
): DatasetAnalytics {
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const retained = records.filter((r) => r.Attrition === 'No');

  const headcount = records.length;
  const exits = leavers.length;
  const attritionRate = rate(exits, headcount);

  const highPerformers = records.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const highPerformerLeavers = highPerformers.filter((r) => r.Attrition === 'Yes');

  const kpis = {
    headcount,
    exits,
    retained: retained.length,
    attritionRate,
    avgLeaverTenure: mean(leavers.map((r) => r.Tenure_Years)),
    avgRetainedTenure: mean(retained.map((r) => r.Tenure_Years)),
    highPerformerExits: highPerformerLeavers.length,
    highPerformerTotal: highPerformers.length,
    highPerformerAttritionRate: rate(highPerformerLeavers.length, highPerformers.length),
    highPerformerShareOfExits: rate(highPerformerLeavers.length, exits),
  };

  const byDepartment = groupAttritionRates(records, (r) => r.Department);
  const byJobLevel = groupAttritionRates(records, (r) => r.Job_Level);
  const byLocation = groupAttritionRates(records, (r) => r.Location);
  const exitReasons = buildReasonBreakdown(leavers, (r) => r.Exit_Reason);
  const exitTypes = buildReasonBreakdown(leavers, (r) => r.Exit_Type);

  const otYes = records.filter((r) => r.Overtime === 'Yes');
  const otYesExits = otYes.filter((r) => r.Attrition === 'Yes');
  const otNo = records.filter((r) => r.Overtime === 'No');
  const otNoExits = otNo.filter((r) => r.Attrition === 'Yes');

  const lowSat = records.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction <= 2
  );
  const highSat = records.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction >= 4
  );

  const lowManager = records.filter(
    (r) => r.Manager_Rating !== null && r.Manager_Rating < 3.0
  );
  const highManager = records.filter(
    (r) => r.Manager_Rating !== null && r.Manager_Rating >= 3.0
  );

  const medianCtc = median(records.map((r) => r.Annual_CTC_Lakh));
  const belowMedCtc =
    medianCtc !== null
      ? records.filter(
          (r) => r.Annual_CTC_Lakh !== null && r.Annual_CTC_Lakh < medianCtc
        )
      : [];
  const aboveMedCtc =
    medianCtc !== null
      ? records.filter(
          (r) => r.Annual_CTC_Lakh !== null && r.Annual_CTC_Lakh >= medianCtc
        )
      : [];

  const earlyTenure = records.filter(
    (r) => r.Tenure_Years !== null && r.Tenure_Years < 2.0
  );
  const estTenure = records.filter(
    (r) => r.Tenure_Years !== null && r.Tenure_Years >= 2.0
  );

  const stalledPromo = records.filter(
    (r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion >= 3.0
  );
  const recentPromo = records.filter(
    (r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion < 3.0
  );

  const driverAverages = {
    overtimeYesRate: rate(otYesExits.length, otYes.length),
    overtimeYesCount: otYes.length,
    overtimeYesExits: otYesExits.length,
    overtimeNoRate: rate(otNoExits.length, otNo.length),
    overtimeNoCount: otNo.length,
    overtimeNoExits: otNoExits.length,
    leaverShareOvertime: rate(otYesExits.length, exits),
    jobSatLeavers: mean(leavers.map((r) => r.Job_Satisfaction)),
    jobSatRetained: mean(retained.map((r) => r.Job_Satisfaction)),
    lowSatRate: rate(
      lowSat.filter((r) => r.Attrition === 'Yes').length,
      lowSat.length
    ),
    lowSatCount: lowSat.length,
    highSatRate: rate(
      highSat.filter((r) => r.Attrition === 'Yes').length,
      highSat.length
    ),
    highSatCount: highSat.length,
    managerLeavers: mean(leavers.map((r) => r.Manager_Rating)),
    managerRetained: mean(retained.map((r) => r.Manager_Rating)),
    lowManagerRate: rate(
      lowManager.filter((r) => r.Attrition === 'Yes').length,
      lowManager.length
    ),
    lowManagerCount: lowManager.length,
    highManagerRate: rate(
      highManager.filter((r) => r.Attrition === 'Yes').length,
      highManager.length
    ),
    highManagerCount: highManager.length,
    ctcLeavers: mean(leavers.map((r) => r.Annual_CTC_Lakh)),
    ctcRetained: mean(retained.map((r) => r.Annual_CTC_Lakh)),
    medianCtc,
    belowMedianCtcRate: rate(
      belowMedCtc.filter((r) => r.Attrition === 'Yes').length,
      belowMedCtc.length
    ),
    aboveMedianCtcRate: rate(
      aboveMedCtc.filter((r) => r.Attrition === 'Yes').length,
      aboveMedCtc.length
    ),
    earlyTenureRate: rate(
      earlyTenure.filter((r) => r.Attrition === 'Yes').length,
      earlyTenure.length
    ),
    earlyTenureCount: earlyTenure.length,
    establishedTenureRate: rate(
      estTenure.filter((r) => r.Attrition === 'Yes').length,
      estTenure.length
    ),
    establishedTenureCount: estTenure.length,
    promoYearsLeavers: mean(leavers.map((r) => r.Years_Since_Promotion)),
    promoYearsRetained: mean(retained.map((r) => r.Years_Since_Promotion)),
    stalledPromoRate: rate(
      stalledPromo.filter((r) => r.Attrition === 'Yes').length,
      stalledPromo.length
    ),
    stalledPromoCount: stalledPromo.length,
    recentPromoRate: rate(
      recentPromo.filter((r) => r.Attrition === 'Yes').length,
      recentPromo.length
    ),
    recentPromoCount: recentPromo.length,
    wlbLeavers: mean(leavers.map((r) => r.Work_Life_Balance)),
    wlbRetained: mean(retained.map((r) => r.Work_Life_Balance)),
    trainingLeavers: mean(leavers.map((r) => r.Training_Hours)),
    trainingRetained: mean(retained.map((r) => r.Training_Hours)),
  };

  const base = {
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    exitReasons,
    exitTypes,
    driverAverages,
  };

  return {
    ...base,
    story: buildStory(records, filters, base),
  };
}
