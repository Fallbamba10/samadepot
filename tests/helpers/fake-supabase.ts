// Faux client Supabase en mémoire pour les tests : couvre les appels utilisés par le code
// (select / insert / update, eq / in / gt / lte, limit / range, single / maybeSingle, count + head).
// Comme le vrai Supabase, une réponse ne dépasse jamais 1 000 lignes.
// Aucune requête réseau, aucune vraie base.

type Row = Record<string, any>;
type Tables = Record<string, Row[]>;
type Filter = (row: Row) => boolean;

class Query implements PromiseLike<{ data: any; error: any; count?: number | null }> {
  private filters: Filter[] = [];
  private op: "select" | "update" | "insert" = "select";
  private values: Row | Row[] | null = null;
  private returning = false;
  private countMode = false;
  private headOnly = false;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private window: [number, number] | null = null;
  private maxRows: number | null = null;

  constructor(private db: FakeSupabase, private table: string) {}

  select(_columns?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") {
      this.countMode = Boolean(opts?.count);
      this.headOnly = Boolean(opts?.head);
    } else {
      this.returning = true;
    }
    return this;
  }
  insert(values: Row | Row[]) {
    this.op = "insert";
    this.values = values;
    return this;
  }
  update(values: Row) {
    this.op = "update";
    this.values = values;
    return this;
  }
  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }
  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }
  gt(col: string, val: any) {
    this.filters.push((r) => r[col] > val);
    return this;
  }
  lte(col: string, val: any) {
    this.filters.push((r) => r[col] <= val);
    return this;
  }
  order() {
    return this;
  }
  limit(n: number) {
    this.maxRows = n;
    return this;
  }
  range(from: number, to: number) {
    this.window = [from, to];
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private run() {
    this.db.calls.push({ table: this.table, op: this.op, values: this.values });
    const failure = this.db.failures[`${this.table}.${this.op}`];
    if (failure) return { data: null, error: { message: failure } };

    const rows = (this.db.tables[this.table] ??= []);

    if (this.op === "insert") {
      const list = Array.isArray(this.values) ? this.values : [this.values!];
      rows.push(...list.map((v) => ({ ...v })));
      return this.shape(this.returning ? list : null);
    }

    const matched = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.op === "update") {
      matched.forEach((r) => Object.assign(r, this.values));
      return this.shape(this.returning ? matched.map((r) => ({ ...r })) : null);
    }

    if (this.countMode) {
      return { data: this.headOnly ? null : matched, error: null, count: matched.length };
    }
    let page = this.window ? matched.slice(this.window[0], this.window[1] + 1) : matched;
    if (this.maxRows !== null) page = page.slice(0, this.maxRows);
    // Comme PostgREST : jamais plus de 1 000 lignes par réponse
    page = page.slice(0, FakeSupabase.MAX_ROWS);
    return this.shape(page.map((r) => ({ ...r })));
  }

  private shape(data: Row[] | null) {
    if (this.mode === "many" || data === null) return { data, error: null };
    if (data.length === 0) {
      return this.mode === "single"
        ? { data: null, error: { message: "No rows found" } }
        : { data: null, error: null };
    }
    return { data: data[0], error: null };
  }

  then<T1 = any, T2 = never>(
    onFulfilled?: ((value: any) => T1 | PromiseLike<T1>) | null,
    onRejected?: ((reason: any) => T2 | PromiseLike<T2>) | null
  ) {
    return Promise.resolve()
      .then(() => this.run())
      .then(onFulfilled, onRejected);
  }
}

export class FakeSupabase {
  static MAX_ROWS = 1000;
  /** Historique des requêtes, pour vérifier ce qui a été écrit */
  calls: { table: string; op: string; values: unknown }[] = [];
  /** Forcer une erreur : failures["universities.update"] = "message" */
  failures: Record<string, string> = {};

  constructor(public tables: Tables = {}) {}

  from(table: string) {
    return new Query(this, table);
  }
}
