import { useMutation } from 'convex/react'
import { useState } from 'react'
import { api } from '@trmnl-games/backend/api'
import { errorMessage } from '../../../lib/intent'
import { ActionFeedback, Button, Card } from '../../../lib/ui'
import { useT } from '../../../lib/i18n'
import { useHydrated } from '../../../lib/localTime'
import { dcScreenSetupMessages } from '../../../i18n/dcScreenSetup'

/** A stuck screen polls hourly at least, so a mark older than this means it stopped polling (removed without an uninstall). */
const STALE_MS = 3 * 24 * 60 * 60 * 1000

/**
 * D257: a TRMNL screen added Desk Crawler but never finished setup (the Save callback was lost and its first refresh
 * came after the install window). Finish setup reopens the window so its next refresh confirms it; no reinstall.
 */
export function ScreenSetupCard({ setup }: { setup: { lastTriedAt: number; openUntil: number | null } | null | undefined }) {
  const t = useT(dcScreenSetupMessages)
  const finish = useMutation(api.trmnl.finishScreenSetup)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Compared with the clock only after hydration, so the server and first client render agree.
  const hydrated = useHydrated()
  if (!hydrated || !setup || Date.now() - setup.lastTriedAt > STALE_MS) return null
  const open = setup.openUntil !== null && setup.openUntil > Date.now()
  return (
    <Card title={t.title}>
      {open ? <p>{t.done}</p> : <>
        <p>{t.body}</p>
        <Button
          className="mt-3"
          pending={pending}
          busyLabel={t.busy}
          onClick={async () => {
            setPending(true)
            setError(null)
            try {
              await finish({})
            } catch (caught) {
              setError(errorMessage(caught))
            } finally {
              setPending(false)
            }
          }}
        >
          {t.button}
        </Button>
        <ActionFeedback error={error} message={null} />
      </>}
    </Card>
  )
}
