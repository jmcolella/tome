import { BookApiEntity } from "@/app/api/books/types";
import { BookStatus } from "@/app/server/books/types";

interface BookStatusDisplay {
  label: string;
  color: string;
}

export const BOOK_STATUS_DISPLAY: Record<BookStatus, BookStatusDisplay> = {
  [BookStatus.WANT_TO_READ]: { label: "Want to Read", color: "blue" },
  [BookStatus.READING]: { label: "Reading", color: "orange" },
  [BookStatus.READ]: { label: "Finished", color: "green" },
  [BookStatus.ARCHIVED]: { label: "Archived", color: "default" },
};

/**
 * Whole-number reading progress from 0 to 100, or null when the book has no
 * page count to measure against.
 */
export function getProgressPercent(book: BookApiEntity): number | null {
  if (!book.totalPages) {
    return null;
  }

  const percent = Math.round(((book.currentPage ?? 0) / book.totalPages) * 100);
  return Math.min(percent, 100);
}
