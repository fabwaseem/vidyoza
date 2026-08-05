import type { Metadata } from "next";
import { HistoryList } from "@/components/downloader/HistoryList";

export const metadata: Metadata = {
  title: "Download history",
  description: "Your recent downloads, stored privately in this browser.",
};

export default function DownloadsPage() {
  return <HistoryList />;
}
