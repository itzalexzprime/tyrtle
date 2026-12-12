// Programs and the data they store, kept in this browser.
const FILES = 'tyrtle.files';
const CURRENT = 'tyrtle.current';
const DATA = 'tyrtle.data';
const FIRST = 'my-first-game.tyr';
const MAX_DATA = 1000000;

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function createFiles({ starter, onError }) {
  let files = read(FILES, {});
  let data = read(DATA, {});
  if (!Object.keys(files).length) files = { [FIRST]: starter };
  let current = read(CURRENT, FIRST);
  if (!Object.hasOwn(files, current)) current = Object.keys(files)[0];

  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      onError('This browser would not save. Storage may be full or turned off.');
    }
  };
  const save = () => {
    write(FILES, files);
    write(CURRENT, current);
  };

  return {
    get names() {
      return Object.keys(files);
    },
    get current() {
      return current;
    },
    get source() {
      return files[current];
    },
    // Everything load("...") can see: your program files, then what programs stored.
    get visible() {
      return { ...files, ...data };
    },
    edit(source) {
      files = { ...files, [current]: source };
      save();
    },
    open(name) {
      if (!Object.hasOwn(files, name)) return;
      current = name;
      save();
    },
    // Opens `name`, creating it or replacing what is in it.
    put(name, source) {
      files = { ...files, [name]: source };
      current = name;
      save();
    },
    named(source) {
      return Object.keys(files).find((name) => files[name] === source);
    },
    add(wanted, source) {
      const base = wanted.replace(/\.tyr$/, '').trim() || 'untitled';
      let name = `${base}.tyr`;
      for (let i = 2; Object.hasOwn(files, name); i++) name = `${base}-${i}.tyr`;
      files = { ...files, [name]: source };
      current = name;
      save();
    },
    remove() {
      const { [current]: gone, ...rest } = files;
      files = Object.keys(rest).length ? rest : { [FIRST]: starter };
      current = Object.keys(files)[0];
      save();
    },
    store(name, value) {
      const { [name]: old, ...rest } = data;
      const next = value === undefined ? rest : { ...rest, [name]: value };
      if (value !== undefined && JSON.stringify(next).length > MAX_DATA) {
        onError('Program storage is full. Use storage.remove(name) to free some.');
        return;
      }
      data = next;
      write(DATA, data);
    },
  };
}
