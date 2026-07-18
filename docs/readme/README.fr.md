# Assistant liste d'achats IKEA (extension Chrome)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | **[Français]** | [Nederlands](README.nl.md) | [Español](README.es.md) | [Italiano](README.it.md) | [Polski](README.pl.md)

Ajoutez des articles à vos favoris en parcourant les sites officiels d'IKEA dans le monde entier, organisez-les par pièce et calculez automatiquement le total — puis exportez en PDF ou envoyez la liste par e-mail. **Aucun compte IKEA ni connexion requis.** Votre liste est stockée localement dans le navigateur (`chrome.storage.local`), séparée par marché, et liée uniquement à ce profil Chrome.

> Ceci est un outil d'aide non officiel, développé de manière indépendante, et n'est affilié à, approuvé par, ni lié à Inter IKEA Systems B.V. d'aucune manière.

## Sites pris en charge

Fonctionne sur les sites officiels d'IKEA dans **plus de 64 pays**, via la plateforme mondiale partagée et des sites de marchés indépendants :

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taïwan / Hong Kong / Indonésie (même système sous-jacent)
- **`www.ikea.com/{pays}/{langue}/`** — La plateforme mondiale partagée d'IKEA, qui dessert la plupart des pays pris en charge (Royaume-Uni, Allemagne, États-Unis, France, Japon, Australie, Canada, etc.). Vérifié en direct au Royaume-Uni, en Allemagne et en Corée ; les autres marchés sont supposés compatibles mais non confirmés individuellement.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — sites de marchés indépendants
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (combinaisons de meubles personnalisées comme BILLY ou STORAGE ONE)
- `www.ikea.cn` — Chine continentale. Une troisième plateforme entièrement distincte (son propre système de composants, son propre comportement de bouton favori) — le bouton favori de la page produit est pris en charge ; l'ajout aux favoris depuis les cartes des pages de liste/résultats de recherche n'a pas encore été vérifié (voir Limitations connues).

Les domaines indépendants de la Grèce, de l’Islande, de la Bulgarie, de la Turquie, de Chypre, de Porto Rico et de la République dominicaine sont désormais pris en charge. Les sites des îles espagnoles doivent encore être vérifiés séparément.

## Comment ajouter un article aux favoris

**Utilisez simplement l'icône cœur du site lui-même** — en haut à droite des fiches produit, ou à côté du bouton « Ajouter au panier » sur une page produit. Aucun nouveau bouton n'est ajouté à la page.

Fonctionnement : sur certains sites (par exemple Taïwan/Hong Kong, Chine), cliquer sur l'icône cœur native sans être connecté redirige généralement vers une page de connexion. Cette extension **intercepte** ce clic (avant que le gestionnaire propre au site ne s'exécute) et ouvre à la place son propre sélecteur de pièce — aucune connexion n'est jamais nécessaire.

Sur les pages produit (pas les pages de catégorie/liste), un bouton flottant « Ajouter à la liste d'achats » apparaît également en bas à droite comme second point d'entrée, plus visible, directement lié à la liste de cette extension.

- Liste de produits / catégorie / résultats de recherche : cliquez sur le cœur d'une fiche
- Page produit unique : cliquez sur le cœur à côté de « Ajouter au panier », ou sur le bouton flottant
- Article déjà en favori : cliquez à nouveau sur le cœur pour le déplacer vers une autre pièce ou le retirer

## Installation (charger l'extension non empaquetée)

1. Allez sur `chrome://extensions`
2. Activez le « Mode développeur » (en haut à droite)
3. Cliquez sur « Charger l'extension non empaquetée » et sélectionnez ce dossier `ikea-wishlist-extension`
4. Visitez un site IKEA pris en charge — un onglet vertical « Liste d'achats » apparaît sur le bord droit de la page

**Après avoir modifié le code, rechargez l'extension depuis `chrome://extensions` et actualisez la page.**

## Fonctionnalités

