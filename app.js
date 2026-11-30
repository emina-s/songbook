const collator = new Intl.Collator("de", { sensitivity: "base" });
const sortedSongs = [...songs].sort((a, b) => collator.compare(a.title, b.title));
const searchIndex = new Map(sortedSongs.map(song => [song, normalize([
  song.title, song.artist, song.lyrics, song.genre, ...song.occasions,
  ...(song.phases ?? []), song.rhythm, song.meter,
].join(" "))]));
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
const newSongs = document.querySelector("#new-songs");
const results = document.querySelector("#results");
const count = document.querySelector("#count");
const songTitle = document.querySelector("#song-title");
let activeSong = null;

function addOptions(select, values) {
  for (const value of [...new Set(values)].sort(collator.compare)) {
    select.add(new Option(value, value));
  }
}

function vocalType(song) {
  return vocalLabels.has(song.vocals) ? song.vocals : "offen";
}

function renderTags(container, song) {
  const voice = document.createElement("span");
  voice.className = "tag voice";
  voice.dataset.voice = vocalType(song);
  voice.textContent = vocalLabels.get(vocalType(song));

  const genreTag = document.createElement("span");
  genreTag.className = "tag genre";
  const hue = Array.from(song.genre.toLowerCase()).reduce(
    (color, letter) => (color * 31 + letter.codePointAt(0)) % 360, 0
  );
  genreTag.style.setProperty("--genre-hue", hue);
  genreTag.textContent = song.genre;

  const occasions = document.createElement("span");
  occasions.textContent = song.occasions.join(" · ");
  container.classList.add("tags");
  container.replaceChildren();
  if (song.artist) {
    const artist = document.createElement("span");
    artist.textContent = song.artist;
    container.append(artist);
  }
  container.append(voice, genreTag);
  for (const value of [song.rhythm, song.meter]) {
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
  if (song.isNew === true) {
    const badge = document.createElement("span");
    badge.className = "tag beat";
    badge.textContent = "Noviteti";
    container.append(badge);
  }
  container.append(occasions);
}

function normalize(text) {
  return text.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("đ", "d").replaceAll("ß", "ss");
}

function renderCatalog() {
  const terms = normalize(search.value).match(/[\p{L}\p{N}]+/gu) ?? [];
  const matches = sortedSongs.filter(song =>
    terms.every(term => searchIndex.get(song).includes(term)) &&
    (!genre.value || song.genre === genre.value) &&
    (!occasion.value || song.occasions.includes(occasion.value)) &&
    (!phase.value || song.phases?.includes(phase.value)) &&
    (!vocals.value || vocalType(song) === vocals.value) &&
    (!rhythm.value || song.rhythm === rhythm.value) &&
    (!meter.value || song.meter === meter.value) &&
    (!newSongs.checked || song.isNew === true)
  );

  count.textContent = matches.length === 0
    ? "Keine passenden Songs gefunden."
    : matches.length === 1 ? "1 Song" : matches.length + " Songs";

  results.replaceChildren();
  for (const song of matches) {
    results.append(createSongRow(song));
  }
}

function createSongRow(song, current = false) {
  const row = document.createElement("li");
  const link = document.createElement("a");
  const title = document.createElement("strong");
  const meta = document.createElement("span");
  link.href = "#song=" + encodeURIComponent(song.id);
  if (current) link.setAttribute("aria-current", "page");
  title.textContent = song.title;
  meta.className = "meta";
  renderTags(meta, song);
  link.append(title, meta);
  row.append(link);
  return row;
}

function renderGenreSongs(song) {
  const section = document.querySelector("#genre-songs");
  const list = document.querySelector("#genre-songs-list");
  section.hidden = !song.genre;
  list.replaceChildren();
  if (!song.genre) return;
  document.querySelector("#genre-songs-title").textContent = "Alle Songs aus " + song.genre;
  for (const candidate of sortedSongs.filter(item => item.genre === song.genre)) {
    list.append(createSongRow(candidate, candidate === song));
  }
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
  document.querySelector("#lyrics").textContent = song.lyrics;
  window.scrollTo(0, 0);
  songTitle.focus({ preventScroll: true });
}

addOptions(genre, [...filterOptions.genres, ...songs.map(song => song.genre)]);
addOptions(occasion, [...filterOptions.occasions, ...songs.flatMap(song => song.occasions)]);
for (const [value, label] of vocalLabels) {
  vocals.add(new Option(label, value));
}
addOptions(rhythm, [...filterOptions.rhythms, ...songs.map(song => song.rhythm).filter(Boolean)]);
for (const value of new Set([...filterOptions.meters, ...songs.map(song => song.meter).filter(Boolean)])) {
  meter.add(new Option(value, value));
}
for (const value of new Set([...filterOptions.phases, ...songs.flatMap(song => song.phases ?? [])])) {
  phase.add(new Option(value, value));
}
phase.addEventListener("change", renderCatalog);
newSongs.addEventListener("change", renderCatalog);
rhythm.addEventListener("change", renderCatalog);
meter.addEventListener("change", renderCatalog);
vocals.addEventListener("change", renderCatalog);
search.addEventListener("input", () => {
  renderCatalog();
  if (activeSong) location.hash = "";
});
genre.addEventListener("change", renderCatalog);
occasion.addEventListener("change", renderCatalog);
window.addEventListener("hashchange", renderView);
renderCatalog();
renderView();
