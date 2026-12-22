/** Absolute deadlines also expire correctly when process timers were suspended. */
export class ReconnectDeadlines {
  private deadlines = new Map<string, number>();
  constructor(private readonly now: () => number = Date.now) {}

  reserve(id: string) {
    this.deadlines.set(id, this.now() + 60_000);
  }

  remove(id: string) {
    this.deadlines.delete(id);
  }

  expire(): string[] {
    const now = this.now();
    const expired: string[] = [];
    for (const [id, deadline] of this.deadlines) {
      if (now >= deadline) {
        this.deadlines.delete(id);
        expired.push(id);
      }
    }
    return expired;
  }
}
