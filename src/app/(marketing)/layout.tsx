import { MarketingFooter, MarketingHeader } from "@/components/marketing";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><MarketingHeader /><main id="main">{children}</main><MarketingFooter /></>;
}
