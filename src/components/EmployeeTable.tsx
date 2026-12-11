import React, { useMemo, useState } from 'react';
import { EmployeeRecord } from '../types/hr';
import { DashboardTheme } from '../theme/themes';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';

interface EmployeeTableProps {
  records: EmployeeRecord[];
  theme: DashboardTheme;
}

type SegmentTab = 'all' | 'exits' | 'high_performers';

type SortKey =
  | 'Employee_ID'
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Tenure_Years'
  | 'Annual_CTC_Lakh'
  | 'Overtime'
  | 'Job_Satisfaction'
  | 'Manager_Rating'
  | 'Performance_Rating'
  | 'Years_Since_Promotion'
  | 'Attrition';

type SortDirection = 'asc' | 'desc';

export const EmployeeTable: React.FC<EmployeeTableProps> = ({ records, theme }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [segment, setSegment] = useState<SegmentTab>('all');
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = records.filter((rec) => {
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
        rec.Work_Mode.toLowerCase().includes(q) ||
        rec.Exit_Reason.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];

      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;

      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB), undefined, {
          numeric: true,
          sensitivity: 'base',
        });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, searchQuery, segment, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAndSorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSegmentChange = (next: SegmentTab) => {
    setSegment(next);
    setPage(1);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(
        key === 'Tenure_Years' ||
          key === 'Annual_CTC_Lakh' ||
          key === 'Performance_Rating' ||
          key === 'Years_Since_Promotion'
          ? 'desc'
          : 'asc'
      );
    }
    setPage(1);
  };

  const renderSortHeader = (
    key: SortKey,
    label: string,
    align: 'left' | 'right' = 'left'
  ) => {
    const isActive = sortKey === key;
    const ariaSortValue = isActive
      ? sortDir === 'asc'
        ? 'ascending'
        : 'descending'
      : 'none';

    return (
      <th
        aria-sort={ariaSortValue}
        className={`py-3 px-3 whitespace-nowrap ${
          align === 'right' ? 'text-right' : 'text-left'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSort(key)}
          className={`inline-flex items-center gap-1 font-semibold hover:text-[#0f2744] transition-colors cursor-pointer ${
            align === 'right' ? 'flex-row-reverse' : ''
          } ${isActive ? 'text-[#0f2744]' : 'text-slate-600'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDir === 'asc' ? (
              <ArrowUp className="w-3 h-3" style={{ color: theme.accentText }} aria-hidden="true" />
            ) : (
              <ArrowDown className="w-3 h-3" style={{ color: theme.accentText }} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <section
      id="records"
      aria-labelledby="records-heading"
      className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5 scroll-mt-20"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 id="records-heading" className="text-lg font-bold text-[#0f2744]">
            Workforce Records Explorer
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Showing {filteredAndSorted.length} matching employee record(s) · Click any column header to sort
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => handleSegmentChange('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              placeholder="Search ID, dept, mode, reason..."
              aria-label="Search filtered employee records"
              className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0d9488] w-full sm:w-64"
            />
          </div>
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
          <p className="text-sm font-semibold text-[#0f2744]">
            No matching employee records found
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search term or switching back to &ldquo;All&rdquo; records.
          </p>
          {(searchQuery || segment !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSegment('all');
                setPage(1);
              }}
              className="mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-[#0f2744] hover:bg-slate-50 cursor-pointer"
            >
              Clear table search
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {renderSortHeader('Employee_ID', 'Employee ID')}
                  {renderSortHeader('Department', 'Department')}
                  {renderSortHeader('Job_Level', 'Job Level')}
                  {renderSortHeader('Location', 'Location')}
                  <th className="py-3 px-3 font-semibold text-slate-600 whitespace-nowrap">
                    Work Mode
                  </th>
                  {renderSortHeader('Tenure_Years', 'Tenure', 'right')}
                  {renderSortHeader('Annual_CTC_Lakh', 'CTC (₹L)', 'right')}
                  {renderSortHeader('Overtime', 'Overtime')}
                  {renderSortHeader('Job_Satisfaction', 'Job Sat', 'right')}
                  {renderSortHeader('Manager_Rating', 'Mgr', 'right')}
                  {renderSortHeader('Performance_Rating', 'Perf', 'right')}
                  {renderSortHeader('Years_Since_Promotion', 'Promo Gap', 'right')}
                  {renderSortHeader('Attrition', 'Attrition')}
                  <th className="py-3 px-3 font-semibold text-slate-600 whitespace-nowrap">
                    Exit Reason
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((rec) => (
                  <tr
                    key={rec.Employee_ID}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono text-[#0f2744] font-semibold whitespace-nowrap">
                      {rec.Employee_ID}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">
                      {rec.Department}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {rec.Job_Level}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {rec.Location}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {rec.Work_Mode}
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
                    <td
                      className="py-2.5 px-3 text-slate-600 max-w-[220px] truncate"
                      title={rec.Exit_Reason}
                    >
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
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of {filteredAndSorted.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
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
