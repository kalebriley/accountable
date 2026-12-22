import { type ReactNode, useId } from "react";
import styles from "./Field.module.css";

interface FieldProps {
  label: string;
  name: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  /** Takes the full width of a two-column form. */
  wide?: boolean;
}

function Frame({ label, error, wide, id, children }: Omit<FieldProps, "name" | "value" | "onChange"> & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field} data-wide={wide}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <span id={`${id}-error`} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}

function controlProps(id: string, error?: string) {
  return {
    id,
    className: styles.control,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

interface TextFieldProps extends FieldProps {
  type?: "text" | "email" | "tel" | "date" | "datetime-local";
  inputMode?: "numeric" | "url";
  max?: string;
}

export function TextField({ type = "text", inputMode, max, ...field }: TextFieldProps) {
  const id = useId();
  return (
    <Frame {...field} id={id}>
      <input
        {...controlProps(id, field.error)}
        type={type}
        inputMode={inputMode}
        max={max}
        name={field.name}
        value={field.value}
        autoComplete="off"
        onChange={(event) => field.onChange(event.target.value)}
      />
    </Frame>
  );
}

export function TextArea(field: FieldProps) {
  const id = useId();
  return (
    <Frame {...field} id={id}>
      <textarea
        {...controlProps(id, field.error)}
        name={field.name}
        value={field.value}
        onChange={(event) => field.onChange(event.target.value)}
      />
    </Frame>
  );
}

interface SelectFieldProps extends FieldProps {
  options: { value: string; label: string }[];
}

export function SelectField({ options, ...field }: SelectFieldProps) {
  const id = useId();
  return (
    <Frame {...field} id={id}>
      <select
        {...controlProps(id, field.error)}
        name={field.name}
        value={field.value}
        onChange={(event) => field.onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Frame>
  );
}

/** Lays out a form's fields in two columns. */
export function Fields({ children }: { children: ReactNode }) {
  return <div className={styles.fields}>{children}</div>;
}

/** A choice between a few options, all on show, with one always picked. */
export function Choice<T extends string>(props: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  stretch?: boolean;
}) {
  return (
    <div role="group" aria-label={props.label} className={styles.choice} data-stretch={props.stretch}>
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === props.value}
          onClick={() => props.onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
