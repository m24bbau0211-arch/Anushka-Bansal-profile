import React from 'react';
import { DatasetAnalytics } from '../types/hr';
import { DashboardTheme } from '../theme/themes';
import {
  Award,
  Briefcase,
  CalendarClock,
  Clock,
  IndianRupee,
  Smile,
  UserCheck,
} from 'lucide-react';

interface DriversSectionProps {
  analytics: DatasetAnalytics;
  theme: DashboardTheme;
}

interface DriverCardData {
  title: string;
  icon: React.ReactNode;
  primaryStat: string;
  primaryLabel: string;
  comparisonA: string;
  comparisonB: string;
  barPct: number;
}

export const DriversSection: React.FC<DriversSectionProps> = ({
  analytics,
  theme,
}) => {
  const { kpis, driverAverages } = analytics;

  const fmt = (val: number | null, decimals = 1, suffix = '') =>
    val !== null && Number.isFinite(val) ? `${val.toFixed(decimals)}${suffix}` : '—';

  const cards: DriverCardData[] = [
    {
      title: 'Overtime Workload',
      icon: <Clock className="w-4 h-4" aria-hidden="true" />,
      primaryStat: `${driverAverages.overtimeYesRate.toFixed(1)}%`,
      primaryLabel: 'Attrition in Overtime = Yes',
      comparisonA: `Overtime Yes: ${driverAverages.overtimeYesRate.toFixed(1)}% (${driverAverages.overtimeYesExits}/${driverAverages.overtimeYesCount})`,
      comparisonB: `Overtime No: ${driverAverages.overtimeNoRate.toFixed(1)}% (${driverAverages.overtimeNoExits}/${driverAverages.overtimeNoCount})`,
      barPct: Math.min(100, driverAverages.overtimeYesRate * 2),
    },
    {
      title: 'Job Satisfaction',
      icon: <Smile className="w-4 h-4" aria-hidden="true" />,
      primaryStat: fmt(driverAverages.jobSatLeavers, 2, '/5'),
      primaryLabel: 'Leavers Avg Satisfaction',
      comparisonA: `Retained avg: ${fmt(driverAverages.jobSatRetained, 2, '/5')}`,
      comparisonB: `Low (1–2): ${driverAverages.lowSatRate.toFixed(1)}% vs High (4–5): ${driverAverages.highSatRate.toFixed(1)}%`,
      barPct: Math.min(100, driverAverages.lowSatRate * 2),
    },
    {
      title: 'Manager Rating',
      icon: <UserCheck className="w-4 h-4" aria-hidden="true" />,
      primaryStat: fmt(driverAverages.managerLeavers, 2, '/5'),
      primaryLabel: 'Leavers Avg Manager Score',
      comparisonA: `Retained avg: ${fmt(driverAverages.managerRetained, 2, '/5')}`,
      comparisonB: `<3.0 rating: ${driverAverages.lowManagerRate.toFixed(1)}% vs ≥3.0: ${driverAverages.highManagerRate.toFixed(1)}%`,
      barPct: Math.min(100, driverAverages.lowManagerRate * 2),
    },
    {
      title: 'Annual Pay (CTC)',
      icon: <IndianRupee className="w-4 h-4" aria-hidden="true" />,
      primaryStat: driverAverages.ctcLeavers !== null ? `₹${driverAverages.ctcLeavers.toFixed(1)}L` : '—',
      primaryLabel: 'Leavers Avg Annual CTC',
      comparisonA: `Retained avg: ${driverAverages.ctcRetained !== null ? `₹${driverAverages.ctcRetained.toFixed(1)}L` : '—'}`,
      comparisonB: `Below median: ${driverAverages.belowMedianCtcRate.toFixed(1)}% vs Above: ${driverAverages.aboveMedianCtcRate.toFixed(1)}%`,
      barPct: Math.min(100, driverAverages.belowMedianCtcRate * 2),
    },
    {
      title: 'Tenure Profile',
      icon: <Briefcase className="w-4 h-4" aria-hidden="true" />,
      primaryStat: fmt(kpis.avgLeaverTenure, 1, ' yrs'),
      primaryLabel: 'Average Tenure of Leavers',
      comparisonA: `Retained avg: ${fmt(kpis.avgRetainedTenure, 1, ' yrs')}`,
      comparisonB: `<2 yrs tenure: ${driverAverages.earlyTenureRate.toFixed(1)}% vs 2+ yrs: ${driverAverages.establishedTenureRate.toFixed(1)}%`,
      barPct: Math.min(100, driverAverages.earlyTenureRate * 2),
    },
    {
      title: 'Promotion Gap',
      icon: <CalendarClock className="w-4 h-4" aria-hidden="true" />,
      primaryStat: fmt(driverAverages.promoYearsLeavers, 1, ' yrs'),
      primaryLabel: 'Leavers Avg Since Promotion',
      comparisonA: `Retained avg: ${fmt(driverAverages.promoYearsRetained, 1, ' yrs')}`,
      comparisonB: `3+ yrs gap: ${driverAverages.stalledPromoRate.toFixed(1)}% vs <3 yrs: ${driverAverages.recentPromoRate.toFixed(1)}%`,
      barPct: Math.min(100, driverAverages.stalledPromoRate * 2),
    },
    {
      title: 'High-Performer Exits',
      icon: <Award className="w-4 h-4" aria-hidden="true" />,
      primaryStat: `${kpis.highPerformerExits} exits`,
      primaryLabel: 'Performance Rating 4 or 5',
      comparisonA: `${kpis.highPerformerShareOfExits.toFixed(1)}% of all exits in slice`,
      comparisonB: `HP attrition rate: ${kpis.highPerformerAttritionRate.toFixed(1)}% (${kpis.highPerformerExits}/${kpis.highPerformerTotal})`,
      barPct: Math.min(100, kpis.highPerformerShareOfExits),
    },
  ];

  return (
    <section
      id="drivers"
      aria-labelledby="drivers-heading"
      className="space-y-5 scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 id="drivers-heading" className="text-xl font-bold text-[#0f2744] tracking-tight">
            Operational Attrition Drivers
          </h2>
          <p className="text-sm text-slate-600">
            Analytical breakdown of overtime, satisfaction, manager rating, pay, tenure, promotion gap, and high-performer departures.
          </p>
        </div>
        <span className="text-xs text-slate-500">
          Gender &amp; Age excluded from action targeting
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <article
            key={card.title}
            className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-600">{card.title}</h3>
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 shrink-0"
                style={{ color: theme.accentText }}
              >
                {card.icon}
              </span>
            </div>

            <div>
              <p
                className="text-2xl font-extrabold font-mono tabular-nums"
                style={{ color: theme.primaryDark }}
              >
                {card.primaryStat}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{card.primaryLabel}</p>
            </div>

            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, card.barPct)}%`,
                  backgroundColor: theme.accentBg,
                }}
              />
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-100 text-[11px] text-slate-600 font-mono tabular-nums">
              <p>{card.comparisonA}</p>
              <p className="text-slate-500">{card.comparisonB}</p>
            </div>
          </article>
        ))}

        {/* 8th Grid Slot: Supporting Work-Life & Training Context */}
        <article className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-3.5">
          <div>
            <h3 className="text-xs font-bold text-slate-600">
              Supporting Context Metrics
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Additional operational averages from the active filtered slice
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <span className="text-slate-600">Work-Life Balance (1–5)</span>
              <span className="font-mono tabular-nums font-semibold text-[#0f2744]">
                {fmt(driverAverages.wlbLeavers, 2)} vs {fmt(driverAverages.wlbRetained, 2)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <span className="text-slate-600">Training Hours (Avg)</span>
              <span className="font-mono tabular-nums font-semibold text-[#0f2744]">
                {fmt(driverAverages.trainingLeavers, 1)}h vs {fmt(driverAverages.trainingRetained, 1)}h
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Median Slice CTC</span>
              <span className="font-mono tabular-nums font-semibold text-[#0f2744]">
                {driverAverages.medianCtc !== null ? `₹${driverAverages.medianCtc.toFixed(1)}L` : '—'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Format: Leavers average vs. Retained average.
          </p>
        </article>
      </div>
    </section>
  );
};
