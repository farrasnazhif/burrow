/** An error with the HTTP status the API returned, so the UI can check `error.status === 403` etc. */
export class DomainError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = new.target.name;
  }
}
