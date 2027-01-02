import type { RawCsvRow } from './types'

export function parseCsvRows(text: string): RawCsvRow[] {
  const records: string[][] = []
  let record: string[] = []
  let field = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        inQuotes = false
      } else {
        field += character
      }
    } else if (character === '"' && field.length === 0) {
      inQuotes = true
    } else if (character === ',') {
      record.push(field)
      field = ''
    } else if (character === '\n') {
      record.push(field.replace(/\r$/, ''))
      if (record.some((value) => value.trim().length > 0)) records.push(record)
      record = []
      field = ''
    } else {
      field += character
    }
  }

  if (inQuotes) throw new Error('The CSV file contains an unclosed quoted field.')
  record.push(field.replace(/\r$/, ''))
  if (record.some((value) => value.trim().length > 0)) records.push(record)
  if (records.length < 2) return []

  const headers = records[0].map((header) => header.trim().toLowerCase())
  if (headers.some((header) => !header)) {
    throw new Error('Every CSV column needs a header.')
  }

  return records.slice(1).map((values, rowIndex) => {
    if (values.length > headers.length) {
      throw new Error(`CSV row ${rowIndex + 2} has more values than the header.`)
    }
    return Object.fromEntries(
      headers.map((header, columnIndex) => [header, values[columnIndex] ?? '']),
    )
  })
}

export function escapeCsvField(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}
