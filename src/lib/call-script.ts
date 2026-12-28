// What the AI says on a phone call, and what each reply means. Plain code with
// no browser or network, so every path is easy to follow. It's a fixed script,
// not a language model. The rules:
//
// - The first sentence says it's an AI.
// - Nothing is saved until the answer has been read back and they've said yes.
//   What's saved is exactly what was read back.
// - Out of stock can never be held.
// - Three silences in a row end the call.
import type { StockLevel } from "@/lib/types";

export const HOLD_MINUTES = 30;
export const MAX_CALL_SECONDS = 180;
const MAX_SILENCES = 3;

export type Reply = "yes" | "no" | "low";

export interface Answer {
  level: StockLevel;
  hold: boolean;
}

/** Where the call has got to: the question they're being asked right now. */
export type Question =
  | { asking: "stock" }
  | { asking: "hold"; level: "in_stock" | "low" }
  | { asking: "read-back"; answer: Answer };

export type EndReason = "saved" | "no_answer" | "time_limit" | "hung_up";

/** What happens after a reply: another question, or the end of the call. */
export type Turn = { say: string; next: Question } | { say: string; end: EndReason; save?: Answer };

/** The replies that make sense for each question, in the order to show them. */
export const REPLIES: Record<Question["asking"], { reply: Reply; label: string }[]> = {
  stock: [
    { reply: "yes", label: "Yes, we have it" },
    { reply: "low", label: "Running low" },
    { reply: "no", label: "No, we're out" },
  ],
  hold: [
    { reply: "yes", label: "Yes, we'll hold one" },
    { reply: "no", label: "No, we can't" },
  ],
  "read-back": [
    { reply: "yes", label: "Yes, that's right" },
    { reply: "no", label: "No, that's wrong" },
  ],
};

export function openingLine(medicine: string): string {
  return (
    "Hi, this is an AI assistant calling for NearShelf, on behalf of a nearby pharmacy. " +
    `They're looking for ${medicine}. Do you have it in stock?`
  );
}

function readBack(medicine: string, { level, hold }: Answer): string {
  if (level === "out_of_stock") {
    return `Just to check: you don't have ${medicine} in stock at the moment. Is that right?`;
  }
  const low = level === "low";
  const have = low
    ? `you have ${medicine}, but you're running low`
    : `you have ${medicine} in stock`;
  const holding = hold
    ? `, and you'll hold one for ${HOLD_MINUTES} minutes`
    : `, ${low ? "and" : "but"} you can't hold one for us`;
  return `Just to check: ${have}${holding}. Is that right?`;
}

function check(medicine: string, answer: Answer): Turn {
  return { say: readBack(medicine, answer), next: { asking: "read-back", answer } };
}

/** They answered the current question. */
export function answered(medicine: string, question: Question, reply: Reply): Turn {
  switch (question.asking) {
    case "stock":
      if (reply === "no") return check(medicine, { level: "out_of_stock", hold: false });
      return {
        say: `Great. Could you hold one for them for ${HOLD_MINUTES} minutes?`,
        next: { asking: "hold", level: reply === "low" ? "low" : "in_stock" },
      };
    case "hold":
      return check(medicine, { level: question.level, hold: reply === "yes" });
    case "read-back":
      if (reply === "yes") {
        return {
          say: "Thank you, that's really helpful. Goodbye.",
          end: "saved",
          save: question.answer,
        };
      }
      // They changed their mind, so start again: nothing has been saved.
      return {
        say: `Sorry about that. Do you have ${medicine} in stock?`,
        next: { asking: "stock" },
      };
  }
}

/** Nobody has spoken for a while. `silences` counts this one. */
export function wentQuiet(medicine: string, question: Question, silences: number): Turn {
  if (silences >= MAX_SILENCES) {
    return { say: "I'll try another time. Goodbye.", end: "no_answer" };
  }
  const again: Record<Question["asking"], string> = {
    stock: `Do you have ${medicine} in stock?`,
    hold: `Could you hold one for ${HOLD_MINUTES} minutes?`,
    "read-back": question.asking === "read-back" ? readBack(medicine, question.answer) : "",
  };
  return { say: `Are you still there? ${again[question.asking]}`, next: question };
}

export function outOfTime(): Turn {
  return {
    say: "I'm sorry, I need to end the call now. Thank you for your time. Goodbye.",
    end: "time_limit",
  };
}
