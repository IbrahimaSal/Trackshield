/** Par adresse IP et par route : de quoi se tromper de mot de passe, pas de quoi les essayer à la chaîne. */
export const AUTH_RATE_LIMIT = { ttl: 60_000, limit: 10 }
