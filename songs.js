// Weitere Begriffe können hier oder direkt bei einem Song ergänzt werden.
const filterOptions = {
  genres: ["Narodna", "Etno", "Ex-Yu Rock", "Sevdah", "International", "Turbo-folk", "Pop/Rock", "Zabavna", "Zabavne", "Balade", "Noviteti"],
  occasions: ["Rođendan", "Svadba", "Akustika", "Klub", "Veselje", "Koncert"],
  phases: ["Start", "Hauptteil", "Tanzparty", "Torte", "Schluss"],
  rhythms: ["Orijentalni", "Disko", "Rumba", "Kolo"],
  meters: ["2/4", "3/4", "4/4", "6/8", "7/8", "9/8"],
};

const songs = [
  {
    id: "lichter-im-hafen",
    vocals: "mann",
    phases: ["Start", "Schluss"],
    rhythm: "Walzer",
    meter: "3/4",
    title: "Lichter im Hafen",
    artist: "Hafenlichter (Beispiel)",
    genre: "Etno",
    occasions: ["Koncert", "Akustika"],
    lyrics: `Strophe
Die Lichter im Hafen zittern im Wind,
ein Boot zieht vorbei, so leise es kann.
Vom Ende des Stegs winkt ein müdes Kind,
und irgendwo fängt eine Möwe an.

Refrain
Lass ein Licht für mich am Fenster,
wenn die Nacht die Straßen leert.
Ich geh langsam durch den Regen,
bis der Wind sich wieder dreht.`,
  },
  {
    id: "ein-platz-fuer-zwei",
    vocals: "duett",
    phases: ["Hauptteil", "Tanzparty"],
    rhythm: "Rumba",
    meter: "4/4",
    title: "Ein Platz für zwei",
    artist: "Abendduo (Beispiel)",
    genre: "Pop/Rock",
    occasions: ["Svadba", "Koncert"],
    lyrics: `Strophe
Wir rücken die Stühle zusammen,
die Sonne wandert durchs Zimmer.
Du zeichnest den Weg auf die Karte,
ich merke mir nur deine Stimme.

Refrain
Wo wir auch morgen landen,
rück ich ein Stück zur Seit’.
Hier auf der kleinen Bank am Fenster
bleibt immer ein Platz für zwei.`,
  },
  {
    id: "heute-bleibt-das-fenster-offen",
    vocals: "frau",
    phases: ["Hauptteil", "Tanzparty", "Torte"],
    rhythm: "Disko",
    meter: "4/4",
    title: "Heute bleibt das Fenster offen",
    artist: "Sommerklang (Beispiel)",
    genre: "Pop/Rock",
    occasions: ["Rođendan", "Veselje"],
    lyrics: `Strophe
Kuchenduft im Treppenhaus,
die Nachbarn schauen kurz heraus.
Unten klingelt schon Besuch,
der Tisch steht barfuß auf dem Tuch.

Refrain
Heute bleibt das Fenster offen,
bis der letzte Bus schon fährt.
Und wenn wir den Takt verpassen,
singen wir, bis keiner zählt.`,
  },
];
