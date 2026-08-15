import type { VidyozaDesktopAPI } from "../../../preload";

declare global {
  interface Window {
    vidyoza: VidyozaDesktopAPI;
  }
}
