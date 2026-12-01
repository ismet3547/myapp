import { dashboardContext } from "@/lib/data";
import { pageData } from "@/lib/public-data";
import { appOrigin } from "@/lib/server-config";
import { PageHeading } from "@/components/ui";
import { AppearanceEditor } from "@/components/appearance-editor";
export const metadata={title:"Appearance"};
export default async function Page() {
  const {profile}=await dashboardContext();
  return <><PageHeading title="Appearance">Choose a theme, customize your sections, and see the changes as you work.</PageHeading>
    <AppearanceEditor data={await pageData(profile,1,"",true)} origin={appOrigin()}/></>;
}
