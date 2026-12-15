import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DetailBackLink, type DetailBackHref } from "@/components/detail-back-link";
import {
  IconHouse,
  IconHouseFill,
  IconPhotoStack,
  IconPhotoStackFill,
  IconAirpodsProLeft,
  IconXLogo,
  IconLine3Horizontal,
  IconXmark,
  IconLinkedinLogo,
  IconInstagramLogo,
  IconBriefcase,
  IconBriefcaseFill,
  IconPencilLine,
  IconTshirt,
  IconTshirtFill,
  IconEnvelope,
  IconGithubLogo,
} from "@/lib/symbols-react";
import { usePathname } from "@/lib/pathname-sync";

type NavItem = {
  label: string;
  href: string;
  external?: boolean;
  icon?: React.ElementType;
  iconActive?: React.ElementType;
};

function WritingIcon({ className }: { className: string }) {
  return (
    <svg
      className={`${className} text-foreground`}
      viewBox="0 0 21.5708 18.1761"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.85"
    >
      <path d="M1.8 16.4 2.5 14 14.65 1.85a1.2 1.2 0 0 1 1.7 1.7L4.2 15.7ZM13.15 3.35l1.7 1.7" />
      <path d="M6.45 16.07h12.7" strokeWidth="1.4" />
    </svg>
  );
}

function WritingIconActive({ className }: { className: string }) {
  return (
    <IconPencilLine
      className={`${className} text-black dark:text-white`}
      aria-hidden="true"
      fill="currentColor"
    />
  );
}

function MusicIcon({ className }: { className: string }) {
  return (
    <svg
      className={`${className} text-foreground`}
      viewBox="0 0 18.73 25.68"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13.76 6.14C12.76 3.08 9.45.8 5.87.83 2.92.86.83 2.83.83 5.91c0 3.18 2.2 5.7 5.02 6.91v10.7c0 .88.46 1.33 1.35 1.33h.53c.86 0 1.32-.45 1.32-1.33v-9.93" />
      <path d="M13.31 15.08c2.45 0 4.59-2.1 4.59-4.72 0-2.34-1.64-4.22-4.14-4.22-2.77 0-5.14 2.45-5.14 5.14 0 2.31 1.9 3.8 4.69 3.8Z" />
      <path d="m3.94 4.3 1.77 1.47m8.04 6.8 1.55-1.91" />
    </svg>
  );
}

function MusicIconActive({ className }: { className: string }) {
  return <IconAirpodsProLeft className={className} aria-hidden="true" fill="currentColor" />;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", icon: IconHouse, iconActive: IconHouseFill },
  {
    label: "Agency",
    href: "/agency",
    icon: IconBriefcase,
    iconActive: IconBriefcaseFill,
  },
  { label: "Supply", href: "/supply", icon: IconTshirt, iconActive: IconTshirtFill },
  { label: "Writing", href: "/writing", icon: WritingIcon, iconActive: WritingIconActive },
  {
    label: "Gallery",
    href: "/gallery",
    icon: IconPhotoStack,
    iconActive: IconPhotoStackFill,
  },
  { label: "Music", href: "/music", icon: MusicIcon, iconActive: MusicIconActive },
];

const SOCIAL_ITEMS: NavItem[] = [
  { label: "Email", href: "mailto:prive@jeremybosma.nl", external: true, icon: IconEnvelope },
  { label: "GitHub", href: "https://github.com/jeremybosma", external: true, icon: IconGithubLogo },
  { label: "X", href: "https://x.com/jeremybosma_", external: true, icon: IconXLogo },
  {
    label: "Instagram",
    href: "https://instagram.com/jeremybosma_",
    external: true,
    icon: IconInstagramLogo,
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/jeremybosma",
    external: true,
    icon: IconLinkedinLogo,
  },
];

function NavLink({
  item,
  pathname,
  onClick,
}: {
  item: NavItem;
  pathname?: string;
  onClick?: () => void;
}) {
  const isActive = !item.external && pathname === item.href;
  const isWritingPost = item.href === "/writing" && pathname?.startsWith("/writing/");
  const linkClasses = `flex items-center gap-3 py-2 text-base font-medium transition-all active:scale-98 duration-100  ${
    isActive
      ? "text-black dark:text-white"
      : "text-muted-foreground hover:text-black dark:hover:text-white"
  }`;

  const content = (
    <>
      {item.icon && (
        <span className="inline-flex">
          {(isActive || isWritingPost) && item.iconActive ? (
            <item.iconActive className="w-5 h-5" />
          ) : (
            <item.icon className="w-5 h-5" />
          )}
        </span>
      )}
      {item.label}
    </>
  );

  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClasses}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  return (
    <a
      href={item.href}
      className={linkClasses}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
    >
      {content}
    </a>
  );
}

type NavigationProps = {
  pathname?: string;
  backHref?: DetailBackHref;
};

export default function Navigation({ pathname: pathnameProp, backHref }: NavigationProps) {
  const pathname = usePathname(pathnameProp);
  const [isOpen, setIsOpen] = React.useState(false);
  const [animateToggle, setAnimateToggle] = React.useState(true);
  const reduceMotion = useReducedMotion();
  const menuId = React.useId();
  const toggleButton = React.useRef<HTMLButtonElement>(null);
  const animateMenu = animateToggle && !reduceMotion;

  return (
    <>
      <nav className="hidden md:flex flex-col justify-between h-full">
        <div className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </div>
        <div className="flex flex-col gap-1">
          {SOCIAL_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </div>
      </nav>

      <div className="flex flex-wrap items-center md:hidden" onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.preventDefault();
        setAnimateToggle(false);
        setIsOpen(false);
        toggleButton.current?.focus();
      }}>
        {backHref ? (
          <DetailBackLink
            href={backHref}
            placement="header"
            onClick={() => setIsOpen(false)}
          />
        ) : null}
        <button
          ref={toggleButton}
          type="button"
          onClick={(event) => {
            setAnimateToggle(event.detail > 0);
            setIsOpen((current) => !current);
          }}
          className="nav-toggle-button ml-auto flex items-center gap-2 rounded-lg py-2 text-base font-medium text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring dark:text-white"
          data-animate={animateMenu}
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
          aria-label="Toggle navigation menu"
        >
          <span className="nav-toggle-icon" data-open={isOpen} aria-hidden="true">
            <span className="nav-toggle-glyph nav-toggle-glyph--menu"><IconLine3Horizontal className="size-5" /></span>
            <span className="nav-toggle-glyph nav-toggle-glyph--close"><IconXmark className="size-3" /></span>
          </span>
          Menu
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              id={menuId}
              initial={{ opacity: 0, height: 0, filter: animateMenu ? "blur(2px)" : "blur(0px)" }}
              animate={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
              exit={{ opacity: 0, height: 0, filter: animateMenu ? "blur(2px)" : "blur(0px)" }}
              transition={{ duration: animateMenu ? 0.2 : 0, ease: [0.23, 1, 0.32, 1] }}
              className="w-full overflow-hidden"
            >
              <div className="flex flex-col gap-1 pt-2 pl-2">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    pathname={pathname}
                    onClick={() => setIsOpen(false)}
                  />
                ))}
                <div className="h-px bg-black/10 dark:bg-white/10 my-2" />
                {SOCIAL_ITEMS.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    onClick={() => setIsOpen(false)}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
