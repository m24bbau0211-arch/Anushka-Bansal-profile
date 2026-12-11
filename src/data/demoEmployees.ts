import { EmployeeRecord } from '../types/hr';

/**
 * Deterministic pseudo-random helper so the illustrative demo dataset
 * stays completely reproducible across renders and deployments.
 */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickWeighted<T>(rng: () => number, items: { value: T; weight: number }[]): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let target = rng() * total;
  for (const item of items) {
    target -= item.weight;
    if (target <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function buildDemoEmployees(): EmployeeRecord[] {
  const rng = createRng(20261211);

  const departments = [
    { name: 'Sales', count: 38, baseRisk: 0.24 },
    { name: 'Engineering', count: 44, baseRisk: 0.19 },
    { name: 'Operations', count: 34, baseRisk: 0.16 },
    { name: 'Product & Design', count: 22, baseRisk: 0.11 },
    { name: 'People & Finance', count: 22, baseRisk: 0.08 },
  ];

  const jobLevels = [
    { name: 'Associate', weight: 28, ctcBase: 5.4, riskAdj: 0.07 },
    { name: 'Analyst / Executive', weight: 30, ctcBase: 8.8, riskAdj: 0.04 },
    { name: 'Senior Executive', weight: 22, ctcBase: 14.2, riskAdj: 0.02 },
    { name: 'Manager', weight: 13, ctcBase: 21.5, riskAdj: -0.04 },
    { name: 'Senior Lead', weight: 7, ctcBase: 31.0, riskAdj: -0.07 },
  ];

  const locations = [
    { value: 'Bengaluru', weight: 34 },
    { value: 'Gurugram', weight: 28 },
    { value: 'Mumbai', weight: 22 },
    { value: 'Hyderabad', weight: 16 },
  ];

  const workModes = [
    { value: 'Hybrid', weight: 52 },
    { value: 'On-site', weight: 33 },
    { value: 'Remote', weight: 15 },
  ];

  const genders = [
    { value: 'Female', weight: 42 },
    { value: 'Male', weight: 56 },
    { value: 'Non-binary', weight: 2 },
  ];

  const records: EmployeeRecord[] = [];
  let empCounter = 1001;

  for (const dept of departments) {
    for (let i = 0; i < dept.count; i++) {
      const id = `EMP-${empCounter++}`;
      const level = pickWeighted(
        rng,
        jobLevels.map((l) => ({ value: l, weight: l.weight }))
      );
      const location = pickWeighted(rng, locations);
      const workMode = pickWeighted(rng, workModes);
      const gender = pickWeighted(rng, genders);

      const ageBase =
        level.name === 'Associate'
          ? 24
          : level.name === 'Analyst / Executive'
          ? 27
          : level.name === 'Senior Executive'
          ? 31
          : level.name === 'Manager'
          ? 35
          : 40;
      const age = clamp(Math.round(ageBase + (rng() - 0.35) * 8), 21, 56);

      const tenureYears = round1(
        clamp(
          (level.name === 'Associate' ? 1.4 : level.name === 'Senior Lead' ? 5.6 : 3.1) +
            (rng() - 0.35) * 4.2,
          0.3,
          12.5
        )
      );

      const ctcMultiplier =
        dept.name === 'Engineering' || dept.name === 'Product & Design'
          ? 1.18
          : dept.name === 'Sales'
          ? 1.02
          : 0.94;
      const annualCtcLakh = round1(
        clamp(level.ctcBase * ctcMultiplier * (0.84 + rng() * 0.34), 3.8, 44.0)
      );

      const commuteMinutes =
        workMode === 'Remote'
          ? Math.round(5 + rng() * 10)
          : Math.round(18 + rng() * 58);

      const overtimeProb =
        dept.name === 'Sales'
          ? 0.48
          : dept.name === 'Engineering'
          ? 0.42
          : dept.name === 'Operations'
          ? 0.36
          : 0.18;
      const overtime: 'Yes' | 'No' = rng() < overtimeProb ? 'Yes' : 'No';

      const managerRating = round1(clamp(2.2 + rng() * 2.7, 1.2, 5.0));
      const jobSatisfaction = Math.round(clamp(1.7 + rng() * 3.3, 1, 5));
      const workLifeBalance = Math.round(
        clamp((overtime === 'Yes' ? 2.1 : 3.3) + (rng() - 0.4) * 2.2, 1, 5)
      );
      const performanceRating = pickWeighted(rng, [
        { value: 2, weight: 8 },
        { value: 3, weight: 46 },
        { value: 4, weight: 32 },
        { value: 5, weight: 14 },
      ]);

      const yearsSincePromotion = round1(
        clamp(Math.min(tenureYears, 0.4 + rng() * 4.8), 0, 8.0)
      );
      const trainingHours = Math.round(clamp(12 + rng() * 48, 4, 80));

      // Compute illustrative attrition propensity based on operational drivers (never gender or age)
      let risk = dept.baseRisk * 0.65 + level.riskAdj * 0.6;
      if (overtime === 'Yes') risk += 0.14;
      if (jobSatisfaction <= 2) risk += 0.15;
      else if (jobSatisfaction >= 4) risk -= 0.08;
      if (managerRating < 2.8) risk += 0.12;
      else if (managerRating >= 4.0) risk -= 0.06;
      if (yearsSincePromotion >= 3.0) risk += 0.11;
      if (tenureYears < 1.8) risk += 0.06;
      if (annualCtcLakh < level.ctcBase * 0.92) risk += 0.07;
      if (location === 'Gurugram' && dept.name === 'Sales') risk += 0.05;

      risk = clamp(risk, 0.02, 0.68);
      const isAttrition = rng() < risk;
      const attrition: 'Yes' | 'No' = isAttrition ? 'Yes' : 'No';

      let exitDate = '';
      let exitType = '';
      let exitReason = '';

      if (isAttrition) {
        const month = Math.floor(1 + rng() * 11);
        const day = Math.floor(1 + rng() * 27);
        exitDate = `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        exitType = rng() < 0.86 ? 'Voluntary' : 'Involuntary';

        if (exitType === 'Involuntary') {
          exitReason = pickWeighted(rng, [
            { value: 'Performance Misalignment', weight: 65 },
            { value: 'Role Restructuring', weight: 35 },
          ]);
        } else {
          const reasonWeights = [
            {
              value: 'Workload & Overtime Burnout',
              weight: overtime === 'Yes' ? 38 : 10,
            },
            {
              value: 'Career Growth Stagnation',
              weight: yearsSincePromotion >= 2.5 ? 36 : 16,
            },
            {
              value: 'Compensation & Pay Parity',
              weight: annualCtcLakh < level.ctcBase * 0.96 ? 34 : 18,
            },
            {
              value: 'Manager Relationship',
              weight: managerRating < 3.0 ? 30 : 9,
            },
            {
              value: 'Better External Offer',
              weight: performanceRating >= 4 ? 26 : 14,
            },
            {
              value: 'Relocation & Personal',
              weight: 10,
            },
          ];
          exitReason = pickWeighted(rng, reasonWeights);
        }
      }

      records.push({
        Employee_ID: id,
        Department: dept.name,
        Job_Level: level.name,
        Location: location,
        Gender: gender,
        Age: age,
        Tenure_Years: tenureYears,
        Annual_CTC_Lakh: annualCtcLakh,
        Work_Mode: workMode,
        Commute_Minutes: commuteMinutes,
        Overtime: overtime,
        Job_Satisfaction: jobSatisfaction,
        Work_Life_Balance: workLifeBalance,
        Manager_Rating: managerRating,
        Performance_Rating: performanceRating,
        Years_Since_Promotion: yearsSincePromotion,
        Training_Hours: trainingHours,
        Attrition: attrition,
        Exit_Date: exitDate,
        Exit_Type: exitType,
        Exit_Reason: exitReason,
      });
    }
  }

  return records;
}

export const DEMO_EMPLOYEES: EmployeeRecord[] = buildDemoEmployees();
