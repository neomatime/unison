// The agreement document as a PDF: A4, the key terms, the numbered clauses and the signature lines. Written with createElement
// (no JSX) so node's test runner can load and render it. Text goes through pdfText so a character the font cannot draw becomes "?".
import { createElement as h } from 'react'
import { Document, Page, Text, View, renderToBuffer, type Styles } from '@react-pdf/renderer'

import { PDF_FONT_FAMILY } from '../documents/pdf/render-document-pdf.ts'
import { allowLongRunsToWrap, pdfText } from '../documents/pdf/pdf-text.ts'
import { documentFacts, type AgreementDocumentContent } from './clauses.ts'
import { formatDate } from './model.ts'

type Style = Styles[string]
const INK = '#0c2a4d'
const MUTED = '#4a6585'
const RULE = '#c9d4e3'
const s = (style: Style): Style => style
const t = (raw: string | null | undefined) => allowLongRunsToWrap(pdfText(raw))

function signature(name: string, party: string) {
  return h(
    View,
    { wrap: false, style: s({ width: '46%' }) },
    h(Text, { style: s({ fontSize: 8, letterSpacing: 1.6, color: MUTED }) }, t(party).toUpperCase()),
    h(View, { style: s({ marginTop: 34, borderBottomWidth: 0.8, borderBottomColor: INK }) }),
    h(Text, { style: s({ marginTop: 4, fontSize: 9 }) }, t(name)),
    h(Text, { style: s({ marginTop: 10, fontSize: 8, color: MUTED }) }, 'Date'),
    h(View, { style: s({ marginTop: 14, borderBottomWidth: 0.8, borderBottomColor: RULE }) }),
  )
}

export function buildAgreementPdfElement(content: AgreementDocumentContent, options: { draft: boolean; version: number | null }) {
  const title = `Agreement ${content.reference}`
  return h(
    Document,
    { title: t(title), author: t(content.provider), creator: 'UNISON', producer: 'UNISON' },
    h(
      Page,
      { size: 'A4', style: s({ fontFamily: PDF_FONT_FAMILY, fontSize: 10, color: INK, padding: 48, paddingBottom: 56 }) },
      h(Text, { style: s({ fontSize: 8.5, letterSpacing: 2.4, color: MUTED }) }, t(options.draft ? 'DRAFT, NOT FOR SIGNATURE' : `VERSION ${options.version ?? 1}`)),
      h(Text, { style: s({ marginTop: 6, fontSize: 20 }) }, t(title)),
      h(Text, { style: s({ marginTop: 2, fontSize: 10, color: MUTED }) }, t(`Produced ${formatDate(content.producedOn)}`)),
      h(
        View,
        { style: s({ marginTop: 18, borderTopWidth: 0.8, borderTopColor: RULE }) },
        ...documentFacts(content).map(([label, value]) =>
          h(
            View,
            { key: label, wrap: false, style: s({ flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 0.8, borderBottomColor: RULE }) },
            h(Text, { style: s({ width: '30%', fontSize: 9, color: MUTED }) }, t(label)),
            h(Text, { style: s({ width: '70%' }) }, t(value)),
          ),
        ),
      ),
      content.services.length
        ? h(
            View,
            { style: s({ marginTop: 18 }) },
            h(Text, { style: s({ fontSize: 8.5, letterSpacing: 2, color: MUTED }) }, 'SERVICES'),
            ...content.services.map((service, index) =>
              h(
                View,
                { key: `${index}-${service.name}`, wrap: false, style: s({ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 0.8, borderBottomColor: RULE }) },
                h(Text, { style: s({ width: '80%' }) }, t(service.name)),
                h(Text, { style: s({ width: '20%', textAlign: 'right' }) }, t(`${service.credits} credits`)),
              ),
            ),
          )
        : null,
      h(
        View,
        { style: s({ marginTop: 22 }) },
        h(Text, { style: s({ fontSize: 8.5, letterSpacing: 2, color: MUTED }) }, 'TERMS'),
        ...content.clauses.map((clause, index) =>
          h(
            View,
            { key: `${index}`, wrap: false, style: s({ flexDirection: 'row', marginTop: 8 }) },
            h(Text, { style: s({ width: 26, color: MUTED }) }, `${index + 1}.`),
            h(Text, { style: s({ flex: 1, lineHeight: 1.35 }) }, t(clause)),
          ),
        ),
      ),
      h(
        View,
        { wrap: false, style: s({ marginTop: 34, flexDirection: 'row', justifyContent: 'space-between' }) },
        signature('', content.provider),
        signature('', content.client),
      ),
      h(Text, { fixed: true, style: s({ position: 'absolute', bottom: 24, left: 48, right: 48, fontSize: 8, color: MUTED, textAlign: 'center' }), render: ({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) => `${t(content.reference)}   Page ${pageNumber} of ${totalPages}` }),
    ),
  )
}

export async function renderAgreementPdf(content: AgreementDocumentContent, options: { draft: boolean; version: number | null }): Promise<Buffer> {
  return renderToBuffer(buildAgreementPdfElement(content, options))
}
