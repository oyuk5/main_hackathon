/**
 * Meta's Astryx design system, used only where it beats hand-rolled code: the theme root (so its
 * portals and toasts follow the viewer's light/dark choice), the jump-to-portal command palette,
 * keyboard hints and toasts. Its tokens are mapped onto Watchtower's own colours in index.css.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { CommandPalette } from "@astryxdesign/core/CommandPalette";
import { createStaticSource } from "@astryxdesign/core/Typeahead";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { StatusIcon, stateToIconKind } from "./StatusIcon";
import { THEME_EVENT, readTheme, type ThemeChoice } from "./Theme";
import { t } from "./i18n";
import { CHARACTER, host, type PortalRow, type State } from "./lib";

const MODE: Record<ThemeChoice, "system" | "light" | "dark"> = { auto: "system", light: "light", dark: "dark" };

/** The root Theme writes data-theme on <html> exactly like Watchtower's own switch, so it follows it. */
export function AstryxRoot({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>(readTheme);
  useEffect(() => {
    const on = (e: Event) => setChoice((e as CustomEvent<ThemeChoice>).detail);
    window.addEventListener(THEME_EVENT, on);
    return () => window.removeEventListener(THEME_EVENT, on);
  }, []);
  return <Theme theme={neutralTheme} mode={MODE[choice]}>{children}</Theme>;
}

interface PortalItem {
  id: string;
  label: string;
  state: State;
  reason: string;
}

/** ⌘K / Ctrl+K opens it anywhere; Enter opens the portal's detail. */
export function usePaletteShortcut(open: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);
}

export function PortalPalette({ rows, isOpen, onOpenChange }: { rows: PortalRow[]; isOpen: boolean; onOpenChange: (v: boolean) => void }) {
  const source = useMemo(
    () =>
      createStaticSource<PortalItem>(
        rows.map((r) => ({ id: r.id, label: host(r.url), state: r.state, reason: r.reason })),
        { keywords: (item) => [item.reason, CHARACTER[item.state].words] },
      ),
    [rows],
  );
  return (
    <CommandPalette<PortalItem>
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      searchSource={source}
      label={t("palette.label")}
      emptySearchText={t("palette.empty")}
      onValueChange={(id) => {
        onOpenChange(false);
        window.location.hash = `#/p/${encodeURIComponent(id)}`;
      }}
      renderItem={(item) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <StatusIcon kind={stateToIconKind(item.state)} size={10} />
          <span className="shrink-0 font-semibold">{item.label}</span>
          <span className="truncate text-[12.5px] opacity-70">{CHARACTER[item.state].words}</span>
        </span>
      )}
    />
  );
}
