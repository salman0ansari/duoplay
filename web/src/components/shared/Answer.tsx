import { useState, useEffect } from "react";
import { useSession } from "../../stores/session";
export function Answer({
  submit,
  label = "Answer",
  max = 120,
  disabled = false,
}: {
  submit: (text: string) => void;
  label?: string;
  max?: number;
  disabled?: boolean;
}) {
  const [text, set] = useState(""),
    ack = useSession((s) => s.ack);
  useEffect(() => set(""), [ack]);
  return (
    <form
      className="answer"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) submit(text.trim());
      }}
    >
      <input
        aria-label={label}
        placeholder={label}
        required
        maxLength={max}
        value={text}
        disabled={disabled}
        onChange={(e) => set(e.target.value)}
        autoComplete="off"
        inputMode={max === 3 ? "numeric" : "text"}
      />
      <button disabled={disabled} className="primary">
        Send
      </button>
    </form>
  );
}
