export const EXAMPLES = {
  'Shells and saves': `// tuck saves a copy, peek reads old saves, pop goes back one.
let hp = 70
fn heal(x) { return x + 10 }

while hp < 100 {
  hp = heal(hp)
  tuck hp
}
print hp            // 100
print peek(hp, 1)   // 90
pop hp
print hp            // 90
mem[0] = hp
why hp
`,
  'Careful and check': `let hp = 100

careful {           // an error here undoes every change made inside
  hp -= 999
  check hp > 0
} else {
  print "nope, undone"
}
print "hp is {hp}"
`,
  'Turtles side by side': `let hp = 10 fades 1 every 1s
let healed = 0

when hp < 5 { print "heal me!" }

hatch {             // a baby turtle runs alongside
  every 3s {
    hp += 4
    healed += 1
    print "baby healed, hp {hp}"
  }
}

window "Pond clinic" {
  label "HP: {hp}"
  label "Heals: {healed}"
  button "Heal" -> hp += 5
}
`,
  'My first game': `let hp = 70
let name = "Shelly"

window "My Game" {
  input name
  label "{name} has HP: {hp}"
  button "Heal" -> hp += 10
  button "Ouch" -> pond.drop("hit", 15)
}

on "hit" (n) { hp -= n }
when hp <= 0 {
  print "{name} hides in the shell"
  hp = 0
}
key "space" -> hp += 1
`,
  'Turtle drawing': `use draw
use color

window "Art" { canvas 320, 320 }

crawl for i in 1..12 {
  draw.color(color.hsl(i * 30, 70, 40))
  draw.forward(i * 9)
  draw.right(92)
}

for i in 13..40 {
  draw.color(color.hsl(i * 30, 70, 40))
  draw.forward(i * 3)
  draw.right(92)
}
`,
  'Catch the lettuce': `use game
use random
use gui
use sound

let score = 0
window "Catch the lettuce" {
  label "Score: {score}   arrows move"
  canvas 300, 200
}

let turtle_box = game.sprite(130, 170, 40, 20, "#1d6b4f")
let lettuce = game.sprite(100, 0, 14, 14, "#8fce5a")

key "left" -> game.move(turtle_box, -20, 0)
key "right" -> game.move(turtle_box, 20, 0)

every 50ms {
  game.move(lettuce, 0, 4)
  if game.touching(turtle_box, lettuce) {
    score += 1
    sound.note("C5", 120)
    game.place(lettuce, random.int(0, 286), 0)
  }
  if game.y(lettuce) > 200 { game.place(lettuce, random.int(0, 286), 0) }
}
`,
  'Little tricks': `use list
use particles

egg save = list.push([], "made only when first used")
print "before the egg"
print save

fuzzy dmg = 5..10
print "hit for {dmg}, then {dmg}"

slow fn boss() { print "boss attacks" } cooldown 3s
boss()
boss()              // too soon, nothing happens

ride wave in ["ant", "bee", "crab"] { print wave }

print "one"
print "two"
echo last 2

window "Fireworks" { canvas 300, 200 }
particles.burst(150, 90, "#ff6a2b", 40)
every 30ms { particles.step() }
every 1s { particles.burst(150, 90, "#1f2f5c", 30) }
`,
  'Jokes': `turtle
print "Type rickroll or bsod on a new line if you dare"
`,
};
