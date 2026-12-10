import { useState, type KeyboardEvent } from "react";
import type { PickupPoint } from "@ecomm/storefront-kit";
import { useStorefront } from "../context/StorefrontContext.js";
import ui from "./ui.module.css";
import styles from "./PickupPointPicker.module.css";

export interface PickupPointPickerProps {
  /** Shipping method the point is for. */
  methodId: string;
  search(methodId: string, text: string): Promise<PickupPoint[]>;
  value: PickupPoint | null;
  onChange(point: PickupPoint | null): void;
  /** Pre-filled query, e.g. the postcode from the address form. */
  initialText?: string;
}

/**
 * Parcel locker search for checkout: text search (city, postcode, street or locker code) and a radio list.
 * No map and no third-party widget - works without a carrier token and without JavaScript from outside.
 */
export function PickupPointPicker({ methodId, search, value, onChange, initialText = "" }: PickupPointPickerProps) {
  const { t } = useStorefront();
  const [text, setText] = useState(initialText);
  const [results, setResults] = useState<PickupPoint[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setFailed(false);
    try {
      setResults(await search(methodId, text.trim()));
    } catch {
      setFailed(true);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter searches instead of submitting the whole checkout form.
    if (e.key === "Enter") {
      e.preventDefault();
      void run();
    }
  };

  return (
    <div className={styles.picker}>
      {value ? (
        <p className={styles.chosen}>
          <strong>{value.name}</strong> — {value.street}, {value.postcode} {value.city}
          <button type="button" className={styles.change} onClick={() => onChange(null)}>{t("checkout.pickupChange")}</button>
        </p>
      ) : (
        <>
          <label htmlFor={`pp-${methodId}`} className={styles.label}>{t("checkout.pickupSearch")}</label>
          <div className={styles.row}>
            <input id={`pp-${methodId}`} className={ui.input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} autoComplete="off" />
            <button type="button" className={ui.button} onClick={() => void run()} disabled={loading}>{t("checkout.pickupSearchButton")}</button>
          </div>
          {failed ? <p role="alert" className={styles.note}>{t("checkout.pickupError")}</p> : null}
          {results && !failed && results.length === 0 ? <p className={styles.note}>{t("checkout.pickupNone")}</p> : null}
          {results && results.length > 0 ? (
            <ul className={styles.list} aria-live="polite">
              {results.map((p) => (
                <li key={p.id}>
                  <button type="button" className={styles.point} onClick={() => onChange(p)}>
                    <strong>{p.name}</strong>
                    <span>{p.street}, {p.postcode} {p.city}</span>
                    {p.description ? <small>{p.description}</small> : null}
                    {p.open247 ? <small className={styles.badge}>{t("checkout.pickup247")}</small> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}
