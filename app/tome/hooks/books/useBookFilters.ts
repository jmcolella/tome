import { useState } from "react";
import { BookApiEntity } from "@/app/api/books/types";
import { BookStatus } from "@/app/server/books/types";
import { getProgressPercent } from "@/app/tome/utils/bookUtils";

export interface BookListFilters {
  title: string;
  /** An empty list means every status. */
  statuses: BookStatus[];
  minProgress: number;
  maxProgress: number;
}

const defaultFilters: BookListFilters = {
  title: "",
  statuses: [BookStatus.WANT_TO_READ, BookStatus.READING, BookStatus.READ],
  minProgress: 0,
  maxProgress: 100,
};

function matchesFilters(
  book: BookApiEntity,
  filters: BookListFilters
): boolean {
  const progress = getProgressPercent(book) ?? 0;

  return (
    book.title.toLowerCase().includes(filters.title.trim().toLowerCase()) &&
    (filters.statuses.length === 0 || filters.statuses.includes(book.status)) &&
    progress >= filters.minProgress &&
    progress <= filters.maxProgress
  );
}

export default function useBookFilters(books: BookApiEntity[] | null) {
  const [filters, setFilters] = useState<BookListFilters>(defaultFilters);

  return {
    filters,
    filteredBooks: (books ?? []).filter((book) =>
      matchesFilters(book, filters)
    ),
    updateFilters: (updates: Partial<BookListFilters>) =>
      setFilters((current) => ({ ...current, ...updates })),
    resetFilters: () => setFilters(defaultFilters),
  };
}
