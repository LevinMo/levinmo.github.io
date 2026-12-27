# PartnerCheck

**Geschäftspartnerdaten vor der Freigabe prüfen** · [Live-Demo](https://levinmo.github.io/mdg/) · [Portfolio](https://levinmo.github.io/) · [LinkedIn](https://www.linkedin.com/in/levin-montalbano-9969883b5/)

Eine interaktive, KI-unterstützt entwickelte Fallstudie von Levin Montalbano. Der Einkauf beantragt eine neue Lieferantenanlage. Im Bestand existiert bereits eine Firma mit abweichender Schreibweise. Wie lässt sich eine Doppelanlage verhindern, ohne den Bestand ungeprüft zu verändern?

## Demo in drei Minuten

1. **CR-1048** mit BP-7001 vergleichen. Trotz Bindestrich stimmen die normalisierte Firma, PLZ, Land und Register-ID überein. Mit Verweis auf den vorhandenen Partner ablehnen.
2. **CR-1046** öffnen und die PLZ anhand des Hinweises auf 71636 korrigieren. Zur Freigabe einreichen. Im Bestand steht weiterhin 71638.
3. Den Antrag in der simulierten Freigaberolle bestätigen. Erst jetzt erscheint 71636 bei BP-7003. Im Protokoll lassen sich vier Entscheidungen nachvollziehen. JSON für die separate SQL-Prüfung herunterladen.

## Fachliches Modell

Orientierung an [SAP MDG – Changing a Business Partner](https://help.sap.com/docs/SAP_MASTER_DATA_GOVERNANCE/1b769cd8013643adac309014c812427e/9bd6ed5024226766e10000000a445394.html) und [SAP Learning](https://learning.sap.com/courses/sap-master-data-governance-on-sap-s-4hana). Das Beispiel abstrahiert Änderungsantrag, temporäre Datenhaltung, Validierung und Aktivierung. Eigene Regeln und fiktive IDs. Keine SAP-Installation, produktive Anbindung oder Zertifizierung.

| Schritt | Entscheidung |
|---|---|
| Datenpflege | Antrag korrigieren, ablehnen oder nach erfolgreicher Prüfung einreichen |
| Freigabe | Erneut validieren, aktivieren, zurückgeben oder ablehnen |
| Aktivierung | Nur einen geprüften Antrag in den Bestand übernehmen |
| Kontrolle | Zeit, Rolle, Begründung und Feldstände im lokalen Änderungsverlauf prüfen |

**Ausgangslage:** 6 aktive Partner, 8 Anträge. 4 Anträge sind gesperrt. Die Zähler beziehen sich auf den jeweiligen Sitzungsstand. Die Sperrquote bezieht sich nur auf Anträge in Prüfung. Eine Ablehnung bereinigt die Warteschlange, sie erhöht nicht automatisch die Qualität der Stammdaten.

**Regeln:** Alle sechs Felder sind Pflicht. PLZ für DE fünf, für AT und CH vier Ziffern. Demo-Register-ID aus Ländercode, Bindestrich und vier Ziffern. Verdacht bei gleicher ID oder gleicher normalisierter Firma mit PLZ und Land. Die Namensregel ignoriert Satzzeichen, Großschreibung und diakritische Zeichen. Keine automatische Zusammenführung. Bei einer legitimen Namensgleichheit wäre in der Praxis eine belegte Ausnahmeentscheidung nötig. Keine Prüfung realer Adressen.

## Reproduzieren

Im Ordner mdg die index.html direkt öffnen oder lokal mit Python ausliefern. Keine externen Pakete. Die Tests laufen mit Node 20+.

~~~sh
node --test model.test.js
python3 -m http.server 8000 --bind 127.0.0.1
~~~

Im Browser unter Bestand oder Protokoll den JSON-Export speichern. Anschließend mit Python 3 und SQLite mit JSON-Unterstützung auswerten.

~~~sh
python3 audit.py ~/Downloads/partnercheck.json
~~~

Nach dem beschriebenen Ablauf sind **6 Partner, 4 Ereignisse, 0 SQL-Befunde** zu erwarten. Die SQL-Abfrage prüft doppelte Register-IDs und unmittelbar vorausgehende Einreichungen je Freigabe über LAG. Exitcode 1 bedeutet einen Befund. Diese unabhängige Stichprobe deckt einen Teil der Browserregeln ab.

**Grenzen:** Beide Rollen werden in einem Browser simuliert. Kein Berechtigungssystem oder revisionssicheres Audit-Log. Nur synthetische Daten verwenden. Neuladen löscht die Sitzung. Der Export enthält auch Freitext. Für einen produktiven Einsatz wären serverseitige Berechtigungen, Sperren, persistente Versionierung und ein autorisiertes SAP-Testsystem erforderlich.
