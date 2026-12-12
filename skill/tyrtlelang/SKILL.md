---
name: tyrtlelang
description: Write, explain, run and debug programs in Tyrtle (.tyr files), the turtle-themed friendly language with shells (tuck/peek/pop), careful blocks, hatch and a browser IDE. Use when the user mentions Tyrtle, tyrtlelang or a .tyr file.
---

# Tyrtle

A small friendly language, like a gentle C: `let`, `if`, loops, functions, lists, optional raw memory. No classes, modules, maps or pointers.

## Running code

```bash
node "<project>/bin/tyrtle.js" program.tyr            # runs until nothing is left to do
node "<project>/bin/tyrtle.js" program.tyr --for 5    # stop after 5 seconds (needed with `every`)
node "<project>/tools/serve.js"                       # browser IDE at http://localhost:4173
```

`<project>` is the folder that holds this repository; on this machine see the note at the end of this file if present. Windows, clicks, keys and canvas drawing only work in the browser IDE. The CLI keeps `store` data in `program.tyr.data.json`.

Always run a program you wrote before saying it works.

## Basics

```tyr
let hp = 70
hp += 10                       // also -= *= /= %=
let name = "Tia"
let bag = ["leaf", "worm"]
print "{name} has {hp} hp"     // {expression} inside text; write \{ for a real brace
print len(bag)                 // len works on lists and text
bag += ["snail"]
bag[0] = "lettuce"
if hp > 90 { print "big" } else if hp > 50 { print "ok" } else { print "low" }
while hp < 100 { hp += 10 }
for i in 1..3 { print i }      // ranges include both ends
for item in bag { if item == "worm" { continue } print item }
fn heal(x) { return x + 10 }
print heal(hp)
print true and not false or 1 > 2
mem[0] = hp                    // 1024 slots, 0 to 1023; outside that is an error
print mem[0]
```

- Values: numbers, text, `true`/`false`, `none`, lists, functions.
- **Lists are values.** `let b = a` then changing `b` leaves `a` alone. There is no in-place push: use `bag = list.push(bag, x)` or `bag += [x]`.
- Statements need no semicolons. `//` starts a comment.
- Time needs a unit: `500ms`, `2s`, `1m`.

## Shells

```tyr
let x = 1
tuck x             // save a copy
x = 2
tuck x
print peek(x, 0)   // 2, the newest save
print peek(x, 1)   // 1, the one before
pop x              // drop the newest save and set x back to the one before
print x            // 1
```

`peek` past the saves is an error. `pop` with only one save is also an error, because there is nothing before it.

## Signature features

```tyr
let hp = 100
careful {                 // an error inside undoes variable, memory and shell changes
  hp -= 999
  check hp > 0            // or: check hp > 0, "hp ran out"
} else { print "nope, undone" }

when hp < 20 { print "heal me!" }   // runs each time the condition turns true
hp = 10

fuzzy dmg = 5..10         // a new random whole number on every read
print dmg

egg treasure = list_of_leaves()   // the value is worked out on first use only
fn list_of_leaves() { return ["kale"] }
print treasure

slow fn boss() { print "boss" } cooldown 3s   // calls during the cooldown do nothing
boss()
boss()

print "one"
print "two"
echo last 2               // repeats the 2 statements before it in the same block

why hp                    // prints which lines changed hp (last 8 changes)

on "hit" (n) { hp -= n }
pond.drop("hit", 5)       // sends a message to every `on` with that name
```

`careful` cannot undo printed text, sounds, drawings or windows, and you cannot `wait` inside it.

## Time and turtles

```tyr
let hp = 100 fades 1 every 1s      // drops by 1 each second, stops at 0

hatch {                            // a baby turtle runs alongside
  every 2s { hp += 1 }
}

crawl for i in 1..3 { print i }    // runs slowly, lighting up each line
wait 500ms
ride wave in [1, 2, 3] { print wave }   // one item per screen frame
```

## Windows (browser IDE)

```tyr
let hp = 10
let name = "Tia"
window "My Game" {
  input name                    // edits the variable
  label "{name}: {hp}"          // updates by itself
  button "Heal" -> hp += 10     // one statement, or a { block }
  canvas 300, 200
}
key "space" -> hp += 1          // names: space left right up down, or a letter
on "key" (k) { print k }        // every key press
```

## Libraries

Load with `use name`, then call `name.thing(...)`.

| Library | Members |
|---|---|
| `math` | floor ceil round abs sqrt sin cos (degrees) pow min max clamp(x,low,high) pi() |
| `text` | upper lower trim split(s,by) contains replace(s,from,to) slice(s,from,to?) number(s) of(value) |
| `list` | push(l,x) remove(l,i) slice reverse sort contains find join(l,by?) sum range(a,b) map(l,fn) filter(l,fn) |
| `random` | int(low,high) float() chance(percent) pick(list) shuffle(list) |
| `time` | seconds() hour() minute() year() |
| `color` | rgb(r,g,b) hsl(h,s,l) random() turtle() |
| `storage` | has(name) keys() remove(name) |
| `draw` | forward back right left up down color width goto(x,y) circle(r) clear(); 0,0 is the middle, facing up |
| `gui` | box(x,y,w,h,color?) circle(x,y,r,color?) line(x,y,x2,y2,color?) text(v,x,y,size,color?) clear(); 0,0 is top left |
| `sound` | beep(freq?,ms?) note("C4",ms?) |
| `game` | sprite(x,y,w,h,color?) returns an id; move(id,dx,dy) place(id,x,y) x(id) y(id) touching(a,b) |
| `physics` | step(pos,vel,pull,seconds) returns [pos,vel]; bounce(speed,keep?) |
| `vector` | add sub scale(v,k) dot length distance |
| `json` | write(value) read(text); objects are read as [name, value] pairs |
| `chart` | bar(numbers,w?,h?) line(numbers,w?,h?) |
| `particles` | burst(x,y,color?,count?) step() count() |

`load(name)` and `store(name, value)` need no `use`. In the IDE, `load` also sees your program files by name.

## Jokes

`turtle` prints an ASCII turtle. `rickroll` opens the official music video, and always leaves a link in case the browser blocks the tab. `bsod` shows a fake turtle blue screen with a fan noise; Esc or a click closes it.

## Things that trip people up

- Errors stop the whole program and name a line. Inside `careful` they only undo that block.
- Reserved words cannot be variable names, for example `window`, `label`, `button`, `input`, `canvas`, `turtle`, `wait`, `check`, `on`, `use`.
- Functions can go about 200 calls deep.
- Labels and `when` conditions may only look: they cannot change variables, print or send messages.
- `break` and `continue` only work inside a loop.
- Limits keep the page responsive: 500 timers, 500 turtles, 200 `when` blocks, about 1 MB of stored data.
- A program with `every`, a window or a `key` handler keeps running until you press Stop.
