# mayoi-formatters-plugin

A [Mayoi](https://github.com/sorrycc/Mayoi) plugin that formats buffers through CLI formatters: **Biome**, **Oxfmt**, **bun fmt** and **Ruff**, plus **custom tools** you register per language.

Every tool reads the buffer on stdin and prints the formatted text on stdout, so it still finds the project's own config (`.oxfmtrc.json`, `biome.json`, `ruff.toml` / `pyproject.toml`, `.prettierrc`, `.editorconfig`) through the file's path.

## Install

```sh
mayoi plugin install aningdev/mayoi-formatters-plugin
```

Or **Plugins → Manage Plugins… → Install from Git URL** with `https://github.com/aningdev/mayoi-formatters-plugin.git`.

Requires Mayoi `>=0.23.11`.

## Choose the formatter per language

Mayoi picks the formatter for a language from the top-level `formatters` setting: the value is a formatter id (or the plugin name). The first formatter declared in `plugin.json` that supports a language is the fallback.

```json
{
  "formatters": {
    "typescript": "mayoi-formatters-plugin.oxfmt",
    "javascript": "mayoi-formatters-plugin.oxfmt",
    "react": "mayoi-formatters-plugin.oxfmt",
    "json": "mayoi-formatters-plugin.oxfmt",
    "markdown": "mayoi-formatters-plugin.oxfmt",
    "yaml": "mayoi-formatters-plugin.oxfmt",
    "toml": "mayoi-formatters-plugin.oxfmt",
    "css": "mayoi-formatters-plugin.oxfmt",
    "scss": "mayoi-formatters-plugin.oxfmt",
    "html": "mayoi-formatters-plugin.oxfmt",
    "vue": "mayoi-formatters-plugin.oxfmt",
    "handlebars": "mayoi-formatters-plugin.oxfmt",
    "graphql": "mayoi-formatters-plugin.oxfmt",
    "python": "mayoi-formatters-plugin.ruff"
  },
  "formatOnSave": { "*": true }
}
```

`Format Document` (⇧⌥F) formats with the chosen formatter too. Auto Save does not format; only a manual save does.

## Built-in tools

| Formatter id | Binary | Languages (Mayoi language ids) |
| --- | --- | --- |
| `mayoi-formatters-plugin.biome` | `biome` (2.x) | `javascript`, `react`, `typescript`, `json`, `css`, `scss`, `graphql`, `markdown`, `yaml`, `vue`, `svelte` |
| `mayoi-formatters-plugin.oxfmt` | `oxfmt` | `javascript`, `react`, `typescript`, `json`, `markdown`, `yaml`, `toml`, `css`, `scss`, `html`, `vue`, `handlebars`, `graphql` |
| `mayoi-formatters-plugin.bun` | `bun` | `javascript`, `react`, `typescript`, `json`, `css`, `scss`, `html`, `vue`, `svelte`, `markdown`, `yaml`, `toml`, `graphql`, `handlebars` |
| `mayoi-formatters-plugin.ruff` | `ruff` | `python` |

Notes:

- **Biome 2.x** is required. Biome 2 formats Vue and Svelte only inside their `<script>` blocks, not the template markup; `html`, `toml` and `handlebars` are not supported by it.
- Oxfmt prints a small JSON object on one line; that is Oxfmt's formatting, not a bug.
- `go`, `rust`, `c` and `c++` are left to Mayoi's bundled language servers (gopls, rust-analyzer, clangd), which format them already.
- `less`, `mdx`, `gql` and `astro` files have no language id in Mayoi (their lexer reports `plaintext`), so no formatter can attach to them.

## Settings

Each tool has a path setting and an extra-arguments setting, under `plugins.mayoi-formatters-plugin`:

```json
{
  "plugins": {
    "mayoi-formatters-plugin": {
      "biomePath": "/opt/homebrew/bin/biome",
      "biomeArgs": ["--indent-style=space"],
      "oxfmtPath": "oxfmt",
      "oxfmtArgs": [],
      "bunPath": "bun",
      "bunArgs": [],
      "ruffPath": "ruff",
      "ruffArgs": []
    }
  }
}
```

Defaults are the command names on PATH (`biome`, `oxfmt`, `bun`, `ruff`); set an absolute path when a tool is not on PATH.

## Custom tools

To use any other stdin/stdout formatter, add `customFormatters` under the plugin's settings: an object keyed by Mayoi language id, each with `command` and `args` (a `{path}` placeholder is replaced by the document's path), then select `mayoi-formatters-plugin.custom` for that language in `formatters`.

```json
{
  "formatters": { "markdown": "mayoi-formatters-plugin.custom" },
  "plugins": {
    "mayoi-formatters-plugin": {
      "customFormatters": {
        "markdown": { "command": "prettier", "args": ["--stdin-filepath", "{path}"] },
        "python": { "command": "black", "args": ["--stdin-filename", "{path}", "-"] }
      }
    }
  }
}
```

Custom tools can be registered for the languages listed on `mayoi-formatters-plugin.custom` in `plugin.json` (`python`, `javascript`, `react`, `typescript`, `json`, `css`, `scss`, `html`, `vue`, `svelte`, `markdown`, `yaml`, `toml`, `handlebars`, `graphql`). Mayoi fixes a formatter's languages in the plugin manifest, so registering other languages needs a line added to `plugin.json`.

## How it works

`main.js` registers one formatter per tool with Mayoi's plugin API:

```js
languages.registerFormatter("mayoi-formatters-plugin.oxfmt", (doc) =>
  format(settings.get("oxfmtPath"), ["--stdin-filepath", doc.path, ...extraArgs("oxfmtArgs")], doc)
);
```

It pipes `doc.text()` into the program's stdin and returns stdout. A non-zero exit code or a missing executable logs a warning and returns `null`, leaving the buffer unchanged.
