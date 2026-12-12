export class TyrtleError extends Error {
  constructor(message, line) {
    super(message);
    this.name = 'TyrtleError';
    this.line = line;
  }
}
