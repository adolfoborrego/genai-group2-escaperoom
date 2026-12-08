import { useState, type ReactNode } from 'react'
import { imageBox, placeHotspots, sceneArt } from '../rooms/roomLayouts'
import SceneBackdrop from './SceneBackdrop'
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
  style?: React.CSSProperties
}

function AssetImage({ path, alt, className, fallback, style }: AssetImageProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  if (!path || failedPath === path) return <>{fallback}</>
  return <img className={className} src={path} alt={alt} style={style} draggable={false} onError={() => setFailedPath(path)} />
}

/**
 * The room artwork inside a fixed 2:1 frame. The frame is sized by its parent
 * (see .scene-stage), the image is offset so only the declared crop shows, and
 * hotspots use percentages of the same frame, so they stay on their objects at
 * every viewport size.
 */
export default function RoomScene({ scene, manifest, selectedId, busy, onSelect }: Props) {
  const background = manifest?.assets[scene.background_asset_id]
  const art = sceneArt[scene.room_id]
  const placements = placeHotspots(scene.room_id, scene.hotspots.map((hotspot) => hotspot.id))

  return (
    <section className="scene-frame" aria-label={`${scene.name} scene`} data-room={scene.room_id}>
      <AssetImage
        path={background?.path}
        alt={background?.alt_text || `${scene.name} scene`}
        className="scene-background"
        style={art ? imageBox(art.crop) : undefined}
        fallback={<SceneBackdrop roomId={scene.room_id} />}
      />
      <div className="scene-vignette" aria-hidden="true" />
      <ul className="hotspot-layer" aria-label="Interactive objects">
        {scene.hotspots.map((hotspot) => {
          const asset = hotspot.asset_id ? manifest?.assets[hotspot.asset_id] : undefined
          const placement = placements[hotspot.id]
          const selected = selectedId === hotspot.id
          return (
            <li key={hotspot.id} className="hotspot-slot" style={{ left: `${placement.left}%`, top: `${placement.top}%` }}>
              <button
                type="button"
                className={`hotspot label-${placement.label} ${selected ? 'is-selected' : ''} ${hotspot.enabled ? '' : 'is-locked'}`}
                data-hotspot={hotspot.id}
                onClick={() => onSelect(hotspot)}
                aria-disabled={busy}
                aria-pressed={selected}
                aria-label={`${hotspot.label}${hotspot.enabled ? '' : ', locked'}. ${hotspot.alt_text}`}
              >
                <span className="hotspot-marker" aria-hidden="true">
                  <span className="hotspot-ring" />
                  <AssetImage path={asset?.path} alt="" className="hotspot-icon" fallback={<span className="hotspot-glyph">{hotspot.enabled ? '+' : '×'}</span>} />
                </span>
                <span className="hotspot-label" aria-hidden="true">
                  {hotspot.label}
                  {!hotspot.enabled && <span className="hotspot-state">Locked</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
