export interface StatusLabel {
  value: string;
  meaning: string;
  color: string;
  bgColor: string;
}

export const STATUS_LABELS: StatusLabel[] = [
  {
    value: 'Correct',
    meaning: 'The extracted value matches reality within accepted tolerance',
    color: '#006100',
    bgColor: '#C6EFCE',
  },
  {
    value: 'Incorrect',
    meaning: 'The extracted value is wrong, outdated, or refers to the wrong entity',
    color: '#9C0006',
    bgColor: '#FFC7CE',
  },
  {
    value: 'Null',
    meaning: 'Value is missing in the extracted data but CAN be found in the real scenario',
    color: '#333333',
    bgColor: '#D9D9D9',
  },
  {
    value: 'Not Found',
    meaning: 'Value cannot be found in any approved source (or does not exist)',
    color: '#9C6500',
    bgColor: '#FFEB9C',
  },
];
