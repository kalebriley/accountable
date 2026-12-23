import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import type { Deal, Stage } from "../../api/types";
import { applyMove, arrowMove, column, type Move } from "./cardOrder";
import { dropPlace } from "./dropPlace";

/** A card that's been picked up, and where it would land if it were dropped now. */
interface Held {
  by: "mouse" | "keyboard";
  move: Move;
}

interface Options {
  deals: Deal[];
  today: string;
  board: RefObject<HTMLElement | null>;
  onMove: (move: Move) => void;
}

/** Picking up a card, moving it and dropping it, by mouse or by keyboard. */
export function useHeldCard({ deals, today, board, onMove }: Options) {
  const [held, setHeldState] = useState<Held>();
  // The mouse can move and let go before React has rendered the move, so a drop reads this instead
  const latest = useRef<Held>(undefined);
  const [keyboardDeal, setKeyboardDeal] = useState<number>();
  const [announcement, setAnnouncement] = useState("");
  const shown = held ? applyMove(deals, held.move, today) : deals;

  function setHeld(next: Held | undefined) {
    latest.current = next;
    setHeldState(next);
  }

  function pickUp(id: number, by: Held["by"]) {
    const deal = deals.find((each) => each.id === id);
    if (deal) setHeld({ by, move: { dealId: id, stage: deal.stage, position: deal.position } });
  }

  function drop() {
    if (latest.current) onMove(latest.current.move);
    setHeld(undefined);
  }

  const mouseDealId = held?.by === "mouse" ? held.move.dealId : undefined;
  useEffect(() => {
    if (mouseDealId === undefined) return;
    const start = deals.find((deal) => deal.id === mouseDealId);
    let pointer: { x: number; y: number } | undefined;

    function follow() {
      if (!pointer || !board.current || !start) return;
      const { stage, position } = dropPlace(board.current, pointer, start.id) ?? start;
      const now = latest.current?.move;
      if (!now || (now.stage === stage && now.position === position)) return;
      setHeld({ by: "mouse", move: { dealId: start.id, stage, position } });
    }
    function onPointerMove(event: PointerEvent) {
      pointer = { x: event.clientX, y: event.clientY };
      follow();
    }

    window.addEventListener("pointermove", onPointerMove);
    // A column scrolls by itself when a card is held near its end
    window.addEventListener("scroll", follow, true);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", follow, true);
    };
  }, [mouseDealId, deals, board]);

  function onCardKeyDown(event: KeyboardEvent, deal: Deal) {
    const holding = held?.by === "keyboard" && held.move.dealId === deal.id;
    if (!holding) {
      if (event.key !== " " || held) return;
      event.preventDefault();
      pickUp(deal.id, "keyboard");
      setKeyboardDeal(deal.id);
      setAnnouncement(`Picked up ${deal.name}. ${describe(deal.stage, deal.position, deals)}`);
      return;
    }

    if (event.key === " " || event.key === "Enter") {
      drop();
      setAnnouncement(`Dropped ${deal.name}. ${describe(held.move.stage, held.move.position, shown)}`);
    } else if (event.key === "Escape") {
      setHeld(undefined);
      setAnnouncement(`${deal.name} was put back.`);
    } else if (event.key.startsWith("Arrow")) {
      const move = arrowMove(deals, held.move, event.key);
      if (move) {
        setHeld({ by: "keyboard", move });
        setAnnouncement(describe(move.stage, move.position, applyMove(deals, move, today)));
      }
    } else if (event.key !== "Tab") {
      return;
    }
    // Tab does nothing while a card is held, because the card would be left in the air
    event.preventDefault();
  }

  return {
    held,
    /** The deals as they'd be if the card were dropped now. */
    shown,
    /** The last deal moved by keyboard. */
    keyboardDeal,
    /** For screen readers. */
    announcement,
    pickUpWithMouse: (id: number) => pickUp(id, "mouse"),
    drop,
    putBack: () => setHeld(undefined),
    onCardKeyDown,
  };
}

/** Such as "Proposal, 2 of 5" */
function describe(stage: Stage, position: number, deals: Deal[]) {
  return `${stage}, ${position + 1} of ${column(deals, stage).length}`;
}
