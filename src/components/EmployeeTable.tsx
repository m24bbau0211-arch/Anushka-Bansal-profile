import React, { useMemo, useState } from 'react';
import { EmployeeRecord } from '../types/hr';
import { Search } from 'lucide-react';

interface EmployeeTableProps {
  records: EmployeeRecord[];
}

type SegmentTab = 'all' | 'exits' | 'high_performers';

export const EmployeeTable: React.FC<EmployeeTableProps> = ({ records }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [segment, setSegment] = useState<SegmentTab>('all');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const displayed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (segment === 'exits' && rec.Attrition !== 'Yes') return false;
      if (
        segment === 'high_performers' &&
        (rec.Performance_Rating === null || rec.Performance_Rating < 4)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rec.Employee_ID.toLowerCase().includes(q) ||
        rec.Department.toLowerCase().includes(q) ||
        rec.Job_Level.toLowerCase().includes(q) ||
        rec.Location.toLowerCase().includes(q) ||
        rec.Exit_Reason.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, segment]);

  const totalPages = Math.max(1, Math.ceil(displayed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = displayed.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSegmentChange = (next: SegmentTab) => {
    setSegment(next);
    setPage(1);
  };

  return (
    <section
      id="records"
      aria-labelledby="records-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 id="records-heading" className="text-lg font-bold text-[#0f2744]">
            Filtered Workforce Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Inspecting {displayed.length} matching employee record(s) from the active dataset slice
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleSegmentChange('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                segment === 'all'
                  ? 'bg-white text-[#0f2744] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({records.length})
            </button>
            <button
              type="button"
              onClick={() => handleSegmentChange('exits')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                segment === 'exits'
                  ? 'bg-white text-[#0f2744] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Exits Only ({records.filter((r) => r.Attrition === 'Yes').length})
            </button>
            <button
              type="button"
              onClick={() => handleSegmentChange('high_performers')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                segment === 'high_performers'
                  ? 'bg-white text-[#0f2744] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              High Performers (4–5)
            </button>
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, role, reason..."
              aria-label="Search filtered employee records"
              className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0d9488] w-full sm:w-56"
            />
          </div>
        </div>
      </div>

      {displayed.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
          No employee records match your current filters or search query.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3 whitespace-nowrap">Employee ID</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Department</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Job Level</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Tenure</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">CTC (₹L)</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Overtime</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Job Sat</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Mgr</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Perf</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Promo Gap</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Attrition</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Exit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((rec) => (
                  <tr
                    key={rec.Employee_ID}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono text-[#0f2744] font-medium whitespace-nowrap">
                      {rec.Employee_ID}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {rec.Department}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {rec.Job_Level}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {rec.Location}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Tenure_Years !== null ? `${rec.Tenure_Years.toFixed(1)}y` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Annual_CTC_Lakh !== null ? rec.Annual_CTC_Lakh.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {rec.Overtime}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Job_Satisfaction ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Manager_Rating !== null ? rec.Manager_Rating.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Performance_Rating ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.Years_Since_Promotion !== null
                        ? `${rec.Years_Since_Promotion.toFixed(1)}y`
                        : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                        rec.Attrition === 'Yes' ? 'text-rose-700' : 'text-teal-700'
                      }`}
                    >
                      {rec.Attrition === 'Yes' ? 'Yes (Exit)' : 'No (Active)'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate" title={rec.Exit_Reason}>
                      {rec.Exit_Reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages} · Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, displayed.length)} of {displayed.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="px-3 py-1.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="px-3 py-1.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
