export const READING_SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

export const SLOT_OPTIONS = [
  { value: 'MORNING_FASTING', label: 'Morning (fasting)', shortLabel: 'Morning' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', shortLabel: 'Breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch', shortLabel: 'Lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner', shortLabel: 'Dinner' },
];

export const SLOT_LABELS = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export const MIN_GLUCOSE = 40;
export const MAX_GLUCOSE = 600;
export const MAX_DAILY_READINGS = 4;
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const DEFAULT_PAGE_SIZE = 20;
