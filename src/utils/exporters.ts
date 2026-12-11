import {
  DatasetAnalytics,
  DatasetSourceInfo,
  EMPLOYEE_COLUMNS,
  EmployeeRecord,
} from '../types/hr';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFilteredCsv(
  records: EmployeeRecord[],
  filenamePrefix = 'AttritionLens_Filtered_Data'
) {
  const headerRow = EMPLOYEE_COLUMNS.join(',');
  const dataRows = records.map((rec) =>
    EMPLOYEE_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `${filenamePrefix}_${dateStamp}.csv`
  );
}

export function downloadStoryReport(
  analytics: DatasetAnalytics,
  sourceInfo: DatasetSourceInfo
) {
  const { kpis, story, byDepartment, byJobLevel, exitReasons } = analytics;
  const dateStamp = new Date().toISOString().slice(0, 10);
  const sourceLabel =
    sourceInfo.type === 'demo'
      ? 'Illustrative Demo Dataset (Non-Actual Sample Figures)'
      : `Uploaded File: ${sourceInfo.fileName}${
          sourceInfo.sheetName ? ` (Sheet: ${sourceInfo.sheetName})` : ''
        }`;

  const avgTenureStr =
    kpis.avgLeaverTenure !== null ? `${kpis.avgLeaverTenure.toFixed(1)} yrs` : 'N/A';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AttritionLens Story Report - ${escapeHtml(dateStamp)}</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f2744; background: #f8fafc; margin: 0; padding: 32px; line-height: 1.55; }
    .page { max-width: 920px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 36px 40px; }
    .header { border-bottom: 2px solid #0f2744; padding-bottom: 18px; margin-bottom: 24px; }
    .kicker { font-size: 12px; font-weight: 700; color: #0d9488; letter-spacing: 0.04em; text-transform: uppercase; margin: 0 0 6px 0; }
    h1 { font-size: 24px; margin: 0 0 8px 0; color: #0f2744; }
    .meta { font-size: 13px; color: #475569; margin: 0; }
    .banner { background: #f0fdfa; border: 1px solid #99f6e4; color: #115e59; padding: 10px 14px; border-radius: 6px; font-size: 13px; margin-bottom: 24px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; background: #f8fafc; }
    .kpi-label { font-size: 12px; color: #475569; margin: 0 0 4px 0; }
    .kpi-value { font-size: 22px; font-weight: 700; color: #0f2744; margin: 0; }
    h2 { font-size: 16px; color: #0f2744; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 26px 0 12px 0; }
    .headline-box { background: #0f2744; color: #ffffff; padding: 18px 20px; border-radius: 8px; margin-bottom: 20px; }
    .headline-box p { margin: 0; font-size: 17px; font-weight: 600; }
    .insight-item { margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #f1f5f9; }
    .insight-dim { font-weight: 700; color: #0f766e; font-size: 14px; }
    .action-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin-bottom: 12px; background: #ffffff; }
    .action-title { font-weight: 700; font-size: 15px; color: #0f2744; margin: 0 0 4px 0; }
    .action-meta { font-size: 12px; color: #475569; margin: 0 0 8px 0; }
    ul { margin: 6px 0 0 18px; padding: 0; }
    li { font-size: 13px; margin-bottom: 4px; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f1f5f9; color: #0f2744; font-weight: 600; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    .ethics { margin-top: 24px; font-size: 12px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px 14px; border-radius: 6px; }
    @media print { body { background: #ffffff; padding: 0; } .page { border: none; padding: 12px; } }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <p class="kicker">AttritionLens · HR Attrition Story Desk</p>
      <h1>Executive Attrition Storytelling Brief</h1>
      <p class="meta">Generated: ${escapeHtml(dateStamp)} · Scope: ${escapeHtml(story.scopeLabel)}</p>
    </div>

    <div class="banner">
      <strong>Data Source:</strong> ${escapeHtml(sourceLabel)} · Total Filtered Records: ${kpis.headcount}
    </div>

    <div class="kpis">
      <div class="kpi"><p class="kpi-label">Headcount</p><p class="kpi-value">${kpis.headcount}</p></div>
      <div class="kpi"><p class="kpi-label">Exits</p><p class="kpi-value">${kpis.exits}</p></div>
      <div class="kpi"><p class="kpi-label">Attrition Rate</p><p class="kpi-value">${kpis.attritionRate.toFixed(1)}%</p></div>
      <div class="kpi"><p class="kpi-label">Avg Leaver Tenure</p><p class="kpi-value">${escapeHtml(avgTenureStr)}</p></div>
    </div>

    <div class="headline-box">
      <p>${escapeHtml(story.headline)}</p>
    </div>

    <h2>1. Context</h2>
    <p>${escapeHtml(story.context)}</p>

    <h2>2. Calculated Insights (Associations Only)</h2>
    ${story.insights
      .map(
        (ins) =>
          `<div class="insight-item"><div class="insight-dim">${escapeHtml(
            ins.dimension
          )}</div><div>${escapeHtml(ins.finding)}</div></div>`
      )
      .join('')}

    <h2>3. Recommended HR Actions & Measurable Success Indicators</h2>
    ${story.actions
      .map(
        (act, idx) => `
      <div class="action-card">
        <p class="action-title">${idx + 1}. ${escapeHtml(act.title)}</p>
        <p class="action-meta">Owner: ${escapeHtml(act.owner)} · Target Window: ${escapeHtml(act.timeline)}</p>
        <p style="margin: 0 0 6px 0; font-size: 13px;">${escapeHtml(act.rationale)}</p>
        <strong style="font-size: 12px; color: #0f766e;">Measurable Success Indicators:</strong>
        <ul>${act.indicators.map((ind) => `<li>${escapeHtml(ind)}</li>`).join('')}</ul>
      </div>`
      )
      .join('')}

    <h2>4. Breakdown Tables (Active Slice)</h2>
    <table>
      <thead><tr><th>Department</th><th class="num">Headcount</th><th class="num">Exits</th><th class="num">Attrition Rate</th></tr></thead>
      <tbody>
        ${byDepartment
          .map(
            (d) =>
              `<tr><td>${escapeHtml(d.label)}</td><td class="num">${d.headcount}</td><td class="num">${d.exits}</td><td class="num">${d.attritionRate.toFixed(1)}%</td></tr>`
          )
          .join('')}
      </tbody>
    </table>

    <table style="margin-top: 18px;">
      <thead><tr><th>Job Level</th><th class="num">Headcount</th><th class="num">Exits</th><th class="num">Attrition Rate</th></tr></thead>
      <tbody>
        ${byJobLevel
          .map(
            (l) =>
              `<tr><td>${escapeHtml(l.label)}</td><td class="num">${l.headcount}</td><td class="num">${l.exits}</td><td class="num">${l.attritionRate.toFixed(1)}%</td></tr>`
          )
          .join('')}
      </tbody>
    </table>

    ${
      exitReasons.length > 0
        ? `<table style="margin-top: 18px;">
      <thead><tr><th>Exit Reason</th><th class="num">Exits</th><th class="num">Share of Exits</th></tr></thead>
      <tbody>
        ${exitReasons
          .map(
            (r) =>
              `<tr><td>${escapeHtml(r.reason)}</td><td class="num">${r.count}</td><td class="num">${r.sharePct.toFixed(1)}%</td></tr>`
          )
          .join('')}
      </tbody>
    </table>`
        : ''
    }

    <div class="ethics">${escapeHtml(story.ethicsNote)}</div>
  </div>
</body>
</html>`;

  triggerDownload(
    new Blob([html], { type: 'text/html;charset=utf-8;' }),
    `AttritionLens_Story_Report_${dateStamp}.html`
  );
}
