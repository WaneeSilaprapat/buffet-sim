interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  tooltip?: string;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  tooltip,
  format,
  onChange,
}: SliderProps) {
  const display = format ? format(value) : String(value);
  return (
    <div className="mb-4">
      <div className="flex justify-between items-baseline mb-1">
        <label
          className="text-sm text-gray-300 cursor-help"
          title={tooltip}
        >
          {label}
          {tooltip && (
            <span className="ml-1 text-gray-500 text-xs">(?)</span>
          )}
        </label>
        <span className="text-sm font-mono text-amber-300 tabular-nums">
          {display}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-gray-600 rounded cursor-pointer"
      />
      <div className="flex justify-between text-xs text-gray-600 mt-0.5">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}
