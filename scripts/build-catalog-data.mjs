import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OVERRIDES_PATH = path.join(ROOT, "data", "manual-overrides.json");
const OUTPUT_PATH = path.join(ROOT, "data", "catalog.json");
const CACHE_DIR = path.join(ROOT, ".cache", "wikipedia");

const REFRESH_CACHE = process.argv.includes("--refresh");
const FETCH_DELAY_MS = 1100;
const USER_AGENT =
  "GleekDataPipeline/0.2 (unofficial-fan-project; +https://en.wikipedia.org/wiki/List_of_songs_in_Glee_season_1)";

const SEASONS = [
  {
    season: 1,
    expectedCount: 22,
    years: "2009–2010",
    seasonTitle: "Glee season 1",
    songsTitle: "List of songs in Glee season 1",
  },
  {
    season: 2,
    expectedCount: 22,
    years: "2010–2011",
    seasonTitle: "Glee season 2",
    songsTitle: "List of songs in Glee season 2",
  },
  {
    season: 3,
    expectedCount: 22,
    years: "2011–2012",
    seasonTitle: "Glee season 3",
    songsTitle: "List of songs in Glee season 3",
  },
  {
    season: 4,
    expectedCount: 22,
    years: "2012–2013",
    seasonTitle: "Glee season 4",
    songsTitle: "List of songs in Glee season 4",
  },
  {
    season: 5,
    expectedCount: 20,
    years: "2013–2014",
    seasonTitle: "Glee season 5",
    songsTitle: "List of songs in Glee season 5",
  },
  {
    season: 6,
    expectedCount: 13,
    years: "2015",
    seasonTitle: "Glee season 6",
    songsTitle: "List of songs in Glee season 6",
  },
];

const SLEEVE_TONES = ["red", "ink", "brown", "outline"];

/**
 * Curated recurring Season 1–6 characters (~40–45 singers).
 * 12 core leads are `featured: true` for the Home 3x4 monogram grid.
 * One-off guest/minor singers remain in `singerDisplay` text without polluting character filters.
 */
