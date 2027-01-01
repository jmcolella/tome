"use client";

import { Button, Empty, Progress, Space, Table, Tag, theme } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { SortOrder } from "antd/es/table/interface";
import { EditOutlined } from "@ant-design/icons";
import { BookApiEntity } from "@/app/api/books/types";
import { BookStatus } from "@/app/server/books/types";
import BookActions from "@/app/tome/components/BookActions";
import {
  BOOK_STATUS_DISPLAY,
  getProgressPercent,
} from "@/app/tome/utils/bookUtils";
import { formatDate, parseDateFromApi } from "@/app/tome/utils/dateUtils";

interface BookTableProps {
  books: BookApiEntity[];
  emptyText: string;
  onView: (book: BookApiEntity) => void;
  onEdit: (book: BookApiEntity) => void;
}

/**
 * Builds a numeric sorter that keeps books without a value at the bottom in
 * both directions. Ant Design negates the result when sorting descending, so
 * the "missing" result is flipped to cancel that out.
 */
function sortByNumber(
  getValue: (book: BookApiEntity) => number | null
) {
  return (
    a: BookApiEntity,
    b: BookApiEntity,
    order?: SortOrder
  ) => {
    const aValue = getValue(a);
    const bValue = getValue(b);

    if (aValue === null && bValue === null) return 0;

    const missingLast = order === "descend" ? -1 : 1;
    if (aValue === null) return missingLast;
    if (bValue === null) return -missingLast;

    return aValue - bValue;
  };
}

function getTime(date: Date | null): number | null {
  return parseDateFromApi(date)?.getTime() ?? null;
}

export default function BookTable({
  books,
  emptyText,
  onView,
  onEdit,
}: BookTableProps) {
  const { token } = theme.useToken();

  const columns: ColumnsType<BookApiEntity> = [
    {
      title: "Title",
      key: "title",
      sorter: (a, b) => a.title.localeCompare(b.title),
      // The click bubbles up to the row, which opens the details
      render: (_, book) => (
        <Button
          type="link"
          style={{
            padding: 0,
            height: "auto",
            whiteSpace: "normal",
            textAlign: "left",
          }}
        >
          {book.title}
        </Button>
      ),
    },
    {
      title: "Author",
      key: "author",
      render: (_, book) => book.authorName || "Unknown",
    },
    {
      title: "Status",
      key: "status",
      render: (_, book) => (
        <Tag color={BOOK_STATUS_DISPLAY[book.status].color}>
          {BOOK_STATUS_DISPLAY[book.status].label}
        </Tag>
      ),
    },
    {
      title: "Pages",
      key: "totalPages",
      sorter: sortByNumber((book) => book.totalPages),
      render: (_, book) => book.totalPages ?? "-",
    },
    {
      title: "Progress",
      key: "progress",
      width: 180,
      sorter: sortByNumber(getProgressPercent),
      render: (_, book) => (
        <Progress
          percent={getProgressPercent(book) ?? 0}
          status="normal"
          strokeColor={
            book.status === BookStatus.READ
              ? token.colorSuccess
              : token.colorInfo
          }
          format={(percent) => `${percent}%`}
        />
      ),
    },
    {
      title: "Started",
      key: "startDate",
      sorter: sortByNumber((book) => getTime(book.startDate)),
      render: (_, book) => formatDate(book.startDate) || "-",
    },
    {
      title: "Finished",
      key: "endDate",
      sorter: sortByNumber((book) => getTime(book.endDate)),
      render: (_, book) => formatDate(book.endDate) || "-",
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, book) => (
        // Keeps clicks here, and in the modals opened from here, off the row
        <div onClick={(e) => e.stopPropagation()}>
          <Space size={0}>
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => onEdit(book)}
            >
              Edit
            </Button>
            <BookActions book={book} onViewDetails={() => onView(book)} />
          </Space>
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={books}
      rowKey="sid"
      scroll={{ x: "max-content" }}
      pagination={{ defaultPageSize: 20, hideOnSinglePage: true }}
      locale={{ emptyText: <Empty description={emptyText} /> }}
      onRow={(book) => ({
        onClick: () => onView(book),
        style: { cursor: "pointer" },
      })}
    />
  );
}
