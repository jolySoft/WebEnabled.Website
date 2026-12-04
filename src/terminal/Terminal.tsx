import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { knownSlugs } from '../commands/routes.ts';
import type { Content } from '../content/types.ts';
import { accessibleText } from './accessibleText.ts';
import { Echo } from './Echo.tsx';
import { Output } from './Output.tsx';
import { TapContext, type Via } from './CommandButton.tsx';
import { complete } from './complete.ts';
import { isDesktop, shouldAnimate } from './typing.ts';
import { Prompt, type PromptHandle } from './Prompt.tsx';
import { useUrl } from './history.ts';
import {
  closeTabNumber,
  focusTabNumber,
  land,
  listCandidates,
  runCommand,
  startShell,
  type Step,
} from './shell.ts';
import { TabList, TopBar } from './PhoneBar.tsx';
import { TabBar } from './TabBar.tsx';
import { activeTab } from './tabs.ts';
import './terminal.css';

/** The shell: tab bar, the main terminal's scrollback or a tab, and the prompt (SPEC §3, §5, §12). */
export function Terminal({ content, path }: { content: Content; path: string }) {
  const known = useMemo(() => knownSlugs(content), [content]);
  // Marked once the app is live (after hydrating a prerendered page), for tests to wait on.
  const terminal = useRef<HTMLDivElement>(null);
  useEffect(() => terminal.current?.setAttribute('data-ready', ''), []);
  const [shell, setShell] = useState(() => startShell(path, known));
  const log = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLInputElement>(null);
  const promptHandle = useRef<PromptHandle>(null);
  const listedFor = useRef<string | undefined>(undefined);
  // The phone's tab list (SPEC §8), and the counter that opened it.
  const [listOpen, setListOpen] = useState(false);
  const counter = useRef<HTMLButtonElement>(null);
  // Where focus goes once the next render is on screen: a button that was
  // pressed may be gone, and the page behind the list is inert until it closes.
  const focusNext = useRef<'counter' | 'prompt' | undefined>(undefined);
  useEffect(() => {
    const target = focusNext.current === 'counter' ? counter : focusNext.current && prompt;
    focusNext.current = undefined;
    target?.current?.focus();
  });
  function dismissList() {
    setListOpen(false);
    focusNext.current = 'counter';
  }
  // The list exists only on a phone: widening past the breakpoint closes it, so
  // the page behind it is never left inert and unreachable.
  useEffect(() => {
    if (!listOpen || typeof window.matchMedia !== 'function') return;
    const phone = window.matchMedia('(max-width: 860px)');
    const onChange = () => {
      if (phone.matches) return;
      setListOpen(false);
      focusNext.current = 'prompt';
    };
    phone.addEventListener('change', onChange);
    return () => phone.removeEventListener('change', onChange);
  }, [listOpen]);
  function focusTab(n: number) {
    const step = focusTabNumber(shell, n);
    if (step) take(step);
  }
  function closeTab(n: number, then: 'counter' | 'prompt' | undefined) {
    take(closeTabNumber(shell, n));
    focusNext.current = then;
  }
  // Focus (SPEC §5): on desktop the prompt keeps it, from load and after a mouse
  // tap. A keyboard tap carries on at the prompt only if its button was replaced.
  // Touch leaves focus alone, so a phone's keyboard stays closed, and touch taps
  // run at once, without the typing animation.
  const refocus = useRef<'always' | 'if lost' | undefined>(undefined);
  // Set when the tapped command runs, so nothing else can use it up.
  const focusAfterRun = useRef<'always' | 'if lost' | undefined>(undefined);
  // Counts runs, so focus is handled after every run, even one that changes nothing.
  const [runs, setRuns] = useState(0);
  const tap = useCallback((command: string, via: Via) => {
    refocus.current =
      via === 'keyboard' ? 'if lost' : via === 'mouse' && isDesktop() ? 'always' : undefined;
    promptHandle.current?.type(command, via !== 'touch' && shouldAnimate());
  }, []);
  useEffect(() => {
    const when = focusAfterRun.current;
    focusAfterRun.current = undefined;
    if (when === 'always' || (when === 'if lost' && document.activeElement === document.body)) {
      prompt.current?.focus();
    }
  }, [runs]);
  useEffect(() => {
    if (isDesktop()) prompt.current?.focus();
  }, []);
  const status = useRef<HTMLDivElement>(null);

  // Browser back and forward land on a URL: a tab URL opens or focuses its tab,
  // anything else prints in the main terminal.
  const onLand = useCallback(
    (path: string, entry: number | undefined) =>
      setShell((current) => land(current, path, known, entry)),
    [known],
  );
  const { navigate, replace, canGoBack } = useUrl(known, path, onLand);

  function take({ shell: next, url }: Step) {
    setShell(next);
    if (url?.kind === 'push') navigate(url.path, url.entry);
    else if (url?.kind === 'replace') replace(url.path, url.entry);
    else if (url?.kind === 'back') window.history.back();
  }

  const { session, view } = shell;
  const tab = activeTab(view);

  // The history entry records the main terminal's entry on screen, however it
  // got there (a landing may print a cleared screen again), so coming back finds it.
  const onScreen = view.active === 1 ? session.current : undefined;
  useEffect(() => {
    if (onScreen !== undefined) replace(view.mainPath, onScreen);
  }, [replace, onScreen, view.mainPath]);

  // Bring a new entry into view from its echo, an entry browser history came back
  // to, and the latest output when tab 1 is focused again. Not on first load,
  // which starts at the top.
  const shown = useRef({
    last: session.entries.at(-1)?.id,
    active: view.active,
    revisit: session.revisit,
  });
  useEffect(() => {
    const last = session.entries.at(-1)?.id;
    const revisited = session.revisit !== shown.current.revisit ? session.revisit : undefined;
    const changed = last !== shown.current.last || view.active !== shown.current.active;
    // Back on tab 1, the entry on screen: the latest printed, or the one revisited.
    const target = revisited?.id ?? (changed ? session.current : undefined);
    if (view.active === 1 && target !== undefined) {
      const entry = log.current?.querySelector(`[data-entry="${target}"]`);
      entry?.scrollIntoView?.({ block: 'start' });
      // Nothing new was printed, or the log was hidden until this render, so its
      // own live region may not be heard: say the entry in the status region.
      const unheard = shown.current.active !== 1 && last !== shown.current.last;
      if (status.current && (revisited || unheard)) {
        status.current.textContent = accessibleText(entry);
      }
    }
    shown.current = { last, active: view.active, revisit: session.revisit };
  }, [session, view.active]);

  return (
    <div className="terminal" ref={terminal}>
      {/* Behind the open tab list, everything is inert: a real modal's focus trap. */}
      <TabBar
        state={view}
        inert={listOpen}
        onFocus={focusTab}
        // The button just pressed is gone; carry on at the prompt.
        onClose={(n) => closeTab(n, 'prompt')}
      />
      <TopBar
        state={view}
        inert={listOpen}
        counterRef={counter}
        onOpenList={() => setListOpen(true)}
        onClose={(n) => closeTab(n, 'counter')}
      />
      <TapContext value={tap}>
        <main className="main" inert={listOpen}>
          <h1 className="visually-hidden">Web3nabled</h1>
          <div className="visually-hidden" role="status" ref={status} />
          {/* Focusable, so the keyboard can scroll it when nothing inside takes focus
            (axe: scrollable-region-focusable, WCAG 2.1.1). */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <div className="screen" tabIndex={0}>
            <div className="scrollback" role="log" aria-live="polite" ref={log} hidden={!!tab}>
              {session.entries.map((entry) => (
                <div className="entry" key={entry.id} data-entry={entry.id}>
                  <Echo input={entry.input} />
                  <Output command={entry.command} content={content} />
                </div>
              ))}
            </div>
            {/* Always mounted, so a tab's screen is announced when it is inserted. */}
            <div className="tab-view" aria-live="polite">
              {tab && (
                <section className="entry" aria-label={`tab ${view.active}, ${tab.label}`}>
                  <Echo input={tab.input} />
                  <Output command={tab.command} content={content} />
                </section>
              )}
            </div>
          </div>
          <Prompt
            onRun={(input) => {
              listedFor.current = undefined;
              focusAfterRun.current = refocus.current;
              refocus.current = undefined;
              setRuns((count) => count + 1);
              take(runCommand(shell, input, known, canGoBack()));
            }}
            onComplete={(input) => {
              const { text, candidates } = complete(input, known);
              // List the candidates once for the text they complete; after that, a
              // Tab that can't advance moves focus on (WCAG 2.1.2).
              if (candidates.length > 0 && listedFor.current !== text) {
                listedFor.current = text;
                take(listCandidates(shell, input, candidates));
                return text;
              }
              return text !== input ? text : undefined;
            }}
            inputRef={prompt}
            handle={promptHandle}
          />
        </main>
      </TapContext>
      {listOpen && (
        <TabList
          state={view}
          onFocus={(n) => {
            focusTab(n);
            dismissList();
          }}
          onClose={(n) => closeTab(n, undefined)}
          onDismiss={dismissList}
        />
      )}
    </div>
  );
}
