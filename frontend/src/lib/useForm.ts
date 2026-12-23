import { type FormEvent, useRef, useState } from "react";
import { RequestError } from "../api/request";

type Values = Record<string, string>;
type Errors<V> = Partial<Record<keyof V, string>>;

interface Options<V extends Values> {
  /** What the fields start with, as text. */
  initial: V;
  /** Quick checks before saving. The backend makes every check again. */
  check: (values: V) => Errors<V>;
  /** Saves the form. `touched` are the fields the user filled in or changed. */
  save: (values: V, touched: Set<keyof V & string>) => Promise<void>;
  /** Called once it's saved, unless the form has been closed in the meantime. */
  onSaved: () => void;
}

/** Only the fields with these names. */
export function pick(fields: Record<string, unknown>, names: Iterable<string>) {
  return Object.fromEntries([...names].map((name) => [name, fields[name]]));
}

/** Holds what's typed in a form, and shows each problem beside its field. */
export function useForm<V extends Values>({ initial, check, save, onSaved }: Options<V>) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Set<keyof V & string>>(new Set());
  const [errors, setErrors] = useState<Errors<V>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function showErrors(found: Errors<V>) {
    setErrors(found);
    const first = Object.keys(initial).find((name) => found[name]);
    const field = first && formRef.current?.elements.namedItem(first);
    if (field instanceof HTMLElement) field.focus();
  }

  /** The user changed a field. */
  function change(name: keyof V & string, value: string) {
    setValues((before) => ({ ...before, [name]: value }));
    setTouched((before) => new Set(before).add(name));
    setErrors((before) => ({ ...before, [name]: undefined }));
  }

  /** The app changed some fields to match another one, so they no longer count as the user's. */
  function fill(filled: Partial<V>) {
    setValues((before) => ({ ...before, ...filled }));
    setTouched((before) => new Set([...before].filter((name) => !(name in filled))));
    setErrors((before) => {
      const cleared = { ...before };
      for (const name of Object.keys(filled)) delete cleared[name as keyof V];
      return cleared;
    });
  }

  /** Dates that are only partly filled in. The browser says they're empty, so `check` can't tell. */
  function findIncomplete() {
    const inputs = [...(formRef.current?.querySelectorAll("input") ?? [])];
    const incomplete = inputs.filter(({ validity }) => validity.badInput);
    return Object.fromEntries(
      incomplete.map(({ name }) => [name, "Enter the whole date, or clear it"]),
    ) as Errors<V>;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setFormError(undefined);
    const found = { ...findIncomplete(), ...check(values) };
    if (Object.values(found).some(Boolean)) return showErrors(found);

    setSaving(true);
    try {
      await save(values, touched);
      // By now another form could be open, and it must stay open
      if (formRef.current) onSaved();
    } catch (error) {
      const fields = error instanceof RequestError ? error.fields : {};
      const known = Object.entries(fields).filter(([name]) => name in initial);
      if (known.length) showErrors(Object.fromEntries(known) as Errors<V>);
      if (!known.length || known.length < Object.keys(fields).length) {
        setFormError(error instanceof Error ? error.message : "Something went wrong.");
      }
    } finally {
      setSaving(false);
    }
  }

  return {
    values,
    touched,
    change,
    fill,
    formError,
    saving,
    formProps: { ref: formRef, onSubmit: submit, noValidate: true },
    /** Everything a field needs. */
    field: (name: keyof V & string) => ({
      name,
      value: values[name],
      error: errors[name],
      onChange: (value: string) => change(name, value),
    }),
  };
}
