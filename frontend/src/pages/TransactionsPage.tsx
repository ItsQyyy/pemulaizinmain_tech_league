import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { BatchSummary } from '../components/features/transactions/BatchSummary'
import { ComparisonTable } from '../components/features/transactions/ComparisonTable'
import { UploadWorkspace, type QuickEntry } from '../components/features/transactions/UploadWorkspace'
import { escapeCsvField, parseCsvRows } from '../components/features/transactions/csv'
import {
  SAMPLE_BATCH_SUMMARY,
  SAMPLE_COMPARISON_ROWS,
  SAMPLE_CSV,
} from '../components/features/transactions/sampleBatch'
import type {
  BatchSummaryData,
  ComparisonRow,
  PreviewState,
  RawCsvRow,
} from '../components/features/transactions/types'
import { PageHeader } from '../components/shared/PageHeader'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../hooks/authContext'
import {
  runDataHealing,
  uploadTransactionsFile,
  type HealResponseData,
  type UploadResponseData,
} from '../lib/perlicaApi'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

function getRecordValue(record: Record<string, unknown>, keys: string[]): unknown {
  const rawData = record.raw_data
  const nested =
    rawData && typeof rawData === 'object' && !Array.isArray(rawData)
      ? (rawData as Record<string, unknown>)
      : {}
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key]
    if (nested[key] !== undefined && nested[key] !== null) return nested[key]
  }
  return undefined
}

function asText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function asAmount(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.abs(value)
  if (typeof value !== 'string') return null
  const normalized = Number(value.replace(/[^\d.-]/g, ''))
  return Number.isFinite(normalized) ? Math.abs(normalized) : null
}

function mapHealedRows(result: HealResponseData): ComparisonRow[] {
  const groups: Array<{
    records: Array<Record<string, unknown>>
    status: ComparisonRow['status']
  }> = [
    { records: result.cleaned_transactions, status: 'Cleaned' },
    { records: result.ambiguous_transactions, status: 'Ambiguous' },
    { records: result.duplicate_transactions, status: 'Duplicate' },
  ]

  return groups.flatMap(({ records, status }) =>
    records.map((record, index) => {
      const typeValue = asText(
        getRecordValue(record, ['transaction_type', 'type', 'direction']),
      ).toLowerCase()
      const date = asText(
        getRecordValue(record, ['transaction_date', 'date', 'tanggal']),
      )
      return {
        id:
          asText(getRecordValue(record, ['id', 'transaction_id'])) ||
          `${status.toLowerCase()}-${index}`,
        date: date.slice(0, 10),
        description: asText(
          getRecordValue(record, ['description', 'keterangan', 'memo']),
        ),
        cleaningNotes: asText(
          getRecordValue(record, ['cleaning_notes', 'cleaning_note', 'notes', 'reason']),
        ),
        category: asText(getRecordValue(record, ['category', 'assigned_category'])),
        rawAmount: asText(
          getRecordValue(record, ['raw_amount', 'original_amount', 'amount']),
        ),
        normalizedAmount: asAmount(
          getRecordValue(record, ['normalized_amount', 'cleaned_amount', 'amount']),
        ),
        transactionType: typeValue === 'income' ? 'income' : 'expense',
        status,
      }
    }),
  )
}

function createBatchSummary(
  totalRows: number,
  result: HealResponseData,
): BatchSummaryData {
  return {
    totalRows,
    cleaned: result.cleaned_transactions.length,
    ambiguous: result.ambiguous_transactions.length,
    duplicates: result.duplicate_transactions.length,
    retries: Math.min(3, Math.max(0, result.retry_count)),
  }
}

function csvRowsForHealing(rows: RawCsvRow[]): Array<Record<string, string>> {
  return rows.map((row) => ({ ...row }))
}

