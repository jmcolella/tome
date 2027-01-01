"use client";

import { Button, Input, Select, Slider, Typography, theme } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { BookStatus } from "@/app/server/books/types";
import { BookListFilters } from "@/app/tome/hooks/books/useBookFilters";
import { BOOK_STATUS_DISPLAY } from "@/app/tome/utils/bookUtils";

const { Text } = Typography;

const statusOptions = Object.values(BookStatus).map((status) => ({
  value: status,
  label: BOOK_STATUS_DISPLAY[status].label,
}));

interface BookFiltersProps {
  filters: BookListFilters;
  onChange: (updates: Partial<BookListFilters>) => void;
  onReset: () => void;
}

export default function BookFilters({
  filters,
  onChange,
  onReset,
}: BookFiltersProps) {
  const { token } = theme.useToken();

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-end",
        gap: token.marginLG,
        marginBottom: token.marginLG,
      }}
    >
      <div style={{ flex: "1 1 200px" }}>
        <Text type="secondary">Title</Text>
        <Input
          aria-label="Filter by title"
          placeholder="Search titles"
          prefix={<SearchOutlined />}
          allowClear
          value={filters.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </div>
      <div style={{ flex: "2 1 320px" }}>
        <Text type="secondary">Status</Text>
        <Select<BookStatus[]>
          aria-label="Filter by status"
          mode="multiple"
          allowClear
          placeholder="All statuses"
          options={statusOptions}
          value={filters.statuses}
          onChange={(statuses) => onChange({ statuses })}
          style={{ width: "100%" }}
        />
      </div>
      <div style={{ flex: "1 1 200px" }}>
        <Text type="secondary">
          Progress: {filters.minProgress}% to {filters.maxProgress}%
        </Text>
        <Slider
          range
          ariaLabelForHandle={["Minimum progress", "Maximum progress"]}
          value={[filters.minProgress, filters.maxProgress]}
          onChange={([minProgress, maxProgress]) =>
            onChange({ minProgress, maxProgress })
          }
        />
      </div>
      <Button onClick={onReset}>Reset</Button>
    </div>
  );
}
