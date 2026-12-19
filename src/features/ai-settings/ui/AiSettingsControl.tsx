import { useCallback, useState } from 'react'
import { useAiSettings } from '@/entities/ai'
import { AiSettingsDialog } from './AiSettingsDialog'

interface AiSettingsControlProps {
  /** Lets other sections (e.g. Ask your data) open the dialog. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function AiSettingsControl({ open: controlledOpen, onOpenChange }: AiSettingsControlProps) {
  const mode = useAiSettings(s => s.mode)
  const [localOpen, setLocalOpen] = useState(false)
  const open = controlledOpen ?? localOpen
  const setOpen = useCallback((next: boolean) => {
    onOpenChange?.(next)
    setLocalOpen(next)
  }, [onOpenChange])

  return (
    <>
      <button
        type="button"
        className="btn btn-small"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">✦</span> AI: {mode === 'live' ? 'Live' : 'Demo'}
      </button>
      {open && <AiSettingsDialog onClose={() => setOpen(false)} />}
    </>
  )
}