const CHARACTER_DEFS = [
  // 12 Featured S1–S6 Leads
  {
    id: "rachel-berry",
    name: "Rachel Berry",
    shortName: "Rachel",
    actor: "Lea Michele",
    featured: true,
    monogram: "RB",
    tone: "red",
    aliases: ["Rachel Berry"],
  },
  {
    id: "finn-hudson",
    name: "Finn Hudson",
    shortName: "Finn",
    actor: "Cory Monteith",
    featured: true,
    monogram: "FH",
    tone: "ink",
    aliases: ["Finn Hudson"],
  },
  {
    id: "kurt-hummel",
    name: "Kurt Hummel",
    shortName: "Kurt",
    actor: "Chris Colfer",
    featured: true,
    monogram: "KH",
    tone: "brown",
    aliases: ["Kurt Hummel"],
  },
  {
    id: "mercedes-jones",
    name: "Mercedes Jones",
    shortName: "Mercedes",
    actor: "Amber Riley",
    featured: true,
    monogram: "MJ",
    tone: "red",
    aliases: ["Mercedes Jones"],
  },
  {
    id: "quinn-fabray",
    name: "Quinn Fabray",
    shortName: "Quinn",
    actor: "Dianna Agron",
    featured: true,
    monogram: "QF",
    tone: "outline",
    aliases: ["Quinn Fabray"],
  },
  {
    id: "santana-lopez",
    name: "Santana Lopez",
    shortName: "Santana",
    actor: "Naya Rivera",
    featured: true,
    monogram: "SL",
    tone: "ink",
    aliases: ["Santana Lopez"],
  },
  {
    id: "puck",
    name: 'Noah "Puck" Puckerman',
    shortName: "Puck",
    actor: "Mark Salling",
    featured: true,
    monogram: "NP",
    tone: "brown",
    aliases: ["Noah Puckerman", 'Noah "Puck" Puckerman', "Puck"],
  },
  {
    id: "artie-abrams",
    name: "Artie Abrams",
    shortName: "Artie",
    actor: "Kevin McHale",
    featured: true,
    monogram: "AA",
    tone: "outline",
    aliases: ["Artie Abrams"],
  },
  {
    id: "tina-cohen-chang",
    name: "Tina Cohen-Chang",
    shortName: "Tina",
    actor: "Jenna Ushkowitz",
    featured: true,
    monogram: "TC",
    tone: "red",
    aliases: ["Tina Cohen-Chang"],
  },
  {
    id: "blaine-anderson",
    name: "Blaine Anderson",
    shortName: "Blaine",
    actor: "Darren Criss",
    featured: true,
    monogram: "BA",
    tone: "ink",
    aliases: ["Blaine Anderson"],
  },
  {
    id: "brittany-pierce",
    name: "Brittany Pierce",
    shortName: "Brittany",
    actor: "Heather Morris",
    featured: true,
    monogram: "BP",
    tone: "brown",
    aliases: ["Brittany Pierce", "Brittany S. Pierce"],
  },
  {
    id: "sam-evans",
    name: "Sam Evans",
    shortName: "Sam",
    actor: "Chord Overstreet",
    featured: true,
    monogram: "SE",
    tone: "outline",
    aliases: ["Sam Evans"],
  },

  // Recurring & Extended Cast (S1–S6)
  {
    id: "will-schuester",
    name: "Will Schuester",
    shortName: "Will",
    actor: "Matthew Morrison",
    featured: false,
    monogram: "WS",
    tone: "ink",
    aliases: ["Will Schuester"],
  },
  {
    id: "sue-sylvester",
    name: "Sue Sylvester",
    shortName: "Sue",
    actor: "Jane Lynch",
    featured: false,
    monogram: "SS",
    tone: "red",
    aliases: ["Sue Sylvester"],
  },
  {
    id: "emma-pillsbury",
    name: "Emma Pillsbury",
    shortName: "Emma",
    actor: "Jayma Mays",
    featured: false,
    monogram: "EP",
    tone: "outline",
    aliases: ["Emma Pillsbury", "Emma Pillsbury-Schuester"],
  },
  {
    id: "mike-chang",
    name: "Mike Chang",
    shortName: "Mike",
    actor: "Harry Shum Jr.",
    featured: false,
    monogram: "MC",
    tone: "red",
    aliases: ["Mike Chang"],
  },
  {
    id: "marley-rose",
    name: "Marley Rose",
    shortName: "Marley",
    actor: "Melissa Benoist",
    featured: false,
    monogram: "MR",
    tone: "ink",
    aliases: ["Marley Rose"],
  },
  {
    id: "jake-puckerman",
    name: "Jake Puckerman",
    shortName: "Jake",
    actor: "Jacob Artist",
    featured: false,
    monogram: "JP",
    tone: "brown",
    aliases: ["Jake Puckerman"],
  },
  {
    id: "ryder-lynn",
    name: "Ryder Lynn",
    shortName: "Ryder",
    actor: "Blake Jenner",
    featured: false,
    monogram: "RL",
    tone: "outline",
    aliases: ["Ryder Lynn"],
  },
  {
    id: "kitty-wilde",
    name: "Kitty Wilde",
    shortName: "Kitty",
    actor: "Becca Tobin",
    featured: false,
    monogram: "KW",
    tone: "red",
    aliases: ["Kitty Wilde"],
  },
  {
    id: "unique-adams",
    name: "Unique Adams",
    shortName: "Unique",
    actor: "Alex Newell",
    featured: false,
    monogram: "UA",
    tone: "ink",
    aliases: ["Unique Adams", 'Wade "Unique" Adams', "Wade Adams", "Unique"],
  },
  {
    id: "jesse-st-james",
    name: "Jesse St. James",
    shortName: "Jesse",
    actor: "Jonathan Groff",
    featured: false,
    monogram: "JS",
    tone: "outline",
    aliases: ["Jesse St. James", "Jesse Saint James"],
  },
  {
    id: "april-rhodes",
    name: "April Rhodes",
    shortName: "April",
    actor: "Kristin Chenoweth",
    featured: false,
    monogram: "AR",
    tone: "brown",
    aliases: ["April Rhodes"],
  },
  {
    id: "holly-holliday",
    name: "Holly Holliday",
    shortName: "Holly",
    actor: "Gwyneth Paltrow",
    featured: false,
    monogram: "HH",
    tone: "brown",
    aliases: ["Holly Holliday"],
  },
  {
    id: "shelby-corcoran",
    name: "Shelby Corcoran",
    shortName: "Shelby",
    actor: "Idina Menzel",
    featured: false,
    monogram: "SC",
    tone: "ink",
    aliases: ["Shelby Corcoran"],
  },
  {
    id: "sebastian-smythe",
    name: "Sebastian Smythe",
    shortName: "Sebastian",
    actor: "Grant Gustin",
    featured: false,
    monogram: "SB",
    tone: "outline",
    aliases: ["Sebastian Smythe"],
  },
  {
    id: "rory-flanagan",
    name: "Rory Flanagan",
    shortName: "Rory",
    actor: "Damian McGinty",
    featured: false,
    monogram: "RF",
    tone: "red",
    aliases: ["Rory Flanagan"],
  },
  {
    id: "sugar-motta",
    name: "Sugar Motta",
    shortName: "Sugar",
    actor: "Vanessa Lengies",
    featured: false,
    monogram: "SM",
    tone: "ink",
    aliases: ["Sugar Motta"],
  },
  {
    id: "joe-hart",
    name: "Joe Hart",
    shortName: "Joe",
    actor: "Samuel Larsen",
    featured: false,
    monogram: "JH",
    tone: "brown",
    aliases: ["Joe Hart"],
  },
  {
    id: "brody-weston",
    name: "Brody Weston",
    shortName: "Brody",
    actor: "Dean Geyer",
    featured: false,
    monogram: "BW",
    tone: "outline",
    aliases: ["Brody Weston"],
  },
  {
    id: "elliott-gilbert",
    name: "Elliott Gilbert",
    shortName: "Elliott",
    actor: "Adam Lambert",
    featured: false,
    monogram: "EG",
    tone: "red",
    aliases: ['Elliott "Starchild" Gilbert', "Elliott Gilbert", "Starchild"],
  },
  {
    id: "dani",
    name: "Dani",
    shortName: "Dani",
    actor: "Demi Lovato",
    featured: false,
    monogram: "DA",
    tone: "ink",
    aliases: ["Dani"],
  },
  {
    id: "roderick-meeks",
    name: "Roderick Meeks",
    shortName: "Roderick",
    actor: "Noah Guthrie",
    featured: false,
    monogram: "RM",
    tone: "brown",
    aliases: ["Roderick Meeks", "Roderick"],
  },
  {
    id: "jane-hayward",
    name: "Jane Hayward",
    shortName: "Jane",
    actor: "Samantha Marie Ware",
    featured: false,
    monogram: "JY",
    tone: "outline",
    aliases: ["Jane Hayward"],
  },
  {
    id: "mason-mccarthy",
    name: "Mason McCarthy",
    shortName: "Mason",
    actor: "Billy Lewis Jr.",
    featured: false,
    monogram: "MM",
    tone: "red",
    aliases: ["Mason McCarthy"],
  },
  {
    id: "madison-mccarthy",
    name: "Madison McCarthy",
    shortName: "Madison",
    actor: "Laura Dreyfuss",
    featured: false,
    monogram: "MD",
    tone: "ink",
    aliases: ["Madison McCarthy"],
  },
  {
    id: "spencer-porter",
    name: "Spencer Porter",
    shortName: "Spencer",
    actor: "Marshall Williams",
    featured: false,
    monogram: "SP",
    tone: "brown",
    aliases: ["Spencer Porter"],
  },
  {
    id: "burt-hummel",
    name: "Burt Hummel",
    shortName: "Burt",
    actor: "Mike O'Malley",
    featured: false,
    monogram: "BH",
    tone: "outline",
    aliases: ["Burt Hummel"],
  },
  {
    id: "carole-hudson",
    name: "Carole Hudson-Hummel",
    shortName: "Carole",
    actor: "Romy Rosemont",
    featured: false,
    monogram: "CH",
    tone: "red",
    aliases: ["Carole Hudson-Hummel", "Carole Hudson"],
  },
  {
    id: "roz-washington",
    name: "Roz Washington",
    shortName: "Roz",
    actor: "NeNe Leakes",
    featured: false,
    monogram: "RW",
    tone: "ink",
    aliases: ["Roz Washington"],
  },
  {
    id: "cassandra-july",
    name: "Cassandra July",
    shortName: "Cassandra",
    actor: "Kate Hudson",
    featured: false,
    monogram: "CJ",
    tone: "brown",
    aliases: ["Cassandra July"],
  },
  {
    id: "sunshine-corazon",
    name: "Sunshine Corazon",
    shortName: "Sunshine",
    actor: "Charice",
    featured: false,
    monogram: "SZ",
    tone: "outline",
    aliases: ["Sunshine Corazon"],
  },
  {
    id: "shannon-beiste",
    name: "Shannon Beiste",
    shortName: "Beiste",
    actor: "Dot-Marie Jones",
    featured: false,
    monogram: "BE",
    tone: "red",
    aliases: ["Shannon Beiste", "Sheldon Beiste", "Coach Beiste"],
  },
  {
    id: "sandy-ryerson",
    name: "Sandy Ryerson",
    shortName: "Sandy",
    actor: "Stephen Tobolowsky",
    featured: false,
    monogram: "SR",
    tone: "ink",
    aliases: ["Sandy Ryerson"],
  },
  {
    id: "terri-schuester",
    name: "Terri Schuester",
    shortName: "Terri",
    actor: "Jessalyn Gilsig",
    featured: false,
    monogram: "TS",
    tone: "outline",
    aliases: ["Terri Schuester", "Terri Del Monico"],
  },
  {
    id: "lauren-zizes",
    name: "Lauren Zizes",
    shortName: "Lauren",
    actor: "Ashley Fink",
    featured: false,
    monogram: "LZ",
    tone: "brown",
    aliases: ["Lauren Zizes"],
  },
  {
    id: "carl-howell",
    name: "Carl Howell",
    shortName: "Carl",
    actor: "John Stamos",
    featured: false,
    monogram: "CH",
    tone: "ink",
    aliases: ["Carl Howell"],
  },
  {
    id: "bryan-ryan",
    name: "Bryan Ryan",
    shortName: "Bryan",
    actor: "Neil Patrick Harris",
    featured: false,
    monogram: "BR",
    tone: "brown",
    aliases: ["Bryan Ryan"],
  },
];

