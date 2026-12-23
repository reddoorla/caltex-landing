// Prismic rich text -> Lexical editor state, for the node types CalTex uses:
// paragraph, heading1 to heading6, and the spans strong, em and hyperlink.
type Span = { data?: { target?: string; url?: string }; end: number; start: number; type: string }
type PrismicNode = { spans: Span[]; text: string; type: string }

const text = (value: string, format: number) => ({
  type: 'text',
  detail: 0,
  format,
  mode: 'normal',
  style: '',
  text: value,
  version: 1,
})

const inline = (node: PrismicNode) => {
  const cuts = new Set([0, node.text.length])
  for (const span of node.spans) {
    cuts.add(span.start)
    cuts.add(span.end)
  }
  const points = [...cuts].sort((a, b) => a - b)
  const out: unknown[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [from, to] = [points[i], points[i + 1]]
    const active = node.spans.filter((span) => span.start <= from && span.end >= to)
    const format =
      (active.some((s) => s.type === 'strong') ? 1 : 0) | (active.some((s) => s.type === 'em') ? 2 : 0)
    const leaf = text(node.text.slice(from, to), format)
    const link = active.find((s) => s.type === 'hyperlink')
    out.push(
      link
        ? {
            type: 'link',
            children: [leaf],
            direction: 'ltr',
            fields: { linkType: 'custom', newTab: link.data?.target === '_blank', url: link.data?.url },
            format: '',
            indent: 0,
            version: 3,
          }
        : leaf,
    )
  }
  return out
}

export const toLexical = (nodes: PrismicNode[] | undefined) => {
  if (!nodes?.length) return null
  return {
    root: {
      type: 'root',
      children: nodes.map((node) => {
        const heading = /^heading([1-6])$/.exec(node.type)
        return {
          type: heading ? 'heading' : 'paragraph',
          ...(heading ? { tag: `h${heading[1]}` } : { textFormat: 0, textStyle: '' }),
          children: inline(node),
          direction: 'ltr',
          format: '',
          indent: 0,
          version: 1,
        }
      }),
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  }
}
