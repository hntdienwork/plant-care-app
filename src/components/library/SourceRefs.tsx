import { Link } from 'react-router';
import { sourceAnchorId, useSourceNumbering } from './source-numbering';

interface SourceRefsProps {
  /** Id nguồn theo đúng thứ tự trong dữ liệu. */
  ids: readonly string[];
}

/**
 * FR-22: dấu tham chiếu [n] cho mọi id, theo thứ tự mảng. Mỗi dấu là link nội trang
 * tới mục số n trong "Nguồn tham khảo", có tên dễ tiếp cận "Nguồn n: <tổ chức>".
 */
export function SourceRefs({ ids }: SourceRefsProps) {
  const { byId, basePath } = useSourceNumbering();
  const refs = ids.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [{ id, ...entry }] : [];
  });
  if (refs.length === 0) return null;

  return (
    <span className="ml-1 inline whitespace-nowrap">
      {refs.map(({ id, n, source }) => {
        const props = {
          'data-source-ref': n,
          'aria-label': `Nguồn ${n}: ${source.publisher}`,
          className:
            'mr-0.5 align-super text-xs font-semibold text-green-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-800',
        };
        // Ngoài trang thư viện: đi tới trang có danh sách nguồn mà không tải lại app.
        return basePath ? (
          <Link key={id} to={`${basePath}#${sourceAnchorId(n)}`} {...props}>
            [{n}]
          </Link>
        ) : (
          <a key={id} href={`#${sourceAnchorId(n)}`} {...props}>
            [{n}]
          </a>
        );
      })}
    </span>
  );
}
