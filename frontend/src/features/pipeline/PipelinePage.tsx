import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { Deal, Stage } from "../../api/types";
import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { PageHeading } from "../../components/PageHeading";
import { Loaded } from "../../components/States";
import { money } from "../../lib/format";
import { openTotals, STAGE_NAMES, STAGES } from "../../lib/stages";
import { DealForm } from "../deals/DealForm";
import { applyMove, arrowMove, column, columnTotals, type Move } from "./board";
import { CardFace, DealCard, HOW_TO_MOVE } from "./DealCard";
import { dropPlace } from "./dropPlace";
import styles from "./Pipeline.module.css";
import { useBoard } from "./useBoard";

export function PipelinePage() {
  const { query, deals, today, save } = useBoard();
  const [addingTo, setAddingTo] = useState<Stage>();
  const totals = deals && openTotals(deals);

  return (
    <>
      <PageHeading title="Pipeline" subtitle="Drag a card to change its stage or its place.">
        {totals && (
          <dl className={styles.totals}>
            <Total label="Open deals">{totals.count}</Total>
            <Total label="Total value">{money(totals.value)}</Total>
            <Total label="Expected revenue">{money(totals.expected)}</Total>
          </dl>
        )}
        <Button look="primary" icon="add" onClick={() => setAddingTo("New")}>
          Add deal
        </Button>
      </PageHeading>
      <Loaded query={query}>
        {() => <Board deals={deals ?? []} today={today} onMove={save} onAdd={setAddingTo} />}
      </Loaded>
      {addingTo && <DealForm start={{ stage: addingTo }} onClose={() => setAddingTo(undefined)} />}
    </>
  );
}

function Total({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="mono">{children}</dd>
    </div>
  );
}

interface BoardProps {
  deals: Deal[];
  today: string;
  onMove: (move: Move) => void;
  onAdd: (stage: Stage) => void;
}

/** A card that's been picked up, and where it would land if it were dropped now. */
interface Held {
  by: "mouse" | "keyboard";
  move: Move;
}

function Board({ deals, today, onMove, onAdd }: BoardProps) {
  const [held, setHeldState] = useState<Held>();
  // The mouse can move and let go before React has rendered the move, so a drop reads this instead
  const latest = useRef<Held>(undefined);
  const [keyboardDeal, setKeyboardDeal] = useState<number>();
  const [announcement, setAnnouncement] = useState("");
  const board = useRef<HTMLDivElement>(null);
  // A short distance, so that a click on a card's link isn't taken for a drag
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const heldDeal = deals.find((deal) => deal.id === held?.move.dealId);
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
  }, [mouseDealId, deals]);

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

  return (
    <DndContext
      sensors={sensors}
      accessibility={SILENT}
      onDragStart={({ active }) => pickUp(Number(active.id), "mouse")}
      onDragEnd={drop}
      onDragCancel={() => setHeld(undefined)}
    >
      <p id={HOW_TO_MOVE} hidden>
        Press Space to pick up this deal, the arrow keys to move it, Space to drop it, or Escape to
        put it back.
      </p>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      <div className={styles.scroll}>
        <div ref={board} className={styles.board}>
          {STAGE_NAMES.map((stage) => (
            <Column key={stage} stage={stage} cards={column(deals, stage)} onAdd={() => onAdd(stage)}>
              {column(shown, stage).map(({ id }) => {
                // While it's held, a card keeps the figures it had
                const deal = deals.find((each) => each.id === id)!;
                return (
                  <DealCard
                    key={id}
                    deal={deal}
                    moving={held?.move.dealId === id ? held.by : undefined}
                    keepFocus={keyboardDeal === id}
                    onKeyDown={(event) => onCardKeyDown(event, deal)}
                  />
                );
              })}
            </Column>
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {held?.by === "mouse" && heldDeal && (
          <div className={`${styles.card} ${styles.floating}`}>
            <CardFace deal={heldDeal} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/** Such as "Proposal, 2 of 5" */
function describe(stage: Stage, position: number, deals: Deal[]) {
  return `${stage}, ${position + 1} of ${column(deals, stage).length}`;
}

/** The board makes its own announcements, because its keyboard moves don't go through dnd-kit. */
const SILENT = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
};

interface ColumnProps {
  stage: Stage;
  /** The cards its figures are for. These don't change until a card is dropped. */
  cards: Deal[];
  onAdd: () => void;
  children: ReactNode;
}

function Column({ stage, cards, onAdd, children }: ColumnProps) {
  // Only so that dnd-kit knows which list to scroll
  const { setNodeRef } = useDroppable({ id: stage });
  const { count, value, expected } = columnTotals(cards);

  return (
    <section className={styles.column} aria-label={stage} data-stage={stage}>
      <div className={styles.top}>
        <div className={styles.name}>
          <span style={{ background: STAGES[stage].color }} />
          <h2>{stage}</h2>
          <span className="mono">{count}</span>
        </div>
        <span className={`mono ${styles.value}`}>{money(value)}</span>
        <span className={styles.expected}>
          Expected <span className="mono">{money(expected)}</span>
        </span>
      </div>
      <button type="button" className={styles.add} aria-label={`Add deal to ${stage}`} onClick={onAdd}>
        <Icon name="add" />
        Add deal
      </button>
      <div ref={setNodeRef} className={styles.cards}>
        {children}
      </div>
    </section>
  );
}
