import { usePinnedCharts } from '../model/pinned-store'
import { METRIC_CATALOG } from '../model/catalog'
import { GeneratedChart } from './GeneratedChart'

/** Charts pinned from "Ask your data", rendered below the main dashboard grid. */
export function PinnedCharts() {
  const charts = usePinnedCharts(s => s.charts)
  const unpin = usePinnedCharts(s => s.unpin)

  // Stored data is untrusted input: skip anything that no longer matches the catalog.
  const valid = charts.filter(c => c.spec.metric in METRIC_CATALOG)
  if (valid.length === 0) return null

  return (
    <section className="ai-section" aria-labelledby="pinned-title">
      <div className="section-head">
        <h2 id="pinned-title" className="section-title">Pinned charts</h2>
        <p className="section-subtitle">Charts you pinned from Ask your data. Saved in this browser.</p>
      </div>
      <div className="pinned-grid">
        {valid.map(chart => (
          <div key={chart.id} className="pinned-item">
            <GeneratedChart spec={chart.spec} />
            <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => unpin(chart.id)}
                aria-label={`Remove "${chart.spec.title}" from the dashboard`}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
