import { useState, useId, type RefObject } from "react";
import { PortfolioDialog } from "@/components/portfolio-dialog";
import { IconAppleLogo, IconYoutubeLogo } from "@/lib/symbols-react";

type Platform = "apple" | "spotify" | "youtube";

interface StreamingPlatformDialogProps {
    onClosed: () => void;
    onSelect: (platform: Platform, remember: boolean) => void;
    trackTitle: string;
    trackArtist: string;
    albumArt?: string;
    returnFocusRef: RefObject<HTMLElement | null>;
}

function SpotifyIcon({ className }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
        </svg>
    );
}

export function StreamingPlatformDialog({
    onClosed,
    onSelect,
    trackTitle,
    trackArtist,
    albumArt,
    returnFocusRef,
}: StreamingPlatformDialogProps) {
    const [rememberPreference, setRememberPreference] = useState(false);
    const titleId = useId();

    const platforms = [
        {
            id: "apple" as Platform,
            name: "Apple Music",
            icon: IconAppleLogo,
        },
        {
            id: "spotify" as Platform,
            name: "Spotify",
            icon: SpotifyIcon,
        },
        {
            id: "youtube" as Platform,
            name: "YouTube",
            icon: IconYoutubeLogo,
        },
    ];

    return (
        <PortfolioDialog trigger={returnFocusRef} labelledBy={titleId} onClosed={onClosed}>
            {(dismiss) => (
                <div className="p-6">
                    <div className="flex gap-4 items-center mb-5">
                        {albumArt && (
                            <img src={albumArt} alt="" width={56} height={56} className="rounded-lg object-cover" />
                        )}
                        <div className="flex-1 min-w-0">
                            <h3 id={titleId} className="font-medium line-clamp-2">{trackTitle}</h3>
                            <p className="text-sm text-muted-foreground truncate">{trackArtist}</p>
                        </div>
                    </div>

                    <div className="-mx-2 space-y-1">
                        {platforms.map((platform) => (
                            <button
                                type="button"
                                key={platform.id}
                                onClick={() => {
                                    if (dismiss()) onSelect(platform.id, rememberPreference);
                                }}
                                className="w-full flex items-center gap-3 rounded-lg px-2 py-2.5 text-base font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                            >
                                <platform.icon className="size-5 fill-current" aria-hidden="true" />
                                {platform.name}
                            </button>
                        ))}
                    </div>

                    <label className="flex items-center gap-2 border-t mt-4 pt-4 pb-2 text-sm text-muted-foreground cursor-pointer">
                        <input
                            type="checkbox"
                            name="remember-preference"
                            autoComplete="off"
                            checked={rememberPreference}
                            onChange={(event) => setRememberPreference(event.target.checked)}
                            className="size-4 accent-black dark:accent-white"
                        />
                        Remember my preference
                    </label>
                    <button
                        type="button"
                        onClick={dismiss}
                        className="w-full mt-2 rounded-lg py-3 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            )}
        </PortfolioDialog>
    );
}
