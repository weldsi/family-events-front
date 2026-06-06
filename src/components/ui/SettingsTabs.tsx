import type { ReactNode } from 'react';

export type SettingsTab = {
  id: string;
  label: string;
};

type Props = {
  tabs: SettingsTab[];
  activeId: string;
  onChange: (id: string) => void;
  children: ReactNode;
};

export function SettingsTabs({ tabs, activeId, onChange, children }: Props) {
  return (
    <div className="settings-tabs">
      <div className="settings-tabs__nav" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeId === tab.id}
            className={`settings-tabs__tab${activeId === tab.id ? ' is-active' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="settings-tabs__panel" role="tabpanel">
        {children}
      </div>
    </div>
  );
}
