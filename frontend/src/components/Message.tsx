import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Button } from "./Button";
import { Icon } from "./Icon";
import styles from "./Message.module.css";

interface Message {
  text: string;
  kind: "done" | "problem";
  /** Adds an Undo button. */
  undo?: () => void;
}

type ShowMessage = (text: string, kind?: Message["kind"], undo?: Message["undo"]) => void;

const MessageContext = createContext<ShowMessage>(() => {});

/** Shows a short message at the bottom of the screen, such as "Deal added". */
export const useMessage = () => useContext(MessageContext);

export function MessageProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<Message>();
  const show = useCallback<ShowMessage>((text, kind = "done", undo) => setMessage({ text, kind, undo }), []);

  useEffect(() => {
    if (!message) return;
    // Longer when there's more to read or something to do
    const isShort = message.kind === "done" && !message.undo;
    const timer = setTimeout(() => setMessage(undefined), isShort ? 4000 : 9000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <MessageContext value={show}>
      {children}
      {/* Always on the page, because screen readers only announce changes to what's already there */}
      <div role="status" className={styles.place}>
        {message && (
          <div className={styles.message} data-kind={message.kind}>
            <Icon name={message.kind === "done" ? "check" : "alert"} size={18} />
            {message.text}
            {message.undo && (
              <Button
                look="plain"
                onClick={() => {
                  setMessage(undefined);
                  message.undo?.();
                }}
              >
                Undo
              </Button>
            )}
          </div>
        )}
      </div>
    </MessageContext>
  );
}