const ENSEMBLE_PATTERNS = [
  "original and current New Directions members",
  "New Directions: Sue's Kids",
  "New Directions females",
  "New Directions males",
  "New Direction Males",
  "New Directions alumni",
  "New Directions",
  "Dalton Academy Warblers",
  "The Warblers",
  "Warblers",
  "The Troubletones",
  "Troubletones",
  "Vocal Adrenaline",
  "Pamela Lansbury",
  "One Three Hill",
  "The Hipsters",
  "The Hoosierdaddies",
  "Throat Explosion",
  "Rosedale Mennonites",
  "The Unitards",
  "The Golden Goblets",
  "Adams Apples",
  "Acafellas",
  "Jane Addams Girls Choir",
  "Haverbrook Deaf Choir",
  "Haverbrook School for the Deaf",
  "Aural Intensity",
  "McKinley High Glee Club – 1993",
  "McKinley High Glee Club - 1993",
  "McKinley High Cheerios",
  "McKinley High football team",
  "McKinley High Titans",
  "NYADA students",
  "Glee cast",
  "Glee Cast",
  "Auditioning woman",
];

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lastNetworkFetchAt = 0;

function wikiUrlForTitle(pageTitle) {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, "_"))}`;
}

async function fetchWithRetry(url, accept, label, delayMs = FETCH_DELAY_MS) {
  for (let attempt = 0; attempt < 5; attempt++) {
    if (lastNetworkFetchAt > 0) {
      const waitMs = Math.max(0, delayMs - (Date.now() - lastNetworkFetchAt));
      if (waitMs > 0) await sleep(waitMs);
    }

    lastNetworkFetchAt = Date.now();
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: accept,
      },
    });

    if (res.status === 429 || res.status === 503 || res.status >= 500) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const backoffMs =
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * 2 ** attempt;
      console.warn(`  [retry ${attempt + 1}] HTTP ${res.status} for ${label}; waiting ${backoffMs}ms`);
      await sleep(backoffMs);
      continue;
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch ${label}: HTTP ${res.status}`);
    }

    return res;
  }

  throw new Error(`Exhausted retries fetching ${label}`);
}

async function fetchJsonWithRetry(url, label, delayMs = FETCH_DELAY_MS) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetchWithRetry(url, "application/json", label, delayMs);
    const json = await res.json();
    if (json?.error?.code === "ratelimited" || json?.error?.code === "maxlag") {
      const backoffMs = 2000 * 2 ** attempt;
      console.warn(`  [retry ${attempt + 1}] API ${json.error.code} for ${label}; waiting ${backoffMs}ms`);
      await sleep(backoffMs);
      continue;
    }
    return json;
  }
  throw new Error(`Exhausted API retries fetching ${label}`);
}

