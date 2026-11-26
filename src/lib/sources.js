// The `source` column holds free-text citations. This maps the documents they name
// to the published originals. Add an entry here when a new document is cited.

const NID_2026 =
  'https://www.epa.ie/publications/monitoring--assessment/climate-change/air-emissions/Ireland-NID-2026.pdf';
// Printed page N of the 2026 NID is page N + 16 of the PDF.
const NID_PAGE_OFFSET = 16;
// PDF pages of tables that are cited without a page number.
const NID_TABLE_PAGES = { '6.34': 290 };

const IPCC_2006 = 'https://www.ipcc-nggip.iges.or.jp/public/2006gl';

const nidPage = (page) => ({ label: `Ireland NID 2026, p.${page}`, url: `${NID_2026}#page=${Number(page) + NID_PAGE_OFFSET}` });

// Each rule turns every match of its pattern into one link.
const RULES = [
  // "NID 2026 s.6.5.2 p.271" opens that page.
  {
    pattern: /\bNID 2026 s\.[\d.]*\d(?: [a-z]\b)?(?: eq [\d.-]*\d)? p\.(\d+)/g,
    link: (m) => nidPage(m[1]),
  },
  {
    pattern: /\bNID 2026 Table (\d+\.\d+)/g,
    link: (m) =>
      NID_TABLE_PAGES[m[1]] && { label: `Ireland NID 2026, Table ${m[1]}`, url: `${NID_2026}#page=${NID_TABLE_PAGES[m[1]]}` },
  },
  {
    pattern: /\bCRT (?:2026|4\.C)/g,
    link: () => ({ label: 'Ireland Common Reporting Tables 2026 (UNFCCC)', url: 'https://unfccc.int/documents/656399' }),
  },
  {
    pattern: /\bCRF 2024\b/g,
    link: () => ({ label: 'UNFCCC inventory submissions 2024', url: 'https://unfccc.int/ghg-inventories-annex-i-parties/2024' }),
  },
  {
    pattern: /\bNIR 2019\b/g,
    link: () => ({ label: 'Ireland NIR 2019 (UNFCCC)', url: 'https://unfccc.int/documents/194638' }),
  },
  {
    pattern: /\bIPCC 2013 Wetlands Suppl/g,
    link: () => ({ label: 'IPCC 2013 Wetlands Supplement', url: 'https://www.ipcc-nggip.iges.or.jp/public/wetlands/' }),
  },
  {
    pattern: /\bIPCC 2006 Vol 4 (?:Ch 7|Table 7\.)/g,
    link: () => ({
      label: 'IPCC 2006 Guidelines, Vol 4 Ch 7 (Wetlands)',
      url: `${IPCC_2006}/pdf/4_Volume4/V4_07_Ch7_Wetlands.pdf`,
    }),
  },
  {
    pattern: /\bIPCC 2006 Vol 4 Table 2\./g,
    link: () => ({
      label: 'IPCC 2006 Guidelines, Vol 4 Ch 2 (Generic methods)',
      url: `${IPCC_2006}/pdf/4_Volume4/V4_02_Ch2_Generic.pdf`,
    }),
  },
  {
    pattern: /\bIPCC 2006 default\b/g,
    link: () => ({ label: 'IPCC 2006 Guidelines, Vol 4', url: `${IPCC_2006}/vol4.html` }),
  },
  {
    pattern: /\bAitova et al\.,? 2023/g,
    link: () => ({
      label: 'Aitova et al. 2023, Mires and Peat',
      url: 'https://www.mires-and-peat.net/article/128777-a-review-of-greenhouse-gas-emissions-and-removals-from-irish-peatlands.pdf',
    }),
  },
  {
    pattern: /\bWilson et al\.,? 2015/g,
    link: () => ({ label: 'Wilson et al. 2015, Biogeosciences', url: 'https://doi.org/10.5194/bg-12-5291-2015' }),
  },
  {
    pattern: /\bJovani[ -]Sancho et al\.,? 2021/g,
    link: () => ({ label: 'Jovani-Sancho et al. 2021, Global Change Biology', url: 'https://doi.org/10.1111/gcb.15654' }),
  },
  {
    pattern: /\bYamulki et al\.,? 2013/g,
    link: () => ({ label: 'Yamulki et al. 2013, Biogeosciences', url: 'https://doi.org/10.5194/bg-10-1051-2013' }),
  },
  {
    pattern: /\bCruickshank et al\.,? 2000/g,
    link: () => ({ label: 'Cruickshank et al. 2000, J. Environmental Management', url: 'https://doi.org/10.1006/jema.2000.0330' }),
  },
];

/** Returns [{ label, url }] for the documents cited in `text`, in order of first mention. */
export function sourceLinks(text) {
  if (typeof text !== 'string') return [];

  const found = [];
  for (const { pattern, link } of RULES) {
    for (const match of text.matchAll(pattern)) {
      const result = link(match);
      if (result) found.push({ ...result, at: match.index });
    }
  }

  // A mention of the NID with no page or table still links to the document.
  // "NID 2027" and other editions are left alone.
  const nid = text.search(/\bNID\b(?! (?!2026)\d{4})/);
  if (nid >= 0 && !found.some((f) => f.url.startsWith(NID_2026))) {
    found.push({ label: 'Ireland NID 2026', url: NID_2026, at: nid });
  }

  const unique = new Map();
  for (const { label, url, at } of found.sort((a, b) => a.at - b.at)) {
    if (!unique.has(url)) unique.set(url, { label, url });
  }
  return [...unique.values()];
}
