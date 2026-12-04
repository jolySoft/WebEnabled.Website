import { CloseButton } from './PhoneBar.tsx';
import type { TabState } from './tabs.ts';

interface Props {
  state: TabState;
  /** While the phone's tab list is open. */
  inert?: boolean;
  onFocus: (n: number) => void;
  onClose: (n: number) => void;
}

/** The open tabs (SPEC §3, §12): tab 1 is the main terminal and has no close control. */
export function TabBar({ state, inert, onFocus, onClose }: Props) {
  const tabs = [{ label: 'home', path: '' }, ...state.tabs];
  return (
    <nav className="tabbar" aria-label="Open tabs" inert={inert}>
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
            {n > 1 && <CloseButton label={`Close tab ${n}`} onClick={() => onClose(n)} />}
          </div>
        );
      })}
    </nav>
  );
}
