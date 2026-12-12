// The tutorial: each lesson has a starter program, one task, and a check that really runs the code.
import { Session } from '../runtime/session.js';

const STEPS = 20000;

// Runs the learner's program off screen for `ms` of program time.
export function attempt(source, ms = 100) {
  const session = new Session(source, { seed: 7 });
  const drain = () => session.drain(STEPS);
  const pass = (time) => {
    for (let t = 0; t < time; t += 100) {
      session.act({ kind: 'advance', ms: 100 });
      drain();
    }
  };
  drain();
  pass(ms);
  const value = (name) => session.machine.lookup(name);
  const widgets = (kind) => session.machine.windows.flatMap((w) => w.widgets).filter((w) => w.kind === kind);
  return {
    source,
    session,
    value,
    widgets,
    pass,
    get out() {
      return session.machine.output.filter((entry) => entry.kind === 'print').map((entry) => entry.text);
    },
    get error() {
      return session.machine.error;
    },
    click(widget) {
      session.act({ kind: 'click', id: widget.id });
      drain();
    },
    key(key) {
      session.act({ kind: 'key', key });
      drain();
    },
  };
}

const uses = (source, pattern) => pattern.test(source.replace(/\/\/.*$/gm, ''));

export const LESSONS = [
  {
    title: 'Say hello',
    text: ['A program is a list of instructions that run from top to bottom.', '`print` writes a line into the Console. Text goes inside "quotes".'],
    task: 'Add a second `print` line that says anything you like. Then press Check.',
    code: 'print "hello"\n',
    solution: 'print "hello"\nprint "I am learning Tyrtle"\n',
    check: (run) => run.out.length >= 2 || 'The Console should show two lines. Add another print under the first one.',
  },
  {
    title: 'Remember things',
    text: ['`let` makes a variable: a named box that holds a value.', 'Inside text, `{name}` is swapped for the value of `name`.'],
    task: 'Print one sentence that contains both the name and the age, using { }.',
    code: 'let name = "Shelly"\nlet age = 3\n',
    solution: 'let name = "Shelly"\nlet age = 3\nprint "{name} is {age}"\n',
    check: (run) => run.out.some((line) => line.includes(String(run.value('name'))) && line.includes(String(run.value('age'))))
      || 'Try: print "{name} is {age}"',
  },
  {
    title: 'Change a number',
    text: ['A variable can change. `hp = hp + 10` works, and `hp += 10` is the short way.', 'There are also `-=`, `*=` and `/=`.'],
    task: 'Use `+=` to bring hp up to 100, then print it.',
    code: 'let hp = 70\n',
    solution: 'let hp = 70\nhp += 30\nprint hp\n',
    check: (run) => (run.value('hp') === 100 && run.out.includes('100') && uses(run.source, /\+=/))
      || 'hp starts at 70, so add 30 with += and then print hp.',
  },
  {
    title: 'Make a choice',
    text: ['`if` runs its block only when the condition is true. `else` runs when it is not.', 'You can compare with `>`, `<`, `>=`, `<=`, `==` (equal) and `!=` (not equal).'],
    task: 'Add an `else` block that prints ouch.',
    code: 'let hp = 15\n\nif hp > 50 {\n  print "fine"\n}\n',
    solution: 'let hp = 15\n\nif hp > 50 {\n  print "fine"\n} else {\n  print "ouch"\n}\n',
    check: (run) => run.out.includes('ouch') || 'Write else { print "ouch" } right after the closing } of the if.',
  },
  {
    title: 'Do it again',
    text: ['`for i in 1..3` runs the block with i set to 1, then 2, then 3.', 'There is also `while condition { }`, which repeats as long as the condition is true.'],
    task: 'Add up the numbers 1 to 10 into `total` and print it. The answer is 55.',
    code: 'let total = 0\n\nfor i in 1..3 {\n  print i\n}\n',
    solution: 'let total = 0\n\nfor i in 1..10 {\n  total += i\n}\nprint total\n',
    check: (run) => (run.out.includes('55') && uses(run.source, /\b(for|while)\b/))
      || 'Change 1..3 to 1..10, add i to total inside the loop, and print total after it.',
  },
  {
    title: 'Your own commands',
    text: ['`fn` makes a function: a piece of code with a name that you can use again.', '`return` sends a value back to whoever asked.'],
    task: 'Write a function called `triple` and print `triple(7)`.',
    code: 'fn double(x) {\n  return x * 2\n}\n\nprint double(4)\n',
    solution: 'fn triple(x) {\n  return x * 3\n}\nprint triple(7)\n',
    check: (run) => (uses(run.source, /fn\s+triple/) && run.out.includes('21'))
      || 'Copy double, rename it triple, multiply by 3, then print triple(7).',
  },
  {
    title: 'Lists',
    text: ['A list keeps many values in order: `["kale", "worm"]`.', 'Counting starts at 0, so `snacks[0]` is the first one. `len(snacks)` says how many there are.'],
    task: 'Add "berry" to the list with `+=`, then print how many snacks there are.',
    code: 'let snacks = ["kale", "worm"]\nprint snacks[0]\n',
    solution: 'let snacks = ["kale", "worm"]\nsnacks += ["berry"]\nprint len(snacks)\n',
    check: (run) => (run.value('snacks')?.length === 3 && run.out.includes('3'))
      || 'Write snacks += ["berry"] and then print len(snacks).',
  },
  {
    title: 'Shells: saving copies',
    text: [
      'This is Tyrtle’s own trick. `tuck score` saves a copy of score in its shell.',
      '`peek(score, 0)` reads the newest save, `peek(score, 1)` the one before. `pop score` throws away the newest save and goes back one.',
    ],
    task: 'The score got ruined. Set it back from the shell and print it.',
    code: 'let score = 10\ntuck score\nscore = 999\n',
    solution: 'let score = 10\ntuck score\nscore = 999\nscore = peek(score, 0)\nprint score\n',
    check: (run) => (run.value('score') === 10 && run.out.includes('10') && uses(run.source, /\b(peek|pop)\b/))
      || 'Write score = peek(score, 0) and then print score.',
  },
  {
    title: 'Careful blocks',
    text: [
      'Inside `careful { }`, if something goes wrong, every change made in the block is undone.',
      '`check` raises an error when its condition is false. An `else` after careful runs when that happens.',
    ],
    task: 'Protect hp: put the damage inside `careful` with `check hp > 0`, so hp stays 100.',
    code: 'let hp = 100\nhp -= 500\nprint hp\n',
    solution: 'let hp = 100\ncareful {\n  hp -= 500\n  check hp > 0\n} else {\n  print "too much"\n}\nprint hp\n',
    check: (run) => (run.value('hp') === 100 && uses(run.source, /careful/) && uses(run.source, /check/))
      || 'Wrap hp -= 500 and check hp > 0 inside careful { }.',
  },
  {
    title: 'Windows and buttons',
    text: ['`window "Title" { }` makes a small app. A `label` shows text and updates by itself.', 'A button does something when pressed: `button "Name" -> what to do`.'],
    task: 'Add a button called Heal that adds 10 to hp. Run it and click it.',
    code: 'let hp = 50\n\nwindow "Clinic" {\n  label "HP: {hp}"\n}\n',
    solution: 'let hp = 50\n\nwindow "Clinic" {\n  label "HP: {hp}"\n  button "Heal" -> hp += 10\n}\n',
    check: (run) => {
      const [button] = run.widgets('button');
      if (!button) return 'Add this inside the window: button "Heal" -> hp += 10';
      run.click(button);
      return run.value('hp') === 60 || 'Your button should add exactly 10 to hp.';
    },
  },
  {
    title: 'React when something happens',
    text: ['`when condition { }` runs its block each time the condition turns true.', 'You do not need to keep asking: Tyrtle watches for you.'],
    task: 'Print help! when hp drops below 20.',
    code: 'let hp = 50\n\nwindow "Danger" {\n  label "HP: {hp}"\n  button "Hit" -> hp -= 20\n}\n',
    solution: 'let hp = 50\n\nwindow "Danger" {\n  label "HP: {hp}"\n  button "Hit" -> hp -= 20\n}\n\nwhen hp < 20 {\n  print "help!"\n}\n',
    check: (run) => {
      const [button] = run.widgets('button');
      if (!button || !uses(run.source, /\bwhen\b/)) return 'Keep the Hit button and add: when hp < 20 { print "help!" }';
      if (run.out.length) return 'It should stay quiet until hp is below 20.';
      run.click(button);
      run.click(button);
      return run.out.length > 0 || 'After two hits hp is 10, so your when block should print.';
    },
  },
  {
    title: 'A second turtle',
    text: ['`hatch { }` starts a baby turtle that runs at the same time as the main one.', '`every 1s { }` repeats on a timer. Times need a unit: `500ms`, `2s`, `1m`.'],
    task: 'Hatch a baby that adds 1 to hp every second.',
    code: 'let hp = 0\n\nwindow "Nest" {\n  label "HP: {hp}"\n}\n',
    solution: 'let hp = 0\n\nwindow "Nest" {\n  label "HP: {hp}"\n}\n\nhatch {\n  every 1s {\n    hp += 1\n  }\n}\n',
    ms: 3500,
    check: (run) => (run.value('hp') >= 3 && uses(run.source, /hatch/) && uses(run.source, /every/))
      || 'Write hatch { every 1s { hp += 1 } }',
  },
  {
    title: 'Turtle drawing',
    text: ['`use draw` loads the drawing library. The turtle starts in the middle, facing up.', '`draw.forward(80)` draws a line, `draw.right(90)` turns.'],
    task: 'Draw a whole square. A `for` loop saves you typing.',
    code: 'use draw\nwindow "Art" { canvas 300, 300 }\n\ndraw.forward(80)\ndraw.right(90)\n',
    solution: 'use draw\nwindow "Art" { canvas 300, 300 }\n\nfor side in 1..4 {\n  draw.forward(80)\n  draw.right(90)\n}\n',
    check: (run) => (run.session.machine.shapes.filter((s) => s.kind === 'line').length >= 4 && uses(run.source, /\bfor\b/))
      || 'Repeat forward and right four times with for side in 1..4 { }.',
  },
  {
    title: 'Surprises',
    text: ['`fuzzy dice = 1..6` gives a new random number every time you read it.', 'Put `crawl` in front of a loop to watch it run slowly.'],
    task: 'Roll the dice five times.',
    code: 'fuzzy dice = 1..6\nprint dice\n',
    solution: 'fuzzy dice = 1..6\nfor i in 1..5 {\n  print dice\n}\n',
    ms: 4000,
    check: (run) => (run.out.length >= 5 && uses(run.source, /fuzzy/)) || 'Put print dice inside for i in 1..5 { }.',
  },
  {
    title: 'Your first game',
    text: [
      '`key "space" -> ...` does something when you press a key while the program runs.',
      'That is everything you need for a game. The Examples menu has more to play with, and `why score` tells you which lines changed it.',
    ],
    task: 'Make the space key add a point. Run it, click outside the code, and press space.',
    code: 'let score = 0\n\nwindow "Tap race" {\n  label "Score: {score}"\n}\n',
    solution: 'let score = 0\n\nwindow "Tap race" {\n  label "Score: {score}"\n}\n\nkey "space" -> score += 1\n',
    check: (run) => {
      run.key('space');
      return run.value('score') >= 1 || 'Add this under the window: key "space" -> score += 1';
    },
  },
];

// Returns { ok, message } for the learner's program.
export function grade(lesson, source) {
  const run = attempt(source, lesson.ms);
  if (run.error) return { ok: false, message: `Line ${run.error.line}: ${run.error.message}` };
  const result = lesson.check(run);
  if (run.error) return { ok: false, message: `Line ${run.error.line}: ${run.error.message}` };
  return result === true ? { ok: true, message: 'You did it.' } : { ok: false, message: result };
}
