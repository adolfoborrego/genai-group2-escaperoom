import Icon from '../ui/Icon'

interface Props {
  status: 'idle' | 'loading' | 'error'
  error: string | null
  onStart: () => void
}

/**
 * Opening screen over the Room 1 artwork. Starting from a button also gives
 * the browser the user gesture it needs before music may play.
 */
export default function TitleScreen({ status, error, onStart }: Props) {
  return (
    <main className="title-screen">
      <div className="title-backdrop" aria-hidden="true" />
      <section className="title-panel" aria-labelledby="title-heading">
        <span className="eyebrow">Point-and-click escape room</span>
        <h1 id="title-heading">AI Containment</h1>
        <p className="title-tagline">A three-room escape. Inspect the rooms, collect what you find and keep the channel open.</p>
        {status === 'error' ? (
          <>
            <p className="title-error" role="alert"><Icon name="error" size={16} />{error || 'Could not start the game.'}</p>
            <button type="button" className="primary-button title-start" onClick={onStart}>Try again</button>
          </>
        ) : (
          <button type="button" className="primary-button title-start" onClick={() => { if (status !== 'loading') onStart() }} aria-disabled={status === 'loading'} autoFocus>
            {status === 'loading' ? 'Establishing session…' : 'Enter facility'}
          </button>
        )}
        <p className="title-note">Best with sound on. Music and sound effects can be toggled independently in-game.</p>
      </section>
    </main>
  )
}
