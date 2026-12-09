# Vimar View

Steuern Sie Ihre Vimar By-me / VIEW Hausautomation lokal über Gladys.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Vimar View** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie die **Adresse** (IP oder Name) und den **HTTPS-Port** Ihres Vimar-Webservers ein, dann **Benutzername** und **Passwort** eines Kontos auf diesem Server. Die Integration spricht nur mit dem Webserver in Ihrem Heimnetz: nichts läuft über die Cloud. Der Webserver nutzt ein selbstsigniertes Zertifikat, das nur für diese Adresse akzeptiert wird. Klicken Sie auf **Verbindung testen und Geräte suchen**.

## Nutzung

Lichter, Dimmer, Steckdosen und Rollläden der Installation erscheinen im Tab Entdeckung von Gladys: Fügen Sie sie hinzu und nutzen Sie sie in Dashboards und Szenen. Die Status werden im gewählten Intervall gelesen (mindestens eine Minute); eine Änderung am Wandschalter erscheint also mit dieser Verzögerung. Rollläden melden keine Position: Gladys sendet Öffnen, Schließen oder Stopp.

## Szenen und Dashboards

**Auslöser**: _Gerätestatus geändert_ (Filter nach Gerät; Variablen: Gerätename, neuer Wert), _Vimar-Webserver nicht erreichbar_ und _Vimar-Webserver wieder erreichbar_.

**Aktionen**: _Gerät ein- oder ausschalten_, _Rollladen steuern_ (öffnen, schließen, stoppen), _Vimar-Status aktualisieren_ (Ausgabe: Anzahl aktualisierter Geräte).

**Widget**: _Vimar-Status_ zeigt die Webserver-Verbindung, die Geräteanzahl und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-vimar-view/issues). Andere Vimar-Objekte (Thermostate, Szenarien ...) werden noch nicht unterstützt.
