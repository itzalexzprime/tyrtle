import { TyrtleError } from '../lang/errors.js';

export const createCell = (name, value, extra = {}) => ({ name, value, kind: 'plain', shells: [], history: [], ...extra });

export class Scope {
  constructor(parent = null) {
    this.parent = parent;
    this.cells = new Map();
  }

  find(name) {
    return this.cells.get(name) ?? this.parent?.find(name) ?? null;
  }

  need(name, line) {
    const cell = this.find(name);
    if (cell) return cell;
    throw new TyrtleError(`There is nothing called "${name}" yet. Make it with: let ${name} = ...`, line);
  }

  define(cell) {
    this.cells.set(cell.name, cell);
    return cell;
  }
}
