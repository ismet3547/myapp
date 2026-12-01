import { CatalogManager } from "@/components/catalog-manager";
export const metadata = { title:"Services" };
export default function Page({searchParams}:{searchParams:Promise<{new?:string;edit?:string;saved?:string}>}) { return <CatalogManager kind="service" searchParams={searchParams}/>; }
