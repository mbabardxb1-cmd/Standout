'use client'

import { useEffect, useId, useRef } from 'react'

/** The HubSpot form that receives briefs (portal, form and region from the HubSpot embed code). */
const HUBSPOT = { portalId: '4721192', formId: 'cdc55ab5-e0a9-49ab-bfa2-ecbe7719e7ae', region: 'na1' }
const SCRIPT_SRC = 'https://js.hsforms.net/forms/embed/v2.js'

type HubSpotWindow = Window & {
  hbspt?: { forms: { create: (opts: Record<string, unknown>) => void } }
}

/** Load HubSpot's embed script once per page, however many forms are mounted. */
let scriptPromise: Promise<void> | null = null
function loadHubSpot(): Promise<void> {
  if ((window as HubSpotWindow).hbspt) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT_SRC
    s.charset = 'utf-8'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = null
      reject(new Error('HubSpot form script failed to load'))
    }
    document.body.appendChild(s)
  })
  return scriptPromise
}

/**
 * The HubSpot brief form, used in the "Plan your show" sheet and on the contact page. HubSpot's
 * own styles are switched off (`css: ''`) so the form takes the site's look from `.hs-brief` rules
 * in globals.css. `onSubmitted` lets the parent show its thank-you state.
 */
export function HubSpotForm({ onSubmitted }: { onSubmitted?: () => void }) {
  const reactId = useId()
  const targetId = `hs-form-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const done = useRef(onSubmitted)
  done.current = onSubmitted

  useEffect(() => {
    let cancelled = false
    const target = document.getElementById(targetId)
    loadHubSpot()
      .then(() => {
        const hbspt = (window as HubSpotWindow).hbspt
        if (cancelled || !hbspt || !target) return
        target.innerHTML = ''
        hbspt.forms.create({
          ...HUBSPOT,
          target: `#${targetId}`,
          css: '',
          onFormSubmitted: () => done.current?.(),
        })
      })
      .catch(() => {
        if (!cancelled && target) target.dataset.failed = 'true'
      })
    return () => {
      cancelled = true
      if (target) target.innerHTML = ''
    }
  }, [targetId])

  return (
    <div className="hs-brief">
      <div id={targetId} className="min-h-[320px]">
        <p className="hs-brief-loading text-[15px] text-steel">Loading the form…</p>
      </div>
    </div>
  )
}
