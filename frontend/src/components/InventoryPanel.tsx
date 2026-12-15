import { useState } from 'react'
import { audioManager } from '../audio/audioManager'
import Icon from '../ui/Icon'
import type { AssetManifest, InventoryView } from '../types/game'

interface Props {
  inventory: InventoryView[]
  journalCount: number
  manifest: AssetManifest | null
  onOpenJournal: () => void
}

const MIN_SLOTS = 6

/**
 * Inventory strip. Selecting a slot only reveals its description: items are
 * used through scene objects, and the server stays the owner of inventory.
 */
export default function InventoryPanel({ inventory, journalCount, manifest, onOpenJournal }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = inventory.find((item) => item.id === selectedId) ?? null
  const empty = Math.max(0, MIN_SLOTS - inventory.length)

  return (
    <section className="inventory" aria-labelledby="inventory-title">
      <div className="inventory-heading">
        <h2 id="inventory-title">Inventory</h2>
        <span className="count">{inventory.length} item{inventory.length === 1 ? '' : 's'}</span>
      </div>
      <ul className="slot-list">
        {inventory.map((item) => {
          const icon = item.asset_id ? manifest?.assets[item.asset_id]?.path : null
          const isSelected = item.id === selectedId
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`slot ${isSelected ? 'is-selected' : ''}`}
                aria-pressed={isSelected}
                aria-label={`${item.label}. ${item.description}`}
                onClick={() => { audioManager.sfx(isSelected ? 'ui_back' : 'ui_select'); setSelectedId(isSelected ? null : item.id) }}
              >
                {icon ? <img className="slot-icon" src={icon} alt="" /> : <Icon name="pin" size={22} />}
                <span className="slot-tooltip" aria-hidden="true">{item.label}</span>
              </button>
            </li>
          )
        })}
        {Array.from({ length: empty }, (_, index) => <li key={`empty-${index}`}><span className="slot is-empty" aria-hidden="true" /></li>)}
      </ul>
      <p className="inventory-detail" aria-live="polite">
        {selected ? <><strong>{selected.label}</strong><span>{selected.description}</span></> : <span className="muted">{inventory.length ? 'Select an item to read its details.' : 'Collected items appear here.'}</span>}
      </p>
      <button type="button" className="journal-button" onClick={onOpenJournal}>
        <Icon name="journal" />
        <span>Journal</span>
        <span className="count">{journalCount}</span>
      </button>
    </section>
  )
}
