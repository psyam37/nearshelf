"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { saveCallAnswer } from "@/app/requests/actions";
import { Icon, button } from "@/components/ui";
import { speak, startRinging, type Speech } from "@/lib/call-audio";
import {
  HOLD_MINUTES,
  MAX_CALL_SECONDS,
  REPLIES,
  answered,
  openingLine,
  outOfTime,
  wentQuiet,
  type Answer,
  type EndReason,
  type Question,
  type Reply,
  type Turn,
} from "@/lib/call-script";

// NearShelf's AI ringing a demo pharmacy about a request. The person at the
// screen plays the pharmacy that picks up: no real phone rings.

export interface CallRequest {
  requestId: string;
  pharmacyName: string;
  pharmacyPhone: string;
  medicine: string;
}

const StartCall = createContext<(request: CallRequest) => void>(() => {});

/**
 * Holds the phone. It sits above the list of requests, because saving an
 * answer changes that list, and the call has to carry on to its goodbye.
 */
export function PhoneCallProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<CallRequest | null>(null);
  const hangUp = useCallback(() => setRequest(null), []);
  // Next.js keeps pages you've left in memory, so end the call on the way out.
  useEffect(() => hangUp, [hangUp]);

  return (
    <StartCall value={setRequest}>
      {children}
      {request && <Phone key={request.requestId} request={request} onClose={hangUp} />}
    </StartCall>
  );
}

export function CallButton({ request }: { request: CallRequest }) {
  const startCall = use(StartCall);
  return (
    <button type="button" onClick={() => startCall(request)} className={button.small}>
      <Icon name="phone" className="h-3.5 w-3.5" />
      Call {request.pharmacyName}
    </button>
  );
}

const RINGS_FOR_MS = 30_000;
// Longer than on a real call: someone may be talking a colleague through it.
const QUIET_AFTER_MS = 25_000;

type Phase = "ringing" | "talking" | "ended";
type Line = { who: "agent" | "pharmacy"; text: string };
type Saved = { status: "saving" } | { status: "saved"; state: string } | Failed;
type Failed = { status: "failed"; message: string };

function Phone({ request, onClose }: { request: CallRequest; onClose: () => void }) {
  const { medicine, pharmacyName } = request;
  const [phase, setPhase] = useState<Phase>("ringing");
  const [question, setQuestion] = useState<Question>({ asking: "stock" });
  const [lines, setLines] = useState<Line[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [silences, setSilences] = useState(0);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [, startSaving] = useTransition();

  const dialog = useRef<HTMLDialogElement>(null);
  const speech = useRef<Speech | null>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      speech.current?.stop();
      element?.close();
    };
  }, []);

  useEffect(() => {
    if (phase !== "ringing") return;
    const stopRinging = soundOn ? startRinging() : undefined;
    return stopRinging;
  }, [phase, soundOn]);

  useEffect(() => {
    if (phase !== "ringing") return;
    const timer = setTimeout(() => finish("no_answer"), RINGS_FOR_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // Each new screen or question starts on its main button, for keyboards.
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("[data-start]")?.focus();
  }, [phase, question.asking]);

  // Keep the newest line in view.
  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight });
  }, [lines]);

  function finish(reason: EndReason) {
    setEndReason(reason);
    setPhase("ended");
  }

  function say(text: string, then?: () => void) {
    speech.current?.stop();
    setLines((all) => [...all, { who: "agent", text }]);
    setSpeaking(true);
    speech.current = speak(text, soundOn, () => {
      setSpeaking(false);
      then?.();
    });
  }

  function carryOut(turn: Turn) {
    if ("next" in turn) {
      setQuestion(turn.next);
      say(turn.say);
      return;
    }
    if (turn.save) save(turn.save);
    say(turn.say, () => finish(turn.end));
  }

  function save(toSave: Answer) {
    setAnswer(toSave);
    setSaved({ status: "saving" });
    startSaving(async () => {
      try {
        const result = await saveCallAnswer({ requestId: request.requestId, ...toSave });
        setSaved(
          result.ok
            ? { status: "saved", state: result.state }
            : { status: "failed", message: result.message },
        );
      } catch {
        setSaved({ status: "failed", message: "Couldn't reach NearShelf. Try again." });
      }
    });
  }

  function pickUp() {
    setPhase("talking");
    say(openingLine(medicine));
  }

  function reply(choice: Reply, label: string) {
    // They have to hear the question first, above all the read-back.
    if (speaking || saved) return;
    setSilences(0);
    setLines((all) => [...all, { who: "pharmacy", text: label }]);
    carryOut(answered(medicine, question, choice));
  }

  function hangUp() {
    speech.current?.stop();
    setSpeaking(false);
    finish(saved ? "saved" : "hung_up");
  }

  function toggleSound() {
    if (soundOn) speech.current?.skip();
    setSoundOn(!soundOn);
  }

  const listening = phase === "talking" && !speaking && !saved;
  useTimeout(listening ? QUIET_AFTER_MS : null, () => {
    setSilences(silences + 1);
    carryOut(wentQuiet(medicine, question, silences + 1));
  });
  useTimeout(phase === "talking" && !saved ? MAX_CALL_SECONDS * 1000 : null, () => {
    carryOut(outOfTime());
  });

  return (
    <dialog
      ref={dialog}
      aria-labelledby="call-title"
      // Esc hangs up. (Browsers can also close it themselves.)
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      className="phone-call m-auto w-[calc(100%-2rem)] max-w-sm rounded-[1.75rem] border border-line bg-surface p-0 text-ink shadow-lift"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
            Demo call
          </span>
          {phase !== "ended" && (
            <button type="button" onClick={toggleSound} className={button.small}>
              {soundOn ? "Mute" : "Unmute"}
            </button>
          )}
        </div>

        {phase === "ringing" && (
          <div className="pt-8 text-center">
            <span className="phone-ring mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-700 text-white dark:bg-brand-600">
              <Icon name="phone" className="h-8 w-8" />
            </span>
            <h2 id="call-title" className="mt-7 text-xl font-semibold tracking-tight">
              Ringing {pharmacyName}
            </h2>
            <p className="mt-2 text-sm text-muted">
              You play the pharmacy that picks up. No real phone rings.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => finish("no_answer")}
                className={button.secondary}
              >
                Don&apos;t answer
              </button>
              <button type="button" data-start onClick={pickUp} className={button.primary}>
                <Icon name="phone" className="h-4 w-4" />
                Answer
              </button>
            </div>
          </div>
        )}

        {phase === "talking" && (
          <>
            <div className="mt-4 flex items-center gap-3">
              <span className="voice-bars" data-speaking={speaking || undefined} aria-hidden>
                <i />
                <i />
                <i />
                <i />
              </span>
              <div className="min-w-0">
                <h2 id="call-title" className="leading-snug font-semibold">
                  You&apos;re {pharmacyName}
                </h2>
                <p className="text-sm text-muted">
                  {saved ? "Saving the answer" : speaking ? "AI speaking" : "Your turn to answer"}
                </p>
              </div>
            </div>
            <div
              ref={transcript}
              role="log"
              aria-label="What's been said"
              tabIndex={0}
              className="mt-4 min-h-32 flex-1 space-y-2 overflow-y-auto overscroll-contain rounded-2xl bg-surface-2 p-3 text-sm"
            >
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={`pop flex ${line.who === "pharmacy" ? "justify-end" : "justify-start"}`}
                >
                  <p
                    className={`max-w-[88%] rounded-2xl px-3 py-2 ${
                      line.who === "pharmacy"
                        ? "bg-brand-700 text-white dark:bg-brand-600"
                        : "border border-line bg-surface"
                    }`}
                  >
                    <span className="sr-only">
                      {line.who === "pharmacy" ? "You said: " : "AI said: "}
                    </span>
                    {line.text}
                  </p>
                </div>
              ))}
            </div>
            {/* aria-disabled, not disabled, so keyboard focus isn't lost while the AI speaks. */}
            <div className="mt-4 grid gap-2">
              {REPLIES[question.asking].map(({ reply: choice, label }, i) => (
                <button
                  key={choice}
                  type="button"
                  data-start={i === 0 || undefined}
                  aria-disabled={!listening}
                  onClick={() => reply(choice, label)}
                  className={`${button.secondary} aria-disabled:cursor-default aria-disabled:text-muted`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={hangUp}
                className="press rounded-xl px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950"
              >
                Hang up
              </button>
            </div>
          </>
        )}

        {phase === "ended" && (
          <Result
            request={request}
            reason={endReason}
            answer={answer}
            saved={saved}
            onClose={onClose}
          />
        )}
      </div>
    </dialog>
  );
}

