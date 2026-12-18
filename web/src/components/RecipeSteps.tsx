"use client";

import { useState } from "react";
import { T, useLang } from "@/lib/i18n";
import { COOK_METHODS, type CookMethod, type Kit } from "@/lib/types";

const ICON: Record<CookMethod, string> = { gas: "🔥", induction: "⚡", cooker: "♨️" };

/**
 * Tabs for gas / induction / pressure cooker.
 * `checkable` lets the cook tick steps off (used in cooking mode).
 */
export function RecipeSteps({ recipe, checkable = false }: { recipe: Kit["recipe"]; checkable?: boolean }) {
  const { lang } = useLang();
  const [method, setMethod] = useState<CookMethod>("gas");
  const [done, setDone] = useState<Set<string>>(new Set());
  const steps = recipe[method];

  function toggle(key: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div>
      <div role="tablist" aria-label="Cooking method" className="grid grid-cols-3 gap-1 rounded-full bg-cream-dark p-1">
        {COOK_METHODS.map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            id={`tab-${m}`}
            aria-selected={method === m}
            aria-controls="recipe-panel"
            onClick={() => setMethod(m)}
            className={`rounded-full px-2 py-2 text-sm font-bold transition ${
              method === m ? "bg-white text-mirchi shadow" : "text-masala-soft"
            }`}
          >
            <span aria-hidden="true">{ICON[m]}</span> <T k={`method.${m}`} />
          </button>
        ))}
      </div>

      {checkable && (
        <p className="mt-3 text-sm text-masala-soft">
          <T k="recipe.tapstep" />
        </p>
      )}

      <div id="recipe-panel" role="tabpanel" aria-labelledby={`tab-${method}`}>
        <ol className="mt-4 space-y-3">
          {steps.map((s, i) => {
            const key = `${method}-${i}`;
            const isDone = done.has(key);
            const body = (
              <>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${
                    isDone ? "bg-leaf text-white" : "bg-haldi text-masala"
                  }`}
                >
                  {isDone ? "✓" : i + 1}
                </span>
                <span className={`pt-1 ${checkable ? "text-lg" : ""} ${isDone ? "text-masala-soft line-through" : ""}`}>
                  {s[lang]}
                </span>
              </>
            );
            return (
              <li key={key}>
                {checkable ? (
                  <button
                    type="button"
                    onClick={() => toggle(key)}
                    aria-pressed={isDone}
                    className="flex w-full gap-3 rounded-xl bg-white p-3 text-left shadow-sm"
                  >
                    {body}
                  </button>
                ) : (
                  <div className="flex gap-3">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
