import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { useDelete } from "../api/queries";
import type { Deal } from "../api/types";
import { deal, fakeBackend, laterAnswer, show } from "../test-support";
import { DeleteDialog } from "./DeleteDialog";

/** Starts a delete that waits for its answer. */
async function startDeleting() {
  const { answer, give } = laterAnswer();
  fakeBackend({ "GET /deals/1": deal(), "DELETE /deals/1?activity_count=0&stage_change_count=0": answer });
  const [onClose, onDeleted] = [vi.fn(), vi.fn()];
  function Example() {
    const deletion = useDelete<Deal>("deals");
    return (
      <DeleteDialog
        kind="deal"
        name="Website"
        record={deal()}
        consequences={() => ""}
        {...{ deletion, onClose, onDeleted }}
      />
    );
  }
  show(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Delete deal" }));
  return { give, onClose, onDeleted };
}

test("can't be closed while it's deleting, so what comes next always happens", async () => {
  const { give, onClose, onDeleted } = await startDeleting();
  await userEvent.keyboard("{Escape}");
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).not.toHaveBeenCalled();

  give(new Response(null, { status: 204 }));
  expect(await screen.findByText("Deal deleted")).toBeInTheDocument();
  expect(onClose).toHaveBeenCalledOnce();
  expect(onDeleted).toHaveBeenCalledOnce();
});

test("can be closed once a delete has failed", async () => {
  const { give, onClose, onDeleted } = await startDeleting();
  give(Response.json({ message: "This deal doesn't exist." }, { status: 404 }));
  expect(await screen.findByRole("alert")).toHaveTextContent("This deal doesn't exist.");
  await userEvent.keyboard("{Escape}");
  expect(onClose).toHaveBeenCalledOnce();
  expect(onDeleted).not.toHaveBeenCalled();
});
