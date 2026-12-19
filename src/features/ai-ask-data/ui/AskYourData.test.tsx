import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { useAiSettings } from '@/entities/ai'
import { usePinnedCharts } from '../model/pinned-store'
import { AskYourData } from './AskYourData'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  useAiSettings.setState({ mode: 'demo', apiKey: '' })
  usePinnedCharts.setState({ charts: [] })
})

describe('AskYourData', () => {
  it('answers in demo mode with a chart, rationale and pin action', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AskYourData onOpenSettings={vi.fn()} />)

    await user.type(screen.getByLabelText('Your question'), 'Which channel converts best?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText(/Why this chart:/, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Conversion rate by channel/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pin to dashboard' })).toBeEnabled()
  })

  it('pins the generated chart into the store', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AskYourData onOpenSettings={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'What is the latest revenue?' }))
    await user.click(await screen.findByRole('button', { name: 'Pin to dashboard' }, { timeout: 3000 }))

    expect(usePinnedCharts.getState().charts).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Pinned to dashboard' })).toBeDisabled()
  })

  it('explains missing key in live mode and offers to open settings', async () => {
    useAiSettings.setState({ mode: 'live', apiKey: '' })
    const onOpenSettings = vi.fn()
    const user = userEvent.setup()
    renderWithProviders(<AskYourData onOpenSettings={onOpenSettings} />)

    await user.click(screen.getByRole('button', { name: 'What is the latest revenue?' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/needs your Anthropic API key/)

    await user.click(screen.getByRole('button', { name: 'Open AI settings' }))
    await waitFor(() => expect(onOpenSettings).toHaveBeenCalledTimes(1))
  })

  it('disables Ask while the question is empty', () => {
    renderWithProviders(<AskYourData onOpenSettings={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled()
  })
})