async function fetchWikitext(pageTitle) {
  const safeName = pageTitle.replace(/[^A-Za-z0-9_-]+/g, "_");
  const cachePath = path.join(CACHE_DIR, `${safeName}.wiki`);

  if (!REFRESH_CACHE && fs.existsSync(cachePath)) {
    console.log(`  [cache] ${pageTitle}`);
    return fs.readFileSync(cachePath, "utf8");
  }

  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=wikitext&format=json&formatversion=2`;
  const json = await fetchJsonWithRetry(url, pageTitle);
  const wt = json?.parse?.wikitext;
  if (!wt) {
    throw new Error(`Missing wikitext for ${pageTitle}`);
  }

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(cachePath, wt, "utf8");
  console.log(`  [fetch] ${pageTitle}`);
  return wt;
}

/** Strips <ref ...>...</ref>, self-closing <ref .../>, comments, and {{#tag:ref|...}} blocks with balanced braces. */
function stripRefsAndComments(text) {
  let out = text.replace(/<!--[\s\S]*?-->/g, "");
  while (out.includes("{{#tag:ref")) {
    const start = out.indexOf("{{#tag:ref");
    let depth = 0;
    let end = -1;
    for (let i = start; i < out.length - 1; i++) {
      if (out[i] === "{" && out[i + 1] === "{") {
        depth++;
        i++;
      } else if (out[i] === "}" && out[i + 1] === "}") {
        depth--;
        i++;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end === -1) break;
    out = out.slice(0, start) + out.slice(end);
  }
  out = out.replace(/<ref\b[^>]*\/>/gi, "");
  out = out.replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "");
  return out;
}

/** Expands nested {{...}} templates such as {{sortname|...}}, {{sort|...}}, {{'-}}, {{efn|...}}, and {{Start date|...}}. */
function expandTemplates(text) {
  let out = text;
  let guard = 0;
  while (out.includes("{{") && guard < 25) {
    guard++;
    const next = out.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split("|").map((p) => p.trim());
      const name = parts[0].toLowerCase();
      if (name === "'-" || name === "-'") return "'";
      if (name === '-"' || name === '"-') return '"';
      if (name === "'s") return "'s";
      if (name === "yes") return "Yes";
      if (name === "no") return "No";
      if (name === "n/a") return "N/A";
      if (name === "snd" || name === "spaced en dash" || name === "ndash") return " – ";
      if (name === "efn" || name === "notelist" || name === "sfn" || name === "cite web" || name === "cite episode") {
        return "";
      }
      if (name === "collapsible list") {
        const positional = parts.slice(1).filter((p) => !/^[a-z0-9_]+\s*=/.test(p));
        return positional.join(", ");
      }
      if (name === "sortname") {
        const positional = parts.slice(1).filter((p) => !p.includes("="));
        if (positional.length >= 2) {
          return `${positional[0]} ${positional[1]}`.trim();
        }
        return positional[0] ?? "";
      }
      if (name === "sort" || name === "dts") {
        const positional = parts.slice(1).filter((p) => !p.includes("="));
        return positional.slice(1).join(" ") || positional[0] || "";
      }
      if (name === "start date" || name === "start date and age") {
        const positional = parts.slice(1).filter((p) => !p.includes("="));
        const y = Number(positional[0]);
        const m = Number(positional[1]);
        const d = Number(positional[2]);
        if (y && m && d) {
          return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
        }
      }
      if (name === "nowrap" || name === "small" || name === "lang" || name === "abbr") {
        const positional = parts.slice(1).filter((p) => !p.includes("="));
        return positional[positional.length - 1] ?? "";
      }
      if (name === '"' || name === "quote") {
        return parts[1] ?? '"';
      }
      const positional = parts.slice(1).filter((p) => !p.includes("="));
      return positional[0] ?? parts[1] ?? "";
    });
    if (next === out) break;
    out = next;
  }
  return out;
}

function stripWikiLinks(text) {
  return text.replace(/\[\[([^[\]]+)\]\]/g, (_, inner) => {
    const pipeIdx = inner.indexOf("|");
    return pipeIdx >= 0 ? inner.slice(pipeIdx + 1) : inner;
  });
}

function cleanWikitext(text) {
  let out = stripRefsAndComments(text);
  out = out.replace(/&nbsp;/gi, " ");
  out = out.replace(/&amp;/gi, "&");
  out = out.replace(/<br\s*\/?>/gi, "\n");
  out = out.replace(/<small[^>]*>([\s\S]*?)<\/small>/gi, "$1");
  out = out.replace(/<\/?(?:span|div|sup|sub|i|b|em|strong)[^>]*>/gi, "");
  // Strip wikilinks before expanding templates so [[Target|Label]] pipes don't split {{sort|...}} args
  out = stripWikiLinks(out);
  out = expandTemplates(out);
  out = stripWikiLinks(out);
  out = out.replace(/''+/g, "");
  out = out.replace(/[ \t]+/g, " ");
  out = out.replace(/\s*\n\s*/g, "\n");
  return out.trim();
}

function slugify(str) {
  return str
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function deterministicTone(key) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return SLEEVE_TONES[hash % SLEEVE_TONES.length];
}

function episodeIdFor(season, number) {
  return `s${season}e${String(number).padStart(2, "0")}`;
}

function episodeCodeFor(season, number) {
  return `S${season}E${String(number).padStart(2, "0")}`;
}

/** Parses balanced {{Episode list...}} template blocks for a given season. */
function parseEpisodes(wikitext, seasonDef, overallOffset) {
  const episodes = [];
  const pattern = /\{\{\s*Episode list(?:\/sublist)?\b/gi;
  let match;
  let lastEnd = 0;

  while ((match = pattern.exec(wikitext)) !== null) {
    const start = match.index;
    if (start < lastEnd) continue;

    let depth = 0;
    let end = -1;
    for (let i = start; i < wikitext.length - 1; i++) {
      if (wikitext[i] === "{" && wikitext[i + 1] === "{") {
        depth++;
        i++;
      } else if (wikitext[i] === "}" && wikitext[i + 1] === "}") {
        depth--;
        i++;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end === -1) break;
    lastEnd = end;
    pattern.lastIndex = end;

    const block = wikitext.slice(start + 2, end - 2);
    const fields = {};
    const lines = block.split(/\r?\n/);
    let currentKey = null;
    for (const line of lines) {
      const m = line.match(/^\s*\|\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
      if (m) {
        currentKey = m[1];
        fields[currentKey] = m[2];
      } else if (currentKey) {
        fields[currentKey] += "\n" + line;
      }
    }

    const overallNum = Number(cleanWikitext(fields.EpisodeNumber || ""));
    const seasonNumRaw = fields.EpisodeNumber2
      ? Number(cleanWikitext(fields.EpisodeNumber2))
      : seasonDef.season === 1
        ? overallNum
        : overallNum > seasonDef.expectedCount
          ? overallNum - overallOffset
          : overallNum;

    if (
      !Number.isInteger(seasonNumRaw) ||
      seasonNumRaw < 1 ||
      seasonNumRaw > seasonDef.expectedCount
    ) {
      continue;
    }

    const overallNumber =
      Number.isInteger(overallNum) && overallNum > 0 ? overallNum : overallOffset + seasonNumRaw;

    const rawTitle = fields.Title || fields.RTitle || "";
    const linkMatch = rawTitle.match(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/);
    const wikiTarget = linkMatch ? linkMatch[1].trim() : null;
    const title = cleanWikitext(rawTitle).replace(/^"+|"+$/g, "");
    const airDate = cleanWikitext(fields.OriginalAirDate || "");
    const rawSummary = cleanWikitext(fields.ShortSummary || "");
    const firstSentence = rawSummary.split(/(?<=[.!?])\s+/)[0] || rawSummary;

    episodes.push({
      id: episodeIdFor(seasonDef.season, seasonNumRaw),
      code: episodeCodeFor(seasonDef.season, seasonNumRaw),
      season: seasonDef.season,
      number: seasonNumRaw,
      overallNumber,
      title,
      airDate,
      ...(firstSentence ? { summary: firstSentence } : {}),
      sourceUrl: wikiTarget ? wikiUrlForTitle(wikiTarget) : wikiUrlForTitle(seasonDef.seasonTitle),
    });
  }

  episodes.sort((a, b) => a.number - b.number);
  return episodes;
}

/** Splits a raw wikitable row into physical cells with parsed rowspan/colspan attributes. */
function splitWikiTableRow(row) {
  const cleaned = row.replace(/^\s*(?:[^\n]*\n)?/, (firstLine) => {
    // Strip attributes on the |- row delimiter line if present
    if (!firstLine.trimStart().startsWith("|") && !firstLine.trimStart().startsWith("!")) {
      return "";
    }
    return firstLine;
  });

  const rawCells = [];
  let cur = "";
  let depthSq = 0;
  let depthCu = 0;
  let i = 0;

  // Skip leading | or !
  const trimmedStart = cleaned.trimStart();
  const leadChar = trimmedStart[0];
  let work = trimmedStart;
  if (leadChar === "|" || leadChar === "!") {
    work = trimmedStart.slice(1);
  }

  for (i = 0; i < work.length; i++) {
    const ch = work[i];
    const next = work[i + 1];
    if (ch === "[" && next === "[") {
      depthSq++;
      cur += "[[";
      i++;
      continue;
    }
    if (ch === "]" && next === "]") {
      depthSq = Math.max(0, depthSq - 1);
      cur += "]]";
      i++;
      continue;
    }
    if (ch === "{" && next === "{") {
      depthCu++;
      cur += "{{";
      i++;
      continue;
    }
    if (ch === "}" && next === "}") {
      depthCu = Math.max(0, depthCu - 1);
      cur += "}}";
      i++;
      continue;
    }
    if (depthSq === 0 && depthCu === 0) {
      if ((ch === "|" && next === "|") || (ch === "!" && next === "!")) {
        rawCells.push(cur.trim());
        cur = "";
        i++;
        continue;
      }
      if (ch === "\n" && (next === "|" || next === "!")) {
        rawCells.push(cur.trim());
        cur = "";
        i++;
        if (work[i + 1] === next) {
          i++;
        }
        continue;
      }
    }
    cur += ch;
  }
  rawCells.push(cur.trim());

  return rawCells.map((rawCell) => {
    // Check for cell attributes before a single top-level pipe
    let dSq = 0;
    let dCu = 0;
    let attrSep = -1;
    for (let k = 0; k < rawCell.length; k++) {
      const ch = rawCell[k];
      const next = rawCell[k + 1];
      if (ch === "[" && next === "[") {
        dSq++;
        k++;
      } else if (ch === "]" && next === "]") {
        dSq = Math.max(0, dSq - 1);
        k++;
      } else if (ch === "{" && next === "{") {
        dCu++;
        k++;
      } else if (ch === "}" && next === "}") {
        dCu = Math.max(0, dCu - 1);
        k++;
      } else if (dSq === 0 && dCu === 0 && ch === "|") {
        attrSep = k;
        break;
      }
    }

    let rowspan = 1;
    let colspan = 1;
    let content = rawCell;

    if (attrSep !== -1) {
      const prefix = rawCell.slice(0, attrSep).trim();
      if (
        /^(?:(?:rowspan|colspan|scope|style|class|align|valign|width|bgcolor|id|data-[a-z-]+)\s*=\s*(?:"[^"]*"|'[^']*'|\S+)\s*)+$/i.test(
          prefix,
        )
      ) {
        const rsMatch = prefix.match(/rowspan\s*=\s*["']?(\d+)["']?/i);
        const csMatch = prefix.match(/colspan\s*=\s*["']?(\d+)["']?/i);
        if (rsMatch) rowspan = Math.max(1, Number(rsMatch[1]));
        if (csMatch) colspan = Math.max(1, Number(csMatch[1]));
        content = rawCell.slice(attrSep + 1).trim();
      }
    }

    return { content, rowspan, colspan };
  });
}

function extractSongTables(wikitext) {
  const tables = [];
  let cursor = 0;
  while (true) {
    const start = wikitext.indexOf("{|", cursor);
    if (start === -1) break;
    // Find matching \n|} accounting for nested tables if any
    let depth = 0;
    let end = -1;
    for (let i = start; i < wikitext.length - 1; i++) {
      if (wikitext[i] === "{" && wikitext[i + 1] === "|") {
        depth++;
        i++;
      } else if (wikitext[i] === "|" && wikitext[i + 1] === "}" && (i === 0 || wikitext[i - 1] === "\n")) {
        depth--;
        i++;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end === -1) break;
    cursor = end;
    const tableText = wikitext.slice(start, end - 2);
    const rawRows = tableText.split(/\r?\n\|-[^\n]*\r?\n/);
    if (rawRows.length < 2) continue;

    // Header row may be in rawRows[0] (after {| line) or rawRows[1]
    let headerRowIdx = -1;
    let colMap = null;
    for (let r = 0; r < Math.min(3, rawRows.length); r++) {
      const candidate = r === 0 ? rawRows[0].replace(/^\{\|[^\n]*\n?/, "") : rawRows[r];
      if (!candidate.trim()) continue;
      const cells = splitWikiTableRow(candidate).map((c) => cleanWikitext(c.content).toLowerCase());
      const titleIdx = cells.findIndex((h) => /\btitle\b/.test(h));
      const performerIdx = cells.findIndex((h) => /performed\s*by|performer/.test(h));
      const episodeIdx = cells.findIndex((h) => /\bepisode\b/.test(h));
      if (titleIdx !== -1 && performerIdx !== -1 && episodeIdx !== -1) {
        const artistIdx = cells.findIndex((h) => /version\s*covered|original\s*artist/.test(h));
        headerRowIdx = r;
        colMap = { titleIdx, artistIdx, performerIdx, episodeIdx };
        break;
      }
    }

    if (colMap) {
      tables.push({
        colMap,
        dataRows: rawRows.slice(headerRowIdx + 1),
      });
    }
  }
  return tables;
}

function parseTitleCell(rawCell) {
  const flat = cleanWikitext(rawCell).replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  const rawParts = flat
    .split(/\s*\/\s*/)
    .map((p) => p.replace(/^"+|"+$/g, "").trim())
    .filter(Boolean);
  const isMashup = rawParts.length > 1;
  const title = rawParts.join(" / ");
  return {
    title,
    isMashup,
    mashupParts: isMashup ? rawParts : [],
  };
}

function parseArtistCell(rawCell) {
  if (!rawCell) return undefined;
  const flat = cleanWikitext(rawCell)
    .replace(/\n+/g, " ")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
  if (!flat || flat.toLowerCase() === "anon" || flat.toLowerCase() === "traditional") {
    return flat || undefined;
  }
  if (/^original\s+composition$/i.test(flat) || /^glee\s+cast$/i.test(flat)) {
    return "Original composition";
  }
  return flat;
}

function parseEpisodeCell(rawCell, seasonEpisodes) {
  const flat = cleanWikitext(rawCell).replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  const numMatch = flat.match(/^(\d+)\s*[.:–-]?/);
  let episode = null;
  if (numMatch) {
    const n = Number(numMatch[1]);
    episode =
      seasonEpisodes.find((ep) => ep.overallNumber === n) ||
      seasonEpisodes.find((ep) => ep.number === n) ||
      null;
  }
  if (!episode) {
    const titlePart = slugify(flat.replace(/^\d+\s*[.:–-]?\s*/, "").replace(/^"+|"+$/g, ""));
    if (titlePart) {
      episode = seasonEpisodes.find((ep) => slugify(ep.title) === titlePart) || null;
    }
  }
  if (!episode) {
    throw new Error(`Could not resolve episode from "${flat}"`);
  }
  return {
    episode,
    isDirectorsCut: /directors?\s*cut/i.test(flat),
  };
}

function formatTextList(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} & ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} & ${items[items.length - 1]}`;
}

