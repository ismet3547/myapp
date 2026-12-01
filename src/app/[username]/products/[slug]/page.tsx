import { PublicDetail, detailMetadata, type DetailProps } from "@/components/public-detail";
export function generateMetadata({ params }: DetailProps) { return detailMetadata("product", params); }
export default function Page(props: DetailProps) { return <PublicDetail {...props} kind="product" />; }
