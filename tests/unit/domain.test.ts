import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { reservedUsernames } from "../../src/lib/brand";
import { bookingActions, httpsUrl, phoneSchema, priceLabel, priceToMinor, readableAccent, safeNext, slugBase, usernameSchema } from "../../src/lib/domain";
import { inquirySchema } from "../../src/lib/inquiry-schema";

describe("professional page identity", () => {
  it("normalizes case and accepts the supported username alphabet", () => {
    expect(usernameSchema.parse("  Studio_42-NYC  ")).toBe("studio_42-nyc");
    for (const invalid of ["ab","x".repeat(31),"home/else","naïve","a b"]) expect(usernameSchema.safeParse(invalid).success).toBe(false);
  });

  it("reserves every static top-level route and administrative namespace", () => {
    function topLevel(directory: string): string[] {
      return readdirSync(directory).flatMap((name) => {
        const path = join(directory,name);
        if (!statSync(path).isDirectory() || name.startsWith("[")) return [];
        return name.startsWith("(") ? topLevel(path) : [name];
      });
    }
    for (const name of topLevel("src/app")) expect(reservedUsernames.has(name), name).toBe(true);
    for (const name of reservedUsernames) expect(usernameSchema.safeParse(name.toUpperCase()).success).toBe(false);
  });

  it("uses stable path-safe slugs for accented and non-Latin names", () => {
    expect(slugBase("  Café & Stone / II ")).toBe("cafe-stone-ii");
    expect(slugBase("工房")).toBe("item");
    expect(slugBase("a".repeat(65)+"-a")).toHaveLength(64);
  });
});

describe("public input validation", () => {
  it("keeps prices in integer minor units and uses currency precision", () => {
    expect(priceToMinor("19.95","USD")).toBe(1995);
    expect(priceLabel(1995,"USD","starting")).toBe("From $19.95");
    expect(priceToMinor("500","JPY")).toBe(500);
    expect(priceToMinor("2.125","KWD")).toBe(2125);
    expect(priceToMinor("5.01","JPY")).toBe(null);
    expect(priceToMinor("1e8","USD")).toBe(null);
    expect(priceLabel(null,"USD","quote")).toBe("Custom quote");
  });

  it("checks external links and internal callback destinations", () => {
    expect(httpsUrl.safeParse("https://example.com/shop").success).toBe(true);
    for (const url of ["javascript:alert(1)","data:text/html,test","http://site.test","https://a:b@site.test","//site.test"]) expect(httpsUrl.safeParse(url).success).toBe(false);
    expect(safeNext("/dashboard/profile")).toBe("/dashboard/profile");
    expect(safeNext("//example.test")).toBe("/dashboard");
    expect(safeNext("/dashboard/../../outside")).toBe("/dashboard");
    expect(phoneSchema.safeParse("+14155552671").success).toBe(true);
  });

  it("requires consent and booking context before submission", () => {
    const contact = { profile_id:crypto.randomUUID(),kind:"contact",name:"Casey Fields",email:"Casey@example.test",message:"Hello.",consent:true };
    expect(inquirySchema.parse(contact).email).toBe("casey@example.test");
    expect(inquirySchema.safeParse({...contact,consent:false}).success).toBe(false);
    expect(inquirySchema.safeParse({...contact,message:""}).success).toBe(false);
    expect(inquirySchema.safeParse({...contact,kind:"booking"}).success).toBe(false);
    expect(inquirySchema.safeParse({...contact,kind:"booking",service_id:crypto.randomUUID(),preferred_date:"2026-12-02",preferred_time:""}).success).toBe(true);
    expect(inquirySchema.safeParse({...contact,company_url:"automated"}).success).toBe(false);
  });

  it("exposes booking actions only for valid states", () => {
    expect(bookingActions.pending).toContain("accept");
    expect(bookingActions.accepted).toEqual(["cancel","complete"]);
    expect(bookingActions.cancelled).toEqual(["archive"]);
  });

  it("chooses legible foregrounds and link colors", () => {
    expect(readableAccent("#ffffff",false)).toEqual({accent:"#ffffff",foreground:"#000000",link:"#18181b"});
    expect(readableAccent("#000000",true)).toEqual({accent:"#000000",foreground:"#ffffff",link:"#ededed"});
  });
});
