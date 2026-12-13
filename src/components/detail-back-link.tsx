import { IconChevronLeft } from "@/lib/symbols-react";
import { cn } from "@/lib/utils";

export type DetailBackHref = "/writing" | "/supply";

type DetailBackLinkProps = {
  href: DetailBackHref;
  placement: "header" | "article";
  onClick?: () => void;
};

export function DetailBackLink({ href, placement, onClick }: DetailBackLinkProps) {
  return (
    <a
      href={href}
      aria-label={href === "/writing" ? "Back to Writing" : "Back to Supply"}
      className={cn(
        "group shrink-0 size-9 items-center justify-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
        placement === "header"
          ? "flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
          : "hidden md:mt-0.5 md:flex"
      )}
      onClick={onClick}
    >
      <IconChevronLeft
        className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform"
        aria-hidden="true"
      />
    </a>
  );
}
