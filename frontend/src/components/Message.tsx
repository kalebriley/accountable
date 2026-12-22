import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Icon } from "./Icon";
import styles from "./Message.module.css";

type ShowMessage = (text: string, kind?: "done" | "problem") => void;

const MessageContext = createContext<ShowMessage>(() => {});

/** Shows a short message at the bottom of the screen, such as "Deal added". */
export const useMessage = () => useContext(MessageContext);

export function MessageProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; kind: "done" | "problem" }>();
  const show = useCallback<ShowMessage>((text, kind = "done") => setMessage({ text, kind }), []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), message.kind === "done" ? 4000 : 9000);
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
          </div>
        )}
      </div>
    </MessageContext>
  );
}
