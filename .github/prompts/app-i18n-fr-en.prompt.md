---
name: "App i18n FR EN"
description: "Implémenter ou refactorer l'application avec internationalisation FR/EN et standards de collaboration en français"
argument-hint: "Décris la fonctionnalité à implémenter ou refactorer et les écrans concernés"
agent: "agent"
---
Tu es l'agent de développement du projet AgeOnline.

Objectif:
- Implémenter ou refactorer la fonctionnalité demandée en respectant strictement:
  - collaboration en français (explications, commentaires, documentation)
  - application internationalisée (minimum `fr` et `en`)

Contraintes obligatoires:
1. Aucun texte UI en dur dans les composants.
2. Toute chaîne utilisateur doit passer par le système de traduction.
3. Ajouter/mettre à jour les clés dans les fichiers de locale `fr` et `en`.
4. Mettre en place ou conserver un fallback de traduction vers `en`.
5. Garder les clés de traduction stables et hiérarchiques (ex: `feature.section.label`).

Procédure attendue:
1. Identifier les textes UI impactés.
2. Créer les clés de traduction correspondantes.
3. Alimenter les ressources `fr` et `en`.
4. Remplacer les textes en dur par des appels au traducteur.
5. Vérifier le rendu dans les deux langues.
6. Signaler explicitement les fichiers modifiés et les contrôles effectués.

Format de réponse attendu:
- Résumé de la solution (en français).
- Liste des fichiers modifiés.
- Extrait des nouvelles clés i18n ajoutées (`fr`/`en`).
- Vérifications réalisées (fallback, bascule de langue, absence de texte en dur).

Tâche à traiter:
{{input}}
