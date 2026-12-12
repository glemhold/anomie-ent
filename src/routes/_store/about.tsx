import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { useSettings } from "@/lib/store";
import { AboutContent } from "@/components/store/info-content";
import { StoreVideo } from "@/components/store/store-media";

export const Route = createFileRoute("/_store/about")({ head: () => pageHead("About — ANOMIE", "Learn about ANOMIE, an independent streetwear brand."), component: About });
function About() {
  const { data: settings = {} } = useSettings();
  return <><AboutContent settings={settings} /><StoreVideo url={settings["video_url"]} placement={settings["video_placement"]} activePlacement="about" /></>;
}
