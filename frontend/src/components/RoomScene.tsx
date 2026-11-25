import { useState } from 'react'
import { room1Layout } from '../rooms/room1Layout'
import type { AssetManifest, HotspotView, Scene } from '../types/game'

interface Props {
  scene: Scene
  manifest: AssetManifest | null
  selectedId: string | null
  busy: boolean
  onSelect: (hotspot: HotspotView) => void
}

function AssetImage({ path, alt, className }: { path: string | null | undefined; alt: string; className: string }) {
  const [failed, setFailed] = useState(false)
  if (!path || failed) return null
  return <img className={className} src={path} alt={alt} onError={() => setFailed(true)} />
}

export default function RoomScene({ scene, manifest, selectedId, busy, onSelect }: Props) {
  const background = manifest?.assets[scene.background_asset_id]

  return (
    <section className="scene-panel" aria-label="The Awakening Chamber scene">
      <div className="scene-heading">
        <span className="eyebrow">Room 01 · interactive scene</span>
        <span className="scene-instruction">Select an object to inspect or use it.</span>
      </div>
      <div className="scene-canvas">
        <AssetImage path={background?.path} alt={background?.alt_text || 'Room scene'} className="scene-background" />
        <div className="scene-grid" aria-hidden="true" />
        <span className="scene-placeholder" aria-hidden="true">{background?.placeholder_label || 'The Awakening Chamber'}</span>
        {scene.hotspots.map((hotspot) => {
          const placement = room1Layout[hotspot.id]
          const asset = hotspot.asset_id ? manifest?.assets[hotspot.asset_id] : undefined
          return (
            <button
              key={hotspot.id}
              type="button"
              className={`hotspot ${selectedId === hotspot.id ? 'is-selected' : ''} ${hotspot.enabled ? '' : 'is-locked'}`}
              style={placement ? { left: placement.left, top: placement.top } : undefined}
              onClick={() => onSelect(hotspot)}
              disabled={busy}
              aria-pressed={selectedId === hotspot.id}
              aria-label={`${hotspot.label}${hotspot.enabled ? '' : ', unavailable'}`}
              title={hotspot.alt_text}
            >
              <span className="hotspot-marker" aria-hidden="true">
                <AssetImage path={asset?.path} alt="" className="hotspot-icon" />
                {hotspot.enabled ? '+' : '×'}
              </span>
              <span className="hotspot-label">{hotspot.label}</span>
            </button>
          )
        })}
      </div>
      <p className="scene-caption">Placeholder scene. Each labeled hotspot remains usable without final artwork.</p>
    </section>
  )
}
