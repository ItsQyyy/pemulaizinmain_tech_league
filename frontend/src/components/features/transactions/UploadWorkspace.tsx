import { FileDown, FileSpreadsheet, PenLine, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Button } from '../../ui/Button'

export interface QuickEntry {
  date: string
  description: string
  amount: string
  transactionType: 'income' | 'expense'
}

interface UploadWorkspaceProps {
  isFieldStaff: boolean
  isProcessing: boolean
  progressLabel: string | null
  onSelectFile: (file: File) => void
  onDownloadSample: () => void
  onQuickEntry: (entry: QuickEntry) => Promise<boolean>
}

function localDateString(): string {
  const now = new Date()
  const localOffset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - localOffset).toISOString().slice(0, 10)
}

export function UploadWorkspace({
  isFieldStaff,
  isProcessing,
  progressLabel,
  onSelectFile,
  onDownloadSample,
  onQuickEntry,
}: UploadWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [activeTab, setActiveTab] = useState<'upload' | 'field'>('upload')
  const [isDragging, setIsDragging] = useState(false)
  const [date, setDate] = useState(localDateString)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>('expense')
  const [isSavingEntry, setIsSavingEntry] = useState(false)

  function acceptFile(file: File | undefined): void {
    if (file) onSelectFile(file)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setIsDragging(false)
    acceptFile(event.dataTransfer.files[0])
  }

  async function handleQuickEntry(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setIsSavingEntry(true)
    try {
      const saved = await onQuickEntry({
        date,
        description: description.trim(),
        amount,
        transactionType,
      })
      if (saved) {
        setDate(localDateString())
        setDescription('')
        setAmount('')
        setTransactionType('expense')
      }
    } finally {
      setIsSavingEntry(false)
    }
  }

  return (
    <section
      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      id="transaction-upload"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 pt-3 sm:px-6">
        <div
          aria-label="Transaction input method"
          className="flex min-w-0 flex-wrap gap-x-5"
          role="group"
        >
          <button
            aria-pressed={activeTab === 'upload'}
            className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-1 text-sm font-semibold ${
              activeTab === 'upload'
                ? 'border-[var(--color-primary)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            onClick={() => setActiveTab('upload')}
            type="button"
          >
            <Upload aria-hidden="true" size={17} />
            Upload CSV / XLSX
          </button>
          {isFieldStaff && (
            <button
              aria-pressed={activeTab === 'field'}
              className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-1 text-sm font-semibold ${
                activeTab === 'field'
                  ? 'border-[var(--color-primary)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              onClick={() => setActiveTab('field')}
              type="button"
            >
              <PenLine aria-hidden="true" size={17} />
              Field quick-entry
            </button>
          )}
        </div>
        {activeTab === 'upload' && (
          <span className="pb-3 text-xs text-[var(--text-secondary)]">
            Maximum 5 MB. CSV or XLSX.
          </span>
        )}
      </div>

      {activeTab === 'upload' && (
        <div
          className="grid gap-4 p-4 sm:p-6"
          id="upload-panel"
        >
          <div
            className={`grid justify-items-center gap-4 rounded-xl border-2 border-dashed px-4 py-8 text-center sm:px-8 ${
              isDragging
                ? 'border-[var(--color-link)] bg-[var(--color-primary-soft)]'
                : 'border-[var(--color-link)] bg-[var(--color-primary-soft)]'
            }`}
            onDragEnter={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setIsDragging(false)
              }
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          >
            <FileSpreadsheet aria-hidden="true" className="text-[var(--color-link)]" size={30} />
            <div className="max-w-2xl">
              <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
                Drop a transaction export here
              </h2>
              <p className="mb-0 mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Upload a CSV or Excel workbook up to 5 MB. Raw input is retained for review.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                className="pixel-frame min-h-11"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                variant="primary"
              >
                Select file
              </Button>
              <input
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                aria-label="Choose a CSV or XLSX transaction file"
                className="sr-only"
                disabled={isProcessing}
                onChange={(event) => {
                  acceptFile(event.currentTarget.files?.[0])
                  event.currentTarget.value = ''
                }}
                ref={fileInputRef}
                type="file"
              />
              <Button
                className="min-h-11"
                disabled={isProcessing}
                onClick={onDownloadSample}
                variant="secondary"
              >
                <FileDown aria-hidden="true" size={17} />
                Download Sample Messy CSV
              </Button>
            </div>
          </div>

          {progressLabel && (
            <div
              aria-live="polite"
              className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--color-primary-soft)] px-4 py-3 text-sm"
              role="status"
            >
              <span aria-hidden="true" className="pixel-loader" />
              <span className="font-semibold text-[var(--color-link)]">Self-healing pipeline</span>
              <span className="text-[var(--text-primary)]">{progressLabel}</span>
            </div>
          )}
        </div>
      )}

      {activeTab === 'field' && isFieldStaff && (
        <form
          className="grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-6"
          id="field-panel"
          onSubmit={(event) => void handleQuickEntry(event)}
        >
          <div className="grid min-w-0 gap-2">
            <label className="text-sm font-semibold" htmlFor="field-type">
              Type
            </label>
            <select
              className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus-visible:border-[var(--color-link)]"
              id="field-type"
              onChange={(event) =>
                setTransactionType(
                  event.currentTarget.value === 'income' ? 'income' : 'expense',
                )
              }
              value={transactionType}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div className="grid min-w-0 gap-2">
            <label className="text-sm font-semibold" htmlFor="field-date">Date</label>
            <input
              className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus-visible:border-[var(--color-link)]"
              id="field-date"
              onChange={(event) => setDate(event.currentTarget.value)}
              required
              type="date"
              value={date}
            />
          </div>
          <div className="grid min-w-0 gap-2 lg:col-span-2">
            <label className="text-sm font-semibold" htmlFor="field-description">
              Description
            </label>
            <input
              className="min-h-11 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:border-[var(--color-link)]"
              id="field-description"
              onChange={(event) => setDescription(event.currentTarget.value)}
              placeholder="Transaction description"
              required
              value={description}
            />
          </div>
          <div className="grid min-w-0 gap-2">
            <label className="text-sm font-semibold" htmlFor="field-amount">
              Amount (IDR)
            </label>
            <input
              className="min-h-11 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-[var(--font-mono)] text-sm tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:border-[var(--color-link)]"
              id="field-amount"
              inputMode="numeric"
              onChange={(event) => setAmount(event.currentTarget.value)}
              pattern="[0-9]+"
              placeholder="185000"
              required
              value={amount}
            />
          </div>
          <Button
            className="min-h-11 sm:col-span-2 lg:col-span-1"
            disabled={isProcessing || isSavingEntry}
            type="submit"
            variant="primary"
          >
            <PenLine aria-hidden="true" size={17} />
            {isSavingEntry ? 'Saving entry...' : 'Add entry'}
          </Button>
        </form>
      )}
    </section>
  )
}
