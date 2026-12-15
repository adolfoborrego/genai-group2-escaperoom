import { audioManager } from '../audio/audioManager'
import Icon from '../ui/Icon'
import type { MapRoomView, RoomId } from '../types/game'

interface Props {
  rooms: MapRoomView[]
  busy: boolean
  onMove: (roomId: RoomId) => void
}

// A locked room is still sent to the server, which answers with the reason.
export default function RoomMap({ rooms, busy, onMove }: Props) {
  return (
    <nav className="room-map" aria-label="Facility map">
      <ol>
        {rooms.map((room, index) => (
          <li key={room.room_id}>
            <button
              type="button"
              className={`map-room ${room.current ? 'is-current' : ''} ${room.enabled ? '' : 'is-locked'}`}
              onClick={() => {
                if (busy || room.current) return
                if (room.enabled) audioManager.sfx('ui_click')
                onMove(room.room_id)
              }}
              aria-current={room.current ? 'location' : undefined}
              aria-disabled={busy || room.current}
              aria-label={`${room.name}: ${room.current ? 'you are here' : room.enabled ? 'go to room' : 'locked'}`}
              title={room.name}
            >
              <span className="map-index" aria-hidden="true">{room.enabled || room.current ? String(index + 1).padStart(2, '0') : <Icon name="lock" size={12} />}</span>
              <span className="map-name" aria-hidden="true">{room.name}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
