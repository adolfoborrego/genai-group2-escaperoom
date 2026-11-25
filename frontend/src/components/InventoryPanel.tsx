import type { InventoryView, JournalView } from '../types/game'

interface Props {
  inventory: InventoryView[]
  journal: JournalView[]
}

export default function InventoryPanel({ inventory, journal }: Props) {
  return (
    <div className="collection-stack">
      <section className="card collection-card" aria-labelledby="inventory-title">
        <div className="card-heading">
          <h2 id="inventory-title">Inventory</h2>
          <span className="count">{inventory.length}</span>
        </div>
        {inventory.length === 0 ? <p className="muted">No objects collected yet.</p> : (
          <ul className="item-list">
            {inventory.map((item) => (
              <li key={item.id}>
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card collection-card" aria-labelledby="journal-title">
        <div className="card-heading">
          <h2 id="journal-title">Journal</h2>
          <span className="count">{journal.length}</span>
        </div>
        {journal.length === 0 ? <p className="muted">Discovered notes appear here.</p> : (
          <div className="journal-list">
            {journal.map((entry) => (
              <article key={entry.id}>
                <h3>{entry.title}</h3>
                <p>{entry.text}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
