import Link from "next/link";

interface EventsPaginationProps {
  currentPage: number;
  hasNextPage: boolean;
  nextCursor?: string | null;
  buildPageHref: (page: number, cursor?: string | null) => string;
}

export function EventsPagination({
  currentPage,
  hasNextPage,
  nextCursor,
  buildPageHref,
}: EventsPaginationProps) {
  return (
    <nav className="mt-2 flex items-center justify-center gap-3">
      {currentPage > 1 ? (
        <Link href={buildPageHref(currentPage - 1)} className="cyber-btn">
          Anterior
        </Link>
      ) : (
        <span className="cyber-btn cursor-not-allowed opacity-40">Anterior</span>
      )}

      <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00e5ff99]">
        Pagina {currentPage}
      </span>

      {hasNextPage ? (
        <Link href={buildPageHref(currentPage + 1, nextCursor)} className="cyber-btn">
          Siguiente
        </Link>
      ) : (
        <span className="cyber-btn cursor-not-allowed opacity-40">Siguiente</span>
      )}
    </nav>
  );
}
