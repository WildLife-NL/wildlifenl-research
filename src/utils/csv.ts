// Flattening API records into table rows and CSV files, moved out of the Export page so every export shares it
import { slugify, todayStamp } from './format';

export interface TableData {
  headers: string[];
  rows: string[][];
}

export interface TableOptions {
  keepIDs?: string[]; // ID columns this export keeps on top of the linking ones, for example the interactions export's own ID
}

// The app user and the interaction (one filled-in questionnaire) a row belongs to, the only IDs that link rows together
const LINKING_ID_COLUMNS = [/^user_?ID$/, /(^|_)interaction_?ID$/, /(^|_)interaction_user_ID$/];

// App users are only known by their ID (GDPR): the user an interaction or message belongs to, the reporter of an interaction and the owner of an alarm zone.
// Researcher names, such as the experiment owner, stay
const APP_USER_NAME_COLUMNS = [/^user_?[nN]ame$/, /(^|_)interaction_user_name$/, /(^|_)zone_user_name$/];

// Other record IDs mean nothing to researchers, so exports leave out every column ending in ID except the linking ones, and every app user name
export const isLeftOutColumn = (key: string, keepIDs: string[] = []): boolean =>
  (key.endsWith('ID') && !keepIDs.includes(key) && !LINKING_ID_COLUMNS.some((pattern) => pattern.test(key))) ||
  APP_USER_NAME_COLUMNS.some((pattern) => pattern.test(key));

// Collects every nested key as one column name joined with "_", for example interaction_location_latitude
const extractKeys = (obj: any, parentKey: string, keys: Set<string>) => {
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const fullKey = parentKey ? `${parentKey}_${key}` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        extractKeys(obj[key], fullKey, keys);
      } else {
        keys.add(fullKey);
      }
    }
  }
};

// Dynamic and nested fields become columns, booleans are written as true or false and null as "null", as the CSV always was
export const buildTableData = (data: any[] | null | undefined, options: TableOptions = {}): TableData => {
  if (!data || data.length === 0) return { headers: [], rows: [] };

  const allKeys = new Set<string>();
  data.forEach((obj) => extractKeys(obj, '', allKeys));

  const headers = Array.from(allKeys).filter((key) => !isLeftOutColumn(key, options.keepIDs));
  const rows = data.map((obj) =>
    headers.map((key) => {
      let value = obj;
      key.split('_').forEach((part) => {
        value = value ? value[part] : '';
      });
      if (typeof value === 'boolean') return value.toString();
      if (typeof value === 'object') return JSON.stringify(value);
      return value === undefined ? '' : String(value);
    })
  );

  return { headers, rows };
};

// Quote values containing commas, quotes or line breaks so they stay in their own column
export const escapeCSVValue = (value: unknown): string => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// CSV text with the raw column names in the first row
export const toCSV = (data: any[] | null | undefined, options: TableOptions = {}): string => {
  if (!data || data.length === 0) return '';
  const { headers, rows } = buildTableData(data, options);
  return [headers, ...rows].map((row) => row.map(escapeCSVValue).join(',')).join('\n');
};

// "Responses_Wild-boar-road-crossings_2026-10-25.csv"
export const exportFileName = (prefix: string, name: string, now: Date = new Date()): string =>
  `${prefix}_${slugify(name)}_${todayStamp(now)}.csv`;

// Hands the CSV to the browser as a download
export const downloadCSV = (fileName: string, data: any[], options: TableOptions = {}): void => {
  const blob = new Blob([toCSV(data, options)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
