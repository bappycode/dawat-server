import { z } from "zod";

// Photos we accept: our uploads (ImgBB) and the demo data photos (Unsplash).
// The web app's next/image only loads photos from these same hosts.
export const allowedImageHosts = ["i.ibb.co", "images.unsplash.com"];

// One photo link. It must be a normal https address on an allowed host.
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500, "Photo link is too long")
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && allowedImageHosts.includes(url.hostname);
      } catch {
        return false; // not a web address at all
      }
    },
    { message: "Photo must be an https link from an allowed image host" },
  );
