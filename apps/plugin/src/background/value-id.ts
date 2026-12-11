// En mémoire seulement, comme l'état des onglets : seule une empreinte de la valeur y est gardée
const ids = new Map<string, number>()

function fingerprint(value: string): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (let i = 0; i < value.length; i++) {
    a = Math.imul(a ^ value.charCodeAt(i), 0x01000193)
    b = Math.imul(b ^ value.charCodeAt(i), 0x85ebca6b)
  }
  return `${a >>> 0}-${b >>> 0}`
}

/** Le même numéro pour la même valeur, quel que soit le chemin par lequel elle part. */
export function valueId(value: string): number {
  const key = fingerprint(value)
  const id = ids.get(key) ?? ids.size + 1
  ids.set(key, id)
  return id
}
