import { useId, useRef, useState } from "react";
import { PortfolioDialog } from "@/components/portfolio-dialog";
import { CONTACT_EMAIL } from "@/lib/site";
import { IconArrowUpRight, IconEnvelope, IconXmark } from "@/lib/symbols-react";

const email = `mailto:${CONTACT_EMAIL}`;
const pill = (
  <>
    <IconEnvelope className="size-4 fill-current" aria-hidden="true" />
    Message
    <IconArrowUpRight
      className="size-3 fill-current motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
      aria-hidden="true"
    />
  </>
);

export function MessageButton() {
  const trigger = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const titleId = useId();
  const fieldId = useId();
  const empty = !message.trim();
  const query = new URLSearchParams({ body: message.replace(/\n/g, "\r\n") }).toString().replaceAll("+", "%20");

  return (
    <>
      <a
        ref={trigger}
        href={email}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="message-trigger group inline-flex items-center gap-2 rounded-full border border-black bg-black px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors duration-150 hover:bg-black/85 dark:border-white dark:bg-white dark:text-black dark:hover:bg-white/90 motion-safe:active:scale-[0.98]"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !window.HTMLDialogElement) return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        {pill}
      </a>
      {open ? (
        <PortfolioDialog trigger={trigger} labelledBy={titleId} onClosed={() => setOpen(false)} pill={pill}>
          {(dismiss) => (
            <div className="relative p-5 sm:p-6">
              <label id={titleId} htmlFor={fieldId} className="flex items-center gap-2 font-medium">
                <IconEnvelope className="size-4 fill-current" aria-hidden="true" />
                Message
              </label>
              <textarea
                id={fieldId}
                name="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Hi Jeremy, …"
                autoComplete="off"
                aria-describedby={`${fieldId}-hint`}
                className="my-4 block w-full resize-none rounded-xl border bg-background p-3 text-base placeholder:text-muted-foreground focus:border-ring focus:outline-2 focus:outline-ring/25"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 max-[370px]:gap-2">
                <p className="text-sm text-muted-foreground" id={`${fieldId}-hint`}>
                  Opens in your mail app.<br />
                  <a href={email} className="underline-offset-2 hover:underline">{CONTACT_EMAIL}</a>
                </p>
                <a
                  role="link"
                  aria-disabled={empty}
                  href={empty ? undefined : `${email}?${query}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-black px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-black/85 dark:bg-white dark:text-black dark:hover:bg-white/90 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 max-[370px]:w-full"
                >
                  Open email
                  <IconArrowUpRight className="size-3 fill-current" aria-hidden="true" />
                </a>
              </div>
              <button
                type="button"
                aria-label="Close message"
                onClick={dismiss}
                className="absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground sm:top-3.5 sm:right-3.5"
              >
                <IconXmark className="size-3 fill-current" aria-hidden="true" />
              </button>
            </div>
          )}
        </PortfolioDialog>
      ) : null}
    </>
  );
}
