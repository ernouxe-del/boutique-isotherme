# Scillon — boutique de démonstration

Site vitrine statique (GitHub Pages) pour la bouteille isotherme Scillon. **Ventes non ouvertes.**

## Fichiers
- `index.html` — tout le contenu (accueil + pages). Les pages s'ouvrent par l'ancre de l'URL (`#cgv`, `#faq`…) grâce au CSS `:target` : le site reste lisible sans JavaScript, par les moteurs et les assistants IA.
- `assets/site.css`, `assets/site.js` — styles et interactions.
  Après chaque modification de ces deux fichiers, changer le `?v=…` qui les appelle dans `index.html` (par exemple la date du jour) : sinon les navigateurs peuvent garder l'ancienne version en cache jusqu'à 10 minutes et mélanger ancien style et nouvelle page.
- `assets/fonts/` — polices hébergées localement (licence SIL OFL) ; `assets/lenis.min.js` (licence MIT).
- `llms.txt`, `robots.txt`, `sitemap.xml` — repérabilité moteurs et IA.

## Avant d'ouvrir les ventes
1. Remplir le bloc `CONFIG` en haut de `assets/site.js` (raison sociale, SIREN, adresse, médiateur, IDU…) puis passer `demo` à `false`.
2. Brancher l'envoi réel des formulaires et le paiement (Shopify prévu) : GitHub Pages n'autorise pas les sites de vente.
3. Mettre à jour l'hébergeur dans les mentions légales et la liste des prestataires dans la politique de confidentialité.
4. Si un outil d'audience ou publicitaire est ajouté : bandeau de consentement obligatoire avant tout dépôt.

## Sécurité
Politique CSP stricte (aucune ressource externe, pas de script inline hors la ligne `js` dont l'empreinte est dans la balise CSP). Si vous modifiez cette ligne, recalculez l'empreinte SHA-256.
