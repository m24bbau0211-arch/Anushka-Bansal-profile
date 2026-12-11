export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export const EMPLOYEE_COLUMNS: (keyof EmployeeRecord)[] = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
];

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface GroupRateItem {
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface ReasonCountItem {
  reason: string;
  count: number;
  sharePct: number;
}

export interface DriverComparison {
  metric: string;
  leaversAvg: number | null;
  retainedAvg: number | null;
  unit: string;
  delta: number | null;
}

export interface SegmentComparison {
  label: string;
  groupAName: string;
  groupARate: number;
  groupACount: number;
  groupBName: string;
  groupBRate: number;
  groupBCount: number;
}

export interface KpiMetrics {
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  avgLeaverTenure: number | null;
  avgRetainedTenure: number | null;
  highPerformerExits: number;
  highPerformerTotal: number;
  highPerformerAttritionRate: number;
  highPerformerShareOfExits: number;
}

export interface RecommendedAction {
  title: string;
  rationale: string;
  owner: string;
  timeline: string;
  indicators: string[];
}

export interface StoryReport {
  headline: string;
  scopeLabel: string;
  context: string;
  insights: {
    dimension: string;
    finding: string;
  }[];
  actions: RecommendedAction[];
  ethicsNote: string;
}

export interface DatasetAnalytics {
  kpis: KpiMetrics;
  byDepartment: GroupRateItem[];
  byJobLevel: GroupRateItem[];
  byLocation: GroupRateItem[];
  exitReasons: ReasonCountItem[];
  exitTypes: ReasonCountItem[];
  driverAverages: {
    overtimeYesRate: number;
    overtimeYesCount: number;
    overtimeYesExits: number;
    overtimeNoRate: number;
    overtimeNoCount: number;
    overtimeNoExits: number;
    leaverShareOvertime: number;
    jobSatLeavers: number | null;
    jobSatRetained: number | null;
    lowSatRate: number;
    lowSatCount: number;
    highSatRate: number;
    highSatCount: number;
    managerLeavers: number | null;
    managerRetained: number | null;
    lowManagerRate: number;
    lowManagerCount: number;
    highManagerRate: number;
    highManagerCount: number;
    ctcLeavers: number | null;
    ctcRetained: number | null;
    medianCtc: number | null;
    belowMedianCtcRate: number;
    aboveMedianCtcRate: number;
    earlyTenureRate: number;
    earlyTenureCount: number;
    establishedTenureRate: number;
    establishedTenureCount: number;
    promoYearsLeavers: number | null;
    promoYearsRetained: number | null;
    stalledPromoRate: number;
    stalledPromoCount: number;
    recentPromoRate: number;
    recentPromoCount: number;
    wlbLeavers: number | null;
    wlbRetained: number | null;
    trainingLeavers: number | null;
    trainingRetained: number | null;
  };
  story: StoryReport;
}

export interface DatasetSourceInfo {
  type: 'demo' | 'uploaded';
  fileName: string;
  sheetName?: string;
  totalRows: number;
  warnings: string[];
}
