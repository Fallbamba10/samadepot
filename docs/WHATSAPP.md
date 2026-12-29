# Notifications WhatsApp

SamaDepot envoie trois notifications WhatsApp aux étudiants, via la **WhatsApp Business Platform** (API Cloud officielle de Meta) :

| Événement | Modèle | Bouton |
|---|---|---|
| Dépôt reçu (récépissé) | `samadepot_depot_recu` | Voir mon récépissé → `/verify?id=…` |
| Travail évalué | `samadepot_travail_evalue` | Voir le détail → `/submissions/…` |
| Rappel la veille de la deadline | `samadepot_rappel_deadline` | Déposer maintenant → `/spaces/…/submit` |

Un message n'est envoyé que si **les trois conditions** sont réunies :

1. WhatsApp est configuré (`WHATSAPP_PHONE_ID` et `WHATSAPP_TOKEN`).
2. Le plan de l'université l'inclut : Basic et Premium (`whatsapp` dans `lib/plans.ts`).
3. L'étudiant a coché « Recevoir mes notifications sur WhatsApp » dans son profil et renseigné un numéro valide.

L'email et la notification dans l'application partent toujours. WhatsApp vient en plus. Un échec WhatsApp ne bloque jamais un dépôt ni une notation : il est seulement écrit dans les logs Vercel (`[WhatsApp] …`).

Le code est dans `lib/whatsapp.ts`.

---

## 1. Base de données

Exécuter `supabase/migrations/whatsapp_notifications.sql` dans le SQL Editor de Supabase **avant** de déployer le code. La migration ajoute `users.whatsapp_opt_in` et `users.whatsapp_opt_in_at`.

## 2. Compte Meta

1. Créer un **portfolio business** sur business.facebook.com, au nom de SamaDepot.
2. Lancer la **vérification de l'entreprise** dans les paramètres du portfolio. Elle demande un document officiel (NINEA, RCCM…) et un site ou un email au nom de domaine de l'entreprise.
3. Sur developers.facebook.com, créer une app de type **Business** et lui ajouter le produit **WhatsApp**.
4. Ajouter un **numéro de téléphone dédié**. Il ne doit pas déjà être utilisé dans l'application WhatsApp ou WhatsApp Business. Choisir le nom affiché « SamaDepot ».
5. Noter le **Phone number ID** : c'est `WHATSAPP_PHONE_ID`.
6. Créer un **utilisateur système** (Paramètres business → Utilisateurs système), lui donner accès à l'app et au compte WhatsApp, puis générer un **jeton permanent** avec les permissions `whatsapp_business_messaging` et `whatsapp_business_management`. Ce jeton est `WHATSAPP_TOKEN`. Ne pas utiliser le jeton temporaire de 24 h.

## 3. Modèles de messages

Dans le **WhatsApp Manager**, ouvrir **Modèles de messages** puis **Créer un modèle**. Pour les trois modèles :

- **Catégorie :** Utilitaire.
- **Langue :** Français (`fr`).
- **Bouton :** type « Visiter le site web », URL **dynamique** `https://samadepot.vercel.app/{{1}}`. Remplacer le domaine par le vrai domaine de production s'il change.

Le nom et le nombre de variables doivent correspondre **exactement**, sinon Meta refuse l'envoi.

### `samadepot_depot_recu`

Corps :
```
Bonjour {{1}}, ton dépôt pour « {{2}} » a bien été reçu le {{3}}. Empreinte du fichier : {{4}}. Ce message et ton récépissé font foi.
```
Exemples à fournir à Meta : `Aminata` · `TP React & Next.js` · `28 juin 2026 à 14:32` · `a83c91e4f0b9c8d1…`

Bouton : « Voir mon récépissé », exemple d'URL `https://samadepot.vercel.app/verify?id=123`

### `samadepot_travail_evalue`

Corps :
```
Bonjour {{1}}, ton travail « {{2}} » a été évalué par {{3}} : {{4}}. Consulte le détail et le commentaire sur SamaDepot.
```
Exemples : `Aminata` · `TP React & Next.js` · `Dr Sow` · `noté 15/20`

La variable {{4}} vaut « validé », « noté X/20 », « retourné pour corrections » ou « rejeté ».

Bouton : « Voir le détail », exemple `https://samadepot.vercel.app/submissions/123`

### `samadepot_rappel_deadline`

Corps :
```
Bonjour {{1}}, rappel : tu n'as pas encore déposé « {{2}} ». Date limite : {{3}}. Dépose ton travail à temps pour obtenir ton récépissé.
```
Exemples : `Aminata` · `TP React & Next.js` · `30 juin 2026 à 23:59`

Bouton : « Déposer maintenant », exemple `https://samadepot.vercel.app/spaces/123/submit`

La validation par Meta prend de quelques minutes à quelques jours.

## 4. Variables Vercel

| Variable | Valeur |
|---|---|
| `WHATSAPP_PHONE_ID` | Phone number ID (étape 2.5) |
| `WHATSAPP_TOKEN` | Jeton permanent de l'utilisateur système (étape 2.6) |
| `WHATSAPP_API_VERSION` | Facultatif, `v23.0` par défaut. Mettre la version de l'API Graph indiquée dans le tableau de bord Meta. |

Redéployer après avoir ajouté les variables. Tant qu'elles sont absentes, la case WhatsApp n'apparaît pas dans le profil et aucun message n'est envoyé.

## 5. Tester

1. Sur un compte étudiant d'une université en plan Basic ou Premium, ouvrir **Mon profil**, saisir son numéro, cocher WhatsApp, puis enregistrer.
2. Déposer un travail : le récépissé arrive sur WhatsApp en quelques secondes.
3. En cas de problème, chercher `[WhatsApp]` dans les logs Vercel. Les erreurs les plus courantes :
   - modèle pas encore approuvé ;
   - nom de modèle ou nombre de variables différent ;
   - jeton expiré.

Pendant les tests, tant que le numéro n'est pas en production, Meta n'envoie qu'aux numéros ajoutés comme destinataires de test dans l'app.

## Coût

Meta facture chaque message de modèle selon sa catégorie (ici « Utilitaire ») et le pays du destinataire. Consulter la grille tarifaire actuelle de Meta pour le Sénégal avant de fixer les prix des plans.
