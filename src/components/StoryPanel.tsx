import React from 'react';
import { DatasetAnalytics } from '../types/hr';
import { DashboardTheme } from '../theme/themes';
import { BookOpen, CheckCircle2, Compass, Download, Lightbulb, ShieldCheck } from 'lucide-react';

interface StoryPanelProps {
  analytics: DatasetAnalytics;
  theme: DashboardTheme;
  onDownloadReport: () => void;
}

export const StoryPanel: React.FC<StoryPanelProps> = ({
  analytics,
  theme,
  onDownloadReport,
}) => {
  const { story, kpis } = analytics;
  const primaryInsight = story.insights[0];

  return (
    <section
      id="story"
      aria-labelledby="story-heading"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden scroll-mt-20"
    >
      {/* Top Executive Headline Banner */}
      <div
        className="text-white px-6 py-7 sm:px-8 sm:py-8 transition-colors duration-200"
        style={{ backgroundColor: theme.heroBg }}
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-semibold">
              <span>Business Storytelling Brief</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-300 font-normal">{story.scopeLabel}</span>
            </div>
            <h2
              id="story-heading"
              className="text-xl sm:text-2xl font-extrabold leading-snug text-white [text-wrap:balance]"
            >
              {story.headline}
            </h2>
          </div>

          <button
            type="button"
            onClick={onDownloadReport}
            disabled={kpis.headcount === 0}
            style={{ backgroundColor: theme.accentBg }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Story Report</span>
          </button>
        </div>
      </div>

      {/* Visually Distinct Storytelling Sections */}
      <div className="p-6 sm:p-8 space-y-8">
        {/* 01. Context */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: theme.primaryDark }}
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
                01. Context
              </h3>
              <p className="text-xs text-slate-500">
                Workforce scope, exit volume, and tenure baseline
              </p>
            </div>
          </div>

          <p className="text-[15px] leading-relaxed text-slate-700 max-w-4xl tabular-nums">
            {story.context}
          </p>
        </div>

        {/* 02. Insight */}
        {story.insights.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: theme.accentBg }}
                >
                  <Lightbulb className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
                    02. Insight (Observed Statistical Associations)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Calculated strictly from active filtered records · Describes associations rather than proven causation
                  </p>
                </div>
              </div>
            </div>

            {/* Subtle, Non-Exaggerated Primary Finding Highlight */}
            {primaryInsight && (
              <div
                className={`rounded-xl border p-4 sm:p-5 ${theme.accentSoftBg} ${theme.accentSoftBorder}`}
              >
                <p
                  className="text-xs font-bold mb-1"
                  style={{ color: theme.accentText }}
                >
                  Most Prominent Observed Association · {primaryInsight.dimension}
                </p>
                <p className="text-sm font-medium text-[#0f2744] leading-relaxed tabular-nums">
                  {primaryInsight.finding}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {story.insights.map((item) => (
                <div
                  key={item.dimension}
                  className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-white hover:border-slate-300 transition-colors"
                >
                  <h4
                    className="text-xs font-bold mb-1.5"
                    style={{ color: theme.accentText }}
                  >
                    {item.dimension}
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                    {item.finding}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 03. Recommended HR Actions */}
        {story.actions.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: theme.primaryDark }}
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
                    03. Recommended Actions &amp; Measurable Success Indicators
                  </h3>
                  <p className="text-xs text-slate-500">
                    Three practical HR interventions prioritized by largest observed cohort gaps
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {story.actions.map((action, index) => (
                <article
                  key={action.title}
                  className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 flex flex-col justify-between gap-4 hover:bg-white hover:shadow-xs transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span
                        className="font-mono font-bold"
                        style={{ color: theme.accentText }}
                      >
                        Recommendation 0{index + 1}
                      </span>
                      <span className="font-mono">{action.timeline}</span>
                    </div>
                    <h4 className="text-base font-bold text-[#0f2744] leading-snug">
                      {action.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Owner: <span className="text-slate-700 font-semibold">{action.owner}</span>
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                      {action.rationale}
                    </p>
                  </div>

                  <div className="border-t border-slate-200/80 pt-3.5">
                    <p className="text-xs font-bold text-[#0f2744] mb-2">
                      Measurable Success Indicators
                    </p>
                    <ul className="space-y-2">
                      {action.indicators.map((ind) => (
                        <li
                          key={ind}
                          className="text-xs text-slate-700 leading-relaxed flex items-start gap-2 tabular-nums"
                        >
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: theme.accentText }}
                            aria-hidden="true"
                          />
                          <span>{ind}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Ethical & Methodological Guardrail */}
        <div className="border border-slate-200 bg-slate-50 rounded-xl px-4 py-3.5 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
          <ShieldCheck
            className="w-4 h-4 shrink-0 mt-0.5"
            style={{ color: theme.accentText }}
            aria-hidden="true"
          />
          <span>{story.ethicsNote}</span>
        </div>
      </div>
    </section>
  );
};
