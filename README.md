# Kogler's MainEi – iPhone-App 3.0

## Aktualisieren (Windows / VS Code / GitHub)

1. In der bisherigen Version vorhandene Daten über „Daten“ als JSON exportieren. Das ist besonders wichtig auf dem iPhone vor der Installation eines Updates. Browserdaten und iPhone-Daten sind unabhängig.
2. Das ZIP enthält die Projektdateien direkt, ohne zusätzlichen Projekt-Unterordner. Entpacke es zunächst an einen separaten Ort. Kopiere alle enthaltenen Dateien und Ordner in den **bereits vorhandenen** Projektordner `MainEi-iOS`, in dem `project.yml` liegt. Dateien ersetzen. Den vorhandenen `.git`-Ordner nicht löschen; im ZIP befindet sich kein `.git`. Versteckte Dateien/Ordner (.github, .gitignore) mitkopieren.
3. VS Code: Terminal im Projektordner öffnen. Vorschau: `start .\MainEi\Web\index.html`.
4. Änderungen hochladen:
   ```powershell
   git status
   git add .
   git commit -m "MainEi 3.0 - gemeinsamer Hof"
   git push
   ```
5. GitHub → Actions → MainEi iPhone IPA → Run workflow → main. Der Workflow nutzt macos-15-intel. Ein früherer, bereits laufender Build verwendet weiterhin seinen alten Quellcode; starte nach dem Push einen neuen Build. Nach Erfolg das Artifact `MainEi-IPA` herunterladen, ZIP entpacken und `MainEi.ipa` mit Sideloadly installieren.
6. Beim Aktualisieren dieselbe Apple-ID, dasselbe Bundle-ID-Schema und dieselbe Sideloadly-Konfiguration wie zuvor verwenden. Die App nicht vorher löschen. Der eigentliche Bundle-Identifier bleibt `de.kogler.mainei`. Sideloadly kann ihn beim Signieren verändern; abweichende IDs bzw. Neuinstallation können einen neuen Datenspeicher erzeugen. Falls erforderlich, Sicherung importieren.

## Bedienung

