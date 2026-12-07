import { unclobber } from "../../src/engine/extract.ts";
/** The page's document, read past anything the page named to get in the way. */
export const dom: Document = unclobber(document, HTMLDocument.prototype);
