# Issues du projet

## À corriger

- [ ] **Accès aux routes d’administration.** Les routes `/wm` sont accessibles sans JWT, y compris celles qui modifient un mot de passe ou désactivent un compte. [Routes utilisateur](src/Infra/Http/Route/wm/v1/UserRoute.ts)
- [ ] **Publication du port PostgreSQL.** Compose publie le port de la base sans adresse hôte explicite, donc sur toutes les interfaces par défaut. La même configuration contient des identifiants de développement fixes. [Compose](docker-compose.yml) · [Publication des ports Docker](https://docs.docker.com/engine/network/port-publishing/#setting-the-default-bind-address-for-containers)
- [ ] **Vérification SSH au déploiement.** Le workflow accepte une clé d’hôte inconnue sans confirmation et utilise `/dev/null` comme fichier d’hôtes connus de l’utilisateur. [Workflow de déploiement](.github/workflows/deploy.yml)
- [ ] **Mise à niveau de la base au déploiement.** Le workflow reconstruit l’API sans exécuter le script SQL de mise à niveau. Sur une ancienne base dépourvue de `auth_sessions`, le login peut échouer après le démarrage de l’API. [Workflow de déploiement](.github/workflows/deploy.yml) · [Script de mise à niveau](src/Data/Sql/Upgrade/auth_sessions.sql)
- [ ] **Écritures des modèles de séance.** Sur PostgreSQL embarqué, une mise à jour avec un exercice inexistant échoue après avoir enregistré le nouveau nom et supprimé les exercices précédents. En création, un échec peut laisser un modèle vide. [Repository des modèles](src/Infra/Repository/WorkoutTemplateRepository.ts)
- [ ] **Options ignorées à la création d’un utilisateur.** L’API accepte `is_public` et `is_enable`, mais l’`INSERT` omet ces champs. Un compte demandé public et désactivé a été enregistré privé et actif sur PostgreSQL embarqué. [Contrôleur utilisateur](src/Infra/Http/Controller/UserController.ts) · [Repository utilisateur](src/Infra/Repository/UserRepository.ts) · [Schéma SQL](src/Data/Sql/Migration/migration_1.sql)
- [ ] **Validation des performances.** La création et la mise à jour contournent la validation métier des durées. PostgreSQL rejette une durée de `12,5` secondes et le gestionnaire HTTP transforme cette erreur SQL en `500` au lieu de renvoyer une `400`. [Contrôleur des performances](src/Infra/Http/Controller/PerformanceController.ts) · [Gestionnaire d’erreurs](src/Utils/errorHandler.ts)
- [ ] **Date des séances.** Une date `null` est convertie en `1970-01-01` et peut être enregistrée à la création comme à la mise à jour. [Contrôleur des séances](src/Infra/Http/Controller/WorkoutSessionController.ts)
- [ ] **Mot de passe à la mise à jour.** Les règles de mot de passe sont appliquées à la création. La mise à jour peut accepter un mot de passe trop court. [Service utilisateur](src/Infra/Service/UserService.ts)
- [ ] **JSON malformé renvoyé en `500`.** Le gestionnaire d’erreurs remplace le statut `400` du parseur Express par une `500`. Vérifié par une requête HTTP locale. [Gestionnaire d’erreurs](src/Utils/errorHandler.ts)
- [ ] **Modération des ressources publiques.** Les services HTTP des exercices et des modèles n’appellent pas le filtre d’injures. Le fichier JSON lu par le filtre est également absent de l’image Docker finale. [Filtre d’injures](src/Utils/checkSwearWord.ts) · [Dockerfile](Dockerfile)
- [ ] **Port PostgreSQL incohérent en local.** `.env.exemple` indique `localhost:5432` alors que Compose publie PostgreSQL sur le port `5433` de l’hôte. Avec cette configuration, l’API lancée hors de Docker vise le mauvais port. [Configuration d’exemple](.env.exemple) · [Compose](docker-compose.yml)
- [ ] **TSLint.** Le linter échoue au démarrage sur `readFile`. [Configuration](tslint.json)

## Résolus

- [x] **Point d’entrée Docker.** Le conteneur lance `build/boot.js`, qui initialise les dépendances avant le démarrage. Compilation et démarrage simulé vérifiés. [Dockerfile](Dockerfile)
- [x] **Email invalide à la mise à jour.** Le service valide l’email avant l’appel au repository. Un test vérifie le rejet avec le code `400` avant toute écriture. [Service utilisateur](src/Infra/Service/UserService.ts) · [Test de régression](src/test/infra/service/user.test.ts)
