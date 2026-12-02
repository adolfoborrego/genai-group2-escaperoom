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
      <span className="eyebrow" aria-hidden="true">Map</span>
      <ol>
        {rooms.map((room) => (
          <li key={room.room_id}>
            <button
              type="button"
              className={`map-room ${room.current ? 'is-current' : ''} ${room.enabled ? '' : 'is-locked'}`}
              onClick={() => { if (!busy && !room.current) onMove(room.room_id) }}
              aria-current={room.current ? 'location' : undefined}
              aria-disabled={busy || room.current}
            >
              <span>{room.name}</span>
              <span className="map-status">{room.current ? 'You are here' : room.enabled ? 'Go to room' : 'Locked'}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
