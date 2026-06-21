/**
 * Tiny wrapper around <script type="application/ld+json"> so structured-data
 * blobs survive React serialisation safely.
 *
 * IMPORTANT: only render objects you fully control. The contents are stringified
 * with JSON.stringify and emitted inside the script tag — escaping handles
 * `</script>` plus U+2028 / U+2029 line separators (which JSON allows inside
 * strings but JS source does not) per OWASP guidance.
 */

type Props = {
  data: Record<string, unknown> | Record<string, unknown>[]
}

// RegExp constructor + escape sequences so the source stays ASCII-only.
const LINE_SEP_RE = new RegExp('\\u2028', 'g')
const PARA_SEP_RE = new RegExp('\\u2029', 'g')

const safeStringify = (data: unknown): string =>
  JSON.stringify(data)
    .replace(/<\/(script)/gi, '<\\/$1')
    .replace(LINE_SEP_RE, '\\u2028')
    .replace(PARA_SEP_RE, '\\u2029')

export function JsonLd({ data }: Props) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeStringify(data) }}
    />
  )
}
