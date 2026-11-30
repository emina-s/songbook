# Songbook

Eine kleine statische Website mit Volltextsuche über Titel, Interpret, Liedtext und Kategorien, kombinierbaren Filtern für Genre und Anlass und direkt verlinkbaren Liedtexten. Die Übersicht ist alphabetisch sortiert.

## Lokal öffnen

ZIP-Datei entpacken und `index.html` im Browser öffnen. Die Seite braucht keine Installation und funktioniert auch offline.

## Songs pflegen

Die drei enthaltenen Songs sind Beispiele. Ersetze oder ergänze sie in `songs.js`. Jeder Eintrag hat eine eindeutige `id` für seinen Link, einen `title`, ein `genre`, eine Liste `occasions` und den Liedtext in `lyrics`. Schreibe Anlässe und Genres einheitlich, damit die Filter sie zusammenfassen. Zeilenumbrüche im Liedtext bleiben erhalten. Backticks und die Zeichenfolge Dollarzeichen plus öffnende geschweifte Klammer müssen in einem Liedtext mit einem vorangestellten Backslash maskiert werden.

Das optionale Feld `vocals` legt die Kennzeichnung fest. Verwende `frau`, `mann` oder `duett`. Leere und unbekannte Werte erscheinen als „Offen“.

Die optionalen Felder `rhythm` und `meter` speichern den Rhythmus und die Taktart der gespielten Version, zum Beispiel `"Rumba"` und `"4/4"`. Die Filter lassen sich miteinander und mit Gesang, Genre und Anlass kombinieren. Die drei Beispiele enthalten Musterwerte.

Die Listen unter `filterOptions` legen die angebotenen Filterbegriffe fest. Zusätzliche Begriffe in Song-Einträgen erscheinen automatisch in der Auswahl. `Dueti` ist die Gesangsbesetzung `duett`. Mehrere Anlässe können gemeinsam hinterlegt werden. `Akustika` bezeichnet hier das Auftrittsformat und steht bei den Anlässen.

Mit `isNew: true` erscheint ein Song unter **Noviteti**, zusätzlich zu seinem Genre und den anderen Filtern.

Mit dem optionalen Feld `phases` kann ein Song für mehrere Momente im Set markiert werden, zum Beispiel `phases: ["Hauptteil", "Tanzparty"]`. Die Reihenfolge im Set wird davon unabhängig festgelegt.

Mit dem optionalen Feld `artist` hinterlegst du den Interpreten. Die Suche findet auch einzelne Wörter aus Strophe oder Refrain und funktioniert ohne Akzente.

## Auf GitHub Pages veröffentlichen

1. Lade die entpackten Dateien direkt in das Hauptverzeichnis eines GitHub-Repositorys.
2. Wähle im Repository unter **Settings → Pages** die Option **Deploy from a branch**.
3. Wähle den Branch mit den Dateien (zum Beispiel `main`), den Ordner `/ (root)` und anschließend **Save**.
4. Öffne die von GitHub unter **Pages** angezeigte Website-Adresse.

[GitHub-Dokumentation zu Veröffentlichungsquellen](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
