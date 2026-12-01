import { imageSrc, imageWidths, type ImageWidth } from "@/lib/brand";

export function Picture({ id, alt, width = 640, sizes = "(max-width: 700px) 33vw, 380px", eager = false, preview = false }: {
  id: string; alt: string; width?: ImageWidth; sizes?: string; eager?: boolean; preview?: boolean;
}) {
  const src = preview ? "/api/uploads/" + id + "/preview" : imageSrc(id, width);
  const srcSet = preview ? undefined : imageWidths.map((size) => imageSrc(id, size) + " " + size + "w").join(", ");
  // The application image route checks publication before delivering each pre-sized derivative.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} srcSet={srcSet} sizes={preview ? undefined : sizes} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"} />;
}
