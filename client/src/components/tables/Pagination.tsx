import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../common/Button.js";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (newPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  total,
  onPageChange
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="py-3 px-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
      <div>
        Total <span className="font-semibold text-slate-700">{total}</span> data (Halaman{" "}
        <span className="font-semibold text-slate-700">{page}</span> dari{" "}
        <span className="font-semibold text-slate-700">{totalPages}</span>)
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Sebelumnya
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          Berikutnya
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};

