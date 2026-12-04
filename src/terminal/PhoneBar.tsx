import { useEffect, useRef, type Ref } from 'react';
import { activeTab, type TabState } from './tabs.ts';

/** The wordmark: the logo as one row of text (logo/README.md). */
function Wordmark() {
  return (
    <span className="wordmark">
      <span className="wordmark-name">
        {' '}Web3nabled{' '}
      </span>
      <span className="wordmark-prompt" aria-hidden="true">
        &gt;_
      </span>
    </span>
  );
}

/** The phone's 48 px top bar (SPEC §8): wordmark and counter, or counter, path and close. */
export function TopBar({
  state,
  onOpenList,
  onClose,
  counterRef,
}: {
  state: TabState;
  onOpenList: () => void;
  onClose: (n: number) => void;
  counterRef: Ref<HTMLButtonElement>;
}) {
  const count = state.tabs.length + 1;
  const tab = activeTab(state);
  const counter = (
    <button
      type="button"
      className="counter"
      ref={counterRef}
      aria-label={tab ? `Tabs, ${count} open, showing tab ${state.active}` : `Tabs, ${count} open`}
      onClick={onOpenList}
    >
      [{count}]
    </button>
  );
  return (
    <nav className="topbar" aria-label="Open tabs">
      {tab ? (
        <>
          {counter}
          <span className="topbar-path">{tab.path.slice(1)}</span>
          <button
            type="button"
            className="tab-close"
            aria-label="Close tab"
            onClick={() => onClose(state.active)}
          >
            ×
          </button>
        </>
      ) : (
        <>
          <Wordmark />
          {counter}
        </>
      )}
    </nav>
  );
}

/** The phone's full-screen list of open tabs (reference/html/tabs-phone.html). */
export function TabList({
  state,
  onFocus,
  onClose,
  onDismiss,
}: {
  state: TabState;
  onFocus: (n: number) => void;
  onClose: (n: number) => void;
  onDismiss: () => void;
}) {
  const tabs = ['home', ...state.tabs.map((tab) => tab.path.slice(1))];
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => current.current?.focus(), []);
  // Escape closes the list, as it does any dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);
  return (
    <div className="tab-list" role="dialog" aria-modal="true" aria-label="Open tabs">
      <div className="tab-list-head">
        <p className="strong">
          tabs <span className="muted">{tabs.length} open</span>
        </p>
        <button
          type="button"
          className="tab-close"
          aria-label="Close the tab list"
          onClick={onDismiss}
        >
          ×
        </button>
      </div>
      <ul>
        {tabs.map((label, i) => {
          const n = i + 1;
          const isCurrent = n === state.active;
          return (
            <li key={n === 1 ? 'tab 1' : label} className={isCurrent ? 'current' : undefined}>
              <button
                type="button"
                className="tab-list-row"
                aria-current={isCurrent ? 'page' : undefined}
                ref={isCurrent ? current : undefined}
                onClick={() => onFocus(n)}
              >
                <span className="number">{n}</span> <span className="strong">{label}</span>
              </button>
              {n > 1 && (
                <button
                  type="button"
                  className="tab-close"
                  aria-label={`Close tab ${n}`}
                  onClick={() => onClose(n)}
                >
                  ×
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
