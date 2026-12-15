'use client';

import { Icons } from '@/components/ui/Icon';
import type { EpisodeLayout } from '@/lib/store/settings-store';

interface EpisodeLayoutSettingProps {
  layout: EpisodeLayout;
  onChange: (layout: EpisodeLayout) => void;
}

export function EpisodeLayoutSetting({ layout, onChange }: EpisodeLayoutSettingProps) {
  const options: Array<{ value: EpisodeLayout; label: string; description: string }> = [
    { value: 'grid', label: '网格', description: '保持当前多列选集与分页体验' },
    { value: 'list', label: '列表', description: '以单列显示剧集' },
  ];

  return (
    <section aria-labelledby="episode-layout-heading">
      <h3 id="episode-layout-heading" className="font-medium text-[var(--text-color)] mb-2 inline-flex items-center gap-2">
        <Icons.List size={18} className="text-[var(--accent-color)]" />
        选集布局
      </h3>
      <p className="text-sm text-[var(--text-color-secondary)] mb-4">
        布局会保存在本设备上，并应用于普通与高级模式。
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={layout === option.value}
            className={`px-4 py-3 rounded-[var(--radius-2xl)] border text-left font-medium transition-all duration-200 cursor-pointer ${layout === option.value
              ? 'bg-[var(--accent-color)] border-[var(--accent-color)] text-white shadow-[0_4px_12px_rgba(var(--accent-color-rgb),0.3)]'
              : 'bg-[var(--glass-bg)] border-[var(--glass-border)] text-[var(--text-color)] hover:bg-[color-mix(in_srgb,var(--accent-color)_10%,transparent)]'
            }`}
          >
            <div className="font-semibold">{option.label}</div>
            <div className="text-sm opacity-80 mt-1">{option.description}</div>
          </button>
        ))}
      </div>
    </section>
  );
}