function Result({
  request: { pharmacyName, pharmacyPhone },
  reason,
  answer,
  saved,
  onClose,
}: {
  request: CallRequest;
  reason: EndReason | null;
  answer: Answer | null;
  saved: Saved | null;
  onClose: () => void;
}) {
  const good = saved?.status === "saved" && saved.state === "held";
  return (
    <div role="status" className="pt-7 text-center">
      <span
        className={`pop mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
          good ? "bg-brand-700 text-white dark:bg-brand-600" : "bg-surface-2 text-muted"
        }`}
      >
        <Icon name={good ? "check" : "phone"} className="h-6 w-6" />
      </span>
      <h2 id="call-title" className="mt-5 text-xl font-semibold tracking-tight">
        {title()}
      </h2>
      <p className="mt-2 text-sm text-muted">{details()}</p>
      <button
        type="button"
        data-start
        onClick={onClose}
        className={`${button.primary} mt-7 w-full`}
      >
        Back to requests
      </button>
    </div>
  );

  function title(): string {
    if (saved?.status === "saving") return "Saving the answer";
    if (saved?.status === "failed") return "The answer wasn't saved";
    if (good) return `Held for ${HOLD_MINUTES} minutes`;
    if (answer) return answer.level === "out_of_stock" ? "Not in stock" : "In stock, but not held";
    return reason === "no_answer" ? "No answer" : "The call ended early";
  }

  function details(): string {
    if (saved?.status === "saving") return "Just a moment.";
    if (saved?.status === "failed") return saved.message;
    const low = answer?.level === "low" ? " They're running low." : "";
    if (good) return `${pharmacyName} has it and is holding one for your patient.${low}`;
    if (answer?.level === "out_of_stock") return `${pharmacyName} doesn't have it at the moment.`;
    if (answer) {
      return `${pharmacyName} has it but couldn't hold one.${low} Ring them on ${pharmacyPhone} to arrange it.`;
    }
    return "Nothing was saved, and the request is still waiting.";
  }
}

/** Runs `callback` once after `ms`. Changing `ms` starts again; null stops it. */
function useTimeout(ms: number | null, callback: () => void) {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    if (ms === null) return;
    const timer = setTimeout(() => latest.current(), ms);
    return () => clearTimeout(timer);
  }, [ms]);
}
