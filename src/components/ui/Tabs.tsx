export type TabItem<T extends string = string> = {
  value: T;
  label: string;
  count?: number;
};

type Props<T extends string> = {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
};

export default function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel = 'Section tabs',
  className = '',
}: Props<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 border-b border-gray-200 overflow-x-auto no-scrollbar ${className}`}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`min-h-[44px] px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-[1px] transition-colors inline-flex items-center gap-2 shrink-0 ${
              active
                ? 'border-rose text-rose'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`px-1.5 py-0.5 text-xs rounded-md tabular-nums ${
                  active ? 'bg-rose-tint text-rose font-semibold' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
