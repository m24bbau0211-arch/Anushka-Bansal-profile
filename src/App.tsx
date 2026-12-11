import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CalendarRange,
  Clock,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  Menu,
  RotateCcw,
  Trash2,
  TrendingUp,
  Upload,
  UserMinus,
  Users,
  X,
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
import { DriversSection } from './components/DriversSection';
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

const NAV_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'graphs', label: 'Graphs' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'story', label: 'Story Brief' },
  { id: 'records', label: 'Records' },
] as const;

type NavTabId = (typeof NAV_TABS)[number]['id'];

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(DEMO_EMPLOYEES);
  const [sourceInfo, setSourceInfo] = useState<DatasetSourceInfo>(DEMO_SOURCE);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [themeId, setThemeId] = useState<ThemeId>('navy_teal');
  const [activeTab, setActiveTab] = useState<NavTabId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const activeTheme = DASHBOARD_THEMES[themeId];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as NavTabId;
            if (NAV_TABS.some((t) => t.id === id)) {
              setActiveTab(id);
            }
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 }
    );

    NAV_TABS.forEach((tab) => {
      const el = document.getElementById(tab.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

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

  const fullAnalytics = useMemo(
    () => computeAnalytics(records, DEFAULT_FILTERS),
    [records]
  );

  const reportingPeriod = useMemo(() => {
    const dates = filteredRecords
      .map((r) => r.Exit_Date.trim())
      .filter((d) => /^\d{4}-\d{2}/.test(d))
      .sort();
    if (dates.length === 0) {
      return 'Active Dataset Snapshot';
    }
    const minMonth = dates[0].slice(0, 7);
    const maxMonth = dates[dates.length - 1].slice(0, 7);
    return minMonth === maxMonth ? minMonth : `${minMonth} to ${maxMonth}`;
  }, [filteredRecords]);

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

  const { kpis, byDepartment, byJobLevel, exitReasons, story } = analytics;
  const peakDeptOverall = fullAnalytics.byDepartment[0];
  const peakLevelOverall = fullAnalytics.byJobLevel[0];
  const activeTopDept = byDepartment[0];
  const activeTopLevel = byJobLevel[0];
  const activeTopReason = exitReasons[0];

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

      {/* Refined Enterprise Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Logo, Title & Subtitle */}
          <a
            href="#overview"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-3 shrink-0 group"
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 34 34"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="34" height="34" rx="9" fill={activeTheme.primaryDark} />
              <rect x="8" y="18" width="4" height="8" rx="1.5" fill="#94A3B8" />
              <rect x="15" y="12" width="4" height="14" rx="1.5" fill="#FFFFFF" />
              <rect x="22" y="8" width="4" height="18" rx="1.5" fill={activeTheme.accentBg} />
            </svg>
            <div className="leading-tight">
              <span
                className="block text-base font-extrabold tracking-tight whitespace-nowrap"
                style={{ color: activeTheme.primaryDark }}
              >
                AttritionLens
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 whitespace-nowrap">
                HR Attrition Story Desk
              </span>
            </div>
          </a>

          {/* Navigation Tabs */}
          <nav
            aria-label="Primary dashboard sections"
            className="hidden lg:flex items-center gap-1"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <a
                  key={tab.id}
                  href={`#${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-100 text-[#0f2744]'
                      : 'text-slate-600 hover:text-[#0f2744] hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </a>
              );
            })}
          </nav>

          {/* Dataset Status Indicator + Primary Upload CTA + Mobile Menu Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex flex-col items-end leading-tight text-right pr-1">
              <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                {sourceInfo.type === 'demo' ? 'Illustrative Demo Data' : 'Uploaded Dataset'}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 whitespace-nowrap max-w-[170px] truncate">
                {sourceInfo.type === 'demo'
                  ? `${records.length} sample rows`
                  : sourceInfo.fileName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              style={{ backgroundColor: activeTheme.primaryDark }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d9488]"
            >
              {isParsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isParsing ? 'Reading file...' : 'Upload Excel / CSV'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
              <span className="font-semibold text-[#0f2744]">
                {sourceInfo.type === 'demo'
                  ? 'Illustrative Demo Data'
                  : `File: ${sourceInfo.fileName}`}
              </span>
              <span className="font-mono tabular-nums">{records.length} rows</span>
            </div>
            <nav
              aria-label="Mobile dashboard navigation"
              className="flex flex-wrap items-center gap-1.5"
            >
              {NAV_TABS.map((tab) => (
                <a
                  key={tab.id}
                  href={`#${tab.id}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#0f2744] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-8">
        {/* Overview Section: Hero + Data Bar + Filter Bar + 4 KPI Cards */}
        <motion.section
          id="overview"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6 scroll-mt-20"
        >
          {/* Balanced Two-Column Executive Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Business Headline, Reporting Period & Quick Focus */}
            <div
              className="lg:col-span-7 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col justify-between gap-6 transition-colors duration-200"
              style={{
                backgroundColor: activeTheme.heroBg,
                border: `1px solid ${activeTheme.heroBorder}`,
              }}
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-medium">
                  <span>Bennett University BBA Semester 5</span>
                  <span aria-hidden="true">·</span>
                  <span>Business Storytelling End-Term Project</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 text-teal-300 font-mono tabular-nums">
                    <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reporting Window: {reportingPeriod}</span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">
                  Turn Workforce Exit Data into Measurable Retention Decisions.
                </h1>

                <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
                  An executive decision desk for the HR Head to isolate attrition hotspots across departments and seniority levels, test operational associations, and export actionable retention plans—processed 100% locally in the browser.
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-white/15">
                <p className="text-xs font-medium text-slate-300">
                  Quick Cohort Focus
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
                    onClick={() => setActiveTab('story')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Read Story Brief</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Live Executive Slice Signal Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-bold" style={{ color: activeTheme.accentText }}>
                    Live Executive Signal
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
                  className="py-3.5 pr-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer disabled:cursor-default"
                >
                  <p className="text-[11px] font-medium text-slate-500">Top Dept Rate</p>
                  <p className="text-sm font-bold text-[#0f2744] mt-0.5 truncate">
                    {activeTopDept ? activeTopDept.label : '—'}
                  </p>
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: activeTheme.accentText }}
                  >
                    {activeTopDept
                      ? `${activeTopDept.attritionRate.toFixed(1)}% (${activeTopDept.exits} exits)`
                      : '0 exits'}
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
                  className="py-3.5 pl-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer disabled:cursor-default"
                >
                  <p className="text-[11px] font-medium text-slate-500">Top Level Rate</p>
                  <p className="text-sm font-bold text-[#0f2744] mt-0.5 truncate">
                    {activeTopLevel ? activeTopLevel.label : '—'}
                  </p>
                  <p
                    className="text-xs font-mono tabular-nums font-semibold"
                    style={{ color: activeTheme.accentText }}
                  >
                    {activeTopLevel
                      ? `${activeTopLevel.attritionRate.toFixed(1)}% (${activeTopLevel.exits} exits)`
                      : '0 exits'}
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Top Exit Reason</p>
                  <p
                    className="font-semibold text-[#0f2744] mt-0.5 truncate"
                    title={activeTopReason?.reason}
                  >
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

          {/* Prominent Exports & Theme Switcher Strip */}
          <div className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 sm:px-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 no-print">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadFilteredCsv(filteredRecords)}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-[#0f2744] hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download
                  className="w-3.5 h-3.5"
                  style={{ color: activeTheme.accentText }}
                  aria-hidden="true"
                />
                <span>Download Filtered CSV</span>
              </button>

              <button
                type="button"
                onClick={() => downloadStoryReport(analytics, sourceInfo)}
                disabled={filteredRecords.length === 0}
                style={{ backgroundColor: activeTheme.accentBg }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Story Report</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadFilteredCsv(DEMO_EMPLOYEES, 'AttritionLens_Sample_Template')
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-[#0f2744] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Download Sample CSV</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-slate-500">Theme:</span>
              <div
                role="group"
                aria-label="Dashboard visual theme"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
              >
                {THEME_LIST.map((t) => {
                  const isActive = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          {/* Dataset Notice & Browser Upload Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border p-4 sm:px-6 transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
              isDragging
                ? 'border-[#0d9488] bg-teal-50/80'
                : sourceInfo.type === 'demo'
                ? `${activeTheme.accentSoftBorder} ${activeTheme.accentSoftBg}`
                : 'border-slate-200 bg-white shadow-xs'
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
                  ? 'Displaying illustrative sample data for demonstration only—not actual company findings. Drag & drop or upload an Excel workbook (reading the Employee_Data sheet) or CSV file; all processing stays inside your browser.'
                  : 'All KPIs, charts, story insights, and CSV exports are calculated locally in your browser from this uploaded file.'}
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
                disabled={isParsing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-[#0f2744] hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isParsing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload
                    className="w-3.5 h-3.5"
                    style={{ color: activeTheme.accentText }}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isParsing
                    ? 'Parsing...'
                    : sourceInfo.type === 'demo'
                    ? 'Upload Dataset'
                    : 'Replace File'}
                </span>
              </button>

              {sourceInfo.type === 'uploaded' && (
                <button
                  type="button"
                  onClick={handleClearUpload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 flex items-start justify-between gap-4 text-sm text-rose-900"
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

          {/* Clearly Visible Filter Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:px-6 shadow-xs space-y-4 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0f2744]">
                <Filter className="w-3.5 h-3.5" style={{ color: activeTheme.accentText }} aria-hidden="true" />
                <span>Slice Filters</span>
                <span className="font-normal text-slate-500">
                  · Updates all KPIs, charts, drivers, story brief, and CSV export
                </span>
              </div>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {filteredRecords.length} of {records.length} employees selected
              </span>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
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
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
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
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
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
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-[#0f2744] focus:outline-none focus:border-[#0d9488]"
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

              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilters}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 text-[#0f2744] hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>

          {/* Empty Filter State */}
          {filteredRecords.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}

          {/* Four Attractive Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Headcount</p>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 shrink-0"
                  style={{ color: activeTheme.primaryDark }}
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.headcount}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums pt-2 border-t border-slate-100">
                {kpis.retained} retained · {kpis.exits} exited
              </p>
            </article>

            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">
                  Exits (Attrition = Yes)
                </p>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 shrink-0"
                  style={{ color: activeTheme.primaryDark }}
                >
                  <UserMinus className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.exits}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums pt-2 border-t border-slate-100">
                {kpis.highPerformerExits} high performers (Rating 4–5)
              </p>
            </article>

            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">Attrition Rate</p>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 shrink-0"
                  style={{ color: activeTheme.accentText }}
                >
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums"
                style={{ color: activeTheme.accentBg }}
              >
                {kpis.attritionRate.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums pt-2 border-t border-slate-100">
                Exits ÷ Selected Headcount × 100
              </p>
            </article>

            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">
                  Average Tenure of Leavers
                </p>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 shrink-0"
                  style={{ color: activeTheme.primaryDark }}
                >
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className="text-3xl font-extrabold font-mono tabular-nums"
                style={{ color: activeTheme.primaryDark }}
              >
                {kpis.avgLeaverTenure !== null
                  ? `${kpis.avgLeaverTenure.toFixed(1)} yrs`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums pt-2 border-t border-slate-100">
                {kpis.avgRetainedTenure !== null
                  ? `Retained avg: ${kpis.avgRetainedTenure.toFixed(1)} yrs`
                  : 'No retained tenure data'}
              </p>
            </article>
          </div>
        </motion.section>

        {/* Proper Interactive Charts Section with Business Takeaways */}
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

        {/* Operational Attrition Drivers Analytical Grid */}
        <DriversSection analytics={analytics} theme={activeTheme} />

        {/* Executive Business Storytelling Panel */}
        <StoryPanel
          analytics={analytics}
          theme={activeTheme}
          onDownloadReport={() => downloadStoryReport(analytics, sourceInfo)}
        />

        {/* Sortable & Searchable Workforce Records Table */}
        <EmployeeTable records={filteredRecords} theme={activeTheme} />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>
            AttritionLens: HR Attrition Story Desk · Bennett University BBA Semester 5 Business Storytelling Project
          </p>
          <p>
            100% browser-side analytics · Ready for static Netlify deployment
          </p>
        </div>
      </footer>
    </div>
  );
}
