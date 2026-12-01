import { AuthPanel } from "@/components/auth-panel";
export const metadata = { title: "Log in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ callback?: string }> }) {
  return <AuthPanel mode="login" callback={(await searchParams).callback} />;
}
