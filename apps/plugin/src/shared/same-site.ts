import { getDomain } from 'tldts'

/**
 * Deux adresses font partie du même site si elles partagent son nom de domaine : mail.google.com et
 * play.google.com, mais pas deux pages hébergées sur github.io.
 */
export function isSameSite(host: string, otherHost: string): boolean {
  const siteOf = (name: string): string => getDomain(name, { allowPrivateDomains: true }) ?? name
  return siteOf(host) === siteOf(otherHost)
}
