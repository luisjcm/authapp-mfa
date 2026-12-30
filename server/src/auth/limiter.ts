/** Cuenta fallos por clave (IP) dentro de una ventana de tiempo. Vive en memoria. */
export class FailureLimiter {
  private entries = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number,
  ) {}

  isBlocked(key: string): boolean {
    const entry = this.entries.get(key);
    if (!entry) return false;
    if (entry.resetAt <= this.now()) {
      this.entries.delete(key);
      return false;
    }
    return entry.count >= this.max;
  }

  fail(key: string): void {
    const entry = this.entries.get(key);
    if (entry && entry.resetAt > this.now()) entry.count += 1;
    else this.entries.set(key, { count: 1, resetAt: this.now() + this.windowMs });
  }

  reset(key: string): void {
    this.entries.delete(key);
  }
}
