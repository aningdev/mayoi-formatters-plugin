# mayoi-formatters

A [Mayoi](https://github.com/sorrycc/Mayoi) plugin that formats buffers with **Ruff** (Python) and **Oxfmt** (everything else Oxfmt supports).

Both tools are run as CLI programs on stdin/stdout, so each one still reads the project's own config (`.oxfmtrc.json`, `ruff.toml` / `pyproject.toml`) using the file's path.

## Install

```sh
mayoi plugin install aningdev/mayoi-formatters
```

Or **Plugins → Manage Plugins… → Install from Git URL** with `https://github.com/aningdev/mayoi-formatters.git`.

Installed from Git, the plugin also follows you to your other machines when you are signed in to settings sync.

Requires Mayoi `>=0.23.11`.

## Requirements

- [`oxfmt`](https://github.com/oxc-project/oxc) on PATH (`bun add -g oxfmt`)
- [`ruff`](https://docs.astral.sh/ruff/) on PATH (`brew install ruff`)

If a program is not on PATH, set its absolute path:

```json
{
  "plugins": {
    "mayoi-formatters": {
      "oxfmtPath": "/Users/you/.bun/bin/oxfmt",
      "ruffPath": "/opt/homebrew/bin/ruff"
    }
  }
}
```

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `oxfmtPath` | `"oxfmt"` | The oxfmt program, by name or absolute path |
| `ruffPath` | `"ruff"` | The ruff program, by name or absolute path |
| `oxfmtArgs` | `[]` | Extra arguments, after `--stdin-filepath` |
| `ruffArgs` | `[]` | Extra arguments, after `format` |

Turn on formatting on save by language:

```json
{
  "formatOnSave": { "*": true }
}
```

`Format Document` (⇧⌥F) formats with the plugin too. Auto Save does not format; only a manual save does.

## Languages

| Formatter | Languages |
| --- | --- |
| `mayoi-formatters.oxfmt` | `javascript`, `react`, `typescript`, `json`, `markdown`, `yaml`, `toml`, `css`, `scss`, `html`, `vue`, `handlebars`, `graphql`, `svelte` |
| `mayoi-formatters.ruff` | `python` |

Not covered, and why:

- `go`, `rust`, `c`, `c++`, `python` diagnostics — Mayoi's bundled language servers (gopls, rust-analyzer, clangd, basedpyright/ty) already format or diagnose those.
- `less`, `mdx`, `gql`, `astro` — Mayoi's lexer reports these as `plaintext`, so no language id to attach to.
- JSON/JSON5 note: Oxfmt prints a small JSON object on one line; that is Oxfmt's own formatting, not a bug.

## How it works

`main.js` registers two formatters with Mayoi's plugin API:

```js
languages.registerFormatter("mayoi-formatters.oxfmt", (doc) =>
  format(settings.get("oxfmtPath"), ["--stdin-filepath", doc.path], doc)
);
```

It pipes `doc.text()` into the program's stdin and returns stdout. A non-zero exit code or a missing executable logs a warning and returns `null`, leaving the buffer unchanged.
