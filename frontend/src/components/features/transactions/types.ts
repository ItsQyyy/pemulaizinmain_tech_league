export type HealingStatus = 'Cleaned' | 'Ambiguous' | 'Duplicate' | 'Verified' | 'Raw'

export interface ComparisonRow {
  id: string
  date: string
  description: string
  cleaningNotes: string
  category: string
  rawAmount: string
  normalizedAmount: number | null
  transactionType: 'income' | 'expense' | null
  status: HealingStatus
}

export interface BatchSummaryData {
  totalRows: number
  cleaned: number
  ambiguous: number
  duplicates: number
  retries: number
}

export type PreviewState = 'ideal' | 'loading' | 'empty' | 'error'

export interface RawCsvRow {
  [key: string]: string
}
