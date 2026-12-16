# Kogler's MainEi – iPhone-App

Lokale Hofverwaltung, Version 1.0. Mindestversion: iOS 15. Die iOS-Hülle besteht aus Swift/UIKit und WKWebView, die Oberfläche aus HTML/CSS/JavaScript. Die Hofdaten werden als JSON im App-Speicher gespeichert. Exporte laufen über das iOS-Teilen-Menü. Keine Anmeldung, kein Server, keine Cloud-Synchronisation. Keine zertifizierte Kassenbuchführung.

## GitHub und Windows

1. ZIP entpacken und den Ordner `MainEi-iOS` in Visual Studio Code öffnen.
2. Auf GitHub ein neues, leeres (vorzugsweise privates) Repository anlegen, z. B. `MainEi`. Keine README oder .gitignore automatisch erstellen lassen.
3. Im Terminal im entpackten Ordner (Git muss installiert sein):

```bash
git init
git add .
git commit -m "MainEi iPhone-App 1.0"
git branch -M main
git remote add origin https://github.com/DEIN-BENUTZERNAME/MainEi.git
git push -u origin main
```

Falls Git nach deiner Identität fragt, zuerst `git config user.name "Dein Name"` und `git config user.email "Deine Git-E-Mail"` setzen. Beim Push über GitHub anmelden. Alternativ GitHub Desktop verwenden. Der versteckte Ordner `.github` muss unbedingt mit hochgeladen werden.

4. Im GitHub-Repository auf **Actions > MainEi iPhone IPA > Run workflow** gehen. Branch `main` auswählen. GitHub stellt einen macOS-Runner bereit, der das Xcode-Projekt erstellt und die unsigned IPA baut. Bei privaten Repositorys können nach Verbrauch des enthaltenen Actions-Kontingents Kosten anfallen.
5. Nach erfolgreichem Build den Workflow öffnen, unten bei **Artifacts** `MainEi-IPA` herunterladen. Das heruntergeladene ZIP entpacken: darin liegt `MainEi.ipa`.

## Installation mit Sideloadly

1. iPhone per USB verbinden, entsperren und dem Computer vertrauen.
2. Sideloadly starten, `MainEi.ipa` hineinziehen, iPhone wählen und mit deiner Apple-ID signieren/installieren. Keine Apple-ID-Zugangsdaten ins GitHub-Repository schreiben.
3. Falls erforderlich: Einstellungen > Datenschutz & Sicherheit > Entwicklermodus aktivieren und Neustart bestätigen (iOS 16+). Je nach Gerät/Signatur muss unter Einstellungen > Allgemein > VPN & Geräteverwaltung dem Entwicklerprofil vertraut werden.
4. MainEi auf dem Home-Bildschirm öffnen.

Bei einem kostenlosen Apple-Entwicklerkonto ist die Signatur normalerweise sieben Tage gültig. Sideloadly kann die App erneut signieren bzw. automatisch aktualisieren, sofern korrekt eingerichtet. Bei Updates dieselbe Apple-ID und Bundle-ID verwenden. App nicht löschen, bevor eine aktuelle Datensicherung existiert.

## Bedienung und Datensicherung

- Ställe anlegen, Tiere zuordnen und Bestände verwalten.
- Einnahmen/Ausgaben erfassen, Kassenbuch filtern und als CSV exportieren.
- Kunden erfassen und Kontaktdaten/Notizen verwalten.
- Unter Daten > Sicherung herunterladen die JSON-Sicherung über das Teilen-Menü z. B. in Dateien speichern. Unter Sicherung einspielen eine MainEi-JSON-Sicherung auswählen.
- Die Daten verbleiben im iPhone-App-Speicher. Beim Löschen der App oder Wechsel der Bundle-ID können Daten verloren gehen. Backups geschützt aufbewahren. Nicht in GitHub hochladen.

## Entwicklung

Die Benutzeroberfläche befindet sich in `MainEi/Web/index.html`; die native Speicher-, Export- und Druckanbindung in `MainEi/App.swift`. Das Xcode-Projekt wird aus `project.yml` generiert. Auf einem Mac kann man mit installiertem XcodeGen `xcodegen generate` ausführen und `MainEi.xcodeproj` öffnen.

## Teststatus

Der Quellcode und Workflow wurden vorbereitet; ein tatsächlicher iOS-Build, die Installation und die Funktionen auf einem iPhone wurden noch nicht ausgeführt. Vor Einsatz mit echten Hofdaten bitte Erfassung, App-Neustart, Sicherung und Wiederherstellung mit Testdaten ausprobieren.
