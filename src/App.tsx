import React, { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEMO_EMPLOYEES } from './data/demoEmployees';
import {
  DatasetSourceInfo,
  EmployeeRecord,
  FilterState,
} from './types/hr';
import { DASHBOARD_THEMES, ThemeId } from './theme/themes';
import { parseEmployeeFile } from './utils/fileParser';
import { computeAnalytics, filterEmployees } from './utils/analytics';
import { downloadFilteredCsv, downloadStoryReport } from './utils/exporters';
import { ChartsGrid } from './components/ChartsGrid';
import { StoryPanel } from './components/StoryPanel';
import { EmployeeTable } from './components/EmployeeTable';

const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

const DEMO_SOURCE: DatasetSourceInfo = {
  type: 'demo',
  fileName: 'Illustrative Demo Dataset',
  totalRows: DEMO_EMPLOYEES.length,
  warnings: [],
};

const THEME_LIST = Object.values(DASHBOARD_THEMES);

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(DEMO_EMPLOYEES);
  const [sourceInfo, setSourceInfo] = useState<DatasetSourceInfo>(DEMO_SOURCE);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [themeId, setThemeId] = useState<ThemeId>('navy_teal');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const activeTheme = DASHBOARD_THEMES[themeId];

  const filterOptions = useMemo(() => {
    const depts = Array.from(new Set(records.map((r) => r.Department))).sort();
    const levels = Array.from(new Set(records.map((r) => r.Job_Level))).sort();
    const locations = Array.from(new Set(records.map((r) => r.Location))).sort();
    return { depts, levels, locations };
  }, [records]);

  const filteredRecords = useMemo(
    () => filterEmployees(records, filters),
    [records, filters]
  );

  const analytics = useMemo(
    () => computeAnalytics(filteredRecords, filters),
    [filteredRecords, filters]
  );

  // Compute full-dataset hotspots for quick-focus hero buttons
  const fullAnalytics = useMemo(
    () => computeAnalytics(records, DEFAULT_FILTERS),
    [records]
  );

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setIsParsing(true);

    try {
      const result = await parseEmployeeFile(file);
      setRecords(result.records);
      setSourceInfo({
        type: 'uploaded',
        fileName: file.name,
        sheetName: result.sheetName,
        totalRows: result.records.length,
        warnings: result.warnings,
      });
      setFilters(DEFAULT_FILTERS);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Unable to parse the selected file. Please verify the format and try again.'
      );
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClearUpload = () => {
    setRecords(DEMO_EMPLOYEES);
    setSourceInfo(DEMO_SOURCE);
    setFilters(DEFAULT_FILTERS);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileUpload(file);
  };

  const { kpis, driverAverages, byDepartment, byJobLevel, exitReasons, story } =
    analytics;
  const peakDeptOverall = fullAnalytics.byDepartment[0];
  const peakLevelOverall = fullAnalytics.byJobLevel[0];
  const activeTopDept = byDepartment[0];
  const activeTopLevel = byJobLevel[0];
  const activeTopReason = exitReasons[0];

  const driverMatrixRows = [
    {
      label: 'Overtime Incidence (%)',
      leavers: `${driverAverages.leaverShareOvertime.toFixed(1)}% of exits`,
      retained: `${driverAverages.overtimeNoRate.toFixed(1)}% non-OT rate vs ${driverAverages.overtimeYesRate.toFixed(1)}% OT rate`,
    },
    {
      label: 'Job Satisfaction (1–5)',
      leavers:
        driverAverages.jobSatLeavers !== null
          ? driverAverages.jobSatLeavers.toFixed(2)
          : '—',
      retained:
        driverAverages.jobSatRetained !== null
          ? driverAverages.jobSatRetained.toFixed(2)
          : '—',
    },
    {
      label: 'Manager Rating (1–5)',
      leavers:
        driverAverages.managerLeavers !== null
          ? driverAverages.managerLeavers.toFixed(2)
          : '—',
      retained:
        driverAverages.managerRetained !== null
          ? driverAverages.managerRetained.toFixed(2)
          : '—',
    },
    {
      label: 'Annual CTC (₹ Lakh)',
      leavers:
        driverAverages.ctcLeavers !== null
          ? `₹${driverAverages.ctcLeavers.toFixed(1)}L`
          : '—',
      retained:
        driverAverages.ctcRetained !== null
          ? `₹${driverAverages.ctcRetained.toFixed(1)}L`
          : '—',
    },
    {
      label: 'Tenure (Years)',
      leavers:
        kpis.avgLeaverTenure !== null ? `${kpis.avgLeaverTenure.toFixed(1)} yrs` : '—',
      retained:
        kpis.avgRetainedTenure !== null
          ? `${kpis.avgRetainedTenure.toFixed(1)} yrs`
          : '—',
    },
    {
      label: 'Years Since Promotion',
      leavers:
        driverAverages.promoYearsLeavers !== null
          ? `${driverAverages.promoYearsLeavers.toFixed(1)} yrs`
          : '—',
      retained:
        driverAverages.promoYearsRetained !== null
          ? `${driverAverages.promoYearsRetained.toFixed(1)} yrs`
          : '—',
    },
    {
      label: 'Work-Life Balance (1–5)',
      leavers:
        driverAverages.wlbLeavers !== null
          ? driverAverages.wlbLeavers.toFixed(2)
          : '—',
      retained:
        driverAverages.wlbRetained !== null
          ? driverAverages.wlbRetained.toFixed(2)
          : '—',
    },
    {
      label: 'Training Hours',
      leavers:
        driverAverages.trainingLeavers !== null
          ? `${driverAverages.trainingLeavers.toFixed(1)} hrs`
          : '—',
      retained:
        driverAverages.trainingRetained !== null
          ? `${driverAverages.trainingRetained.toFixed(1)} hrs`
          : '—',
    },
    {
      label: 'High Performers (Rating 4–5)',
      leavers: `${kpis.highPerformerExits} exits (${kpis.highPerformerShareOfExits.toFixed(1)}% of exits)`,
      retained: `${kpis.highPerformerTotal - kpis.highPerformerExits} active (${kpis.highPerformerAttritionRate.toFixed(1)}% HP attrition)`,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.xlsm,.xlsb,.csv"
        className="hidden"
        aria-label="Upload Excel or CSV employee dataset"
        onChange={(e) => void handleFileUpload(e.target.files?.[0])}
      />

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0"
            style={{ color: activeTheme.primaryDark }}
          >
            AttritionLens
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-[#0f2744] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#graphs"
              className="hover:text-[#0f2744] transition-colors whitespace-nowrap shrink-0"
            >
              Graphs
            </a>
            <a
              href="#drivers"
              className="hover:text-[#0f2744] transition-colors whitespace-nowrap shrink-0"
            >
              Drivers
            </a>
            <a
              href="#story"
              className="hover:text-[#0f2744] transition-colors whitespace-nowrap shrink-0"
            >
              Story Brief
            </a>
            <a
              href="#records"
              className="hover:text-[#0f2744] transition-colors whitespace-nowrap shrink-0"
            >
              Records
            </a>
          </nav>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
            style={{ backgroundColor: activeTheme.primaryDark }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d9488]"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isParsing ? 'Parsing...' : 'Upload Excel / CSV'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-7">
        {/* Executive Opening Hero Showcase */}
        <motion.section
          id="overview"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left Anchor: Executive Story Desk Framing & Interactive Focus Lenses */}
            <div
              className="lg:col-span-7 rounded-xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6 transition-colors duration-200"
              style={{
                backgroundColor: activeTheme.heroBg,
                border: `1px solid ${activeTheme.heroBorder}`,
              }}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-medium">
                  <span>HR Attrition Story Desk</span>
                  <span aria-hidden="true">·</span>
                  <span>Bennett University BBA Semester 5</span>
                  <span aria-hidden="true">·</span>
                  <span>Client-Side Only</span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">
                  Turn Workforce Exit Data into Measurable Retention Decisions.
                </h1>

                <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
                  Built for an HR Head to evaluate department and job-level attrition, diagnose operational associations across overtime, pay, manager support, and promotions, and export an evidence-backed retention action plan.
                </p>
              </div>

              {/* Interactive Quick-Focus Lenses */}
              <div className="space-y-2.5 pt-2 border-t border-white/15">
                <p className="text-xs font-medium text-slate-300">
                  Interactive Quick-Focus Lenses
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !hasActiveFilters
                        ? 'bg-white text-[#0f2744]'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    Full Organization ({records.length})
                  </button>

                  {peakDeptOverall && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters({
                          department:
                            filters.department === peakDeptOverall.label
                              ? 'All'
                              : peakDeptOverall.label,
                          jobLevel: 'All',
                          location: 'All',
                        })
                      }
                      style={
                        filters.department === peakDeptOverall.label
                          ? { backgroundColor: activeTheme.accentBg }
                          : undefined
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filters.department === peakDeptOverall.label
                          ? 'text-white'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      Peak Dept: {peakDeptOverall.label} ({peakDeptOverall.attritionRate.toFixed(1)}%)
                    </button>
                  )}

                  {peakLevelOverall && (
                    <button
                      type="button"
                      onClick={() =>
                        setFilters({
                          department: 'All',
                          jobLevel:
                            filters.jobLevel === peakLevelOverall.label
                              ? 'All'
                              : peakLevelOverall.label,
                          location: 'All',
                        })
                      }
                      style={
                        filters.jobLevel === peakLevelOverall.label
                          ? { backgroundColor: activeTheme.accentBg }
                          : undefined
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filters.jobLevel === peakLevelOverall.label
                          ? 'text-white'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      Peak Level: {peakLevelOverall.label} ({peakLevelOverall.attritionRate.toFixed(1)}%)
                    </button>
                  )}

                  <a
                    href="#story"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Jump to Story Brief</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Anchor: Live Calculated Executive Signal Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold" style={{ color: activeTheme.accentText }}>
                    Live Slice Signal
                  </span>
                  <span className="font-mono tabular-nums">
                    {sourceInfo.type === 'demo' ? 'Illustrative Demo Data' : sourceInfo.fileName}
                  </span>
                </div>
                <p className="text-base font-bold text-[#0f2744] leading-snug [text-wrap:balance]">
                  {story.headline}
                </p>
              </div>

              <div className="grid grid-cols-2 border-t border-b border-slate-200 divide-x divide-slate-200">
                <button
                  type="button"
                  disabled={!activeTopDept}
                  onClick={() =>
                    activeTopDept &&
                    setFilters((f) => ({
                      ...f,
                      department:
                        f.department === activeTopDept.label ? 'All' : activeTopDept.label,
                    }))
                  }
                  className="py-3 pr-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer disabled:cursor-default"
                >
                  <p className="text-[11px] font-medium text-slate-500">Top Dept Rate</p>
                  <p className="text-sm font-bold text-[#0f2744] mt-0.5 truncate">
                    {activeTopDept ? activeTopDept.label : '—'}
                  </p>
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: activeTheme.accentText }}
                  >
                    {activeTopDept ? `${activeTopDept.attritionRate.toFixed(1)}% (${activeTopDept.exits} exits)` : '0 exits'}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={!activeTopLevel}
                  onClick={() =>
                    activeTopLevel &&
                    setFilters((f) => ({
                      ...f,
                      jobLevel:
                        f.jobLevel === activeTopLevel.label ? 'All' : activeTopLevel.label,
                    }))
                  }
                  className="py-3 pl-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer disabled:cursor-default"
                >
                  <p className="text-[11px] font-medium text-slate-500">Top Level Rate</p>
                  <p className="text-sm font-bold text-[#0f2744] mt-0.5 truncate">
                    {activeTopLevel ? activeTopLevel.label : '—'}
                  </p>
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: activeTheme.accentText }}
                  >
                    {activeTopLevel ? `${activeTopLevel.attritionRate.toFixed(1)}% (${activeTopLevel.exits} exits)` : '0 exits'}
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Top Exit Reason</p>
                  <p className="font-semibold text-[#0f2744] mt-0.5 truncate" title={activeTopReason?.reason}>
                    {activeTopReason ? activeTopReason.reason : 'No recorded exits'}
                  </p>
                  {activeTopReason && (
                    <p className="font-mono tabular-nums text-slate-500">
                      {activeTopReason.count} exits ({activeTopReason.sharePct.toFixed(1)}%)
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-medium text-slate-500">High Performers (4–5)</p>
                  <p className="font-semibold text-[#0f2744] mt-0.5 font-mono tabular-nums">
                    {kpis.highPerformerExits} of {kpis.highPerformerTotal} left
                  </p>
                  <p className="font-mono tabular-nums text-slate-500">
                    {kpis.highPerformerAttritionRate.toFixed(1)}% HP attrition
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Workspace Exports & Professional Theme Switcher Bar */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadFilteredCsv(filteredRecords)}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-[#0f2744] hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" style={{ color: activeTheme.accentText }} aria-hidden="true" />
                <span>Download Filtered CSV</span>
              </button>

              <button
                type="button"
                onClick={() => downloadStoryReport(analytics, sourceInfo)}
                disabled={filteredRecords.length === 0}
                style={{ backgroundColor: activeTheme.accentBg }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Story Report</span>
              </button>

              <button
                type="button"
                onClick={() => downloadFilteredCsv(DEMO_EMPLOYEES, 'AttritionLens_Sample_Template')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-[#0f2744] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Download Sample CSV</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Palette:</span>
              <div
                role="group"
                aria-label="Dashboard visual theme"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                {THEME_LIST.map((t) => {
                  const isActive = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0f2744] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: t.accentBg }}
                        aria-hidden="true"
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Illustrative Demo / Uploaded Dataset Notice & Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border p-4 sm:px-5 transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
              isDragging
                ? 'border-[#0d9488] bg-teal-50/70'
                : sourceInfo.type === 'demo'
                ? `${activeTheme.accentSoftBorder} ${activeTheme.accentSoftBg}`
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0f2744]">
                <span>
                  {sourceInfo.type === 'demo'
                    ? 'Illustrative Demo Data Active'
                    : `Uploaded Dataset Active: ${sourceInfo.fileName}`}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span
                  className="font-mono font-semibold tabular-nums"
                  style={{ color: activeTheme.accentText }}
                >
                  {sourceInfo.totalRows} total rows
                  {sourceInfo.sheetName ? ` (Sheet: ${sourceInfo.sheetName})` : ''}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {sourceInfo.type === 'demo'
                  ? 'Currently displaying synthetic illustrative sample data for demonstration only—not actual organizational findings. Drag and drop or upload an Excel workbook (reading the Employee_Data sheet) or CSV file; all records remain in your browser.'
                  : 'All KPIs, charts, story insights, and CSV exports are calculated directly in your browser from this uploaded file. No employee records leave your device.'}
              </p>
              {sourceInfo.warnings.length > 0 && (
                <p className="text-xs text-amber-700 pt-1">
                  {sourceInfo.warnings.join(' ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-[#0f2744] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" style={{ color: activeTheme.accentText }} aria-hidden="true" />
                <span>{sourceInfo.type === 'demo' ? 'Upload Dataset' : 'Replace File'}</span>
              </button>

              {sourceInfo.type === 'uploaded' && (
                <button
                  type="button"
                  onClick={handleClearUpload}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Upload</span>
                </button>
              )}
            </div>
          </div>

          {/* Upload Error Alert */}
          {uploadError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 flex items-start justify-between gap-4 text-sm text-rose-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-xs">File Upload Error</p>
                  <p className="text-xs text-rose-800 mt-0.5">{uploadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="text-xs font-semibold text-rose-800 hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:px-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label
                  htmlFor="filter-department"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  Department
                </label>
                <select
                  id="filter-department"
                  value={filters.department}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, department: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
                >
                  <option value="All">All Departments</option>
                  {filterOptions.depts.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-job-level"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  Job Level
                </label>
                <select
                  id="filter-job-level"
                  value={filters.jobLevel}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, jobLevel: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
                >
                  <option value="All">All Job Levels</option>
                  {filterOptions.levels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-location"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  Location
                </label>
                <select
                  id="filter-location"
                  value={filters.location}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, location: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
                >
                  <option value="All">All Locations</option>
                  {filterOptions.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-4 pt-1 lg:pt-0">
              <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                {filteredRecords.length} of {records.length} selected
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-50 text-[#0f2744] hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>

          {/* Empty Filter State */}
          {filteredRecords.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <h2 className="text-base font-bold text-[#0f2744]">
                No employees match this filter combination
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                No records remain after applying Department ({filters.department}), Job Level ({filters.jobLevel}), and Location ({filters.location}). Reset filters to restore the full view.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                style={{ backgroundColor: activeTheme.primaryDark }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}

          {/* Four Core KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Headcount</p>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums mt-2"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.headcount}
              </p>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                {kpis.retained} retained · {kpis.exits} exited
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Exits (Attrition = Yes)</p>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums mt-2"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.exits}
              </p>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                {kpis.highPerformerExits} high performers (Rating 4–5)
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Attrition Rate</p>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums mt-2"
                style={{ color: activeTheme.accentBg }}
              >
                {kpis.attritionRate.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                Exits ÷ Selected Headcount × 100
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Avg Tenure of Leavers</p>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums mt-2"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.avgLeaverTenure !== null
                  ? `${kpis.avgLeaverTenure.toFixed(1)} yrs`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                {kpis.avgRetainedTenure !== null
                  ? `Retained avg: ${kpis.avgRetainedTenure.toFixed(1)} yrs`
                  : 'No retained tenure data'}
              </p>
            </article>
          </div>
        </motion.section>

        {/* Proper Interactive Charts Section */}
        <ChartsGrid
          analytics={analytics}
          theme={activeTheme}
          activeDepartment={filters.department}
          activeJobLevel={filters.jobLevel}
          onSelectDepartment={(dept) =>
            setFilters((f) => ({ ...f, department: dept }))
          }
          onSelectJobLevel={(lvl) =>
            setFilters((f) => ({ ...f, jobLevel: lvl }))
          }
        />

        {/* Operational Driver Matrix Table */}
        <section
          id="drivers"
          aria-labelledby="drivers-heading"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <h2 id="drivers-heading" className="text-lg font-bold text-[#0f2744]">
                Leavers vs. Retained Driver Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Side-by-side operational averages calculated from the active filtered records
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Demographic columns (Gender, Age) excluded from action targeting
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Operational Dimension</th>
                  <th className="py-2.5 px-4 text-right">Leavers (Attrition = Yes)</th>
                  <th className="py-2.5 px-4 text-right">Retained / Cohort Benchmark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {driverMatrixRows.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-[#0f2744]">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {row.leavers}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {row.retained}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Executive Business Storytelling Panel */}
        <StoryPanel
          analytics={analytics}
          theme={activeTheme}
          onDownloadReport={() => downloadStoryReport(analytics, sourceInfo)}
        />

        {/* Workforce Ledger Table */}
        <EmployeeTable records={filteredRecords} />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>
            AttritionLens: HR Attrition Story Desk · Bennett University BBA Semester 5 Business Storytelling Project
          </p>
          <p>
            Client-side browser analytics · Ready for static Netlify deployment
          </p>
        </div>
      </footer>
    </div>
  );
}
