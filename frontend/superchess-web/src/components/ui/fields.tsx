"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import clsx from "clsx";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: ReactNode;
  error?: string | null;
};

export function TextField({ label, hint, error, className, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={clsx("grid gap-1.5", className)}>
      <label htmlFor={inputId} className="text-small font-semibold">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className="min-h-12 rounded-control border border-line-control bg-well px-3.5 text-body text-ink placeholder:text-ink-faint aria-invalid:border-danger-ink"
        {...props}
      />
      {message ? (
        <p id={messageId} className={clsx("text-small", error ? "text-danger-ink" : "text-ink-muted")}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

export type Choice<T extends string> = {
  value: T;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  badge?: string;
  icon?: ReactNode;
};

type ChoiceGroupProps<T extends string> = {
  legend: ReactNode;
  value: T;
  choices: Choice<T>[];
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3;
  hideLegend?: boolean;
};

/** Real radio buttons styled as options: arrow keys, labels and state come free. */
export function ChoiceGroup<T extends string>({
  legend,
  value,
  choices,
  onChange,
  columns = 1,
  hideLegend = false,
}: ChoiceGroupProps<T>) {
  const name = useId();

  return (
    <fieldset className="grid gap-2">
      <legend className={clsx("mb-2 text-small font-semibold", hideLegend && "sr-only")}>{legend}</legend>
      <div
        className={clsx(
          "grid gap-2",
          columns === 2 && "grid-cols-2",
          columns === 3 && "grid-cols-3"
        )}
      >
        {choices.map((choice) => {
          const selected = choice.value === value;

          return (
            <label
              key={choice.value}
              className={clsx(
                "press relative flex min-h-12 items-center gap-3 rounded-control border px-3.5 py-2.5",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                choice.disabled
                  ? "cursor-not-allowed border-line text-ink-faint"
                  : selected
                    ? "cursor-pointer border-green bg-green text-on-green"
                    : "cursor-pointer border-line-control hover:bg-raised"
              )}
            >
              <input
                type="radio"
                name={name}
                value={choice.value}
                checked={selected}
                disabled={choice.disabled}
                onChange={() => onChange(choice.value)}
                className="sr-only"
              />
              {choice.icon ? <span className="shrink-0">{choice.icon}</span> : null}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold tabular-nums">{choice.label}</span>
                {choice.description ? (
                  <span
                    className={clsx(
                      "block text-small",
                      selected ? "text-on-green/80" : "text-ink-muted"
                    )}
                  >
                    {choice.description}
                  </span>
                ) : null}
              </span>
              {choice.badge ? (
                <span className="shrink-0 rounded-full bg-raised px-2 py-0.5 text-caption font-semibold text-ink-muted">
                  {choice.badge}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

type SwitchProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function Switch({ label, description, checked, onChange }: SwitchProps) {
  const id = useId();

  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block font-semibold">{label}</span>
        {description ? <span className="block text-small text-ink-muted">{description}</span> : null}
      </label>
      <span className="relative inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer h-7 w-12 cursor-pointer appearance-none rounded-full border border-line-control bg-well transition-colors duration-150 checked:border-green checked:bg-green"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 left-1 size-5 rounded-full bg-ink-muted transition-transform duration-200 ease-enter peer-checked:translate-x-5 peer-checked:bg-on-green"
        />
      </span>
    </div>
  );
}
