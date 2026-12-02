import { useState, type ReactNode } from 'react'
import { placeHotspots } from '../rooms/roomLayouts'
import type { AssetManifest, HotspotView, Scene } from '../types/game'

interface Props {
  scene: Scene
  manifest: AssetManifest | null
  selectedId: string | null
  busy: boolean
  onSelect: (hotspot: HotspotView) => void
}

interface AssetImageProps {
  path: string | null | undefined
  alt: string
  className: string
  fallback: ReactNode
}

function AssetImage({ path, alt, className, fallback }: AssetImageProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  if (!path || failedPath === path) return <>{fallback}</>
  return <img className={className} src={path} alt={alt} onError={() => setFailedPath(path)} />
}

export default function RoomScene({ scene, manifest, selectedId, busy, onSelect }: Props) {
  const background = manifest?.assets[scene.background_asset_id]
  const placements = placeHotspots(scene.hotspots.map((hotspot) => hotspot.id))

  return (
    <section className="scene-panel" aria-label={`${scene.name} scene`}>
      <div className="scene-heading">
        <span className="eyebrow">Interactive scene</span>
        <span className="scene-instruction">Select an object to inspect or use it.</span>
      </div>
      <div className="scene-canvas">
        <AssetImage
          path={background?.path}
          alt={background?.alt_text || `${scene.name} scene`}
          className="scene-background"
          fallback={(
            <>
              <div className="scene-grid" aria-hidden="true" />
              <span className="scene-placeholder" aria-hidden="true">{background?.placeholder_label || scene.name}</span>
            </>
          )}
        />
        {scene.hotspots.map((hotspot) => {
          const asset = hotspot.asset_id ? manifest?.assets[hotspot.asset_id] : undefined
          const placement = placements[hotspot.id]
          return (
            <button
              key={hotspot.id}
              type="button"
              className={`hotspot ${selectedId === hotspot.id ? 'is-selected' : ''} ${hotspot.enabled ? '' : 'is-locked'}`}
              style={{ left: `${placement.left}%`, top: `${placement.top}%` }}
              onClick={() => onSelect(hotspot)}
              aria-disabled={busy}
              aria-pressed={selectedId === hotspot.id}
              title={hotspot.alt_text}
            >
              <span className="hotspot-marker" aria-hidden="true">
                <AssetImage path={asset?.path} alt="" className="hotspot-icon" fallback={hotspot.enabled ? '+' : '×'} />
              </span>
              <span className="hotspot-label">
                {hotspot.label}
                {!hotspot.enabled && <span className="hotspot-state"> (locked)</span>}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
