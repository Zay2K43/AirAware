import Link from "next/link";
import { SendToLanguage } from "./send-to-language";

export default function ChooseLanguagePage() {
  return (
    <main>
      <h1>AirAware</h1>
      <SendToLanguage />
      {/* These links still work if scripts are turned off. */}
      <ul>
        <li>
          <Link href="/en/">English</Link>
        </li>
        <li lang="es">
          <Link href="/es/">Español</Link>
        </li>
      </ul>
    </main>
  );
}
