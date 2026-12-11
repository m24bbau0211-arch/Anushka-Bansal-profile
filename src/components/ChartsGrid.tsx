import React, { useMemo } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ChartOptions,
  Legend,
  LinearScale,
  Plugin,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { DatasetAnalytics } from '../types/hr';
import { DashboardTheme } from '../theme/themes';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const barValueLabelsPlugin: Plugin<'bar'> = {
  id: 'barValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx, options } = chart;
    const isHorizontal = options.indexAxis === 'y';

    chart.data.datasets.forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      if (meta.hidden) return;

      meta.data.forEach((element, index) => {
        const rawValue = dataset.data[index];
        if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) return;

        const labelText = `${rawValue.toFixed(1)}%`;
        ctx.save();
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#0f2744';

        if (isHorizontal) {
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, element.x + 6, element.y);
        } else {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(labelText, element.x, element.y - 4);
        }
        ctx.restore();
      });
    });
  },
};

interface ChartsGridProps {
  analytics: DatasetAnalytics;
  theme: DashboardTheme;
  activeDepartment: string;
  activeJobLevel: string;
  onSelectDepartment: (department: string) => void;
  onSelectJobLevel: (jobLevel: string) => void;
}

export const ChartsGrid: React.FC<ChartsGridProps> = ({
  analytics,
  theme,
  activeDepartment,
  activeJobLevel,
  onSelectDepartment,
  onSelectJobLevel,
}) => {
  const { byDepartment, byJobLevel, exitReasons, driverAverages, kpis } = analytics;

  const deptTakeaway = useMemo(() => {
    if (byDepartment.length === 0) return 'No department records available in the active selection.';
    if (kpis.exits === 0) return `All ${byDepartment.length} department group(s) show 0.0% attrition in this selection.`;
    const top = byDepartment[0];
    const bottom = byDepartment[byDepartment.length - 1];
    if (byDepartment.length === 1) {
      return `${top.label} records ${top.attritionRate.toFixed(1)}% attrition (${top.exits} of ${top.headcount} employees).`;
    }
    return `${top.label} records the highest attrition at ${top.attritionRate.toFixed(1)}% (${top.exits}/${top.headcount}), compared to ${bottom.label} at ${bottom.attritionRate.toFixed(1)}%.`;
  }, [byDepartment, kpis.exits]);

  const levelTakeaway = useMemo(() => {
    if (byJobLevel.length === 0) return 'No job-level records available in the active selection.';
    if (kpis.exits === 0) return `All ${byJobLevel.length} job-level band(s) show 0.0% attrition in this selection.`;
    const top = byJobLevel[0];
    const bottom = byJobLevel[byJobLevel.length - 1];
    if (byJobLevel.length === 1) {
      return `${top.label} shows ${top.attritionRate.toFixed(1)}% attrition (${top.exits} exits across ${top.headcount} roles).`;
    }
    return `${top.label} leads exit rate at ${top.attritionRate.toFixed(1)}% (${top.exits}/${top.headcount}), versus ${bottom.attritionRate.toFixed(1)}% in ${bottom.label}.`;
  }, [byJobLevel, kpis.exits]);

  const reasonTakeaway = useMemo(() => {
    if (exitReasons.length === 0) return 'Exit reason breakdown appears when at least one selected employee has Attrition = Yes.';
    const top = exitReasons[0];
    const second = exitReasons[1];
    if (!second) {
      return `"${top.reason}" accounts for all ${top.count} recorded exit(s) in this selection.`;
    }
    return `"${top.reason}" (${top.sharePct.toFixed(1)}%) and "${second.reason}" (${second.sharePct.toFixed(1)}%) represent ${(top.sharePct + second.sharePct).toFixed(1)}% of exits.`;
  }, [exitReasons]);

  const driverTakeaway = useMemo(() => {
    if (kpis.headcount === 0) return 'No workforce records available to compare operational driver cohorts.';
    const pairs = [
      { label: 'Overtime exposure', gap: driverAverages.overtimeYesRate - driverAverages.overtimeNoRate, high: driverAverages.overtimeYesRate, base: driverAverages.overtimeNoRate },
      { label: 'Low job satisfaction (1–2)', gap: driverAverages.lowSatRate - driverAverages.highSatRate, high: driverAverages.lowSatRate, base: driverAverages.highSatRate },
      { label: 'Lower manager rating (<3.0)', gap: driverAverages.lowManagerRate - driverAverages.highManagerRate, high: driverAverages.lowManagerRate, base: driverAverages.highManagerRate },
      { label: 'Promotion gap (3+ yrs)', gap: driverAverages.stalledPromoRate - driverAverages.recentPromoRate, high: driverAverages.stalledPromoRate, base: driverAverages.recentPromoRate },
      { label: 'Early tenure (<2 yrs)', gap: driverAverages.earlyTenureRate - driverAverages.establishedTenureRate, high: driverAverages.earlyTenureRate, base: driverAverages.establishedTenureRate },
    ].sort((a, b) => b.gap - a.gap);
    const top = pairs[0];
    if (top.gap <= 0) {
      return 'Higher-risk exposure bands do not exceed baseline attrition rates in the current slice.';
    }
    return `${top.label} shows the widest observed gap (+${top.gap.toFixed(1)} pts: ${top.high.toFixed(1)}% vs ${top.base.toFixed(1)}% baseline).`;
  }, [driverAverages, kpis.headcount]);

  const deptChartData = useMemo(() => {
    const maxRate = byDepartment.length > 0 ? byDepartment[0].attritionRate : 0;
    return {
      labels: byDepartment.map((d) => d.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: byDepartment.map((d) => Number(d.attritionRate.toFixed(1))),
          backgroundColor: byDepartment.map((d) =>
            activeDepartment === d.label ||
            (activeDepartment === 'All' && d.attritionRate === maxRate && maxRate > 0)
              ? theme.accentChart
              : theme.primaryChart
          ),
          borderRadius: 6,
          barPercentage: 0.58,
          categoryPercentage: 0.78,
        },
      ],
    };
  }, [byDepartment, activeDepartment, theme]);

  const deptChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxVal = Math.max(20, ...byDepartment.map((d) => d.attritionRate));
    const suggestedMax = Math.min(100, Math.ceil((maxVal + 8) / 10) * 10);
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22, right: 8, left: 0, bottom: 0 } },
      onHover: (event, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (target) {
          target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      onClick: (_event, elements) => {
        if (elements.length === 0) return;
        const idx = elements[0].index;
        const clicked = byDepartment[idx];
        if (clicked) {
          onSelectDepartment(
            activeDepartment === clicked.label ? 'All' : clicked.label
          );
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#09172b',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'JetBrains Mono', size: 12 },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const item = byDepartment[ctx.dataIndex];
              if (!item) return '';
              return `Attrition: ${item.attritionRate.toFixed(1)}% (${item.exits} exits / ${item.headcount} staff)`;
            },
            afterLabel: () => 'Click bar to toggle Department filter',
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#334155',
            font: { family: 'DM Sans', size: 12, weight: 500 },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax,
          grid: { color: '#e2e8f0' },
          ticks: {
            color: '#64748b',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (val) => `${val}%`,
          },
        },
      },
    };
  }, [byDepartment, activeDepartment, onSelectDepartment]);

  const levelChartData = useMemo(() => {
    const maxRate = byJobLevel.length > 0 ? byJobLevel[0].attritionRate : 0;
    return {
      labels: byJobLevel.map((l) => l.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: byJobLevel.map((l) => Number(l.attritionRate.toFixed(1))),
          backgroundColor: byJobLevel.map((l) =>
            activeJobLevel === l.label ||
            (activeJobLevel === 'All' && l.attritionRate === maxRate && maxRate > 0)
              ? theme.accentChart
              : theme.secondaryChart
          ),
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.78,
        },
      ],
    };
  }, [byJobLevel, activeJobLevel, theme]);

  const levelChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxVal = Math.max(20, ...byJobLevel.map((l) => l.attritionRate));
    const suggestedMax = Math.min(100, Math.ceil((maxVal + 10) / 10) * 10);
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 6, right: 48, left: 4, bottom: 0 } },
      onHover: (event, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (target) {
          target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      onClick: (_event, elements) => {
        if (elements.length === 0) return;
        const idx = elements[0].index;
        const clicked = byJobLevel[idx];
        if (clicked) {
          onSelectJobLevel(
            activeJobLevel === clicked.label ? 'All' : clicked.label
          );
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#09172b',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'JetBrains Mono', size: 12 },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const item = byJobLevel[ctx.dataIndex];
              if (!item) return '';
              return `Attrition: ${item.attritionRate.toFixed(1)}% (${item.exits} exits / ${item.headcount} staff)`;
            },
            afterLabel: () => 'Click bar to toggle Job Level filter',
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          suggestedMax,
          grid: { color: '#e2e8f0' },
          ticks: {
            color: '#64748b',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (val) => `${val}%`,
          },
        },
        y: {
          grid: { display: false },
          ticks: {
            color: '#334155',
            font: { family: 'DM Sans', size: 12, weight: 500 },
          },
        },
      },
    };
  }, [byJobLevel, activeJobLevel, onSelectJobLevel]);

  const reasonChartData = useMemo(() => {
    return {
      labels: exitReasons.map((r) => r.reason),
      datasets: [
        {
          label: 'Exits',
          data: exitReasons.map((r) => r.count),
          backgroundColor: exitReasons.map(
            (_, idx) => theme.doughnutPalette[idx % theme.doughnutPalette.length]
          ),
          borderColor: '#ffffff',
          borderWidth: 2,
          hoverOffset: 5,
        },
      ],
    };
  }, [exitReasons, theme]);

  const reasonChartOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#09172b',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'JetBrains Mono', size: 12 },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const item = exitReasons[ctx.dataIndex];
              if (!item) return '';
              return `${item.count} exits (${item.sharePct.toFixed(1)}% of departures)`;
            },
          },
        },
      },
    }),
    [exitReasons]
  );

  const driverComparisonData = useMemo(() => {
    return {
      labels: [
        'Overtime (Yes vs No)',
        'Satisfaction (1–2 vs 4–5)',
        'Manager (<3.0 vs ≥3.0)',
        'Promo Gap (≥3y vs <3y)',
        'Tenure (<2y vs ≥2y)',
      ],
      datasets: [
        {
          label: 'Higher-Risk Exposure Band',
          data: [
            Number(driverAverages.overtimeYesRate.toFixed(1)),
            Number(driverAverages.lowSatRate.toFixed(1)),
            Number(driverAverages.lowManagerRate.toFixed(1)),
            Number(driverAverages.stalledPromoRate.toFixed(1)),
            Number(driverAverages.earlyTenureRate.toFixed(1)),
          ],
          backgroundColor: theme.accentChart,
          borderRadius: 5,
          barPercentage: 0.72,
          categoryPercentage: 0.72,
        },
        {
          label: 'Baseline / Comparison Band',
          data: [
            Number(driverAverages.overtimeNoRate.toFixed(1)),
            Number(driverAverages.highSatRate.toFixed(1)),
            Number(driverAverages.highManagerRate.toFixed(1)),
            Number(driverAverages.recentPromoRate.toFixed(1)),
            Number(driverAverages.establishedTenureRate.toFixed(1)),
          ],
          backgroundColor: theme.primaryChart,
          borderRadius: 5,
          barPercentage: 0.72,
          categoryPercentage: 0.72,
        },
      ],
    };
  }, [driverAverages, theme]);

  const driverComparisonOptions: ChartOptions<'bar'> = useMemo(() => {
    const allVals = [
      driverAverages.overtimeYesRate,
      driverAverages.overtimeNoRate,
      driverAverages.lowSatRate,
      driverAverages.highSatRate,
      driverAverages.lowManagerRate,
      driverAverages.highManagerRate,
      driverAverages.stalledPromoRate,
      driverAverages.recentPromoRate,
      driverAverages.earlyTenureRate,
      driverAverages.establishedTenureRate,
    ];
    const maxVal = Math.max(20, ...allVals);
    const suggestedMax = Math.min(100, Math.ceil((maxVal + 10) / 10) * 10);

    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22, right: 8, left: 0, bottom: 0 } },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            color: '#334155',
            font: { family: 'DM Sans', size: 12, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: '#09172b',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'JetBrains Mono', size: 12 },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.raw).toFixed(1)}% attrition`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#334155',
            font: { family: 'DM Sans', size: 11, weight: 500 },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax,
          grid: { color: '#e2e8f0' },
          ticks: {
            color: '#64748b',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (val) => `${val}%`,
          },
        },
      },
    };
  }, [driverAverages]);

  return (
    <section id="graphs" aria-labelledby="graphs-heading" className="space-y-5 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 id="graphs-heading" className="text-xl font-bold text-[#0f2744] tracking-tight">
            Attrition Visual Analytics
          </h2>
          <p className="text-sm text-slate-600">
            Four distinct charts updating across active filters. Click any Department or Job-Level bar to drill down.
          </p>
        </div>
        <p className="text-xs text-slate-500 font-mono tabular-nums">
          Teal accent indicates peak or selected cohort
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Vertical Column Bar - Department Attrition Rate */}
        <article className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0f2744]">
                1. Department Attrition Rate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Vertical column chart · Click any bar to filter ({activeDepartment === 'All' ? 'All departments' : `Filtered: ${activeDepartment}`})
              </p>
            </div>
            {activeDepartment !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectDepartment('All')}
                className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
                style={{ color: theme.accentText }}
              >
                Show all
              </button>
            )}
          </div>

          {byDepartment.length === 0 ? (
            <div className="min-h-[260px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No department records match the current filters.
            </div>
          ) : (
            <div className="h-[265px] w-full">
              <Bar
                data={deptChartData}
                options={deptChartOptions}
                plugins={[barValueLabelsPlugin]}
              />
            </div>
          )}

          <p className="text-xs text-slate-600 pt-3 border-t border-slate-100 leading-relaxed tabular-nums">
            <span className="font-semibold text-[#0f2744]">Takeaway:</span> {deptTakeaway}
          </p>
        </article>

        {/* Chart 2: Horizontal Bar - Job-Level Attrition Rate */}
        <article className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0f2744]">
                2. Job-Level Attrition Rate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Horizontal ranking · Click any bar to filter ({activeJobLevel === 'All' ? 'All levels' : `Filtered: ${activeJobLevel}`})
              </p>
            </div>
            {activeJobLevel !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectJobLevel('All')}
                className="text-xs font-semibold hover:underline shrink-0 cursor-pointer"
                style={{ color: theme.accentText }}
              >
                Show all
              </button>
            )}
          </div>

          {byJobLevel.length === 0 ? (
            <div className="min-h-[260px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No job-level records match the current filters.
            </div>
          ) : (
            <div className="h-[265px] w-full">
              <Bar
                data={levelChartData}
                options={levelChartOptions}
                plugins={[barValueLabelsPlugin]}
              />
            </div>
          )}

          <p className="text-xs text-slate-600 pt-3 border-t border-slate-100 leading-relaxed tabular-nums">
            <span className="font-semibold text-[#0f2744]">Takeaway:</span> {levelTakeaway}
          </p>
        </article>

        {/* Chart 3: Doughnut - Exit Reasons Breakdown */}
        <article className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#0f2744]">
              3. Exit Reasons Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Doughnut share of recorded Exit_Reason entries among leavers (Attrition = Yes)
            </p>
          </div>

          {exitReasons.length === 0 ? (
            <div className="min-h-[260px] flex flex-col items-center justify-center text-center px-4 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              <p className="font-medium text-slate-700">No exits in the selected slice</p>
              <p className="text-xs text-slate-500 mt-1">
                Exit reasons appear when at least one selected employee has Attrition = Yes.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center py-2">
              <div className="sm:col-span-5 relative h-[220px] flex items-center justify-center">
                <Doughnut data={reasonChartData} options={reasonChartOptions} />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-[#0f2744] font-mono tabular-nums">
                    {kpis.exits}
                  </span>
                  <span className="text-xs text-slate-500">Total Exits</span>
                </div>
              </div>
              <div className="sm:col-span-7 space-y-2 max-h-[235px] overflow-y-auto pr-1">
                {exitReasons.map((item, idx) => (
                  <div
                    key={item.reason}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-b-0 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{
                          backgroundColor:
                            theme.doughnutPalette[idx % theme.doughnutPalette.length],
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-slate-800 font-medium truncate" title={item.reason}>
                        {item.reason}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      {item.count} ({item.sharePct.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-600 pt-3 border-t border-slate-100 leading-relaxed tabular-nums">
            <span className="font-semibold text-[#0f2744]">Takeaway:</span> {reasonTakeaway}
          </p>
        </article>

        {/* Chart 4: Grouped Bar - Operational Driver Comparison */}
        <article className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#0f2744]">
              4. Operational Driver Cohort Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Grouped comparison of observed attrition rate (%) across exposure vs baseline cohorts
            </p>
          </div>

          {kpis.headcount === 0 ? (
            <div className="min-h-[260px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No employee records match the current filters.
            </div>
          ) : (
            <div className="h-[265px] w-full">
              <Bar
                data={driverComparisonData}
                options={driverComparisonOptions}
                plugins={[barValueLabelsPlugin]}
              />
            </div>
          )}

          <p className="text-xs text-slate-600 pt-3 border-t border-slate-100 leading-relaxed tabular-nums">
            <span className="font-semibold text-[#0f2744]">Takeaway:</span> {driverTakeaway}
          </p>
        </article>
      </div>
    </section>
  );
};
