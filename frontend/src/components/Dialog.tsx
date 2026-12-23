import { Dialog as Radix } from "radix-ui";
import { type FormEvent, type ReactNode, type Ref, useState } from "react";
import { Button, IconButton } from "./Button";
import styles from "./Dialog.module.css";

interface DialogProps {
  title: string;
  onClose: () => void;
  /** Keeps it open while something is finishing. */
  busy?: boolean;
  children: ReactNode;
}

/** A dialog over the page. Radix holds the focus, and closes it with Escape. */
export function Dialog({ title, onClose, busy = false, children }: DialogProps) {
  const [opener] = useState(() => document.activeElement);

  /** Gives the focus back to what opened this, or to the page if that has been deleted. */
  function returnFocus(event: Event) {
    event.preventDefault();
    const target = opener?.isConnected ? opener : document.querySelector("main");
    if (target instanceof HTMLElement) target.focus();
  }

  return (
    <Radix.Root open onOpenChange={(open) => !open && !busy && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className={styles.overlay}>
          <Radix.Content
            className={styles.dialog}
            aria-describedby={undefined}
            // A stray click outside must not lose what's been typed
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={returnFocus}
          >
            <div className={styles.top}>
              <Radix.Title className={styles.title}>{title}</Radix.Title>
              <Radix.Close asChild>
                <IconButton icon="close" label="Close" />
              </Radix.Close>
            </div>
            {children}
          </Radix.Content>
        </Radix.Overlay>
      </Radix.Portal>
    </Radix.Root>
  );
}

interface FormDialogProps extends Omit<DialogProps, "busy"> {
  submitLabel: string;
  form: {
    formError?: string;
    saving: boolean;
    formProps: { ref: Ref<HTMLFormElement>; onSubmit: (event: FormEvent) => void };
  };
}

export function FormDialog({ title, onClose, submitLabel, form, children }: FormDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <form className={styles.form} {...form.formProps}>
        {children}
        {form.formError && (
          <p role="alert" className={styles.error}>
            {form.formError}
          </p>
        )}
        <div className={styles.buttons}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary" disabled={form.saving}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
