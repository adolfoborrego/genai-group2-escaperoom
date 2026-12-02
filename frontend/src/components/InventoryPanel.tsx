import type { InventoryView, JournalView } from '../types/game'

interface Props {
  inventory: InventoryView[]
  journal: JournalView[]
}

export default function InventoryPanel({ inventory, journal }: Props) {
  return (
    <div className="collection-stack">
      <section className="collection-card inventory-dock" aria-labelledby="inventory-title">
        <div className="card-heading">
          <h2 id="inventory-title">Inventory</h2>
          <span className="count">{inventory.length} acquired</span>
        </div>
        <ul className="item-list">
          {inventory.map((item) => <li key={item.id} title={item.description}><span className="item-glyph" aria-hidden="true">◇</span><strong>{item.label}</strong><span className="sr-only">{item.description}</span></li>)}
          {Array.from({ length: Math.max(0, 5 - inventory.length) }, (_, index) => <li className="empty-slot" key={`empty-${index}`} aria-label="Empty inventory slot"><span aria-hidden="true">+</span></li>)}
        </ul>
      </section>
      <details className="journal-drawer"><summary>Field journal <span className="count">{journal.length} entries</span></summary><div className="journal-list">{journal.length === 0 ? <p className="muted">Discovered notes appear here.</p> : journal.map((entry) => <article key={entry.id}><h3>{entry.title}</h3><p>{entry.text}</p></article>)}</div></details>
    </div>
  )
}
