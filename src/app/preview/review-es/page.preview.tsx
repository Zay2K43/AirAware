import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import { fingerprint } from "../../../../shared/fingerprint";
import { Review, type Message } from "./review";

/** Where each group of messages appears, by the start of its name. */
const places: [string, string][] = [
  ["app.", "Top of every page"],
  ["banner.", "Banner on the test version"],
  ["safety.", "Under every answer and on every page. The most important sentence."],
  ["category.", "Name of the air quality category (EPA's Spanish terms)"],
  ["question.", "The three questions"],
  ["activity.", "Answer buttons for “What activity?”"],
  ["time.", "Start time choices"],
  ["choices.", "Screen reader name for the chosen plan"],
  ["headline.", "Large first line of the answer"],
  ["reason.", "Main problem, on the answer card"],
  ["panel.", "The “Better time” box"],
  ["note.", "Small note on the answer card"],
  ["adjust.", "Heading above the advice"],
  ["air.good", "Advice for the activity (air quality)"],
  ["air.moderate", "Advice for the activity (air quality)"],
  ["air.usg", "Advice for the activity (air quality)"],
  ["air.unhealthy", "Advice for the activity (air quality)"],
  ["air.veryUnhealthy", "Advice for the activity (air quality)"],
  ["air.hazardous", "Advice for the activity (air quality)"],
  ["air.", "Air quality details on the answer card"],
  ["heat.", "Advice for the activity (heat)"],
  ["data.", "Loading, data age and missing data"],
  ["state.", "When there are no hours left today"],
  ["reminder.", "The calendar reminder under the answer"],
  ["share.", "The share button at the bottom of the home page"],
  ["day.", "Choosing today or tomorrow"],
  ["why.", "“Why this answer?” under the advice"],
  ["rules.", "The Rules and sources page"],
  ["privacy.", "The Privacy page"],
];
const where = (key: string) => places.find(([start]) => key.startsWith(start))?.[1] ?? "Links and page names";

export default function ReviewSpanishPage() {
  const messages: Message[] = Object.entries(en).map(([key, english]) => {
    const entry = es[key as keyof typeof es] as { text: string; status: string; approval?: { fingerprint: string } };
    const code = fingerprint(english, entry.text);
    return { key, english, spanish: entry.text, where: where(key), approved: entry.approval?.fingerprint === code, fingerprint: code };
  });
  return (
    <main className="column">
      <h1>Spanish review</h1>
      <p>
        For each message, tick <strong>Approve</strong> or type a correction. Please check that the reader is always addressed as “usted” and that one
        idea always uses one word. Words in braces such as {"{time}"} must stay. When you finish, press <strong>Copy my review</strong> at the bottom and
        send the copied text. Nothing is sent by this page, and closing it loses your work.
      </p>
      <Review messages={messages} />
    </main>
  );
}
