import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { deserializeIndex, type Index, type Passage, type SerializedIndex } from "./search";

/**
 * Corpus malikite (passages + index de recherche), chargé une fois par instance serveur.
 * Fichiers produits par scripts/build-fiqh-index.ts dans data/fiqh/.
 */
let loading: Promise<Index> | null = null;

export function getIndex(): Promise<Index> {
  if (!loading) {
    loading = (async () => {
      const dir = path.join(process.cwd(), "data", "fiqh");
      const [c, i] = await Promise.all([readFile(path.join(dir, "corpus.json.gz")), readFile(path.join(dir, "index.json.gz"))]);
      const passages = JSON.parse(gunzipSync(c).toString("utf8")) as Passage[];
      const ser = JSON.parse(gunzipSync(i).toString("utf8")) as SerializedIndex;
      return deserializeIndex(passages, ser);
    })().catch((e) => { loading = null; throw e; });
  }
  return loading;
}
