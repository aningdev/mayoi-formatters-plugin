import { languages, process, settings } from "mayoi";

// The built-in tools: every one reads the buffer on stdin and prints the
// formatted text on stdout, finding the project's config through the path.
const TOOLS = [
  {
    id: "mayoi-formatters-plugin.biome",
    path: "biomePath",
    extra: "biomeArgs",
    args: (path, extra) => ["format", "--stdin-file-path=" + path, ...extra],
  },
  {
    id: "mayoi-formatters-plugin.oxfmt",
    path: "oxfmtPath",
    extra: "oxfmtArgs",
    args: (path, extra) => ["--stdin-filepath", path, ...extra],
  },
  {
    id: "mayoi-formatters-plugin.bun",
    path: "bunPath",
    extra: "bunArgs",
    args: (path, extra) => ["fmt", "--stdin-filepath=" + path, ...extra],
  },
  {
    id: "mayoi-formatters-plugin.ruff",
    path: "ruffPath",
    extra: "ruffArgs",
    args: (path, extra) => ["format", ...extra, "--stdin-filename", path, "-"],
  },
];

// Runs a formatter on the buffer. Returns null when it cannot start or fails,
// so Mayoi leaves the document unchanged instead of reporting an empty format.
async function format(command, args, doc) {
  if (!doc.path) return null; // untitled buffer: no path to find a project's config from
  const input = await doc.text();
  try {
    const result = await process.run(command, args, { input, timeout: 10000 });
    if (result.code !== 0) {
      console.warn(`${command} exited with ${result.code}: ${String(result.stderr || result.stdout || "").trim()}`);
      return null;
    }
    return result.stdout;
  } catch (error) {
    console.warn(`${command} could not run: ${error}`);
    return null;
  }
}

function extraArgs(name) {
  const value = settings.get(name);
  return Array.isArray(value) ? value.map(String) : [];
}

for (const tool of TOOLS) {
  languages.registerFormatter(tool.id, (doc) =>
    format(settings.get(tool.path), tool.args(doc.path, extraArgs(tool.extra)), doc)
  );
}

// Custom tools: customFormatters is an object keyed by language id, each
// { "command": "...", "args": ["--flag", "{path}"] }. {path} is replaced by
// the document's path.
function customFor(language) {
  const all = settings.get("customFormatters");
  if (!all || typeof all !== "object" || Array.isArray(all)) return null;
  const entry = all[language];
  if (!entry || typeof entry !== "object" || typeof entry.command !== "string" || !entry.command) return null;
  return entry;
}

languages.registerFormatter("mayoi-formatters-plugin.custom", (doc) => {
  const entry = customFor(doc.language);
  if (!entry) return null;
  const args = Array.isArray(entry.args)
    ? entry.args.map((arg) => String(arg).split("{path}").join(doc.path))
    : [];
  return format(entry.command, args, doc);
});
