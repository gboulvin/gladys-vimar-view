# Vimar View

Pilotez votre domotique Vimar By-me / VIEW en local depuis Gladys.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Vimar View** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez l'**adresse** (IP ou nom) et le **port HTTPS** de votre serveur web Vimar, puis le **nom d'utilisateur** et le **mot de passe** d'un compte de ce serveur. L'intégration dialogue avec le serveur web sur votre réseau local uniquement : rien ne passe par le cloud. Le serveur web utilise un certificat auto-signé, accepté pour cette adresse seulement. Cliquez sur **Tester la connexion et chercher les appareils**.

## Utilisation

Les lumières, variateurs, prises et volets de l'installation apparaissent dans l'onglet Découverte de Gladys : ajoutez-les, puis utilisez-les dans vos tableaux de bord et vos scènes. Les états sont lus à l'intervalle choisi (une minute minimum) : un changement fait sur un interrupteur mural apparaît dans ce délai. Les volets n'ont pas de retour de position : Gladys envoie ouvrir, fermer ou arrêter.

## Scènes et tableaux de bord

**Déclencheurs** : _État d'un appareil modifié_ (filtre par appareil ; variables : nom de l'appareil, nouvelle valeur), _Serveur Vimar injoignable_ et _Serveur Vimar de nouveau joignable_.

**Actions** : _Allumer ou éteindre un appareil_, _Piloter un volet_ (ouvrir, fermer, arrêter), _Rafraîchir les états Vimar_ (sortie : nombre d'appareils mis à jour).

**Widget** : _État de Vimar_ affiche la connexion au serveur web, le nombre d'appareils et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-vimar-view/issues). Les autres objets Vimar (thermostats, scénarios...) ne sont pas encore pris en charge.
