"use client";

import { useState } from "react";
import { Alert, Button, Spin, Typography, theme } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { redirect } from "next/navigation";
import AddBookModal from "@/app/tome/components/AddBookModal";
import BookFilters from "@/app/tome/components/BookFilters";
import BookTable from "@/app/tome/components/BookTable";
import BookViewModal from "@/app/tome/components/BookViewModal";
import EditBookModal from "@/app/tome/components/EditBookModal";
import useBookFilters from "@/app/tome/hooks/books/useBookFilters";
import useGetBooks from "@/app/tome/hooks/books/useGetBooks";
import useGetUser from "@/app/tome/hooks/user/useGetUser";
import { ROUTE_WELCOME } from "@/app/tome/routes";

const { Title, Text } = Typography;

enum ModalType {
  ADD = "ADD",
  VIEW = "VIEW",
  EDIT = "EDIT",
}

interface ModalState {
  type: ModalType;
  bookSid: string | null;
}

export default function BooksPage() {
  const { user, isLoading: userLoading } = useGetUser();
  const {
    books,
    isLoading: booksLoading,
    error,
  } = useGetBooks({ includeArchived: true });
  const { filters, filteredBooks, updateFilters, resetFilters } =
    useBookFilters(books);
  const [modal, setModal] = useState<ModalState | null>(null);
  const { token } = theme.useToken();

  if (userLoading || booksLoading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100%",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return redirect(ROUTE_WELCOME);
  }

  if (error || !books) {
    return (
      <Alert
        title="Error loading books"
        description={error?.message || "An error occurred"}
        type="error"
        showIcon
      />
    );
  }

  const closeModal = () => setModal(null);
  const selectedBook = books.find((book) => book.sid === modal?.bookSid);

  return (
    <div
      style={{
        maxWidth: 1400,
        margin: "0 auto",
        padding: token.paddingLG,
        backgroundColor: token.colorBgContainer,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: token.borderRadius,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: token.marginLG,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            All Books
          </Title>
          <Text type="secondary">
            Showing {filteredBooks.length} of {books.length}
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setModal({ type: ModalType.ADD, bookSid: null })}
        >
          Add Book
        </Button>
      </div>

      <BookFilters
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      <BookTable
        books={filteredBooks}
        emptyText={
          books.length === 0
            ? "No books yet. Add your first one to get started."
            : "No books match these filters"
        }
        onView={(book) => setModal({ type: ModalType.VIEW, bookSid: book.sid })}
        onEdit={(book) => setModal({ type: ModalType.EDIT, bookSid: book.sid })}
      />

      <AddBookModal
        open={modal?.type === ModalType.ADD}
        onClose={closeModal}
        onSuccess={closeModal}
      />
      {selectedBook && modal?.type === ModalType.VIEW && (
        <BookViewModal open book={selectedBook} onClose={closeModal} />
      )}
      {selectedBook && modal?.type === ModalType.EDIT && (
        <EditBookModal
          open
          book={selectedBook}
          onClose={closeModal}
          onSuccess={closeModal}
        />
      )}
    </div>
  );
}
