import type { pageData } from "./public-data";
export type PageData = Awaited<ReturnType<typeof pageData>>;
