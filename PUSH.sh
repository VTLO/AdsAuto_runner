#!/bin/sh
# Publie AdsAuto_runner sur GitHub (compte VTLO). Prérequis : gh authentifié (gh auth login).
set -e
gh repo create VTLO/AdsAuto_runner --public --description "Suite hors ligne d'automatisations publicitaires et marketing, conforme aux règles Google 2026 (Android + Windows)" --source . --remote origin --push