- Untere Navigation: Übersicht, Ställe, Tiere, Kasse, Kunden. Das Menü oben rechts bietet alle weiteren Bereiche.
- Eierproduktion: Stall, Datum, Anzahl Eier und Anzahl Legehennen. Beim Auswählen eines Stalls wird die aktuelle Hennenzahl vorgeschlagen, ist aber für historische Einträge korrigierbar. Ein Eintrag je Stall/Tag. Legeleistung = Eier / erfasste Hennentage × 100; nicht erfasste Ställe/Tage fließen nicht ein.
- Tierbewegungen: Zugang, Verlust, Abgang ändern die Tiergruppe unmittelbar; ein Verlust darf nicht größer als der Bestand sein. Bewegungen bleiben erhalten. Korrekturen als Gegenbuchung dokumentieren; direkte Änderung der Gruppe ist weiterhin möglich.
- Gesundheit: Impfungen, Medikamente, Untersuchungen, Anwendung, Wartezeit, Notizen. Keine automatische medizinische Bewertung.
- Futter: Zugang (auch Anfangsbestand), Verbrauch, Sorte, Menge in kg, optional Stall. Aktueller Gesamtbestand je Futtersorte. Keine automatische Kassenbuchung.
- Bestellungen & Verkauf: Eieranzahl, Einzelpreis, Kunde (bei Barverkauf optional), Lieferstatus. Offene Zahlungen werden summiert. „Zahlung buchen“ erfasst den vollständigen Betrag einmalig im Kassenbuch mit heutigem Datum. Teilzahlungen, Rückerstattungen und Storno bezahlter Verkäufe sind nicht automatisiert. Bei direkten Verkäufen zuerst Bestellung anlegen, dann Zahlung buchen. Keine automatische Lagerbestandsberechnung für Eier.
- Abos: wöchentlich, alle zwei Wochen, monatlich; fällige Abos auf der Startseite. Über „Bestellung erzeugen“ den jeweiligen Termin übernehmen und nächsten Termin fortschreiben. Keine automatische Hintergrundverarbeitung oder Push-Nachrichten.
- Belegfotos: Kasse → Erfassen / Bearbeiten → Beleg fotografieren / auswählen. iOS entscheidet, welche Kamera-/Fotoauswahl angeboten wird. Bild wird auf bis zu 1400 Pixel verkleinert und als JPEG lokal gespeichert. Große Fotosammlungen können die Browser-Speichergrenze erreichen.
- Dokumente: Betriebsdaten unter ☰ → Einstellungen & Daten ausfüllen. Für Rechnungen zusätzlich Kundenadresse hinterlegen. In einer Bestellung „Rechnung“ oder „Lieferschein“ wählen. Die App erstellt eine nummerierte A4-PDF und bietet Speichern/Teilen an. Ein gespeicherter Beleg ist eine Momentaufnahme. Beträge werden aus Menge × Einzelpreis berechnet; Steuerhinweis selbst festlegen. Kein automatischer Umsatzsteuerausweis, keine E-Rechnung, keine automatische Belegkorrektur. Vor geschäftlicher Verwendung prüfen lassen.
- Auswertungen: Monats- oder Jahresauswahl, Einnahmen/Ausgaben, Saldo, Verkaufswert, Eieranzahl, gewichtete Legeleistung, Jahresdiagramm und Stallvergleich.
- Dark Mode: ☰ → Einstellungen & Daten → Darstellung. Hell, Dunkel, System.
- Datensicherung: JSON enthält auch Fotos und Dokumentdaten. V1-Sicherung kann in V2 eingespielt werden. Der Import ersetzt die vorhandenen Daten. CSV für Kassenbuch. Bei verbundenem Hof ist der Import gesperrt, damit nicht versehentlich gemeinsame Daten ersetzt werden. Vor der ersten Verbindung kann eine Sicherung importiert werden.

## Gemeinsamer Hof einrichten (einmalig)

1. Unter https://supabase.com/dashboard ein neues, ausschließlich für MainEi genutztes Projekt erstellen. Möglichst eine EU-Region wählen. Datenbankpasswort sicher aufbewahren. Data API aktiv lassen.
2. Im SQL Editor den kompletten Inhalt von `supabase/setup.sql` einfügen und Run klicken. Das Skript erstellt einen privaten gemeinsamen Datenstand mit Revisionsprüfung und zwei explizit freizugebenden Nutzerkonten.
3. Unter Authentication → Users zwei Benutzer mit euren persönlichen E-Mail-Adressen und unterschiedlichen starken Passwörtern anlegen (E-Mail bestätigen bzw. beim Anlegen Auto Confirm User aktivieren, sofern angeboten). Öffentliche Registrierung unter den Auth-Einstellungen deaktivieren.
4. Im SQL Editor den Inhalt von `supabase/benutzer.sql` einfügen, die beiden E-Mail-Platzhalter ersetzen und Run klicken. Nur im Dashboard ändern, nicht die tatsächlichen Adressen in Git einchecken.
5. Unter Connect / API Keys die Project URL (`https://<projekt>.supabase.co`) und den Publishable Key (`sb_publishable_...`) kopieren. Niemals den Secret Key, service_role-Schlüssel oder das Datenbankpasswort in der App verwenden.
6. Auf dem iPhone mit dem maßgeblichen Datenstand zuerst eine JSON-Sicherung exportieren. Dann in MainEi 3.0 auf Lokal/Gemeinsamer Hof bzw. ☰ → Einstellungen & Daten tippen, URL und Publishable Key eintragen und mit dem eigenen Konto anmelden. Die App lädt bei leerem Server den lokalen Datenstand hoch. Erst wenn die Anzeige „Hof verbunden · synchronisiert“ zeigt, das zweite iPhone verbinden.
7. Auf dem zweiten iPhone dieselbe URL und denselben Publishable Key, aber das zweite Nutzerkonto verwenden. Ein leerer lokaler Datenstand lädt den Hof automatisch. Hat das zweite iPhone eigene Einträge, meldet die App einen Konflikt; lokale Sicherung exportieren, Hofstand übernehmen und fehlende Einträge manuell nachtragen.
8. Eine Testbuchung auf einem Gerät erfassen, auf dem anderen „Jetzt synchronisieren“ wählen und prüfen. Danach den Testeintrag entfernen, falls möglich.