function createDownload(): void {
  const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'perlica-sample-messy-transactions.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

function makeQuickEntryCsv(entry: QuickEntry): string {
  return [
    'transaction_date,description,category,raw_amount,transaction_type',
    [
      entry.date,
      escapeCsvField(entry.description),
      '',
      entry.amount,
      entry.transactionType,
    ].join(','),
  ].join('\r\n')
}

export function TransactionsPage() {
  const { getAccessToken, hasRole } = useAuth()
  const [previewState, setPreviewState] = useState<PreviewState>('ideal')
  const [rows, setRows] = useState<ComparisonRow[]>(SAMPLE_COMPARISON_ROWS)
  const [summary, setSummary] = useState<BatchSummaryData>(SAMPLE_BATCH_SUMMARY)
  const [isSample, setIsSample] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progressLabel, setProgressLabel] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [emptyDescription, setEmptyDescription] = useState(
    'Upload a CSV or XLSX export to create a transaction batch. Use the sample file to inspect the preview format.',
  )
  const [canRetryHealing, setCanRetryHealing] = useState(false)
  const [lastParsedRows, setLastParsedRows] = useState<RawCsvRow[]>([])
  const [lastUpload, setLastUpload] = useState<UploadResponseData | null>(null)

  const isFieldStaff = hasRole(['field_staff'])
  const canReviewApprovals = hasRole(['owner', 'ops_manager'])

  function clearBatchPreview(): void {
    setRows([])
    setSummary({ totalRows: 0, cleaned: 0, ambiguous: 0, duplicates: 0, retries: 0 })
    setIsSample(false)
    setNotice(null)
    setErrorMessage(null)
    setCanRetryHealing(false)
    setLastParsedRows([])
    setLastUpload(null)
    setEmptyDescription(
      'Upload a CSV or XLSX export to create a transaction batch. Use the sample file to inspect the preview format.',
    )
  }

  async function runHealing(
    parsedRows: RawCsvRow[],
    upload: UploadResponseData,
  ): Promise<void> {
    setIsProcessing(true)
    setPreviewState('loading')
    setCanRetryHealing(false)
    setErrorMessage(null)
    setProgressLabel('Normalizing imported rows')
    try {
      const result = await runDataHealing(csvRowsForHealing(parsedRows), getAccessToken)
      setProgressLabel('Preparing the before and after comparison')
      const healedRows = mapHealedRows(result)
      setRows(healedRows)
      setSummary(createBatchSummary(upload.row_count, result))
      setIsSample(false)
      setPreviewState(healedRows.length === 0 ? 'empty' : 'ideal')
      setEmptyDescription(
        'The batch was uploaded, but the self-healing response contained no preview rows. Review the batch in the transaction queue or try another export.',
      )
      setNotice(
        `Batch ${upload.upload_batch_id.slice(0, 8)} uploaded and self-healing completed.`,
      )
      setProgressLabel(null)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Self-healing could not process this batch. Try the operation again.',
      )
      setCanRetryHealing(true)
      setPreviewState('error')
      setProgressLabel(null)
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleFile(file: File): Promise<void> {
    clearBatchPreview()
    setPreviewState('loading')

    const extension = file.name.toLowerCase().split('.').pop()
    if (extension !== 'csv' && extension !== 'xlsx') {
      setErrorMessage('Only .csv and .xlsx files are supported.')
      setPreviewState('error')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('The selected file is larger than the 5 MB limit.')
      setPreviewState('error')
      return
    }

    setIsProcessing(true)
    setProgressLabel('Checking file and reading transaction rows')
    try {
      const parsedRows = extension === 'csv' ? parseCsvRows(await file.text()) : []
      setLastParsedRows(parsedRows)
      setProgressLabel('Uploading batch to the transaction queue')
      const upload = await uploadTransactionsFile(file, getAccessToken)
      setLastUpload(upload)
      setSummary({
        totalRows: upload.row_count,
        cleaned: 0,
        ambiguous: 0,
        duplicates: 0,
        retries: 0,
      })

      if (extension === 'csv') {
        if (parsedRows.length === 0) {
          setSummary({
            totalRows: upload.row_count,
            cleaned: 0,
            ambiguous: 0,
            duplicates: 0,
            retries: 0,
          })
          setEmptyDescription(
            'The uploaded CSV has no transaction rows beneath its header. Add at least one row and upload it again.',
          )
          setNotice(`Batch ${upload.upload_batch_id.slice(0, 8)} uploaded with no transaction rows to heal.`)
          setPreviewState('empty')
          setProgressLabel(null)
          return
        }
        await runHealing(parsedRows, upload)
        return
      }

      setSummary({
        totalRows: upload.row_count,
        cleaned: 0,
        ambiguous: 0,
        duplicates: 0,
        retries: 0,
      })
      setEmptyDescription(
        'The XLSX workbook was stored successfully. The current healing API accepts parsed rows but does not return workbook contents to the frontend, so self-healing preview is available for CSV files only.',
      )
      setNotice(
        `Batch ${upload.upload_batch_id.slice(0, 8)} uploaded. XLSX self-healing preview is unavailable with the current API response.`,
      )
      setPreviewState('empty')
      setProgressLabel(null)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'The transaction batch could not be uploaded.',
      )
      setPreviewState('error')
      setProgressLabel(null)
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleQuickEntry(entry: QuickEntry): Promise<boolean> {
    clearBatchPreview()
    setPreviewState('loading')
    setIsProcessing(true)
    setProgressLabel('Saving daily entry to the transaction queue')
    try {
      const csv = makeQuickEntryCsv(entry)
      const file = new File([csv], 'field-daily-entry.csv', { type: 'text/csv' })
      const upload = await uploadTransactionsFile(file, getAccessToken)
      const amount = Number(entry.amount)
      const row: ComparisonRow = {
        id: upload.transaction_ids[0] ?? `field-entry-${Date.now()}`,
        date: entry.date,
        description: entry.description,
        cleaningNotes: 'Saved to the raw transaction queue. A permitted reviewer can self-heal it.',
        category: '',
        rawAmount: entry.amount,
        normalizedAmount: Number.isFinite(amount) ? amount : null,
        transactionType: entry.transactionType,
        status: 'Raw',
      }
      setRows([row])
      setSummary({
        totalRows: upload.row_count,
        cleaned: 0,
        ambiguous: 0,
        duplicates: 0,
        retries: 0,
      })
      setIsSample(false)
      setPreviewState('ideal')
      setNotice('Daily entry saved to the raw transaction queue.')
      setProgressLabel(null)
      return true
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'The daily entry could not be saved.',
      )
      setPreviewState('error')
      setProgressLabel(null)
      return false
    } finally {
      setIsProcessing(false)
    }
  }

  async function retryHealing(): Promise<void> {
    if (!lastUpload || lastParsedRows.length === 0) return
    await runHealing(lastParsedRows, lastUpload)
  }

  return (
    <div className="page-content">
      <PageHeader
        description="Import transaction records, preserve their raw values, and review self-healing results before approval."
        eyebrow="Records"
        title="Transactions"
      />

      <UploadWorkspace
        isFieldStaff={isFieldStaff}
        isProcessing={isProcessing}
        onDownloadSample={createDownload}
        onQuickEntry={handleQuickEntry}
        onSelectFile={(file) => void handleFile(file)}
        progressLabel={progressLabel}
      />

      {notice && (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--color-primary-soft)] px-4 py-3 text-sm text-[var(--color-link)]"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" size={17} />
          <span>{notice}</span>
        </div>
      )}
      <BatchSummary
        canReviewApprovals={canReviewApprovals}
        isSample={isSample}
        summary={summary}
      />

      <ComparisonTable
        canRetry={canRetryHealing}
        displayState={previewState}
        emptyDescription={emptyDescription}
        errorMessage={errorMessage}
        isSample={isSample}
        onRetry={() => void retryHealing()}
        rows={rows}
      />
      {isSample && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Badge tone="neutral">Demonstration preview</Badge>
          <span>Upload a file to replace the sample rows with a live batch.</span>
        </div>
      )}
    </div>
  )
}
