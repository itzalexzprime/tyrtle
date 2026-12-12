# Tyrtle

A friendly little programming language with a turtle mascot, and a browser IDE for it. Plain static files, no build step and no dependencies.

```
let hp = 70
fn heal(x) { return x + 10 }
while hp < 100 {
  hp = heal(hp)
  tuck hp
}
print hp           // 100
print peek(hp, 1)  // 90
```

## Run it

```bash
node tools/serve.js              # the IDE at http://localhost:4173
node bin/tyrtle.js program.tyr   # a program in the terminal
node --test                      # the tests
```

Node 20 or newer. The IDE also works from any static host, such as GitHub Pages.

## What is inside

- **Language:** numbers, text, true/false, lists, functions, shells (`tuck`, `peek`, `pop`), 1024 memory slots
- **Signature features:** `careful`, `when`, `hatch`, `every`, `crawl`, `fades`, `egg`, `fuzzy`, `ride`, `pond.drop`, `slow fn`, `echo`, `why`
- **Libraries:** math, text, list, random, time, color, draw, gui, storage, sound, game, physics, vector, json, chart, particles
- **IDE:** a built-in tutorial that checks your answers, highlighting, autocomplete, run, stop, step, rewind, app preview, console, variables, shells and memory panels, files saved in the browser, share by link, examples

The full syntax is in [skill/tyrtlelang/SKILL.md](skill/tyrtlelang/SKILL.md).

## Layout

| Folder | What it holds |
|---|---|
| `src/lang` | lexer and parser |
| `src/runtime` | interpreter, scheduler, rewind |
| `src/lib` | standard libraries |
| `src/ide` | the browser IDE |
| `design` | the five design mockups; Field Notes was chosen |