### Grenzen und Sicherheit

- Beide freigegebenen Nutzer haben dieselben Rechte auf sämtliche Hofdaten. Keine getrennten Rollen. Der Datenstand wird komplett übertragen, einschließlich Fotos und Kundendaten (HTTPS). Bei Änderungen auf beiden Geräten verhindert die serverseitige Revisionsprüfung einen stillen Datenverlust, aber es gibt keine automatische Zusammenführung. Vor Übernahme des Serverstands stets eine lokale Sicherung exportieren.
- Automatischer Abgleich im Vordergrund etwa alle 15 Sekunden, wenn kein Formular bearbeitet wird; zusätzlich manueller Abgleich. Bei Verbindungsfehlern bleibt der lokale Stand erhalten. Änderungen während eines laufenden Netzwerkabgleichs müssen ggf. erneut versucht werden. Kein Hintergrundbetrieb. Nach Neustart erneute Anmeldung; Passwörter und Session-Tokens werden nicht dauerhaft gespeichert. Abmelden beendet die lokale Sitzung, löscht aber nicht die lokalen Hofdaten. Gerätecode verwenden.
- Synchronisierung ist für einen kleinen gemeinsamen Hof gedacht: maximal 7 MB JSON auf dem Client (Fotos eingeschlossen); größere Daten bleiben lokal und müssen gesichert werden. Keine Cloud-Fotoablage oder automatische Historie aller Revisionen. Regelmäßige externe Sicherungen auf beiden Geräten erforderlich. Ein Wechsel des verbundenen Projekts erfordert eine geplante Migration.
- Vor echten Kundendaten Datenschutz, Auftragsverarbeitung, Supabase-Region, Tariflimits und Datensicherung prüfen. Keine echten Daten, E-Mails oder Passwörter in GitHub hochladen. Supabase-Kosten und Verfügbarkeit hängen vom gewählten Tarif ab.

## Technik und Testumfang

- Swift UIKit/WKWebView, lokale HTML/CSS/JavaScript-Ressourcen, iOS 15+ als Projektziel. Native JSON-Speicherung in Application Support, PDF/CSV/JSON-Export per iOS-Teilen-Dialog. Browser verwendet lokalen Speicher. Datenstruktur aus V1 bleibt erhalten, neue Bereiche werden ergänzt.
- V3: JavaScript-Syntax und Swift-Syntax geprüft. Zwei getrennte Browser-Sitzungen mit simuliertem Supabase-Server und simuliertem nativen Speicher geprüft: Erstanmeldung, Upload, zweites Gerät, Offline-Änderung, Revisionskonflikt, Neustart, explizite Konfliktauflösung. Kein echter Supabase- oder SQL-Integrationstest, kein iOS-Build. V2: Browser-Funktionstest in Chromium mit eingebetteten App-Ressourcen und simuliertem Speicher/Export: Eier, Tierbewegung, Futter, Gesundheit, Kasse, Bestellung, Zahlung, Abo, Fotoauswahl, Bericht, Designwechsel, V1-Migration, PDF-Erzeugung. Test-PDF mit PDF-Parser gelesen. Kein echter iOS-Build, keine Geräte- oder Sideloadly-Prüfung in dieser Umgebung.
- Kassenbuch ist eine interne Hofverwaltung, keine nachgewiesen revisionssichere Buchführung. Dokumente und steuerliche Angaben sind nicht rechtlich geprüft. Keine echten Hof- oder Kundendaten im ZIP. Repository nach Möglichkeit privat halten; echte Datensicherungen nicht in Git einchecken.
