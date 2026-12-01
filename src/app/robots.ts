import type { MetadataRoute } from "next";
import { appOrigin } from "@/lib/server-config";
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:"*",allow:"/",disallow:["/admin","/dashboard","/onboarding","/auth","/login","/register","/forgot-password","/reset-password","/api/internal","/api/uploads"]},sitemap:appOrigin()+"/sitemap.xml"};
}
