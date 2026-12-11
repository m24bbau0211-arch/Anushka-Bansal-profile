import React from 'react';
import { DatasetAnalytics } from '../types/hr';
import { DashboardTheme } from '../theme/themes';
import { Download } from 'lucide-react';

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

  return (
    <section
      id="story"
      aria-labelledby="story-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Top Executive Headline Banner */}
      <div
        className="text-white px-6 py-6 sm:px-8 sm:py-7 transition-colors duration-200"
        style={{ backgroundColor: theme.heroBg }}
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-medium">
              <span>Business Storytelling Brief</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-300">{story.scopeLabel}</span>
            </div>
            <h2
              id="story-heading"
              className="text-xl sm:text-2xl font-bold leading-snug text-white [text-wrap:balance]"
            >
              {story.headline}
            </h2>
          </div>

          <button
            type="button"
            onClick={onDownloadReport}
            disabled={kpis.headcount === 0}
            style={{ backgroundColor: theme.accentBg }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Story Report</span>
          </button>
        </div>
      </div>

      {/* Story Body */}
      <div className="p-6 sm:p-8 space-y-8">
        {/* Context */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
            01. Context
          </h3>
          <p className="text-[15px] leading-relaxed text-slate-700 max-w-4xl">
            {story.context}
          </p>
        </div>

        {/* Insights */}
        {story.insights.length > 0 && (
          <div className="space-y-3 border-t border-slate-200 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
              <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
                02. Calculated Insights (Observed Associations)
              </h3>
              <span className="text-xs text-slate-500">
                Computed strictly from active filtered records · Associations do not imply causation
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {story.insights.map((item) => (
                <div
                  key={item.dimension}
                  className="border border-slate-200 rounded-lg p-4 bg-slate-50/70"
                >
                  <h4 className="text-xs font-bold text-[#0f766e] mb-1.5">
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

        {/* Recommended HR Actions */}
        {story.actions.length > 0 && (
          <div className="space-y-3 border-t border-slate-200 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
              <h3 className="text-sm font-bold text-[#0f2744] tracking-tight">
                03. Recommended Actions & Measurable Success Indicators
              </h3>
              <span className="text-xs text-slate-500">
                Prioritized by largest observed attrition gaps in current slice
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {story.actions.map((action, index) => (
                <article
                  key={action.title}
                  className="border border-slate-200 rounded-lg p-5 bg-white flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#0f766e]">
                        Action {index + 1}
                      </span>
                      <span>{action.timeline}</span>
                    </div>
                    <h4 className="text-base font-bold text-[#0f2744] leading-snug">
                      {action.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Owner: <span className="text-slate-700 font-medium">{action.owner}</span>
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                      {action.rationale}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-[#0f2744] mb-2">
                      Measurable Success Indicators
                    </p>
                    <ul className="space-y-1.5">
                      {action.indicators.map((ind) => (
                        <li
                          key={ind}
                          className="text-xs text-slate-600 leading-relaxed flex items-start gap-2 tabular-nums"
                        >
                          <span
                            className="text-[#0d9488] font-bold shrink-0"
                            aria-hidden="true"
                          >
                            —
                          </span>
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
        <div className="border border-slate-200 bg-slate-50 rounded-lg px-4 py-3 text-xs text-slate-600 leading-relaxed">
          {story.ethicsNote}
        </div>
      </div>
    </section>
  );
};
