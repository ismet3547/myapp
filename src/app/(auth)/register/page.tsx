import { AuthPanel } from "@/components/auth-panel";
export const metadata = { title: "Get started" };
export default async function Page({ searchParams }: { searchParams: Promise<{ username?: string }> }) {
  return <AuthPanel mode="register" username={(await searchParams).username} />;
}
