import { createApiClient } from "@orkide/api-client";
import type { Locale } from "@orkide/i18n";
import { CONTACT_BODY_MIN, TEXT_MAX } from "@orkide/validators/limits";
import type { ReactNode, SubmitEvent } from "react";
import { startTransition, useActionState, useEffect, useRef } from "react";

import type { ContactLabels } from "./labels.ts";
import { useTurnstile } from "./turnstile.ts";

interface ContactFormProps {
  readonly locale: Locale;
  readonly siteKey: string;
  readonly labels: ContactLabels;
}

/** Server-side problems keyed by field (RFC 9457 `issues`), plus a form-level message. */
interface FormState {
  readonly status: "idle" | "sent" | "failed";
  readonly message?: string;
  readonly fieldErrors?: Partial<Record<FieldName, string>>;
}

type FieldName = "name" | "email" | "body";

interface Problem {
  readonly title?: string;
  readonly issues?: readonly { message: string; path: (string | number)[] }[];
}

const toFieldErrors = (problem: Problem): FormState["fieldErrors"] =>
  Object.fromEntries(
    (problem.issues ?? []).map((issue) => [issue.path.join("."), issue.message])
  );

/**
 * Contact form island: the message pad beside the telephone. Constraint attributes mirror
 * `contactInputSchema`, so the browser validates (in the visitor's language) before anything is
 * sent; the API re-validates and answers with a localized RFC 9457 problem when something still
 * fails. Its state goes to the closest `[data-call]` (the outdoors), which the mailbox follows.
 */
export const ContactForm = ({ labels, locale, siteKey }: ContactFormProps) => {
  const pad = useRef<HTMLDivElement>(null);
  const {
    container: turnstileContainer,
    reset: resetTurnstile,
    token,
  } = useTurnstile(siteKey, locale);

  const [state, submit, pending] = useActionState<FormState, FormData>(
    async (_previous, form) => {
      const field = (name: FieldName) => String(form.get(name) ?? "").trim();
      const api = createApiClient(location.origin);
      const response = await api.api.contact.$post({
        json: {
          body: field("body"),
          email: field("email"),
          locale,
          name: field("name"),
          subject: null,
          turnstileToken: token ?? "",
        },
      });
      if (response.ok) {
        return { status: "sent" };
      }
      // Tokens are single-use: every failed attempt needs a fresh challenge.
      resetTurnstile();
      const problem: Problem = await response.json().catch(() => ({}));
      return {
        fieldErrors: toFieldErrors(problem),
        message: problem.title ?? labels.failed,
        status: "failed",
      };
    },
    { status: "idle" }
  );

  useEffect(() => {
    const bench = pad.current?.closest<HTMLElement>("[data-call]");
    if (bench) {
      bench.dataset.call = pending ? "dialling" : state.status;
    }
  }, [pending, state.status]);

  if (state.status === "sent") {
    return (
      <div ref={pad} className="o-pad">
        <div className="o-pad-sheet">
          <h2 ref={(heading) => heading?.focus()} tabIndex={-1}>
            {labels.successTitle}
          </h2>
          <p>{labels.successBody}</p>
        </div>
      </div>
    );
  }

  const submitLabel = (() => {
    if (pending) {
      return labels.sending;
    }
    return token ? labels.submit : labels.verifying;
  })();

  // `onSubmit` rather than `<form action>`: a server-rendered action makes React inline a replay
  // script, which the hashed Content-Security-Policy (rightly) blocks.
  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  };

  const field = (
    name: FieldName,
    label: ReactNode,
    control: (props: {
      "aria-describedby"?: string;
      "aria-invalid"?: true;
      id: string;
      name: FieldName;
    }) => ReactNode
  ) => {
    const error = state.fieldErrors?.[name];
    const id = `contact-${name}`;
    return (
      <div className="o-pad-row">
        <label htmlFor={id}>{label}</label>
        {control({
          "aria-describedby": error ? `${id}-error` : undefined,
          "aria-invalid": error ? true : undefined,
          id,
          name,
        })}
        {error ? (
          <p id={`${id}-error`} role="alert" className="o-error">
            {error}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div ref={pad} className="o-pad">
      <form onSubmit={onSubmit} className="grid gap-5">
        <div className="o-pad-sheet">
          <p className="o-pad-head">
            <b>{labels.slip}</b>
            <span>{labels.for}</span>
          </p>
          {field(
            "name",
            <>
              {labels.from}
              <span className="sr-only"> ({labels.name})</span>
            </>,
            (props) => (
              <input
                {...props}
                autoComplete="name"
                required
                maxLength={TEXT_MAX.contactName}
              />
            )
          )}
          {field(
            "email",
            <>
              {labels.replyTo}
              <span className="sr-only"> ({labels.email})</span>
            </>,
            (props) => (
              <input
                {...props}
                type="email"
                autoComplete="email"
                required
                maxLength={TEXT_MAX.email}
              />
            )
          )}
          {field("body", labels.body, (props) => (
            <textarea
              {...props}
              required
              minLength={CONTACT_BODY_MIN}
              maxLength={TEXT_MAX.contactBody}
              rows={6}
            />
          ))}
          {state.status === "failed" && state.message ? (
            <p role="alert" className="o-error">
              {state.message}
            </p>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="submit"
            disabled={pending || !token}
            className="o-key o-key-lg o-key-signal"
          >
            {submitLabel}
          </button>
          {/* A challenge, when Turnstile shows one, lies over the send key (disabled until it is
              solved) instead of pushing the garden down; it hides once there is a token. */}
          <div
            ref={turnstileContainer}
            className={`absolute inset-x-0 top-1/2 -translate-y-1/2${token ? " hidden" : ""}`}
          />
        </div>
      </form>
    </div>
  );
};

export default ContactForm;
