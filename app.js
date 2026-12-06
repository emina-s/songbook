const collator = new Intl.Collator("de", { sensitivity: "base" });
const storageKey = "songbook-repertoire-edits-v1";
let overrides = new Map();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  overrides = new Map(saved.map(song => [song.id, song]));
} catch (error) {
  console.warn("Gespeicherte Songs konnten nicht geladen werden.", error);
}
let sortedSongs;
let searchIndex;

function valuesOf(song, key) {
  const value = song[key];
  const values = Array.isArray(value) ? value : value ? [value] : [];
  if (key === "genre" && song.isNew === true && !values.includes("Noviteti")) {
    return [...values, "Noviteti"];
  }
  return values;
}

function rebuildCatalog() {
  const catalogSongs = new Map(songs.map(song => [song.id, song]));
  for (const [id, song] of overrides) {
    const imported = catalogSongs.get(id);
    const zabavneAdded = imported?.zabavneImported && !song.zabavneImported;
    const narodnaAdded = imported?.narodnaImported && !song.narodnaImported;
    if (zabavneAdded || narodnaAdded) {
      catalogSongs.set(id, {
        ...song,
        genre: [...new Set([...valuesOf(song, "genre"), ...(zabavneAdded ? ["Zabavne"] : []), ...(narodnaAdded ? ["Narodna"] : [])])],
        variants: [...new Map([...(imported.variants ?? []), ...(song.variants ?? [])].map(variant => [variant.source, variant])).values()],
        zabavneImported: Boolean(imported.zabavneImported || song.zabavneImported),
        narodnaImported: Boolean(imported.narodnaImported || song.narodnaImported),
      });
    } else {
      catalogSongs.set(id, song);
    }
  }
  sortedSongs = [...catalogSongs.values()].sort((a, b) => collator.compare(a.title, b.title));
  searchIndex = new Map(sortedSongs.map(song => [song, normalize([
    song.title, song.artist, song.tonart, song.tonartFrau, song.tonartMann, song.lyrics, ...(song.variants ?? []).map(variant => variant.lyrics),
    ...["genre", "occasions", "phases", "rhythm", "meter"].flatMap(key => valuesOf(song, key)),
  ].join(" "))]));
}

