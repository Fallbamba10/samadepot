// Lecture paginée pour Supabase (PostgREST renvoie au plus 1 000 lignes par requête).

const PAGE = 1000;
const ID_CHUNK = 150; // identifiants par filtre .in() (longueur d'URL)

type PageResult<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

const chunks = <T,>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/** Lit toutes les lignes d'une requête, page par page (sinon Supabase s'arrête à 1 000) */
export async function fetchAll<T>(build: (from: number, to: number) => PageResult<T>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

/** Même chose pour un filtre sur une longue liste d'identifiants */
export async function fetchAllIn<T>(ids: string[], build: (chunk: string[], from: number, to: number) => PageResult<T>) {
  const rows: T[] = [];
  for (const chunk of chunks([...new Set(ids)], ID_CHUNK)) {
    rows.push(...(await fetchAll<T>((from, to) => build(chunk, from, to))));
  }
  return rows;
}
