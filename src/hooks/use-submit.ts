'use client'

import { useBanner } from '@/hooks/use-banner'
import { callAction } from '@/lib/call-action'
import type { ActionResult } from '@/lib/result'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

/** Runs a server action from a form, reports the outcome and shows fresh data afterwards */
export function useSubmit() {
  const router = useRouter()
  const { showBanner } = useBanner()
  const [calling, setCalling] = useState(false)
  const [refreshing, startTransition] = useTransition()

  /** `href`: where to go on success. Replaces the form, so Back never reopens it. */
  async function submit(action: () => Promise<ActionResult>, success: string, href?: string) {
    setCalling(true)
    const result = await callAction(action)
    setCalling(false)
    if (result.error) {
      showBanner(result.error, 'error')
      return
    }
    showBanner(success)
    startTransition(() => {
      if (href) router.replace(href)
      router.refresh()
    })
  }

  return { submit, submitting: calling || refreshing }
}
