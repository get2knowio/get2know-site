'use client';

export interface FilterButtonsProps {
  /** What the buttons do, for a screen reader. */
  label: string;
  /** On the button that shows everything. */
  all: string;
  options: readonly { id: string; label: string }[];
  /** `null` while everything shows. */
  picked: string | null;
  onPick: (id: string | null) => void;
}

/** One button for each option and one for all. They need JavaScript, so without it they don't show. */
export function FilterButtons({ label, all, options, picked, onPick }: FilterButtonsProps) {
  return (
    <div className="site-filter" role="group" aria-label={label}>
      {[{ id: null, label: all }, ...options].map((option) => (
        <button
          key={option.id ?? 'all'}
          type="button"
          className="site-filter__button label"
          aria-pressed={picked === option.id}
          onClick={() => {
            onPick(option.id);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
