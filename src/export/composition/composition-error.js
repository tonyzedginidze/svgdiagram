// Raised for presentation choices a composition cannot honor, so callers can report them as request errors.
export class CompositionError extends RangeError {
  constructor(message) {
    super(message);
    this.name = "CompositionError";
    this.code = "composition_error";
  }
}
