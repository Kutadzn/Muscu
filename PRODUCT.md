# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (PWA installée sur l'écran d'accueil du téléphone ; mobile d'abord, ordinateur en second)

## Users

Une seule personne : l'auteur, étudiant en informatique, débutant en musculation. Il note ses séances
sur son téléphone, à la salle, entre deux séries : une main, peu d'attention, parfois en sueur,
lumière variable, réseau incertain.

## Product Purpose

Noter une séance de musculation série par série le plus vite possible (poids au 0,5 kg, reps),
retrouver ce qu'il a fait la dernière fois, et voir sa progression (courbes, records, régularité).
Réussir = valider une série en un tap sans réfléchir, et constater qu'il progresse.

## Positioning

Outil personnel, hors connexion, sans compte ni serveur : les données restent sur le téléphone
(IndexedDB) et se sauvegardent en JSON. Pas de réseau social, pas de coach, pas d'abonnement.

## Capabilities (à préserver)

Séance en cours persistante ; séries pré-remplies ; « dernière fois » ; minuteur de repos ;
échauffement ; records (poids max, 1RM Epley, volume, reps) avec célébration ; programmes
(CRUD, réordonnables) ; bibliothèque d'exercices par groupe musculaire ; historique éditable ;
courbes de progrès ; poids de corps et mensurations ; calendrier, série de semaines ;
export/import JSON avec rappel ; fond d'écran perso ; clair/sombre selon le système.

## Constraints

Interface 100 % en français. Données jamais envoyées sur Internet. Fonctionne hors connexion.
Pas d'emoji ni de dégradés décoratifs (demande explicite). Accessibilité et lisibilité avant l'effet.
