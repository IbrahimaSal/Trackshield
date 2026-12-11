/**
 * À lire au démarrage et non à l'import : le fichier .env n'est pas encore chargé à ce moment-là.
 * La valeur de repli ne vaut que pour le développement (DT-006).
 */
export function jwtSecret(): string {
  return process.env['JWT_SECRET'] ?? 'changeme'
}
