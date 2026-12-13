"use client";

import Image from "next/image";
import { useId } from "react";

import { getPieceSrc, PIECE_SETS, setPieceSet } from "./pieceSets";
import { usePieceSet } from "./usePieceSet";

export function PieceSetPicker() {
  const name = useId();
  const selected = usePieceSet();

  return (
    <fieldset className="grid gap-1 p-1">
      <legend className="px-2 pb-1 text-small font-semibold text-ink">Pieces</legend>

      {PIECE_SETS.map((set) => (
        <label
          key={set.id}
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 py-1 hover:bg-raised has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-focus"
        >
          <input
            type="radio"
            name={name}
            value={set.id}
            checked={selected === set.id}
            onChange={() => setPieceSet(set.id)}
            className="size-4 shrink-0 accent-green"
          />
          <Image
            src={getPieceSrc(set.id, { type: "knight", color: "white" })}
            alt=""
            width={32}
            height={32}
            className="shrink-0"
          />
          <span className="min-w-0">
            <span className="block text-small font-semibold text-ink">{set.label}</span>
            {set.credit ? (
              <span className="block text-caption text-ink-muted">{set.credit}</span>
            ) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
