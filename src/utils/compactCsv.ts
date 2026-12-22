/*
 * Compact CSV tables (Dec 2026, after Prof. Bhat reported TMD freezing).
 * d3.csv turned ~320 MB of ATUS CSV into one JavaScript object per row with a separate
 * string for every cell, which needed about 1.8 GB of memory: too much for phones, iPads
 * and Safari, where the page froze. Here every column is stored as small integer codes into
 * a per-column list of distinct values, and each row is a tiny object whose properties are
 * getters on a shared prototype. Code keeps reading rows exactly as before (row.year,
 * row[col]) and gets the same strings d3 would have returned.
 */
type Codes = Uint8Array | Uint16Array | Uint32Array;

class Column {
  values: string[] = [];
  private index = new Map<string, number>();
  codes: Codes;
  constructor(capacity: number) { this.codes = new Uint8Array(capacity); }
  set(i: number, v: string) {
    let c = this.index.get(v);
    if (c === undefined) {
      c = this.values.length;
      this.values.push(v);
      this.index.set(v, c);
      if (c === 256 && this.codes instanceof Uint8Array) this.codes = Uint16Array.from(this.codes);
      else if (c === 65536 && this.codes instanceof Uint16Array) this.codes = Uint32Array.from(this.codes);
    }
    this.codes[i] = c;
  }
  done() { this.index = new Map(); }
}

export interface CompactTableOptions {
  /** drop rows whose value in this column is not numeric (header lines repeated inside a file) */
  numericColumn?: string;
}

/** Parse several CSV texts with the same header into one compact table of row objects. */
export function compactRows(texts: string[], opts: CompactTableOptions = {}): any[] {
  const firstLine = texts[0].slice(0, texts[0].indexOf("\n")).replace(/\r$/, "");
  const header = firstLine.split(",");
  const nc = header.length;
  // upper bound on rows: number of line breaks
  let capacity = 0;
  for (const t of texts) { let p = -1; while ((p = t.indexOf("\n", p + 1)) !== -1) capacity++; capacity++; }
  const cols = header.map(() => new Column(capacity));
  const check = opts.numericColumn !== undefined ? header.indexOf(opts.numericColumn) : -1;
  let n = 0;
  for (const t of texts) {
    let start = t.indexOf("\n") + 1; // skip this file's header
    const len = t.length;
    while (start < len) {
      let end = t.indexOf("\n", start);
      if (end === -1) end = len;
      let line = t.slice(start, end);
      if (line.charCodeAt(line.length - 1) === 13) line = line.slice(0, -1);
      start = end + 1;
      if (!line) continue;
      const cells = line.split(",");
      if (check >= 0 && isNaN(Number(cells[check]))) continue;
      for (let c = 0; c < nc; c++) cols[c].set(n, cells[c] === undefined ? "" : cells[c]);
      n++;
    }
  }
  cols.forEach((c) => c.done());

  // rows: tiny objects with the column names as getters on a shared prototype
  const proto: any = {};
  header.forEach((name, c) => {
    const col = cols[c];
    Object.defineProperty(proto, name, {
      enumerable: true,
      get(this: { $i: number }) { return col.values[col.codes[this.$i]]; },
      set(this: any, v: any) { Object.defineProperty(this, name, { value: v, writable: true, enumerable: true, configurable: true }); },
    });
  });
  const rows = new Array(n);
  for (let i = 0; i < n; i++) { const r = Object.create(proto); Object.defineProperty(r, "$i", { value: i }); rows[i] = r; }
  (rows as any).columns = header;
  return rows;
}

/** Fetch CSV files and return them as one compact table. */
export async function loadCompactCsv(urls: string[], opts: CompactTableOptions = {}): Promise<any[]> {
  const texts = await Promise.all(urls.map((u) => fetch(u).then((r) => {
    if (!r.ok) throw new Error(`${r.status} ${u}`);
    return r.text();
  })));
  return compactRows(texts, opts);
}
