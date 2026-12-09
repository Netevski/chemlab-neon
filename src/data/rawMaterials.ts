export interface RawMaterial {
  id: string
  name: string
  formula: string
  price: number
  color: string
  note: string
}

export const RAW_MATERIALS: RawMaterial[] = [
  { id: 'C', name: 'Углерод', formula: 'C', price: 4, color: '#94a3b8', note: 'Уголь, сажа' },
  { id: 'H2', name: 'Водород', formula: 'H₂', price: 3, color: '#7dd3fc', note: 'Газ, лёгкий' },
  { id: 'O2', name: 'Кислород', formula: 'O₂', price: 3, color: '#fca5a5', note: 'Окислитель' },
  { id: 'H2O', name: 'Вода', formula: 'H₂O', price: 2, color: '#60a5fa', note: 'Растворитель' },
  { id: 'Cl2', name: 'Хлор', formula: 'Cl₂', price: 6, color: '#a3e635', note: 'Галоген' },
  { id: 'NaOH', name: 'Гидроксид натрия', formula: 'NaOH', price: 5, color: '#fbbf24', note: 'Щёлочь' },
  { id: 'NH3', name: 'Аммиак', formula: 'NH₃', price: 10, color: '#c4b5fd', note: 'Азотсодержащее' },
  { id: 'HNO3', name: 'Азотная кислота', formula: 'HNO₃', price: 14, color: '#fb923c', note: 'Нитрующий агент' },
]

export const RAW_BY_ID = new Map(RAW_MATERIALS.map((raw) => [raw.id, raw]))
