// ============================================================
// DataTable.jsx
// Reusable admin table component.
// Accepts columns + rows, handles empty state and loading.
// ============================================================

import { cn } from "@utils/cn";
import { TableRowSkeleton } from "./Skeleton";
import { EmptyState } from "./States";

export default function DataTable({
  columns, // [{ key, label, className, render? }]
  rows, // array of data objects
  keyField = "id",
  isLoading = false,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  skeletonRows = 5,
  className,
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border overflow-hidden",
        className,
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          {/* Header */}
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap",
                    col.className,
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody className="divide-y divide-border">
            {isLoading ? (
              Array.from({ length: skeletonRows }).map((_, i) => (
                <TableRowSkeleton key={i} cols={columns.length} />
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle ?? "No records found"}
                    description={emptyDescription}
                    className="py-12"
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row[keyField]}
                  className="hover:bg-muted/20 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 text-foreground align-middle",
                        col.className,
                      )}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
