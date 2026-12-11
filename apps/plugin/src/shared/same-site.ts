import { getDomain } from 'tldts'

/** Nom de domaine du site : google.com pour mail.google.com. */
export function siteOf(host: string): string {
  return getDomain(host, { allowPrivateDomains: true }) ?? host
}

/**
 * Deux adresses font partie du même site si elles partagent son nom de domaine : mail.google.com et
 * play.google.com, mais pas deux pages hébergées sur github.io.
 */
export function isSameSite(host: string, otherHost: string): boolean {
  return siteOf(host) === siteOf(otherHost)
}
