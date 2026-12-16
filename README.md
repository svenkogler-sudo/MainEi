# Kogler's MainEi – iPhone-App 2.0

## Aktualisieren (Windows / VS Code / GitHub)

1. In Version 1 vorhandene Daten über „Daten“ als JSON exportieren. Das ist besonders wichtig auf dem iPhone vor der Installation eines Updates. Browserdaten und iPhone-Daten sind unabhängig.
2. Das ZIP enthält die Projektdateien direkt, ohne zusätzlichen Projekt-Unterordner. Entpacke es zunächst an einen separaten Ort. Kopiere alle enthaltenen Dateien und Ordner in den **bereits vorhandenen** Projektordner `MainEi-iOS`, in dem `project.yml` liegt. Dateien ersetzen. Den vorhandenen `.git`-Ordner nicht löschen; im ZIP befindet sich kein `.git`. Versteckte Dateien/Ordner (.github, .gitignore) mitkopieren.
3. VS Code: Terminal im Projektordner öffnen. Vorschau: `start .\MainEi\Web\index.html`.
4. Änderungen hochladen:
   ```powershell
   git status
   git add .
   git commit -m "MainEi 2.0 - Hofverwaltung erweitert"
   git push
   ```
5. GitHub → Actions → MainEi iPhone IPA → Run workflow → main. Der Workflow ist unverändert. Ein früherer, bereits laufender Build verwendet weiterhin Version 1.0; starte nach dem Push einen neuen Build. Nach Erfolg das Artifact `MainEi-IPA` herunterladen, ZIP entpacken und `MainEi.ipa` mit Sideloadly installieren.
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
- Datensicherung: JSON enthält auch Fotos und Dokumentdaten. V1-Sicherung kann in V2 eingespielt werden. Der Import ersetzt die vorhandenen Daten. CSV für Kassenbuch. Keine Cloud oder automatische Synchronisation.

## Technik und Testumfang

- Swift UIKit/WKWebView, lokale HTML/CSS/JavaScript-Ressourcen, iOS 15+ als Projektziel. Native JSON-Speicherung in Application Support, PDF/CSV/JSON-Export per iOS-Teilen-Dialog. Browser verwendet lokalen Speicher. Datenstruktur aus V1 bleibt erhalten, neue Bereiche werden ergänzt.
- JavaScript-Syntax und Swift-Syntax wurden geprüft. Browser-Funktionstest in Chromium mit eingebetteten App-Ressourcen und simuliertem Speicher/Export: Eier, Tierbewegung, Futter, Gesundheit, Kasse, Bestellung, Zahlung, Abo, Fotoauswahl, Bericht, Designwechsel, V1-Migration, PDF-Erzeugung. Test-PDF mit PDF-Parser gelesen. Kein echter iOS-Build, keine Geräte- oder Sideloadly-Prüfung in dieser Umgebung.
- Kassenbuch ist eine interne Hofverwaltung, keine nachgewiesen revisionssichere Buchführung. Dokumente und steuerliche Angaben sind nicht rechtlich geprüft. Keine echten Hof- oder Kundendaten im ZIP. Repository nach Möglichkeit privat halten; echte Datensicherungen nicht in Git einchecken.
