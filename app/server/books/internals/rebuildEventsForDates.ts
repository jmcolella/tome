import { BookEventType } from "@/app/server/books/types";

export interface RebuildableEvent {
  eventType: BookEventType;
  dateEffective: Date;
  pageNumber: number | null;
}

interface RebuildEventsForDatesParams {
  /** Events at the latest version, oldest first. */
  events: RebuildableEvent[];
  currentStartDate: Date | null;
  currentEndDate: Date | null;
  newStartDate: Date | null;
  newEndDate: Date | null;
  /** Page recorded if a completion has to be added. */
  finalPage: number;
}

interface RebuildEventsForDatesResult {
  events: RebuildableEvent[];
  error: string | null;
}

export function isSameDate(a: Date | null, b: Date | null): boolean {
  return a?.getTime() === b?.getTime();
}

function describeDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
}

function insertAt(
  events: RebuildableEvent[],
  index: number,
  ...inserted: RebuildableEvent[]
): RebuildableEvent[] {
  const position = index === -1 ? events.length : index;
  return [...events.slice(0, position), ...inserted, ...events.slice(position)];
}

function applyStartDate(
  events: RebuildableEvent[],
  startDate: Date | null
): RebuildableEvent[] {
  if (!startDate) {
    return events.filter((e) => e.eventType !== BookEventType.STARTED);
  }

  const existing = events.find((e) => e.eventType === BookEventType.STARTED);
  const others = events.filter((e) => e !== existing);

  // First thing on its day, other than the book being added
  const index = others.findIndex(
    (e) =>
      e.dateEffective > startDate ||
      (isSameDate(e.dateEffective, startDate) &&
        e.eventType !== BookEventType.ADD_TO_LIBRARY)
  );
  const previousPage =
    others.slice(0, index === -1 ? undefined : index).at(-1)?.pageNumber ?? 0;

  return insertAt(others, index, {
    eventType: BookEventType.STARTED,
    dateEffective: startDate,
    pageNumber: existing ? existing.pageNumber : previousPage,
  });
}

function applyEndDate(
  events: RebuildableEvent[],
  params: RebuildEventsForDatesParams
): RebuildableEvent[] {
  const { currentEndDate, newEndDate, finalPage } = params;

  const existing = currentEndDate
    ? events.findLast((e) => e.eventType === BookEventType.COMPLETED)
    : undefined;

  if (!newEndDate) {
    return events.filter((e) => e !== existing);
  }

  // Logging the last page completes a book automatically, which leaves a
  // progress event alongside the completion. The two have to move together.
  const finalProgress = events.filter(
    (e) =>
      existing !== undefined &&
      e.eventType === BookEventType.PROGRESS &&
      e.pageNumber === existing.pageNumber &&
      isSameDate(e.dateEffective, existing.dateEffective)
  );
  const others = events.filter(
    (e) => e !== existing && !finalProgress.includes(e)
  );

  // Last thing on its day, other than the book being archived
  const index = others.findIndex(
    (e) =>
      e.dateEffective > newEndDate ||
      (isSameDate(e.dateEffective, newEndDate) &&
        e.eventType === BookEventType.ARCHIVED)
  );

  return insertAt(
    others,
    index,
    ...finalProgress.map((e) => ({ ...e, dateEffective: newEndDate })),
    {
      eventType: BookEventType.COMPLETED,
      dateEffective: newEndDate,
      pageNumber: existing ? existing.pageNumber : finalPage,
    }
  );
}

/**
 * Keeps page numbers from dropping when a book was started before it was added
 * to the library.
 */
function correctAddedPages(events: RebuildableEvent[]): RebuildableEvent[] {
  let highestPage = 0;

  return events.map((event) => {
    const pageNumber =
      event.eventType === BookEventType.ADD_TO_LIBRARY
        ? Math.max(event.pageNumber ?? 0, highestPage)
        : event.pageNumber;
    highestPage = Math.max(highestPage, pageNumber ?? 0);
    return { ...event, pageNumber };
  });
}

function validate(
  events: RebuildableEvent[],
  startDate: Date | null,
  endDate: Date | null
): string | null {
  const activity = events.filter(
    (e) =>
      e.eventType === BookEventType.STARTED ||
      e.eventType === BookEventType.PROGRESS
  );

  if (!startDate) {
    const hasHistory = events.some(
      (e) =>
        e.eventType === BookEventType.PROGRESS ||
        e.eventType === BookEventType.COMPLETED
    );
    return endDate || hasHistory
      ? "A start date is required once a book has progress or a finish date"
      : null;
  }

  if (endDate && endDate < startDate) {
    return "Finish date can't be before the start date";
  }

  const firstActivity = events.find(
    (e) =>
      e.eventType !== BookEventType.ADD_TO_LIBRARY &&
      e.eventType !== BookEventType.ARCHIVED
  );
  if (firstActivity && firstActivity.dateEffective < startDate) {
    return `Start date can't be after ${describeDate(firstActivity.dateEffective)}, when reading activity was first logged`;
  }

  const lastActivity = activity.at(-1);
  if (endDate && lastActivity && lastActivity.dateEffective > endDate) {
    return `Finish date can't be before ${describeDate(lastActivity.dateEffective)}, when reading activity was last logged`;
  }

  return null;
}

/**
 * Rewrites a book's event history to match new start and end dates, leaving
 * every other event in place. Returns an error if the dates contradict it.
 */
export function rebuildEventsForDates(
  params: RebuildEventsForDatesParams
): RebuildEventsForDatesResult {
  const { currentStartDate, currentEndDate, newStartDate, newEndDate } = params;
  let events = params.events;

  if (!isSameDate(currentStartDate, newStartDate)) {
    events = applyStartDate(events, newStartDate);
  }
  if (!isSameDate(currentEndDate, newEndDate)) {
    events = applyEndDate(events, params);
  }

  return {
    events: correctAddedPages(events),
    error: validate(events, newStartDate, newEndDate),
  };
}
