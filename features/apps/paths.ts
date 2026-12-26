/** Every screen was captured on the same phone. */
export const SCREEN_WIDTH = 1080;
export const SCREEN_HEIGHT = 2400;
/** The phone's pixel density: divide a capture by it for its on-screen size. */
export const DEVICE_SCALE = 2.625;

const ROOT = "/app-shots";

export const iconSrc = (app: string) => `${ROOT}/icons/${app}.webp`;
export const thumbSrc = (app: string, id: string) =>
  `${ROOT}/${app}/thumb/${id}.webp`;
export const fullSrc = (app: string, id: string) =>
  `${ROOT}/${app}/full/${id}.webp`;
export const elementSrc = (app: string, id: string) =>
  `${ROOT}/${app}/elements/${id}.webp`;
export const motionSrc = (app: string, id: string) =>
  `${ROOT}/${app}/motion/${id}.mp4`;
export const motionPosterSrc = (app: string, id: string) =>
  `${ROOT}/${app}/motion/${id}.webp`;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