function formatCharacterList(ids, byId) {
  return formatTextList(ids.map((id) => byId.get(id)?.shortName || id));
}

function parsePerformers(rawCell, byId, unknownTokenCounts) {
  const flat = cleanWikitext(rawCell).replace(/\n+/g, " ").replace(/\s+/g, " ").trim();
  const isInstrumental = /\(instrumental(?:\s+version)?(?:\s+only)?\)/i.test(flat);
  const work = flat.replace(/\(instrumental(?:\s+version)?(?:\s+only)?\)/gi, "").trim();

  if (/young\s+finn\s+hudson/i.test(work)) {
    return {
      characterIds: [],
      ensembles: ["Young Finn Hudson & Darren"],
      singerDisplay: "Young Finn Hudson & Darren",
    };
  }

  const exceptMatch = work.match(/^(.*?)\s+except\s+(.+)$/i);
  if (exceptMatch) {
    const mainEnsemble = exceptMatch[1].trim();
    const excludedRaw = exceptMatch[2].trim();
    const excludedDef = CHARACTER_DEFS.find((c) =>
      c.aliases.some((a) => excludedRaw.toLowerCase().includes(a.toLowerCase())),
    );
    const excludedShort = excludedDef ? excludedDef.shortName : excludedRaw;
    const label = `${mainEnsemble} (except ${excludedShort})`;
    return {
      characterIds: [],
      ensembles: [label],
      singerDisplay: label,
    };
  }

  // Detect ensembles without overlapping shorter matches, preserving order of appearance
  const matchedEnsembles = [];
  let scanForEnsembles = work;
  for (const ens of ENSEMBLE_PATTERNS) {
    const escaped = ens.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    const m = re.exec(scanForEnsembles);
    if (m) {
      const normalizedEns = ens
        .replace(" - 1993", " – 1993")
        .replace(/^New Direction Males$/i, "New Directions males")
        .replace(/^Warblers$/i, "The Warblers")
        .replace(/^Troubletones$/i, "The Troubletones")
        .replace(/^Glee Cast$/i, "Glee cast");
      matchedEnsembles.push({ name: normalizedEns, index: m.index });
      scanForEnsembles =
        scanForEnsembles.slice(0, m.index) +
        " ".repeat(m[0].length) +
        scanForEnsembles.slice(m.index + m[0].length);
    }
  }
  matchedEnsembles.sort((a, b) => a.index - b.index);
  const ensembles = [...new Set(matchedEnsembles.map((e) => e.name))];

  // Detect individual characters ordered by first occurrence in remaining text
  const matches = [];
  let scanForChars = scanForEnsembles;
  for (const def of CHARACTER_DEFS) {
    let earliest = Infinity;
    for (const alias of def.aliases) {
      const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      const m = re.exec(scanForChars);
      if (m && m.index < earliest) {
        earliest = m.index;
        scanForChars =
          scanForChars.slice(0, m.index) + " ".repeat(m[0].length) + scanForChars.slice(m.index + m[0].length);
        break;
      }
    }
    if (earliest < Infinity) {
      matches.push({ id: def.id, index: earliest });
    }
  }
  matches.sort((a, b) => a.index - b.index);
  const characterIds = matches.map((m) => m.id);

  // Track leftover text for diagnostics
  const leftover = scanForChars
    .replace(/\b(?:with|and|featuring|feat\.?|the)\b/gi, "")
    .replace(/[,;&/()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (leftover) {
    unknownTokenCounts.set(leftover, (unknownTokenCounts.get(leftover) || 0) + 1);
  }

  let singerDisplay = "";
  const charText = formatCharacterList(characterIds, byId);
  if (/;/.test(work) && characterIds.length >= 4) {
    const segments = work.split(/\s*;\s*/).map((seg) => {
      const segChars = [];
      for (const def of CHARACTER_DEFS) {
        for (const alias of def.aliases) {
          const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
          const m = re.exec(seg);
          if (m) {
            segChars.push({ short: def.shortName, idx: m.index });
            break;
          }
        }
      }
      segChars.sort((a, b) => a.idx - b.idx);
      return segChars.map((s) => s.short).join(" & ") || seg;
    });
    singerDisplay = segments.join("; ");
  } else if (leftover && (characterIds.length > 0 || ensembles.length > 0)) {
    // Preserve full credit text if there are uncurated guest singers alongside recurring characters/ensembles
    singerDisplay = work;
  } else if (characterIds.length > 0 && ensembles.length > 0) {
    const lowerWork = work.toLowerCase();
    const ensText = formatTextList(ensembles);
    if (
      lowerWork.startsWith("new directions") ||
      lowerWork.startsWith("haverbrook") ||
      lowerWork.startsWith("dalton academy") ||
      lowerWork.startsWith("the warblers") ||
      lowerWork.startsWith("the troubletones")
    ) {
      singerDisplay = `${ensText} with ${charText}`;
    } else if (ensembles.includes("McKinley High football team")) {
      singerDisplay = `${charText}; McKinley High football team`;
    } else {
      const useWith = /\bwith\b/i.test(work) || characterIds.length >= 2;
      singerDisplay = useWith ? `${charText} with ${ensText}` : `${charText} & ${ensText}`;
    }
  } else if (characterIds.length > 0) {
    singerDisplay = charText;
  } else if (ensembles.length > 0) {
    singerDisplay = formatTextList(ensembles);
  } else {
    singerDisplay = work;
  }

  if (isInstrumental) {
    singerDisplay += " (instrumental)";
  }

  return {
    characterIds,
    ensembles,
    singerDisplay,
  };
}

function buildAutoAltTitles(title, mashupParts) {
  const alts = new Set();
  for (const part of mashupParts) {
    alts.add(part);
  }
  const variants = [
    title.replace(/Believin'/g, "Believing"),
    title.replace(/Hangin'/g, "Hanging"),
    title.replace(/Rockin'/g, "Rocking"),
    title.replace(/Lovin'/g, "Loving").replace(/Touchin'/g, "Touching").replace(/Squeezin'/g, "Squeezing"),
    title.replace(/^\(([^)]+)\)\s+/, "$1 "),
    title.replace(/^\([^)]+\)\s+/, ""),
    title.replace(/[’']/g, ""),
  ];
  for (const v of variants) {
    const trimmed = v.trim();
    if (trimmed && trimmed !== title) {
      alts.add(trimmed);
    }
  }
  return [...alts];
}

function defaultListenUrls(title) {
  const q = encodeURIComponent(`${title} Glee Cast`);
  return {
    spotifyUrl: `https://open.spotify.com/search/${q}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${q}`,
  };
}

async function main() {
  const overrides = fs.existsSync(OVERRIDES_PATH)
    ? JSON.parse(fs.readFileSync(OVERRIDES_PATH, "utf8"))
    : { characters: {}, songs: {} };
  const songOverrides = overrides.songs || {};

  const charById = new Map(CHARACTER_DEFS.map((c) => [c.id, c]));
  const unknownTokenCounts = new Map();

  const seasons = [];
  const allEpisodes = [];
  const parsedPerformances = [];
  const sources = [];

  let overallOffset = 0;

  for (const seasonDef of SEASONS) {
    console.log(`Processing Season ${seasonDef.season}...`);
    const seasonWt = await fetchWikitext(seasonDef.seasonTitle);
    const songsWt = await fetchWikitext(seasonDef.songsTitle);

    const seasonEpisodes = parseEpisodes(seasonWt, seasonDef, overallOffset);
    if (seasonEpisodes.length !== seasonDef.expectedCount) {
      throw new Error(
        `Expected ${seasonDef.expectedCount} episodes in Season ${seasonDef.season}, got ${seasonEpisodes.length}`,
      );
    }

    seasons.push({
      season: seasonDef.season,
      label: `Season ${seasonDef.season}`,
      episodeCount: seasonEpisodes.length,
      years: seasonDef.years,
    });
    allEpisodes.push(...seasonEpisodes);
    overallOffset += seasonEpisodes.length;

    sources.push(
      {
        label: `Wikipedia — ${seasonDef.songsTitle}`,
        url: wikiUrlForTitle(seasonDef.songsTitle),
        license: "CC BY-SA 4.0",
      },
      {
        label: `Wikipedia — ${seasonDef.seasonTitle}`,
        url: wikiUrlForTitle(seasonDef.seasonTitle),
        license: "CC BY-SA 4.0",
      },
    );

    const songTables = extractSongTables(songsWt);
    if (songTables.length === 0) {
      throw new Error(`Could not locate songs wikitable for Season ${seasonDef.season}`);
    }

    const trackCounterByEpId = new Map();
    const songsPageUrl = wikiUrlForTitle(seasonDef.songsTitle);

    for (const { colMap, dataRows } of songTables) {
      const activeRowspans = [];

      for (const row of dataRows) {
        const physical = splitWikiTableRow(row);
        if (physical.length === 0 || physical.every((c) => !c.content)) continue;

        const logicalCells = [];
        let col = 0;
        for (const cell of physical) {
          while (activeRowspans[col]?.remaining > 0) {
            logicalCells[col] = activeRowspans[col].text;
            activeRowspans[col].remaining--;
            col++;
          }
          for (let c = 0; c < cell.colspan; c++) {
            logicalCells[col + c] = cell.content;
            if (cell.rowspan > 1) {
              activeRowspans[col + c] = { remaining: cell.rowspan - 1, text: cell.content };
            }
          }
          col += cell.colspan;
        }
        while (activeRowspans[col]?.remaining > 0) {
          logicalCells[col] = activeRowspans[col].text;
          activeRowspans[col].remaining--;
          col++;
        }

        const rawTitle = logicalCells[colMap.titleIdx];
        const rawPerformer = logicalCells[colMap.performerIdx];
        const rawEpisode = logicalCells[colMap.episodeIdx];
        const rawArtist = colMap.artistIdx >= 0 ? logicalCells[colMap.artistIdx] : "";

        if (!rawTitle && !rawPerformer && !rawEpisode) continue;
        if (!rawTitle || !rawPerformer || !rawEpisode) {
          throw new Error(
            `Incomplete song row in Season ${seasonDef.season}: title="${rawTitle}" performer="${rawPerformer}" episode="${rawEpisode}"`,
          );
        }

        const { title, isMashup, mashupParts } = parseTitleCell(rawTitle);
        const originalArtist = parseArtistCell(rawArtist);
        const singerInfo = parsePerformers(rawPerformer, charById, unknownTokenCounts);
        const epInfo = parseEpisodeCell(rawEpisode, seasonEpisodes);

        if (!title || !singerInfo.singerDisplay) {
          throw new Error(`Empty parsed title or singer in Season ${seasonDef.season} (${epInfo.episode.code})`);
        }
        if (/(\[\[|\{\{)/.test(title) || /(\[\[|\{\{)/.test(singerInfo.singerDisplay)) {
          throw new Error(
            `Unresolved wiki markup in Season ${seasonDef.season} (${epInfo.episode.code}): "${title}" / "${singerInfo.singerDisplay}"`,
          );
        }

        const nextOrder = (trackCounterByEpId.get(epInfo.episode.id) || 0) + 1;
        trackCounterByEpId.set(epInfo.episode.id, nextOrder);

        parsedPerformances.push({
          title,
          isMashup,
          mashupParts,
          originalArtist,
          episodeId: epInfo.episode.id,
          episodeCode: epInfo.episode.code,
          overallNumber: epInfo.episode.overallNumber,
          trackOrder: nextOrder,
          songsPageUrl,
          ...singerInfo,
          defaultSceneContext: epInfo.isDirectorsCut
            ? "Featured in the Pilot director's cut broadcast."
            : undefined,
        });
      }
    }
  }

  // Group performances across all 6 seasons by (normalizedTitle, normalizedArtist)
  const songGroups = new Map();
  const baseSlugCounts = new Map();

  for (const perf of parsedPerformances) {
    const titleSlug = slugify(perf.title);
    const artistSlug = slugify(perf.originalArtist || "");
    const groupKey = `${titleSlug}::${artistSlug}`;
    if (!songGroups.has(groupKey)) {
      songGroups.set(groupKey, {
        baseSlug: titleSlug,
        artistSlug,
        title: perf.title,
        originalArtist: perf.originalArtist,
        isMashup: perf.isMashup,
        mashupParts: perf.mashupParts,
        performances: [],
        sourceUrlSet: new Set(),
      });
      baseSlugCounts.set(titleSlug, (baseSlugCounts.get(titleSlug) || 0) + 1);
    }
    const group = songGroups.get(groupKey);
    group.performances.push(perf);
    group.sourceUrlSet.add(perf.songsPageUrl);
  }

  const songs = [];
  const charAppearanceCount = new Map();

  for (const group of songGroups.values()) {
    const needsDisambiguation = (baseSlugCounts.get(group.baseSlug) || 0) > 1;
    const slug = needsDisambiguation && group.artistSlug ? `${group.baseSlug}-${group.artistSlug}` : group.baseSlug;
    const ov = songOverrides[slug] || {};

    const title = ov.title || group.title;
    const isMashup = typeof ov.isMashup === "boolean" ? ov.isMashup : group.isMashup;
    const mashupParts = Array.isArray(ov.mashupParts) ? ov.mashupParts : group.mashupParts;
    const originalArtist = ov.originalArtist || group.originalArtist;
    const tone = ov.tone || deterministicTone(slug);

    const altTitleSet = new Set(buildAutoAltTitles(title, mashupParts));
    if (Array.isArray(ov.altTitles)) {
      for (const a of ov.altTitles) {
        if (a && a !== title) altTitleSet.add(a);
      }
    }

    // Sort performances chronologically across the series
    const sortedRawPerfs = [...group.performances].sort(
      (a, b) => a.overallNumber - b.overallNumber || a.trackOrder - b.trackOrder,
    );

    // Track occurrences per episode code to support overrides like "S1E13#1", "S1E13#2"
    const epOccCount = new Map();
    const epTotals = new Map();
    for (const p of sortedRawPerfs) {
      epTotals.set(p.episodeCode, (epTotals.get(p.episodeCode) || 0) + 1);
    }

    const performances = sortedRawPerfs.map((p) => {
      const occ = (epOccCount.get(p.episodeCode) || 0) + 1;
      epOccCount.set(p.episodeCode, occ);
      const perfOverridesMap = ov.performances || {};
      const perfOv =
        perfOverridesMap[`${p.episodeCode}#${occ}`] ||
        (epTotals.get(p.episodeCode) === 1 ? perfOverridesMap[p.episodeCode] : undefined) ||
        {};

      const singersOv = perfOv.singers || ov.singers || {};
      const characterIds = Array.isArray(singersOv.characterIds) ? singersOv.characterIds : p.characterIds;
      const ensembles = Array.isArray(singersOv.ensembles) ? singersOv.ensembles : p.ensembles;
      const singerDisplay = singersOv.singerDisplay || p.singerDisplay;
      const sceneContext = perfOv.sceneContext ?? ov.sceneContext ?? p.defaultSceneContext;

      const defaults = defaultListenUrls(title);
      const listen = {
        spotifyUrl: perfOv.listen?.spotifyUrl || ov.listen?.spotifyUrl || defaults.spotifyUrl,
        youtubeUrl: perfOv.listen?.youtubeUrl || ov.listen?.youtubeUrl || defaults.youtubeUrl,
      };

      for (const cid of characterIds) {
        charAppearanceCount.set(cid, (charAppearanceCount.get(cid) || 0) + 1);
      }

      return {
        episodeId: p.episodeId,
        trackOrder: p.trackOrder,
        characterIds,
        ensembles,
        singerDisplay,
        ...(sceneContext ? { sceneContext } : {}),
        listen,
      };
    });

    songs.push({
      slug,
      title,
      altTitles: [...altTitleSet],
      ...(originalArtist ? { originalArtist } : {}),
      isMashup,
      mashupParts,
      tone,
      performances,
      sourceUrls: [...group.sourceUrlSet],
    });
  }

  const episodeById = new Map(allEpisodes.map((ep) => [ep.id, ep]));

  // Broadcast order: earliest overallNumber, then earliest trackOrder
  songs.sort((a, b) => {
    const epA = episodeById.get(a.performances[0].episodeId);
    const epB = episodeById.get(b.performances[0].episodeId);
    return (
      epA.overallNumber - epB.overallNumber || a.performances[0].trackOrder - b.performances[0].trackOrder
    );
  });

  // Keep featured leads + recurring cast with at least 1 performance
  const characters = CHARACTER_DEFS.filter(
    (c) => c.featured || (charAppearanceCount.get(c.id) || 0) > 0,
  )
    .map(({ aliases: _aliases, ...rest }) => rest)
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.featured && b.featured) {
        return CHARACTER_DEFS.findIndex((c) => c.id === a.id) - CHARACTER_DEFS.findIndex((c) => c.id === b.id);
      }
      const diff = (charAppearanceCount.get(b.id) || 0) - (charAppearanceCount.get(a.id) || 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });

  // Automated assertions
  if (allEpisodes.length !== 121) {
    throw new Error(`Expected 121 total episodes, got ${allEpisodes.length}`);
  }
  const counts = seasons.map((s) => s.episodeCount);
  const expectedCounts = [22, 22, 22, 22, 20, 13];
  if (JSON.stringify(counts) !== JSON.stringify(expectedCounts)) {
    throw new Error(`Episode count mismatch: got ${JSON.stringify(counts)}`);
  }

  const charIdSet = new Set(characters.map((c) => c.id));
  const slugSet = new Set();
  for (const song of songs) {
    if (!song.slug || slugSet.has(song.slug)) {
      throw new Error(`Duplicate or empty song slug: "${song.slug}"`);
    }
    slugSet.add(song.slug);
    if (!song.title) throw new Error(`Empty title for ${song.slug}`);
    if (song.performances.length === 0) throw new Error(`No performances for ${song.slug}`);
    for (const p of song.performances) {
      if (!episodeById.has(p.episodeId)) {
        throw new Error(`Unknown episodeId "${p.episodeId}" on ${song.slug}`);
      }
      if (!p.singerDisplay) {
        throw new Error(`Empty singerDisplay on ${song.slug} (${p.episodeId})`);
      }
      for (const cid of p.characterIds) {
        if (!charIdSet.has(cid)) {
          throw new Error(`Unknown characterId "${cid}" on ${song.slug}`);
        }
      }
      if (!p.listen.spotifyUrl || !p.listen.youtubeUrl) {
        throw new Error(`Missing listen URLs on ${song.slug}`);
      }
    }
  }

  // Log recurring unrecognized performer tokens (>= 2 occurrences) to spot missing cast/ensembles
  const recurringUnknowns = [...unknownTokenCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1]);
  if (recurringUnknowns.length > 0) {
    console.log("\nRecurring unrecognized performer tokens (>= 2 occurrences):");
    for (const [token, count] of recurringUnknowns.slice(0, 25)) {
      console.log(`  ${count}x  ${token}`);
    }
  }

  // Deterministic timestamp when content body hasn't changed
  let generatedAt = new Date().toISOString();
  const body = {
    seasons,
    sources,
    episodes: allEpisodes,
    characters,
    songs,
  };
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8"));
      const { generatedAt: prevTs, ...prevBody } = existing;
      if (prevTs && JSON.stringify(prevBody) === JSON.stringify(body)) {
        generatedAt = prevTs;
      }
    } catch {
      // Ignore parse errors on stale output
    }
  }

  const catalog = {
    generatedAt,
    ...body,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(catalog, null, 2) + "\n", "utf8");
  console.log(
    `\nBuilt data/catalog.json: ${seasons.length} seasons, ${allEpisodes.length} episodes, ${songs.length} unique songs (${parsedPerformances.length} performances), ${characters.length} characters (${characters.filter((c) => c.featured).length} featured).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