rebuildCatalog();
const catalog = document.querySelector("#catalog");
const reader = document.querySelector("#reader");
const search = document.querySelector("#search");
const genre = document.querySelector("#genre");
const occasion = document.querySelector("#occasion");
const phase = document.querySelector("#phase");
const vocals = document.querySelector("#vocals");
const vocalLabels = new Map([["frau", "Frau"], ["mann", "Mann"], ["duett", "Dueti"], ["offen", "Offen"]]);
const rhythm = document.querySelector("#rhythm");
const meter = document.querySelector("#meter");
const results = document.querySelector("#results");
const repertoire = document.querySelector("#repertoire");
const alphabet = document.querySelector("#alphabet");
const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];
const alphabetButtons = new Map();
let selectedLetter = "";
const count = document.querySelector("#count");
const songTitle = document.querySelector("#song-title");
let activeSong = null;
let semitones = 0;
const noteNumber = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
const sharpNotes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const flatNotes = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const chordPattern = /^([A-H](?:[#b♯♭])?)((?:(?:maj|min|dim|aug|sus|add|omit|no|m|M|[0-9ø°+−#b♯♭(),-]))*)(?:\/([A-H](?:[#b♯♭])?))?$/;

function transposeNote(note, steps, preferFlats, german) {
  const accidental = note[1];
  const adjustment = accidental === "#" || accidental === "♯" ? 1 : accidental ? -1 : 0;
  const basePitch = german && note === "B" ? 10 : noteNumber[note[0]];
  const pitch = ((basePitch + adjustment + steps) % 12 + 12) % 12;
  if (german && pitch === 11) return "H";
  if (german && pitch === 10 && preferFlats) return "B";
  return (preferFlats ? flatNotes : sharpNotes)[pitch];
}

function moveChord(chord, steps, german) {
  const match = chord.match(chordPattern);
  if (!match || !steps) return chord;
  const [, root, suffix, bass] = match;
  const flats = /[b♭]/.test(root) || steps < 0;
  const movedRoot = transposeNote(root, steps, flats, german);
  return movedRoot + suffix + (bass ? "/" + transposeNote(bass, steps, flats, german) : "");
}

function moveKey(key, steps, german) {
  if (!steps || !key) return key;
  return key.replace(/^([A-H](?:[#b♯♭])?)(?=$|[\s-]|m(?:oll)?$|dur$)/i, (note) => {
    const normalizedNote = note[0].toUpperCase() + note.slice(1);
    return transposeNote(normalizedNote, steps, /[b♭]/.test(note) || steps < 0, german);
  });
}

function keyPitch(key, german) {
  const match = key?.match(/^([A-H])([#b♯♭]?)(?=$|[\s-]|m(?:oll)?$|dur$)/i);
  if (!match) return null;
  const root = match[1].toUpperCase();
  const accidental = match[2];
  const base = german && root === "B" && !accidental ? 10 : noteNumber[root];
  return (base + (/[#♯]/.test(accidental) ? 1 : /[b♭]/.test(accidental) ? -1 : 0) + 12) % 12;
}

function arrangementKeys(song) {
  return [
    ["original", "Original", song.tonart],
    ["frau", "Frau", song.tonartFrau],
    ["mann", "Mann", song.tonartMann],
  ].filter(([, , key]) => key);
}

function renderKeyBadges(container, song) {
  const keys = arrangementKeys(song);
  container.replaceChildren();
  for (const [type, label, key] of keys) {
    const voice = type === "original" ? vocalType(song) : type;
    const caption = type === "original" && voice === "duett" ? "Duett" : label;
    appendKeyBadge(container, "Tonart " + caption, key, voice);
  }
  if (!keys.length && song.chordKey) {
    appendKeyBadge(container, "Akkordtonart", song.chordKey, vocalType(song));
  }
}

function appendKeyBadge(container, label, key, voice) {
  const badge = document.createElement("span");
  badge.className = "tag voice key-badge";
  badge.dataset.voice = voice;
  const caption = document.createElement("span");
  caption.textContent = label;
  const pitch = document.createElement("strong");
  pitch.textContent = key;
  badge.append(caption, pitch);
  container.append(badge);
}

function renderKeyOptions(song, reset) {
  const select = document.querySelector("#vocal-key");
  const previous = select.value;
  const keys = arrangementKeys(song);
  renderKeyBadges(document.querySelector("#visible-vocal-keys"), song);
  select.replaceChildren();
  for (const [value, label, key] of keys) select.add(new Option(label + " · " + key, value));
  select.value = !reset && keys.some(([value]) => value === previous) ? previous : keys[0]?.[0] ?? "";
  document.querySelector("#vocal-key-label").hidden = keys.length < 2;
}

function updateArrangement() {
  if (!activeSong) return;
  const arrangement = document.querySelector("#arrangement");
  const chordSheet = activeSong.chordLyrics;
  const hasChords = [...(chordSheet ?? "").matchAll(/\[([^\]\n]+)\]/g)]
    .some(([, chord]) => chordPattern.test(chord));
  document.querySelector("#chord-view-option").disabled = !hasChords;
  if (!hasChords) arrangement.value = "text";
  const showChords = arrangement.value === "chords";
  const chosenKey = arrangementKeys(activeSong).find(([value]) => value === document.querySelector("#vocal-key").value)?.[2];
  const baseKey = activeSong.chordKey || activeSong.tonart;
  const hasPitch = Boolean(hasChords || chosenKey || baseKey);
  document.querySelector("#edit-chords").textContent = hasChords ? "Akkorde bearbeiten" : "Akkorde hinzufügen";
  document.querySelector("#transpose-up").disabled = !hasPitch || semitones === 12;
  document.querySelector("#transpose-down").disabled = !hasPitch || semitones === -12;
  document.querySelector("#transpose-reset").disabled = semitones === 0;
  const german = /(?:^|\[|\/)H(?:[#b♯♭]|m|\d|[-\s\]]|$)/.test((activeSong.tonart ?? "") + " " + (chordSheet ?? ""));
  const sourcePitch = keyPitch(baseKey, german);
  const targetPitch = keyPitch(chosenKey, german);
  const keyOffset = sourcePitch !== null && targetPitch !== null
    ? ((targetPitch - sourcePitch + 18) % 12) - 6 : 0;
  const unresolved = showChords && chosenKey && chosenKey !== baseKey && (sourcePitch === null || targetPitch === null);
  const note = document.querySelector("#chord-key-note");
  note.hidden = !unresolved;
  note.textContent = unresolved ? "Für diese Gesangstonart fehlt eine erkennbare Akkord-Ausgangstonart oder Zieltonart. Die Akkorde wurden nur um die gewählten Halbtonschritte verschoben." : "";
  const key = moveKey(unresolved ? baseKey : chosenKey || baseKey, semitones, german);
  const status = document.querySelector("#arrangement-key");
  status.textContent = [key ? "Tonart " + key : "", semitones ? (semitones > 0 ? "+" : "−") + Math.abs(semitones) + " HT" : ""].filter(Boolean).join(" · ");
  const lyrics = document.querySelector("#lyrics");
  if (!showChords) {
    lyrics.textContent = activeSong.lyrics || (chordSheet ?? "").replace(/\[([^\]\n]+)\]/g, (whole, chord) => chordPattern.test(chord) ? "" : whole);
    return;
  }
  lyrics.replaceChildren();
  for (const token of chordSheet.split(/(\[[^\]\n]+\])/)) {
    const chord = token.slice(1, -1);
    if (token.startsWith("[") && token.endsWith("]") && chordPattern.test(chord)) {
      const badge = document.createElement("span");
      badge.className = "chord-symbol";
      badge.textContent = moveChord(chord, keyOffset + semitones, german);
      lyrics.append(badge);
    } else {
      lyrics.append(token);
    }
  }
}

function shiftArrangement(amount) {
  semitones = Math.max(-12, Math.min(12, semitones + amount));
  updateArrangement();
}

function bindArrangement() {
  document.querySelector("#vocal-key").addEventListener("change", () => {
    semitones = 0;
    updateArrangement();
  });
  document.querySelector("#arrangement").addEventListener("change", updateArrangement);
  document.querySelector("#transpose-up").addEventListener("click", () => shiftArrangement(1));
  document.querySelector("#transpose-down").addEventListener("click", () => shiftArrangement(-1));
  document.querySelector("#transpose-reset").addEventListener("click", () => shiftArrangement(-semitones));
  document.querySelector("#song-pdf").addEventListener("click", () => window.print());
}


function addOptions(select, values) {
  for (const value of [...new Set(values)].sort(collator.compare)) {
    select.add(new Option(value, value));
  }
}

function vocalType(song) {
  return vocalLabels.has(song.vocals) ? song.vocals : "offen";
}

function renderTags(container, song, showArtist = true, showVoice = true) {
  const voice = document.createElement("span");
  voice.className = "tag voice";
  voice.dataset.voice = vocalType(song);
  voice.textContent = vocalLabels.get(vocalType(song));

  const occasions = document.createElement("span");
  occasions.textContent = song.occasions.join(" · ");
  container.classList.add("tags");
  container.replaceChildren();
  if (showArtist && song.artist) {
    const artist = document.createElement("span");
    artist.textContent = song.artist;
    container.append(artist);
  }
  if (showVoice) container.append(voice);
  for (const value of valuesOf(song, "genre")) {
    const badge = document.createElement("span");
    badge.className = "tag genre";
    const hue = Array.from(value.toLowerCase()).reduce(
      (color, letter) => (color * 31 + letter.codePointAt(0)) % 360, 0
    );
    badge.style.setProperty("--genre-hue", hue);
    badge.textContent = value;
    container.append(badge);
  }
  for (const value of [...valuesOf(song, "rhythm"), ...valuesOf(song, "meter")]) {
    if (!value) continue;
    const badge = document.createElement("span");
    badge.className = "tag beat";
    badge.textContent = value;
    container.append(badge);
  }
  for (const value of song.phases ?? []) {
    const badge = document.createElement("span");
    badge.className = "tag beat";
    badge.textContent = value;
    container.append(badge);
  }
  if (container.id !== "song-tags") for (const [, label, key] of arrangementKeys(song)) {
    const badge = document.createElement("span");
    badge.className = "tag beat";
    badge.textContent = label + ": " + key;
    container.append(badge);
  }
  if (occasions.textContent) container.append(occasions);
}

function normalize(text) {
  return text.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("đ", "d").replaceAll("ß", "ss");
}

function artistName(song) {
  return song.artist?.trim() || "Interpret offen";
}

function artistLetter(song) {
  const first = normalize(song.artist?.trim() ?? "").charAt(0).toUpperCase();
  return first && letters.includes(first) ? first : "#";
}

function repertoireGroups(song) {
  const genres = valuesOf(song, "genre");
  const groups = ["Narodna", "Zabavna"].filter(value =>
    genres.includes(value) || (value === "Zabavna" && genres.includes("Zabavne"))
  );
  return groups.length ? groups : ["Weitere"];
}

const overviewValue = "__overview__";
const groupFilters = new Map([
  [genre, { values: song => valuesOf(song, "genre") }],
  [occasion, { values: song => song.occasions }],
  [phase, { values: song => valuesOf(song, "phases") }],
  [vocals, { values: song => [vocalType(song)], labels: vocalLabels }],
  [rhythm, { values: song => valuesOf(song, "rhythm") }],
  [meter, { values: song => valuesOf(song, "meter") }],
  [repertoire, { values: repertoireGroups }],
]);

function renderOverview(songs, filter) {
  const definition = groupFilters.get(filter);
  const buckets = new Map();
  for (const song of songs) {
    const groups = definition.values(song);
    for (const value of groups.length ? groups : [""]) {
      if (!buckets.has(value)) buckets.set(value, []);
      buckets.get(value).push(song);
    }
  }
  for (const option of [...filter.options, { value: "", text: "" }]) {
    const value = option.value;
    if (!buckets.has(value) || (!value && option.text)) continue;
    const label = value ? definition.labels?.get(value) ?? option.text : "Offen";
    renderArtistGroup(label, buckets.get(value), filter === vocals ? value : "");
  }
}

function renderArtistGroup(group, songs, voice = "") {
  if (!songs.length) return;
  const artists = new Map();
  for (const song of songs) {
    const name = artistName(song);
    const key = normalize(name);
    if (!artists.has(key)) artists.set(key, { name, songs: [] });
    artists.get(key).songs.push(song);
  }
  const heading = document.createElement("h3");
  heading.textContent = group;
  if (voice) {
    heading.className = "tag voice overview-heading";
    heading.dataset.voice = voice;
  }
  results.append(heading);
  for (const artist of [...artists.values()].sort((a, b) => collator.compare(a.name, b.name))) {
    const name = document.createElement("h4");
    name.textContent = artist.name;
    const list = document.createElement("ul");
    for (const song of artist.songs) list.append(createSongRow(song, false, true));
    results.append(name, list);
  }
}

function renderCatalog() {
  const terms = normalize(search.value).match(/[\p{L}\p{N}]+/gu) ?? [];
  const overview = [...groupFilters.keys()].find(filter => filter.value === overviewValue);
  const scoped = sortedSongs.filter(song =>
    terms.every(term => searchIndex.get(song).includes(term)) &&
    [...groupFilters].every(([filter, definition]) =>
      !filter.value || filter === overview || definition.values(song).includes(filter.value)
    )
  );
  const available = new Set(scoped.map(artistLetter));
  for (const [letter, button] of alphabetButtons) {
    button.disabled = !available.has(letter) && letter !== selectedLetter;
    button.setAttribute("aria-pressed", String(letter === selectedLetter));
  }
  results.replaceChildren();
  if (!terms.length && !selectedLetter && !overview) {
    count.textContent = scoped.length ? "Wähle einen Buchstaben." : "Keine passenden Songs gefunden.";
    return;
  }
  const visible = selectedLetter ? scoped.filter(song => artistLetter(song) === selectedLetter) : scoped;
  count.textContent = visible.length === 0
    ? "Keine passenden Songs gefunden."
    : visible.length === 1 ? "1 Song" : visible.length + " Songs";

  if (overview) {
    renderOverview(visible, overview);
    return;
  }
  const groups = repertoire.value ? [repertoire.value] : ["Narodna", "Zabavna", "Weitere"];
  for (const group of groups) {
    renderArtistGroup(group, visible.filter(song => repertoireGroups(song).includes(group)));
  }
}

function createSongRow(song, current = false, inRegister = false) {
  const row = document.createElement("li");
  const link = document.createElement("a");
  const title = document.createElement("strong");
  const meta = document.createElement("span");
  link.href = "#song=" + encodeURIComponent(song.id);
  if (current) link.setAttribute("aria-current", "page");
  title.textContent = song.title;
  meta.className = "meta";
  renderTags(meta, song, false, !inRegister);
  if (inRegister) {
    const voice = vocalType(song);
    link.dataset.voice = voice;
    if (voice !== "offen") {
      link.setAttribute("aria-label", [song.title, song.artist, vocalLabels.get(voice)].filter(Boolean).join(" · "));
    }
  }
  const titleLine = document.createElement("span");
  titleLine.className = "song-row-title";
  titleLine.append(title);
  if (song.artist) {
    const artist = document.createElement("span");
    artist.className = "song-row-artist";
    artist.textContent = song.artist;
    titleLine.append(artist);
  }
  link.append(titleLine, meta);
  row.append(link);
  return row;
}

function renderGenreSongs(song) {
  const section = document.querySelector("#genre-songs");
  const list = document.querySelector("#genre-songs-list");
  const genres = valuesOf(song, "genre");
  section.hidden = !genres.length;
  list.replaceChildren();
  if (!genres.length) return;
  document.querySelector("#genre-songs-title").textContent = "Alle Songs aus " + genres.join(" / ");
  for (const candidate of sortedSongs.filter(item => valuesOf(item, "genre").some(value => genres.includes(value)))) {
    list.append(createSongRow(candidate, candidate === song));
  }
}

function formatSongSource(source) {
  return /^(TXT|DOCX) · /.test(String(source)) ? source : "PDF-Seite " + source;
}

function renderView() {
  const song = sortedSongs.find(item => location.hash === "#song=" + encodeURIComponent(item.id));
  const previous = activeSong;
  activeSong = song;
  catalog.hidden = Boolean(song);
  reader.hidden = !song;
  document.title = song ? song.title + " · Songbook" : "Songbook";

  if (!song) {
    if (previous && document.activeElement !== search) {
      const previousLink = [...results.querySelectorAll("a")].find(link =>
        link.hash === "#song=" + encodeURIComponent(previous.id)
      );
      (previousLink || search).focus();
    }
    return;
  }

  document.querySelector("#song-title-link").textContent = song.title;
  renderGenreSongs(song);
  renderTags(document.querySelector("#song-tags"), song);
  const changedSong = previous?.id !== song.id;
  if (changedSong) semitones = 0;
  renderKeyOptions(song, changedSong);
  renderRehearsalNote(song);
  updateArrangement();
  document.querySelector("#song-source").textContent = song.source ? formatSongSource(song.source) : "";
  const variants = document.querySelector("#song-variants");
  variants.replaceChildren();
  for (const variant of song.variants ?? []) {
    const details = document.createElement("details");
    const heading = document.createElement("summary");
    const lyrics = document.createElement("p");
    heading.textContent = "Weitere Fassung · " + formatSongSource(variant.source);
    lyrics.textContent = variant.lyrics;
    details.append(heading, lyrics);
    variants.append(details);
  }
  window.scrollTo(0, 0);
  songTitle.focus({ preventScroll: true });
}

addOptions(genre, [...filterOptions.genres, ...sortedSongs.flatMap(song => valuesOf(song, "genre"))]);
addOptions(occasion, [...filterOptions.occasions, ...sortedSongs.flatMap(song => song.occasions)]);
for (const [value, label] of vocalLabels) {
  vocals.add(new Option(label, value));
}
addOptions(rhythm, [...filterOptions.rhythms, ...sortedSongs.flatMap(song => valuesOf(song, "rhythm"))]);
for (const value of new Set([...filterOptions.meters, ...sortedSongs.flatMap(song => valuesOf(song, "meter"))])) {
  meter.add(new Option(value, value));
}
for (const value of new Set([...filterOptions.phases, ...sortedSongs.flatMap(song => song.phases ?? [])])) {
  phase.add(new Option(value, value));
}




for (const letter of letters) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = letter;
  if (letter === "#") button.setAttribute("aria-label", "Ziffern oder Interpret offen");
  button.addEventListener("click", () => {
    selectedLetter = selectedLetter === letter ? "" : letter;
    renderCatalog();
  });
  alphabetButtons.set(letter, button);
  alphabet.append(button);
}

search.addEventListener("input", () => {
  selectedLetter = "";
  renderCatalog();
  if (activeSong) location.hash = "";
});


window.addEventListener("hashchange", renderView);
for (const filter of groupFilters.keys()) {
  filter.add(new Option("Gesamtübersicht", overviewValue), 1);
  filter.addEventListener("change", () => {
    if (filter.value === overviewValue) {
      selectedLetter = "";
      for (const other of groupFilters.keys()) {
        if (other !== filter && other.value === overviewValue) other.value = "";
      }
    }
    renderCatalog();
  });
}
bindArrangement();
renderCatalog();
renderView();

const editor = document.querySelector("#song-editor");
const form = document.querySelector("#edit-form");
const error = document.querySelector("#editor-error");
const fields = form.elements;
const categories = [
  ["Genre", "genre", filterOptions.genres],
  ["Anlass", "occasions", filterOptions.occasions],
  ["Setphase", "phases", filterOptions.phases],
  ["Rhythmus", "rhythm", filterOptions.rhythms],
  ["Taktart", "meter", filterOptions.meters],
];
let editedSong = null;
let editorMode = "song";

for (const [value, label] of vocalLabels) fields.namedItem("vocals").add(new Option(label, value));

function openEditor(song, mode = "song") {
  editorMode = mode;
  editedSong = song;
  form.reset();
  error.textContent = "";
  const titles = { song: song ? "Song bearbeiten" : "Neuer Song", filters: "Filter anpassen", chords: "Akkorde bearbeiten" };
  document.querySelector("#editor-title").textContent = titles[mode];
  for (const [section, key] of [["song", "song"], ["filter", "filters"], ["chord", "chords"]]) {
    const group = document.querySelector("#editor-" + section + "-fields");
    group.hidden = group.disabled = mode !== key;
  }
  for (const key of ["title", "artist", "tonartFrau", "tonartMann", "lyrics", "chordLyrics", "chordKey"]) fields.namedItem(key).value = song?.[key] ?? "";
  const legacy = document.querySelector("#legacy-key");
  legacy.hidden = !song?.tonart;
  legacy.textContent = song?.tonart ? "Bisherige Tonart: " + song.tonart : "";
  fields.namedItem("vocals").value = song ? vocalType(song) : "offen";

  const container = document.querySelector("#editor-categories");
  container.replaceChildren();
  for (const [title, key, values] of mode === "filters" ? categories : []) {
    const group = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = title;
    group.append(legend);
    const available = new Set([...values, ...sortedSongs.flatMap(entry => valuesOf(entry, key))]);
    for (const value of available) {
      const label = document.createElement("label");
      label.className = "editor-check";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = key;
      input.value = value;
      input.checked = !!song && valuesOf(song, key).includes(value);
      label.append(input, value);
      group.append(label);
    }
    container.append(group);
  }
  editor.showModal();
  editor.scrollTop = 0;
  if (mode === "chords") {
    const chordField = fields.namedItem("chordLyrics");
    if (!chordField.value) chordField.value = song.lyrics ?? "";
    chordField.focus();
    chordField.setSelectionRange(0, 0);
  } else {
    fields.namedItem(mode === "filters" ? "vocals" : "title").focus();
  }
}

function persistSong(song) {
  const next = new Map(overrides);
  next.set(song.id, song);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...next.values()]));
  } catch {
    return false;
  }
  overrides = next;
  rebuildCatalog();
  renderCatalog();
  return true;
}

function saveSong(event) {
  event.preventDefault();
  const data = new FormData(form);
  const song = editedSong ? { ...editedSong } : {
    id: "neu-" + Date.now() + "-" + Math.random().toString(36).slice(2),
    genre: [], occasions: [], phases: [], rhythm: [], meter: [], vocals: "offen",
  };

  if (editorMode === "song") {
    const title = data.get("title").trim();
    if (!title) {
      error.textContent = "Bitte gib einen Titel ein.";
      fields.namedItem("title").focus();
      return;
    }
    song.title = title;
    for (const key of ["artist", "tonartFrau", "tonartMann", "lyrics"]) song[key] = data.get(key).trim();
  } else if (editorMode === "filters") {
    song.vocals = data.get("vocals");
    for (const [, key] of categories) song[key] = data.getAll(key);
    delete song.isNew;
  } else {
    song.chordKey = data.get("chordKey").trim();
    song.chordLyrics = data.get("chordLyrics").trim();
  }

  if (!persistSong(song)) {
    error.textContent = "Der Browser konnte den Song nicht speichern. Prüfe, ob er lokalen Speicher für diese Datei zulässt.";
    return;
  }
  editor.close();
  if (editorMode === "chords" && song.chordLyrics) document.querySelector("#arrangement").value = "chords";
  const hash = "#song=" + encodeURIComponent(song.id);
  if (location.hash === hash) renderView();
  else location.hash = hash;
}

document.querySelector("#add-song").addEventListener("click", () => openEditor(null));
document.querySelector("#edit-song").addEventListener("click", () => openEditor(activeSong));
document.querySelector("#edit-filters").addEventListener("click", () => openEditor(activeSong, "filters"));
document.querySelector("#edit-chords").addEventListener("click", () => openEditor(activeSong, "chords"));
document.querySelector("#cancel-edit").addEventListener("click", () => editor.close());
document.querySelector("#edit-form").addEventListener("submit", saveSong);

const setStorageKey = "songbook-setlists-v1";
const setDialog = document.querySelector("#set-dialog");
const setChoice = document.querySelector("#set-choice");
const setSong = document.querySelector("#set-song");
const setNotice = document.querySelector("#set-notice");
const setTracks = document.querySelector("#set-tracks");
const setAdd = document.querySelector("#set-add-controls");
let setlists = [];
try {
  const saved = JSON.parse(localStorage.getItem(setStorageKey) ?? "[]");
  if (Array.isArray(saved)) setlists = saved.filter(set => typeof set.id === "string" && Array.isArray(set.songIds));
} catch (error) {
  console.warn("Setlisten konnten nicht geladen werden.", error);
}

function persistSets(next) {
  try {
    localStorage.setItem(setStorageKey, JSON.stringify(next));
  } catch {
    setNotice.textContent = "Die Setlisten konnten im Browser nicht gespeichert werden.";
    return false;
  }
  setlists = next;
  return true;
}

function trackButton(label, description, action, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", description);
  button.disabled = disabled;
  button.addEventListener("click", action);
  return button;
}

function renderSetTracks() {
  setTracks.replaceChildren();
  const set = setlists.find(entry => entry.id === setChoice.value);
  setAdd.hidden = !set;
  if (!set) {
    setNotice.textContent = "Lege zuerst eine Setliste an.";
    return;
  }
  setNotice.textContent = set.songIds.length ? "" : "Dieses Set ist noch leer.";
  set.songIds.forEach((id, index) => {
    const song = sortedSongs.find(entry => entry.id === id);
    if (!song) return;
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#song=" + encodeURIComponent(id);
    link.textContent = [song.title, song.artist].filter(Boolean).join(" · ");
    const keys = document.createElement("div");
    keys.className = "set-track-keys";
    renderKeyBadges(keys, song);
    link.addEventListener("click", () => setDialog.close());
    const controls = document.createElement("div");
    controls.className = "set-track-actions";
    controls.append(
      trackButton("↑", song.title + " nach oben verschieben", () => changeTrack(index, -1), index === 0),
      trackButton("↓", song.title + " nach unten verschieben", () => changeTrack(index, 1), index === set.songIds.length - 1),
      trackButton("Entfernen", song.title + " aus dem Set entfernen", () => changeTrack(index))
    );
    row.append(link, keys, controls);
    setTracks.append(row);
  });
}

function updateTracks(ids) {
  const next = setlists.map(set => set.id === setChoice.value ? { ...set, songIds: ids } : set);
  if (persistSets(next)) renderSetTracks();
}

function changeTrack(index, direction) {
  const set = setlists.find(entry => entry.id === setChoice.value);
  if (!set) return;
  const ids = [...set.songIds];
  const [id] = ids.splice(index, 1);
  if (direction) ids.splice(index + direction, 0, id);
  updateTracks(ids);
}

function renderSetChoices(preferred) {
  setChoice.replaceChildren();
  for (const set of setlists) setChoice.add(new Option(set.name, set.id));
  setChoice.disabled = setlists.length === 0;
  setChoice.value = setlists.some(set => set.id === preferred) ? preferred : setlists[0]?.id ?? "";
  renderSetTracks();
}

function openSets(song) {
  setSong.replaceChildren();
  for (const entry of sortedSongs) {
    setSong.add(new Option([entry.title, entry.artist].filter(Boolean).join(" · "), entry.id));
  }
  if (song) setSong.value = song.id;
  renderSetChoices(setChoice.value);
  setDialog.showModal();
}

document.querySelector("#open-sets").addEventListener("click", () => openSets(null));
document.querySelector("#song-to-set").addEventListener("click", () => openSets(activeSong));
document.querySelector("#close-sets").addEventListener("click", () => setDialog.close());
setChoice.addEventListener("change", renderSetTracks);
document.querySelector("#create-set").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.querySelector("#set-name");
  const name = input.value.trim();
  if (!name) return;
  const set = { id: Date.now() + "-" + Math.random().toString(36).slice(2), name, songIds: [] };
  if (persistSets([...setlists, set])) {
    input.value = "";
    renderSetChoices(set.id);
  }
});
document.querySelector("#append-song").addEventListener("click", () => {
  const set = setlists.find(entry => entry.id === setChoice.value);
  if (!set || !setSong.value) return;
  if (set.songIds.includes(setSong.value)) {
    setNotice.textContent = "Dieser Song steht bereits in der Setliste.";
    return;
  }
  updateTracks([...set.songIds, setSong.value]);
});

function renderRehearsalNote(song) {
  const textarea = document.querySelector("#rehearsal-text");
  if (textarea.dataset.songId === song.id) return;
  textarea.dataset.songId = song.id;
  textarea.value = song.rehearsalNote ?? "";
  document.querySelector("#rehearsal-status").textContent = "";
}

document.querySelector("#rehearsal-text").addEventListener("input", () => {
  document.querySelector("#rehearsal-status").textContent = "Ungespeichert";
});

document.querySelector("#rehearsal-notes").addEventListener("submit", event => {
  event.preventDefault();
  if (!activeSong) return;
  const textarea = document.querySelector("#rehearsal-text");
  const song = { ...activeSong, rehearsalNote: textarea.value.trim() };
  const status = document.querySelector("#rehearsal-status");
  if (persistSong(song)) {
    activeSong = song;
    textarea.value = song.rehearsalNote;
    status.textContent = "Gespeichert";
  } else {
    status.textContent = "Die Notiz konnte im Browser nicht gespeichert werden.";
  }
});
