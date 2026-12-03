import type { TabState } from './tabs.ts';

interface Props {
  state: TabState;
  onFocus: (n: number) => void;
  onClose: (n: number) => void;
}

/** The open tabs (SPEC §3, §12): tab 1 is the main terminal and has no close control. */
export function TabBar({ state, onFocus, onClose }: Props) {
  const tabs = [{ label: 'home', path: '' }, ...state.tabs];
  return (
    <nav className="tabbar" aria-label="Open tabs">
      {tabs.map(({ label, path }, i) => {
        const n = i + 1;
        const current = n === state.active;
        return (
          <div
            className={current ? 'tab-group current' : 'tab-group'}
            key={n === 1 ? 'tab 1' : path}
          >
            <button
              type="button"
              className="tab"
              aria-current={current ? 'page' : undefined}
              onClick={() => onFocus(n)}
            >
              {n} {label}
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
          </div>
        );
      })}
    </nav>
  );
}
