"use client";

import { useId, type ComponentProps } from "react";

/*
 * A box with its example text also given as its description: a placeholder alone is not reliably read out. The copy is
 * `hidden`, so it takes no room and nothing looks different; aria-describedby still reads it.
 */
const described = (own: string | undefined, id: string | false) => [own, id].filter(Boolean).join(" ") || undefined;

export function ExInput(p: ComponentProps<"input">) {
  const id = useId();
  return (
    <>
      <input {...p} aria-describedby={described(p["aria-describedby"], !!p.placeholder && id)} />
      {p.placeholder && <span id={id} hidden>{p.placeholder}</span>}
    </>
  );
}

export function ExTextarea(p: ComponentProps<"textarea">) {
  const id = useId();
  return (
    <>
      <textarea {...p} aria-describedby={described(p["aria-describedby"], !!p.placeholder && id)} />
      {p.placeholder && <span id={id} hidden>{p.placeholder}</span>}
    </>
  );
}
