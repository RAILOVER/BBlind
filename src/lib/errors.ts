const frenchErrors: Record<string, string> = {
  account_required: 'Crée un compte pour utiliser cette fonction.',
  already_referred: 'Tu as déjà utilisé un code de parrainage.',
  banned: 'Ce compte ne peut plus utiliser BBlind.',
  blocked: 'Cette action n’est plus disponible avec cette personne.',
  empty_message: 'Écris un message avant de l’envoyer.',
  forbidden: 'Tu n’as pas accès à cette page.',
  invalid_action: 'Cette action n’est pas disponible.',
  invalid_code: 'Ce code de parrainage n’est pas valide.',
  invalid_reaction: 'Cette réaction n’est pas disponible.',
  no_credits: 'Tu n’as plus de crédit Reveal.',
  not_found: 'Cet élément n’existe plus.',
  not_member: 'Cette conversation n’est plus accessible.',
  not_revealed: 'Le reveal doit être terminé avant de garder le contact.',
  onboarding_required: 'Termine ton profil avant de lancer une rencontre.',
  photo_limit: 'Tu peux ajouter jusqu’à 3 photos.',
  photo_too_large: 'Chaque photo doit faire 5 Mo maximum.',
  photo_read_failed: 'Impossible de lire cette photo. Réessaie.',
  rate_limited: 'Tu envoies des messages trop vite. Réessaie dans un instant.',
  room_ended: 'Cette rencontre est terminée.',
  too_late: 'Le code de parrainage doit être utilisé dans les 7 premiers jours.',
  unsupported_photo_type: 'Choisis une photo JPEG, PNG ou WebP.',
};

export function frenchError(error: unknown): string {
  const message =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String(error.message)
        : '';
  const skinMatch = message.match(/skin_not_owned:([^\s]+)/);
  if (skinMatch) return 'Ce style est premium. Débloque-le dans la boutique.';

  const known = Object.keys(frenchErrors).find((code) => message.includes(code));
  if (known) return frenchErrors[known];
  if (/network|fetch failed|connection/i.test(message)) {
    return 'Connexion impossible. Vérifie ton réseau et réessaie.';
  }
  return 'Une erreur est survenue. Réessaie dans un instant.';
}
