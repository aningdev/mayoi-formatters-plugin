import { languages, process, settings } from "mayoi";

// Runs a formatter that reads the buffer on stdin and writes the result on
// stdout. Returns null when it cannot start or fails, so Mayoi leaves the
// document unchanged instead of reporting an empty format.
async function format(program, args, doc) {
  if (!doc.path) return null; // untitled buffer: no path to find a project's config from
  const input = await doc.text();
  try {
    const result = await process.run(program, args, { input });
    if (result.code !== 0) {
      console.warn(`${program} exited with ${result.code}: ${String(result.stderr || "").trim()}`);
      return null;
    }
    return result.stdout;
  } catch (error) {
    console.warn(`${program} could not run: ${error}`);
    return null;
  }
}

function extra(name) {
  const value = settings.get(name);
  return Array.isArray(value) ? value : [];
}

languages.registerFormatter("mayoi-formatters.oxfmt", (doc) =>
  format(
    settings.get("oxfmtPath"),
    ["--stdin-filepath", doc.path, ...extra("oxfmtArgs")],
    doc
  )
);

languages.registerFormatter("mayoi-formatters.ruff", (doc) =>
  format(
    settings.get("ruffPath"),
    ["format", ...extra("ruffArgs"), "--stdin-filename", doc.path, "-"],
    doc
  )
);
