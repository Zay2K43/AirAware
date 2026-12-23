import { HomeScreen } from "@/components/home-screen";
import type { Language } from "@/lib/language";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  return <HomeScreen lang={(await params).lang as Language} />;
}
