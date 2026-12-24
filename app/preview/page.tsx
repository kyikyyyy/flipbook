import type { Metadata } from "next";
import PreviewGallery from "@/components/PreviewGallery";

export const metadata: Metadata = {
  title: "Preview semua halaman — Birthday Scrapbook",
};

export default function PreviewPage() {
  return <PreviewGallery />;
}
