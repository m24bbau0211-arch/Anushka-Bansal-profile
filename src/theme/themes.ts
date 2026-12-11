export type ThemeId = 'navy_teal' | 'boardroom_cobalt' | 'harbor_emerald';

export interface DashboardTheme {
  id: ThemeId;
  label: string;
  heroBg: string;
  heroBorder: string;
  accentBg: string;
  accentHoverBg: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  primaryDark: string;
  primaryChart: string;
  secondaryChart: string;
  accentChart: string;
  doughnutPalette: string[];
}

export const DASHBOARD_THEMES: Record<ThemeId, DashboardTheme> = {
  navy_teal: {
    id: 'navy_teal',
    label: 'Navy & Teal',
    heroBg: '#0f2744',
    heroBorder: '#16365d',
    accentBg: '#0d9488',
    accentHoverBg: '#0f766e',
    accentText: '#0f766e',
    accentSoftBg: 'bg-teal-50/60',
    accentSoftBorder: 'border-teal-200',
    primaryDark: '#0f2744',
    primaryChart: '#0f2744',
    secondaryChart: '#1e497a',
    accentChart: '#0d9488',
    doughnutPalette: [
      '#0f2744',
      '#0d9488',
      '#1e497a',
      '#14b8a6',
      '#475569',
      '#0f766e',
      '#64748b',
      '#94a3b8',
    ],
  },
  boardroom_cobalt: {
    id: 'boardroom_cobalt',
    label: 'Boardroom Slate',
    heroBg: '#0f172a',
    heroBorder: '#1e293b',
    accentBg: '#0284c7',
    accentHoverBg: '#0369a1',
    accentText: '#0369a1',
    accentSoftBg: 'bg-sky-50/60',
    accentSoftBorder: 'border-sky-200',
    primaryDark: '#0f172a',
    primaryChart: '#0f172a',
    secondaryChart: '#334155',
    accentChart: '#0284c7',
    doughnutPalette: [
      '#0f172a',
      '#0284c7',
      '#334155',
      '#0ea5e9',
      '#475569',
      '#0369a1',
      '#64748b',
      '#94a3b8',
    ],
  },
  harbor_emerald: {
    id: 'harbor_emerald',
    label: 'Deep Harbor',
    heroBg: '#0a2540',
    heroBorder: '#13375b',
    accentBg: '#059669',
    accentHoverBg: '#047857',
    accentText: '#047857',
    accentSoftBg: 'bg-emerald-50/60',
    accentSoftBorder: 'border-emerald-200',
    primaryDark: '#0a2540',
    primaryChart: '#0a2540',
    secondaryChart: '#1d4d7a',
    accentChart: '#059669',
    doughnutPalette: [
      '#0a2540',
      '#059669',
      '#1d4d7a',
      '#10b981',
      '#475569',
      '#047857',
      '#64748b',
      '#94a3b8',
    ],
  },
};
