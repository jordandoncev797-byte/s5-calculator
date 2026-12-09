export interface PhysicalConstant {
  id: string;
  symbol: string;
  insertToken: string;
  nameBg: string;
  value: number;
  displayValue: string;
  unit: string;
  category: 'math' | 'physics';
}

export const PHYSICAL_CONSTANTS: PhysicalConstant[] = [
  {
    id: 'c',
    symbol: 'c',
    insertToken: 'c',
    nameBg: 'Скорост на светлината',
    value: 299792458,
    displayValue: '2.99792458×10⁸',
    unit: 'm/s',
    category: 'physics',
  },
  {
    id: 'g',
    symbol: 'g₀',
    insertToken: 'g₀',
    nameBg: 'Земно ускорение',
    value: 9.80665,
    displayValue: '9.80665',
    unit: 'm/s²',
    category: 'physics',
  },
  {
    id: 'h',
    symbol: 'h',
    insertToken: 'h',
    nameBg: 'Константа на Планк',
    value: 6.62607015e-34,
    displayValue: '6.62607015×10⁻³⁴',
    unit: 'J·s',
    category: 'physics',
  },
  {
    id: 'NA',
    symbol: 'Nₐ',
    insertToken: 'Nₐ',
    nameBg: 'Число на Авогадро',
    value: 6.02214076e23,
    displayValue: '6.02214076×10²³',
    unit: 'mol⁻¹',
    category: 'physics',
  },
  {
    id: 'kB',
    symbol: 'kB',
    insertToken: 'kB',
    nameBg: 'Константа на Болцман',
    value: 1.380649e-23,
    displayValue: '1.380649×10⁻²³',
    unit: 'J/K',
    category: 'physics',
  },
  {
    id: 'G',
    symbol: 'G',
    insertToken: 'G',
    nameBg: 'Гравитационна конст.',
    value: 6.6743e-11,
    displayValue: '6.6743×10⁻¹¹',
    unit: 'm³/kg·s²',
    category: 'physics',
  },
  {
    id: 'R',
    symbol: 'R',
    insertToken: 'R',
    nameBg: 'Универсална газова',
    value: 8.314462618,
    displayValue: '8.3144626',
    unit: 'J/mol·K',
    category: 'physics',
  },
  {
    id: 'pi',
    symbol: 'π',
    insertToken: 'π',
    nameBg: 'Числото Пи',
    value: Math.PI,
    displayValue: '3.1415926536',
    unit: 'rad',
    category: 'math',
  },
  {
    id: 'e',
    symbol: 'e',
    insertToken: 'e',
    nameBg: 'Ойлерово число',
    value: Math.E,
    displayValue: '2.7182818285',
    unit: '—',
    category: 'math',
  },
];

export const CONSTANT_VALUE_MAP: Record<string, number> = {
  π: Math.PI,
  pi: Math.PI,
  e: Math.E,
  c: 299792458,
  'g₀': 9.80665,
  g0: 9.80665,
  g: 9.80665,
  h: 6.62607015e-34,
  'Nₐ': 6.02214076e23,
  NA: 6.02214076e23,
  N_A: 6.02214076e23,
  kB: 1.380649e-23,
  k_B: 1.380649e-23,
  G: 6.6743e-11,
  R: 8.314462618,
};
