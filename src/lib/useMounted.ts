import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/**
 * False while prerendering and during the first hydration pass, true afterwards (and straight away on client-side
 * navigation). Lets a page prerender a stable intro and start a randomized tool (exam, quiz) only in the browser.
 */
export const useMounted = () => useSyncExternalStore(noop, () => true, () => false)
