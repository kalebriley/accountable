import { createColumnHelper } from "@tanstack/react-table";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { DataTable, type features } from "./DataTable";

interface Thing {
  id: number;
  name: string;
  town: string | null;
  size: number;
}

const column = createColumnHelper<typeof features, Thing>();
const columns = column.columns([
  column.accessor("name", { header: "Name", enableGlobalFilter: true }),
  column.accessor((row) => row.town ?? undefined, {
    id: "town",
    header: "Town",
    enableGlobalFilter: true,
  }),
  column.accessor("size", { header: "Size" }),
]);

const FEW: Thing[] = [
  { id: 1, name: "banana", town: null, size: 9 },
  { id: 2, name: "Cherry", town: "Leeds", size: 10 },
  { id: 3, name: "Apple", town: "York", size: 100 },
];
const MANY = Array.from({ length: 30 }, (_, index) => ({
  id: index,
  name: `Thing ${index + 1}`,
  town: null,
  size: index,
}));

function table(data: Thing[]) {
  const [onEdit, onDelete] = [vi.fn(), vi.fn()];
  const element = (rows: Thing[]) => (
    <DataTable
      things="things"
      data={rows}
      columns={columns}
      defaultSort={{ id: "name", desc: false }}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
  const { rerender } = render(element(data));
  return { onEdit, onDelete, change: (rows: Thing[]) => rerender(element(rows)) };
}

const names = () => screen.getAllByRole("rowheader").map((cell) => cell.textContent);
const heading = (name: string) => screen.getByRole("columnheader", { name });
const sortBy = (name: string) => userEvent.click(within(heading(name)).getByRole("button"));

test("search ignores case and looks only in the searched columns", async () => {
  table(FEW);
  const search = screen.getByRole("searchbox", { name: "Search things" });

  await userEvent.type(search, " LEE ");
  expect(names()).toEqual(["Cherry"]);
  expect(screen.getByText("1 to 1 of 1")).toBeInTheDocument();

  await userEvent.clear(search);
  await userEvent.type(search, "100");
  expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
  expect(screen.getByText("0 results")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(names()).toHaveLength(3);
});

test("sorts both ways, with an arrow, and empty values always last", async () => {
  table(FEW);
  expect(names()).toEqual(["Apple", "banana", "Cherry"]);
  expect(heading("Name")).toHaveAttribute("aria-sort", "ascending");
  expect(heading("Name")).toHaveTextContent("↑");

  await sortBy("Name");
  expect(names()).toEqual(["Cherry", "banana", "Apple"]);
  expect(heading("Name")).toHaveTextContent("↓");

  await sortBy("Town");
  expect(names()).toEqual(["Cherry", "Apple", "banana"]);
  await sortBy("Town");
  expect(names()).toEqual(["Apple", "Cherry", "banana"]);

  await sortBy("Size");
  expect(names()).toEqual(["banana", "Cherry", "Apple"]);
});

test("shows 12 rows a page", async () => {
  table(MANY);
  expect(names()).toEqual(Array.from({ length: 12 }, (_, index) => `Thing ${index + 1}`));
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("25 to 30 of 30")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

  await userEvent.type(screen.getByRole("searchbox"), "Thing 2");
  expect(screen.getByText("1 to 11 of 11")).toBeInTheDocument();
});

test("stays on its page after a delete, and moves back when that page has gone", async () => {
  const { change } = table(MANY);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  change(MANY.slice(1));
  expect(screen.getByText("25 to 29 of 29")).toBeInTheDocument();
  change(MANY.slice(0, 20));
  expect(screen.getByText("13 to 20 of 20")).toBeInTheDocument();
});

test("each row can be edited and deleted", async () => {
  const { onEdit, onDelete } = table(FEW);
  await userEvent.click(screen.getByRole("button", { name: "Edit banana" }));
  expect(onEdit).toHaveBeenCalledWith(FEW[0]);
  await userEvent.click(screen.getByRole("button", { name: "Delete Apple" }));
  expect(onDelete).toHaveBeenCalledWith(FEW[2]);
});