| Fonctionnalité | Remarques |
|---|---|
| Aucune connexion requise | Les clics sur le bouton favori natif sont interceptés avant que la redirection de connexion propre au site ne puisse se déclencher |
| Organisation par pièce | 12 pièces intégrées, reprises directement des catégories « Acheter par pièce » d'IKEA (Chambre / Salon / Cuisine / Extérieur / Salle à manger / Bureau / Salle de bain / Chambre d'enfant / Jeux vidéo / Buanderie / Entrée / Garage), entièrement personnalisable dans les paramètres |
| Totaux automatiques | Sous-total par pièce et total général, mis à jour en direct, avec la précision décimale affichée par le site officiel (aucun arrondi forcé) |
| Sélection et suppression groupées | Case à cocher par article, « Tout sélectionner » (limité à la pièce actuellement filtrée), suppression des éléments sélectionnés en une seule action |
| Export en PDF | Ouvre une page prête à imprimer que vous pouvez enregistrer en PDF, incluant une sauvegarde texte intégrée |
| Envoyer la liste par e-mail | Ouvre votre application de messagerie par défaut avec la liste pré-remplie |
| Listes séparées par marché | Les articles ajoutés sur le site d'un marché IKEA ne se mélangent jamais avec la liste d'un autre marché |
| Panneau multilingue | Paramètres → langue du panneau : choisissez parmi 11 langues (chinois traditionnel / chinois simplifié / anglais / japonais / coréen / allemand / français / néerlandais / espagnol / italien / polonais), présélectionnée selon le site visité — s'applique à l'interface du panneau et au texte d'export PDF/e-mail |
| Mettre l'extension en pause | Un interrupteur dans les paramètres restaure le comportement d'origine de l'icône cœur du site |
| Restaurer depuis une sauvegarde | Chaque PDF exporté inclut un bloc de sauvegarde en texte brut que vous pouvez recoller si votre liste est accidentellement effacée |
| Prise en charge d'IKEA Planner | Un bouton flottant « Ajouter à la liste d'achats » apparaît sur les pages de conception Planner, ouvrant un formulaire de saisie manuelle (Planner n'expose pas de données fiables de prix/produit) |
| Sans doublons | Les articles sont comparés par référence lorsqu'elle est disponible, afin que le même produit ajouté depuis différentes pages ne soit pas ajouté deux fois |

## Limitations connues

- Seuls le Royaume-Uni, l'Allemagne et la Corée ont été vérifiés en direct sur la plateforme mondiale (`www.ikea.com/{pays}/{langue}/`) ; les autres marchés de cette plateforme sont supposés compatibles mais non confirmés.
- Sur `www.ikea.cn`, seul le bouton favori de la page produit est pris en charge actuellement. Les cartes des pages de liste/résultats de recherche n'affichent pas d'icône favori lorsqu'on est déconnecté (une connexion ou un survol pourraient être nécessaires) — cela n'a pas été vérifié.
- Les conceptions IKEA Planner n'exposent pas de liste fiable de prix ou de pièces — seuls le code et le nom de la conception sont capturés automatiquement ; vous saisissez le prix vous-même.
- L'envoi par e-mail utilise un simple lien `mailto:` (ouvre votre propre application de messagerie) — il n'y a pas de service tiers ni de prise en charge des pièces jointes.
- « Restaurer depuis une sauvegarde » ne reconnaît que le texte de sauvegarde PDF exporté par cette extension elle-même.

Pour des notes techniques détaillées, le raisonnement derrière les sélecteurs et les constats par marché (en chinois traditionnel uniquement), consultez [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Structure du projet

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Clic sur l'icône de la barre d'outils -> bascule le panneau
└── content/
    ├── site-adapter.js     Sélecteurs et extraction de données par site
    ├── i18n.js              Dictionnaires de traduction zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl
    ├── storage.js          Couche de données chrome.storage.local
    ├── panel.js             Interface du panneau latéral (Shadow DOM)
    └── content-script.js    Monte le panneau, intercepte les clics sur les favoris
```
