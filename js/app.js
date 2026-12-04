/* African PF/SWF Capital Mapping — Main App */

// ─── Data accessors ────────────────────────────────────────────────
const D = {
  commitments: () => DATASET['Commitments_Database'] || [],
  pipeline:    () => DATASET['Active_Pipeline'] || [],
  funds:       () => DATASET['Funds_and_LP_Co-Investors'] || [],
  dfis:        () => DATASET['DFI_Co-Investor_Patterns'] || [],
  sources:     () => DATASET['Source_Library'] || [],
  swfs:        () => DATASET['Sovereign_Wealth_Funds'] || [],
  pensions:    () => DATASET['Pension_Funds'] || [],
  tier1:       () => DATASET['Tier_1_Candidates'] || [],
  country:     () => DATASET['Country_Summary'] || [],
  regulatory:  () => DATASET['Regulatory_vs_Behaviour'] || [],
  absentees:   () => DATASET['Absentees_Investigation'] || [],
};

// ─── Helpers ───────────────────────────────────────────────────────
const TRUE_DFI_NAMES = new Set([
  'AfDB',
  'BII',
  'BIO',
  'CDP Group',
  'DEG',
  'Dutch Good Growth Fund',
  'EBID',
  'EIB',
  'FinDev Canada',
  'FMO',
  'IFC',
  'IFU',
  'KfW',
  'Norfund',
  'OeEB',
  'Proparco',
  'SIFEM',
  'Swedfund',
  'US DFC',
]);

function isTrueDfiRow(row) {
  return TRUE_DFI_NAMES.has(String(row['DFI / Catalytic capital provider'] || '').trim());
}

function fmt(v) {
  if (v == null || v === '' || v === 'Not disclosed publicly') return '—';
  return String(v);
}

function fmtAUM(v) {
  if (!v || v == null) return '—';
  const n = parseFloat(String(v).replace(/[,$]/g, ''));
  if (isNaN(n)) return fmt(v);
  if (n >= 100000) return `$${(n/1000).toFixed(0)}bn`;
  if (n >= 1000)   return `$${(n/1000).toFixed(1)}bn`;
  return `$${n.toFixed(0)}m`;
}

function assetClass(str) {
  if (!str) return 'Other';
  const s = String(str).toLowerCase();
  if (s.includes('guarantee') || s.includes('credit enhancement')) return 'Credit';
  if (s.includes('fof') || s.includes('fund of fund') || s.includes('fund-of-fund') || s.includes('fundoffunds')) return 'Mixed';
  if (s.includes('private credit') || s.includes('sme debt') || s.includes('credit')) return 'Credit';
  if (s.includes('venture capital') || s.includes('vc') || s.includes('venture')) return 'VC';
  if (s.includes('direct equity') || s.includes('strategic stake') || s.includes('direct')) return 'Direct';
  if (s.includes('platform') || s.includes('holding company')) return 'Platform';
  if (s.includes('real assets') || s.includes('infrastructure') || s.includes('infra')) return 'RealAssets';
  if (s.includes('mixed') || s.includes('multi-asset')) return 'Mixed';
  if (s.includes('pe') || s.includes('private equity') || s.includes('equity')) return 'PE';
  return 'Other';
}

function assetLabel(key) {
  const labels = {
    PE: 'Private Equity',
    VC: 'Venture Capital',
    Credit: 'Private Credit / Fixed Income',
    RealAssets: 'Real Assets / Infrastructure Equity',
    Direct: 'Direct Equity / Strategic Stake',
    Platform: 'Platform / Holding Company',
    Mixed: 'Mixed / Multi-Asset',
    Other: 'Unknown / Not Disclosed'
  };
  return labels[key] || key;
}

function uniq(arr) { return [...new Set(arr.filter(Boolean))].sort(); }

const ASSET_TAXONOMY = [
  'Private Equity',
  'Venture Capital',
  'Private Credit / Fixed Income',
  'Real Assets / Infrastructure Equity',
  'Direct Equity / Strategic Stake',
  'Platform / Holding Company',
  'Mixed / Multi-Asset',
  'Unknown / Not Disclosed'
];

const APPROACH_TAXONOMY = [
  'Fund LP',
  'Fund of Funds LP',
  'Direct Investment',
  'Platform / Anchor Sponsor',
  'Co-investment',
  'Guarantee-backed Instrument',
  'Securitized Debt',
  'Mandate / Pipeline Only'
];

const FUND_APPROACH_LABELS = {
  'Fund LP': 'Fund',
  'Fund of Funds LP': 'Fund of Funds'
};

const VEHICLE_INSTRUMENT_TYPES = [
  'Fund',
  'Fund of Funds',
  'Guarantee-Backed Instrument',
  'Securitized Debt'
];

const FOCUS_TAXONOMY = [
  'Infrastructure',
  'SME Finance',
  'Agriculture / Food Security',
  'Financial Inclusion / Financial Services',
  'Healthcare',
  'Education',
  'Climate / Energy Transition',
  'Real Estate / Housing',
  'Digital / Technology',
  'Gender Lens',
  'Generalist',
  'Multi-Sector'
];

function normalizedAsset(row) {
  return row['Asset class normalized'] || row['Asset class'] || 'Unknown / Not Disclosed';
}

function classifiedAsset(row) {
  return assetLabel(assetClass(normalizedAsset(row)));
}

function investmentApproach(row) {
  return row['Investment approach'] || '';
}

function approachLabel(value, context = 'commitment') {
  if (context === 'fund') return FUND_APPROACH_LABELS[value] || value || '—';
  return value || '—';
}

function vehicleInstrumentType(row) {
  const asset = normalizedAsset(row);
  const approach = investmentApproach(row);
  if (approach === 'Securitized Debt') return approach;
  if (approach === 'Guarantee-backed Instrument' || asset === 'Guarantee / Credit Enhancement') return 'Guarantee-Backed Instrument';
  if (approach === 'Fund of Funds LP' || asset === 'Fund of Funds') return 'Fund of Funds';
  if (approach === 'Fund LP' && asset !== 'Direct Equity / Strategic Stake' && asset !== 'Platform / Holding Company') return 'Fund';
  return '';
}

function vehicleInstrumentRows() {
  return D.funds().filter(vehicleInstrumentType);
}

function focusTags(row) {
  return parseSemicolon(row['Sector / thematic focus']);
}

function populateTaxonomyFilter(id, values) {
  const el = document.getElementById(id);
  if (!el || el.dataset.populated === '1') return;
  values.forEach(v => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    el.appendChild(o);
  });
  el.dataset.populated = '1';
}

function populateAssetFilter(id, rows) {
  const available = new Set(rows.map(r => classifiedAsset(r)).filter(Boolean));
  populateTaxonomyFilter(id, ASSET_TAXONOMY.filter(v => available.has(v)));
}

function searchText(v) {
  return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function rowMatchesSearch(row, keys, query) {
  const q = searchText(query);
  if (!q) return true;
  return keys.some(k => searchText(row[k]).includes(q));
}

function parseSemicolon(str) {
  if (!str) return [];
  const text = String(str).trim();
  const parts = [];
  let buf = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if ((ch === ';' || ch === ',' || ch === '\n') && depth === 0) {
      if (buf.trim()) parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts.filter(Boolean);
}

function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function escAttr(s) {
  return escHtml(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function displayEntityName(name) {
  return String(name || '')
    .replace(/\s*\([^)]*(?:USD|US\$|EUR|GBP|GHS|commitment|anchor|first close|LP|investor)[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalAllocatorFilterName(name) {
  let value = displayEntityName(name);
  value = value
    .replace(/\s*\([^)]*(?:named|historical|recurring|cohort|likely|per |via |anchor)[^)]*\)/gi, '')
    .replace(/\s*[—-]\s*.*(?:anchor|commitment|amount|seed|disclosed).*$/gi, '')
    .replace(/\s+x\d+\b.*$/i, '')
    .replace(/^plus\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const key = searchText(value);
  const aliases = [
    { test: /(^|\b)(rssb|rwanda social security board)(\b|$)/, name: 'Rwanda Social Security Board (RSSB)' },
    { test: /(^|\b)(pic south africa|public investment corporation)(\b|$)|^pic$/, name: 'PIC South Africa' },
    { test: /(^|\b)(bpopf|botswana public officers pension fund)(\b|$)/, name: 'Botswana Public Officers Pension Fund (BPOPF)' },
    { test: /(^|\b)(nsia nigeria|nigeria sovereign investment authority)(\b|$)|^nsia$/, name: 'Nigeria Sovereign Investment Authority (NSIA)' },
    { test: /(^|\b)(nssf uganda|national social security fund uganda)(\b|$)/, name: 'NSSF Uganda' },
    { test: /(^|\b)napsa zambia(\b|$)/, name: 'NAPSA Zambia' }
  ];
  const hit = aliases.find(a => a.test.test(key));
  return hit ? hit.name : value;
}

function canonicalDfiFilterName(name) {
  const raw = String(name || '').trim();
  const compact = searchText(raw);
  const aliases = [
    { name: 'BII', tests: ['bii', 'cdc group', 'british international investment'] },
    { name: 'DFC', tests: ['us dfc', 'dfc', 'opic'] },
    { name: 'Proparco', tests: ['proparco', 'fisea'] },
    { name: 'Dutch Good Growth Fund', tests: ['dutch good growth fund', 'dggf'] },
    { name: 'FSD Africa Investments', tests: ['fsd africa investments', 'fsd africa'] },
    { name: 'GuarantCo / PIDG', tests: ['guarantco', 'pidg'] },
    { name: 'QIA', tests: ['qia', 'qatar investment authority'] }
  ];
  const hit = aliases.find(a => a.tests.some(t => compact.includes(t)));
  if (hit) return hit.name;
  return displayEntityName(raw).replace(/\s*\/\s*FISEA\b/i, '').trim() || raw;
}

function clickableEntityHtml(label, action, filterValue, extraClass = '') {
  const shown = label || '—';
  if (!filterValue || shown === '—') return escHtml(shown);
  return `<button type="button" class="entity-filter ${extraClass}" data-filter-action="${escAttr(action)}" data-filter-value="${escAttr(filterValue)}" title="Filter by ${escAttr(filterValue)}">${escHtml(shown)}</button>`;
}

function clearControls(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = false;
    else el.value = '';
  });
}

function activateTab(target) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === target));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`tab-${target}`)?.classList.add('active');
  if (target === 'network') initNetworkIfNeeded();
}

function showAllocatorCommitments(name) {
  const filterName = canonicalAllocatorFilterName(name) || name;
  clearControls(['comm-search','comm-asset-filter','comm-focus-filter','comm-approach-filter','comm-country-filter','comm-geo-filter','comm-conf-filter','comm-year-filter']);
  const search = document.getElementById('comm-search');
  if (search) search.value = filterName;
  activateTab('commitments');
  renderCommitments();
}

function showDfiVehicles(name) {
  const filterName = canonicalDfiFilterName(name);
  clearControls(['fund-search','fund-asset-filter','fund-focus-filter','fund-approach-filter','fund-geo-filter']);
  const search = document.getElementById('fund-search');
  if (search) search.value = filterName;
  activateTab('funds');
  renderFunds();
}

function handleEntityFilterClick(e) {
  const btn = e.target.closest('[data-filter-action]');
  if (!btn) return;
  const value = btn.dataset.filterValue || btn.textContent || '';
  if (btn.dataset.filterAction === 'allocator-commitments') {
    showAllocatorCommitments(value);
  } else if (btn.dataset.filterAction === 'dfi-vehicles') {
    showDfiVehicles(value);
  }
}

function sourceTokens(text) {
  return searchText(text).split(' ').filter(t => t.length >= 4 && ![
    'fund','funds','with','from','and','the','for','investment','investments','capital','source','press','release','report',
    'private','equity','africa','african','pension','pensions','partners','growth','infrastructure','development'
  ].includes(t));
}

function sourceFallbackLinks(row) {
  const hay = searchText(`${row['Source (short)'] || ''} ${row['Fund / Vehicle / Deal name'] || ''} ${row['Fund / Vehicle'] || ''} ${row['Allocator (institution)'] || ''} ${row['Named African PF/SWF LPs'] || ''}`);
  const rules = [
    { test: /nampro fund ii|namibia procurement fund|namibia infrastructure and development investment fund|allegrow fund|first capital housing fund|international housing fund ii ssa collector|desert stone fund|ino harith namibia infrastructure fund|konigstein affordable housing fund|konigstein capital property investment fund|mergence namibia|namibia mid cap fund|old mutual infrastructure equity investment fund trust|old mutual expanded infrastructure fund|preferred investment property fund trust|frontier property trust|spitz capital|tulive private equity|vpb namibia growth fund/, url: 'https://www.gipf.com.na/wp-content/uploads/2026/02/19663_GIPF-Integrated-Report_Interactive.pdf', title: 'GIPF Integrated Annual Report 2025' },
    { test: /old mutual private equity fund iv|ap ventures fund ii|ap ventures fund i|arch property fund|africa50 project finance|sanlam private equity mid market fund|housing impact fund of south africa|virunga africa fund 1|trinitas private equity continuity fund|schools and education investment impact fund|convergence partners digital infrastructure fund|mahlako energy fund|kleoss fund|kuramo africa opportunity ii|reimagine social impact retail fund|ethos private equity fund vi|sanari 3s growth fund|pan african private equity fund iii|sa sme fund|alterra africa accelerator fund|fireball fund 1|africa50 project development fund|neoma african fund iii|west africa emerging markets growth fund|medu capital fund iii|vantage mezzanine fund ii|south african workforce housing fund|temo mezzanine finance|idf capital/, url: 'https://www.gepf.co.za/wp-content/uploads/2025/11/ANNEXURES-TO-THE-GEPF-ANNUAL-FINANCIAL-STATEMENTS-31-March-2025.pdf', title: 'GEPF Annual Financial Statements 2025 annexures' },
    { test: /pembani remgro/, url: 'https://www.africaglobalfunds.com/news/private-equity/fundraising/pembani-remgro-infrastructure-fund-hits-first-close-at-245m/', title: 'Africa Global Funds - Pembani Remgro Infrastructure Fund first close' },
    { test: /convergence partners communications|convergence partners communication/, url: 'https://www.convergencepartners.com/2015-07-27-convergencepartnerspanafricanictinfrastructurefundtodriveafricanbroadbandpenetration', title: 'Convergence Partners - Communication Infrastructure Fund final close' },
    { test: /pencom multi fund|stanbic ibtc pension managers multiple funds/, url: 'https://www.stanbicibtcpension.com/nigeriapensionmanagers/pension-managers/help-desk/frequently-asked-questions/general-faqs/faq', title: 'Stanbic IBTC Pension Managers - Multi-Fund Structure FAQ' },
    { test: /helios investors ii iii iv|helios historical/, url: 'https://www.heliosinvestment.com/our-firm', title: 'Helios Investment Partners - firm and fund history' },
    { test: /ascent rift valley fund i arvf i|arvf i/, url: 'https://www.africaglobalfunds.com/news/private-equity/fundraising/arvf-hits-final-close-at-80m/', title: 'Africa Global Funds - Ascent Rift Valley Fund final close' },
    { test: /nigeria infrastructure fund|nif nsia sub fund/, url: 'https://nsia.com.ng/download/84/investment-policy/11782/nigeria-infrastructure-fund-investment-policy-statement-2021.pdf', title: 'NSIA - Nigeria Infrastructure Fund investment policy statement' },
    { test: /ez international|el ezaby|tsfe healthcare/, url: 'https://tsfe.com/press.html', title: 'The Sovereign Fund of Egypt - press and portfolio releases' },
    { test: /capmezzanine|inframaroc|cdg capital materials/, url: 'https://www.cdg.ma/en/investment-0', title: 'CDG - Investment / CDG Invest Growth' },
    { test: /mohammed vi fund for investment|sectoral co investment funds/, url: 'https://www.fm6i.ma/en/capital-investissement-fonds-thematiques-et-sectoriels', title: 'FM6I - Capital-investissement: fonds thematiques et sectoriels' },
    { test: /stimulus investments|eos capital|housing financing programme|gipf disclosures/, url: 'https://www.gipf.com.na/unlisted-investments/', title: 'GIPF - Unlisted Investments portfolio overview' },
    { test: /bpopf disclosures|botswana public officers pension fund various/, url: 'https://guardiansun.co.bw/News/bpopf-seeks-sweet-spot-in-alternative-investments', title: 'Guardian Sun - BPOPF alternative investments' },
    { test: /afc announcement of pic|pic south africa afc equity stake/, url: 'https://www.africaglobalfunds.com/news/investors/pic-to-invest-100m-in-afc/', title: 'Africa Global Funds - PIC to invest US$100m in AFC' },
    { test: /business in cameroon|cnps cameroon/, url: 'https://www.businessincameroon.com/finance/2906-13233-cameroons-national-social-security-fund-cnps-joins-africa-finance-corporation-afc-as-shareholder', title: 'Business in Cameroon - CNPS joins AFC as shareholder' },
    { test: /cote d ivoire|mauritius shareholders|national pension fund npf mauritius|national savings fund nsf mauritius/, url: 'https://www.africafc.org/news-and-insights/news/africa-finance-corporation-diversifies-shareholders-with-equity-from-c%C3%B4te-divoire-mauritius-and-africare', title: 'AFC - Shareholder equity from Cote d Ivoire and Mauritius' },
    { test: /ghana sierra leone seychelles|seychelles pension fund|government of sierra leone|ghana infrastructure investment fund|indian ocean shareholders/, url: 'https://www.africafc.org/news-and-insights/news/africa-finance-corporation-attracts-new-equity-from-ghana-sierra-leone-and-seychelles', title: 'AFC - Equity from Ghana, Sierra Leone and Seychelles' },
    { test: /egypt becomes first north african|government of egypt afc equity stake/, url: 'https://www.africafc.org/news-and-insights/news/egypt-becomes-first-north-african-shareholder-in-africa-finance-corporation', title: 'AFC - Egypt becomes first North African shareholder' },
    { test: /afc equity shareholder list|cdc gabon/, url: 'https://www.africafc.org/our-investors/equity', title: 'AFC - Our Investors' },
    { test: /catalyst fund ii|avca fund close coverage/, url: 'https://africaglobalfunds.com/news/private-equity/fundraising/catalyst-fund-ii-reaches-155m-final-close/', title: 'Africa Global Funds - Catalyst Fund II final close' },
    { test: /agaciro|agdf/, url: 'https://ifswf.org/sites/default/files/annual-reports/Agaciro%202021%20Annual%20Report.pdf', title: 'Agaciro Development Fund - 2021 annual report' },
    { test: /rssb disclosures|bk group|rwandair|strategic stakes/, url: 'https://rssb.rw/investment', title: 'Rwanda Social Security Board - Investment' },
    { test: /ssnit disclosures|direct stakes in ghanaian/, url: 'https://www.ssnit.org.gh/annual-reports/', title: 'SSNIT - Annual reports' },
    { test: /fsd djibouti|fsd disclosures|domestic strategic partnerships/, url: 'https://www.fsd.dj/who-we-are/', title: 'Fonds Souverain de Djibouti - mandate and investment role' }
  ];
  return rules.filter(r => r.test.test(hay)).map(r => ({
    url: r.url,
    label: 'source',
    title: r.title
  }));
}

function sourceLinksFor(row, kind) {
  const linksFromSourceIds = (sourceIds) => {
    const byId = new Map(D.sources().map(s => [String(s['Source ID'] || '').trim(), s]));
    const seen = new Set();
    return String(sourceIds || '').split(/[;,]/).map(t => t.trim()).filter(Boolean)
      .map(id => byId.get(id))
      .filter(s => s && s.URL && !seen.has(s.URL) && seen.add(s.URL))
      .map(s => ({
        url: s.URL,
        label: s['Source type'] || s.Allocator || 'source',
        title: s['Title / publication'] || s.URL
      }));
  };
  // Exact join: explicit Source IDs column (semicolon-separated, 'NONE' = no sources)
  const explicitIds = String(row['Source IDs'] || '').trim();
  if (explicitIds) {
    if (/^none$/i.test(explicitIds)) return [];
    const links = linksFromSourceIds(explicitIds);
    if (links.length) return links;
  }
  if (row['Source URL']) {
    return [{ url: row['Source URL'], label: row['Source (short)'] || 'source' }];
  }
  const vehicleName = row['Fund / Vehicle / Deal name'] || row['Fund / Vehicle'] || '';
  if (kind === 'fund' && vehicleName) {
    const vehicleKey = searchText(vehicleName);
    const inheritedIds = D.commitments()
      .filter(c => searchText(c['Fund / Vehicle / Client'] || c['Fund / Vehicle / Deal name']) === vehicleKey)
      .map(c => c['Source IDs'])
      .filter(Boolean)
      .join(';');
    const inheritedLinks = linksFromSourceIds(inheritedIds);
    if (inheritedLinks.length) return inheritedLinks;
  }
  const fallbackLinks = sourceFallbackLinks(row);
  if (fallbackLinks.length) return fallbackLinks;
  const sourceRows = D.sources().filter(s => s.URL);
  const short = searchText(row['Source (short)']);
  const shortTokens = searchText(row['Source (short)']).split(' ').filter(t => t.length >= 3 && ![
    'the','and','for','with','source','press','release','report','fund','funds',
    'pension','policy','africa','african','national','international','annual','finance','financial'
  ].includes(t));
  const vehicle = vehicleName;
  const allocator = row['Allocator (institution)'] || row['Named African PF/SWF LPs'] || '';
  const manager = row['GP or counterparty'] || row['Manager / GP'] || '';
  const vehicleTokens = sourceTokens(vehicle);
  const allocatorTokens = sourceTokens(allocator);
  const managerTokens = sourceTokens(manager);
  const scored = sourceRows.map(s => {
    const hay = searchText(`${s.Allocator || ''} ${s['Title / publication'] || ''} ${s['Used for'] || ''}`);
    let score = 0;
    if (short && hay.includes(short)) score += 120;
    shortTokens.slice(0, 6).forEach(t => { if (hay.includes(t)) score += 20; });
    vehicleTokens.forEach(t => { if (hay.includes(t)) score += 18; });
    allocatorTokens.slice(0, 5).forEach(t => { if (hay.includes(t)) score += 8; });
    managerTokens.slice(0, 4).forEach(t => { if (hay.includes(t)) score += 6; });
    if (kind === 'fund' && vehicleTokens.length && score >= 18) score += 10;
    return { source: s, score };
  }).filter(x => x.score >= 40)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(x => ({
      url: x.source.URL,
      label: x.source['Source type'] || x.source.Allocator || 'source',
      title: x.source['Title / publication'] || x.source.URL
    }));
  const seen = new Set();
  return scored.filter(s => {
    if (seen.has(s.url)) return false;
    seen.add(s.url);
    return true;
  });
}

function sourceLinksHtml(row, kind) {
  const links = sourceLinksFor(row, kind);
  if (!links.length) return '<span class="map-muted">No source link matched</span>';
  return links.map((s, i) => `<a href="${escHtml(s.url)}" target="_blank" rel="noopener" title="${escHtml(s.title || s.url)}">${escHtml(i === 0 ? 'source' : `source ${i + 1}`)}</a>`).join(' ');
}

function assetTag(ac) {
  const key = assetClass(ac);
  return `<span class="asset-tag asset-${key}">${assetLabel(key)}</span>`;
}

const FUND_GEO_OPTIONS = [
  { value: 'Domestic', label: 'Domestic / single-country' },
  { value: 'Pan-Africa', label: 'Pan-Africa' },
  { value: 'Sub-Saharan Africa', label: 'Sub-Saharan Africa' },
  { value: 'North Africa', label: 'North Africa' },
  { value: 'Southern Africa', label: 'Southern Africa' },
  { value: 'East Africa', label: 'East Africa' },
  { value: 'West Africa', label: 'West Africa' },
  { value: 'Central Africa', label: 'Central Africa' },
  { value: 'Regional', label: 'Regional / multi-country' },
  { value: 'Botswana', label: 'Botswana' },
  { value: 'Cote dIvoire', label: "Cote d'Ivoire" },
  { value: 'DRC', label: 'DRC' },
  { value: 'Egypt', label: 'Egypt' },
  { value: 'Ethiopia', label: 'Ethiopia' },
  { value: 'Ghana', label: 'Ghana' },
  { value: 'Kenya', label: 'Kenya' },
  { value: 'Morocco', label: 'Morocco' },
  { value: 'Nigeria', label: 'Nigeria' },
  { value: 'Rwanda', label: 'Rwanda' },
  { value: 'Senegal', label: 'Senegal' },
  { value: 'Tanzania', label: 'Tanzania' },
  { value: 'Uganda', label: 'Uganda' },
  { value: 'Zambia', label: 'Zambia' }
];

const FUND_COUNTRY_PATTERNS = [
  { tag: 'Botswana', region: 'Southern Africa', patterns: ['botswana'] },
  { tag: 'Cote dIvoire', region: 'West Africa', patterns: ['cote d ivoire', 'cote divoire', 'ivory coast'] },
  { tag: 'DRC', region: 'Central Africa', patterns: ['drc', 'democratic republic of congo'] },
  { tag: 'Egypt', region: 'North Africa', patterns: ['egypt'] },
  { tag: 'Ethiopia', region: 'East Africa', patterns: ['ethiopia'] },
  { tag: 'Ghana', region: 'West Africa', patterns: ['ghana'] },
  { tag: 'Kenya', region: 'East Africa', patterns: ['kenya'] },
  { tag: 'Morocco', region: 'North Africa', patterns: ['morocco'] },
  { tag: 'Nigeria', region: 'West Africa', patterns: ['nigeria'] },
  { tag: 'Rwanda', region: 'East Africa', patterns: ['rwanda'] },
  { tag: 'Senegal', region: 'West Africa', patterns: ['senegal'] },
  { tag: 'Tanzania', region: 'East Africa', patterns: ['tanzania'] },
  { tag: 'Uganda', region: 'East Africa', patterns: ['uganda'] },
  { tag: 'Zambia', region: 'Southern Africa', patterns: ['zambia'] }
];

function fundGeoTags(focus) {
  const raw = String(focus || '');
  const text = searchText(raw);
  const tags = new Set();
  if (!text) return tags;

  if (/\bpan africa\b|\bpan african\b|\bafrica\b/.test(text)) tags.add('Pan-Africa');
  if (text.includes('sub saharan')) tags.add('Sub-Saharan Africa');
  if (text.includes('north africa')) tags.add('North Africa');
  if (text.includes('southern africa')) tags.add('Southern Africa');
  if (text.includes('east africa')) tags.add('East Africa');
  if (text.includes('west africa')) tags.add('West Africa');
  if (text.includes('central africa')) tags.add('Central Africa');
  if (text.includes('regional')) tags.add('Regional');

  const countries = [];
  FUND_COUNTRY_PATTERNS.forEach(c => {
    if (c.patterns.some(p => text.includes(p))) {
      tags.add(c.tag);
      tags.add(c.region);
      countries.push(c.tag);
    }
  });

  const multiCountryMarkers = /[,+/]| and /.test(raw);
  if (countries.length === 1 && !multiCountryMarkers && !tags.has('Pan-Africa') && !tags.has('Sub-Saharan Africa')) {
    tags.add('Domestic');
  }
  if (countries.length > 1 || tags.has('Sub-Saharan Africa') || tags.has('North Africa') || tags.has('Southern Africa') || tags.has('East Africa') || tags.has('West Africa') || tags.has('Central Africa')) {
    if (!tags.has('Domestic')) tags.add('Regional');
  }
  return tags;
}

function populateFundGeoFilter() {
  const el = document.getElementById('fund-geo-filter');
  if (!el || el.dataset.populated === '1') return;
  const available = new Set();
  vehicleInstrumentRows().forEach(r => fundGeoTags(r['Geographic focus']).forEach(t => available.add(t)));
  FUND_GEO_OPTIONS.forEach(opt => {
    if (!available.has(opt.value)) return;
    const o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    el.appendChild(o);
  });
  el.dataset.populated = '1';
}

function populateCommitmentCountryFilter() {
  const el = document.getElementById('comm-country-filter');
  if (!el || el.dataset.populated === '1') return;
  const countries = uniq(D.commitments().map(r => r['Allocator country']).filter(Boolean)).sort((a, b) => String(a).localeCompare(String(b)));
  countries.forEach(country => {
    const o = document.createElement('option');
    o.value = country;
    o.textContent = country;
    el.appendChild(o);
  });
  el.dataset.populated = '1';
}

function confBadge(c) {
  const v = String(c || '').trim().charAt(0).toUpperCase();
  if (!v || v === 'N') return '';
  return `<span class="conf-${v}">${v}</span>`;
}

const COUNTRY_COORDS = {
  'Algeria': [2.6, 28.2], 'Angola': [17.9, -12.3], 'Benin': [2.3, 9.3],
  'Botswana': [24.7, -22.2], 'Burkina Faso': [-1.6, 12.3], 'Cameroon': [12.4, 5.7],
  'Côte d’Ivoire': [-5.5, 7.5], "Côte d'Ivoire": [-5.5, 7.5], 'Cote dIvoire': [-5.5, 7.5],
  'Egypt': [30.8, 26.8], 'Ethiopia': [39.6, 9.1], 'Gabon': [11.8, -0.6],
  'Ghana': [-1.0, 7.9], 'Kenya': [37.9, 0.3], 'Libya': [17.2, 26.3],
  'Mauritius': [57.6, -20.2], 'Morocco': [-6.1, 31.8], 'Mozambique': [35.5, -18.7],
  'Namibia': [17.1, -22.1], 'Nigeria': [8.7, 9.1], 'Rwanda': [29.9, -1.9],
  'Senegal': [-14.5, 14.4], 'Seychelles': [55.5, -4.7], 'Sierra Leone': [-11.8, 8.5],
  'South Africa': [24.0, -29.0], 'Tanzania': [34.9, -6.4], 'Togo': [1.0, 8.6],
  'Tunisia': [9.5, 34.0], 'Uganda': [32.3, 1.4], 'Zambia': [27.8, -13.1], 'Zimbabwe': [29.2, -19.0],
};

const AFRICA_MAP_NAMES = new Set([
  'Algeria','Angola','Benin','Botswana','Burkina Faso','Burundi','Cameroon','Central African Rep.','Chad','Congo','Dem. Rep. Congo',
  'Djibouti','Egypt','Eq. Guinea','Eritrea','Ethiopia','Gabon','Gambia','Ghana','Guinea','Guinea-Bissau','Ivory Coast','Kenya',
  'Lesotho','Liberia','Libya','Madagascar','Malawi','Mali','Mauritania','Morocco','Mozambique','Namibia','Niger','Nigeria',
  'Rwanda','S. Sudan','Senegal','Sierra Leone','Somalia','Somaliland','South Africa','Sudan','Tanzania','Togo','Tunisia',
  'Uganda','Zambia','Zimbabwe','eSwatini'
]);

let africaFeaturesPromise;

function countryCoord(country) {
  const c = String(country || '').trim();
  return COUNTRY_COORDS[c] || COUNTRY_COORDS[c.replace(/[’']/g, '')] || null;
}

function loadAfricaFeatures() {
  if (!africaFeaturesPromise) {
    africaFeaturesPromise = d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then(world => topojson.feature(world, world.objects.countries).features
        .filter(f => AFRICA_MAP_NAMES.has(f.properties?.name)))
      .catch(() => []);
  }
  return africaFeaturesPromise;
}

function initViewToggles() {
  document.querySelectorAll('.view-toggle').forEach(toggle => {
    toggle.querySelectorAll('.view-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const group = toggle.dataset.viewGroup;
        const view = btn.dataset.view;
        toggle.querySelectorAll('.view-toggle-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById(`${group}-list-view`)?.classList.toggle('active', view === 'list');
        document.getElementById(`${group}-map-view`)?.classList.toggle('active', view === 'map');
        if (group === 'inst') renderInstitutions();
        if (group === 'comm') renderCommitments();
      });
    });
  });
}

function renderAfricaMap(containerId, countries, mode) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const rows = countries.filter(d => countryCoord(d.country));
  if (!rows.length) {
    container.innerHTML = `<div class="map-error">No countries with mappable results under the current filters.</div>`;
    return;
  }

  container.innerHTML = `<div class="map-layout">
    <div class="map-canvas"><svg aria-label="Interactive Africa map"></svg></div>
    <div class="map-panel"></div>
  </div>`;
  const canvas = container.querySelector('.map-canvas');
  const panel = container.querySelector('.map-panel');
  const svg = d3.select(container).select('svg');
  const width = Math.max(680, canvas.clientWidth || 900);
  const height = 560;
  svg.attr('viewBox', `0 0 ${width} ${height}`);

  const maxCount = d3.max(rows, d => d.count) || 1;
  const radius = d3.scaleSqrt().domain([1, maxCount]).range([8, 34]);

  function panelHtml(d) {
    if (!d) return '<h3>Map View</h3><p class="map-muted">Click a country bubble to inspect matching rows.</p>';
    const statLabel = mode === 'institutions' ? 'Institutions' : 'Commitments';
    const secondary = mode === 'institutions'
      ? `<div class="map-stat-card"><strong>${fmtAUM(d.aum || 0)}</strong><span>Approx. AUM</span></div>`
      : `<div class="map-stat-card"><strong>${d.allocators || 0}</strong><span>Allocators</span></div>`;
    const detail = d.items.slice(0, 10).map(item => mode === 'institutions'
      ? `<div class="map-list-item"><strong>${clickableEntityHtml(item.name, 'allocator-commitments', item.name)}</strong><br><span class="map-muted">${escHtml(item.type)} · ${fmtAUM(item.aum)}</span></div>`
      : `<div class="map-list-item"><strong>${escHtml(item.vehicle)}</strong><br><span class="map-muted">${clickableEntityHtml(item.allocator, 'allocator-commitments', item.allocator)} · ${escHtml(item.asset)}</span></div>`
    ).join('');
    const detailWithSources = mode === 'commitments'
      ? d.items.slice(0, 10).map(item => `<div class="map-list-item"><strong>${escHtml(item.vehicle)}</strong><br><span class="map-muted">${clickableEntityHtml(item.allocator, 'allocator-commitments', item.allocator)} - ${escHtml(item.asset)}</span>${item.source ? `<div class="source-link">${item.source}</div>` : ''}</div>`).join('')
      : detail;
    return `<h3>${escHtml(d.country)}</h3>
      <p class="map-muted">${escHtml(d.caption || '')}</p>
      <div class="map-stat">
        <div class="map-stat-card"><strong>${d.count}</strong><span>${statLabel}</span></div>
        ${secondary}
      </div>
      <div class="map-list">${detailWithSources || '<div class="map-muted">No detail rows.</div>'}</div>`;
  }

  function draw(features) {
    const projection = features.length
      ? d3.geoMercator().fitExtent([[18, 18], [width - 18, height - 18]], { type: 'FeatureCollection', features })
      : d3.geoMercator().center([20, 1]).scale(width * 0.85).translate([width / 2, height / 2]);
    const path = d3.geoPath(projection);

    svg.append('g').selectAll('path')
      .data(features)
      .join('path')
      .attr('class', f => rows.some(d => d.country === f.properties?.name) ? 'map-country has-data' : 'map-country')
      .attr('d', path);

    const points = rows.map(d => ({ ...d, xy: projection(countryCoord(d.country)) })).filter(d => d.xy);
    const top = [...points].sort((a, b) => b.count - a.count)[0];
    panel.innerHTML = panelHtml(top);

    const g = svg.append('g');
    g.selectAll('circle')
      .data(points)
      .join('circle')
      .attr('class', d => d === top ? 'map-bubble active' : 'map-bubble')
      .attr('cx', d => d.xy[0])
      .attr('cy', d => d.xy[1])
      .attr('r', d => radius(d.count))
      .on('click', function(event, d) {
        g.selectAll('circle').classed('active', p => p === d);
        panel.innerHTML = panelHtml(d);
      });

    g.selectAll('text')
      .data(points.filter(d => d.count >= Math.max(2, maxCount * 0.35)))
      .join('text')
      .attr('class', 'map-label')
      .attr('x', d => d.xy[0])
      .attr('y', d => d.xy[1] - radius(d.count) - 5)
      .attr('text-anchor', 'middle')
      .text(d => d.country);
  }

  loadAfricaFeatures().then(draw);
}

function instType(row) {
  // Returns 'SWF' or 'PF'
  const t = String(row['Type'] || row['Allocator type'] || row['Mandate type'] || '').toLowerCase();
  if (t.includes('swf') || t.includes('sovereign') || t.includes('saving') || t.includes('stabilisation') || t.includes('strategic')) return 'SWF';
  return 'PF';
}

// ─── Tab switching ──────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.tab);
    });
  });
}

// ─── OVERVIEW TAB ───────────────────────────────────────────────────
function renderOverview() {
  const comms = D.commitments().filter(r => String(r['Confidence'] || '').trim() !== 'L');
  const allAllocators = uniq(comms.map(r => r['Allocator (institution)']));

  document.getElementById('stat-allocators').textContent = allAllocators.length;
  document.getElementById('stat-commitments').textContent = comms.length;
  document.getElementById('stat-funds').textContent = vehicleInstrumentRows().length;
  document.getElementById('stat-dfis').textContent = D.dfis().filter(isTrueDfiRow).length;

  // Top allocators by commitment count
  const byAlloc = {};
  comms.forEach(r => {
    const k = r['Allocator (institution)'];
    if (k) byAlloc[k] = (byAlloc[k] || 0) + 1;
  });
  const topAlloc = Object.entries(byAlloc).sort((a, b) => b[1] - a[1]).slice(0, 10);
  document.getElementById('top-allocators-list').innerHTML = topAlloc.map(([name, n]) =>
    `<tr>
      <td class="truncate" style="max-width:220px" title="${escHtml(name)}">${escHtml(name)}</td>
      <td class="num">${n}</td>
      <td style="width:120px">
        <div style="height:8px;background:#e4e8f0;border-radius:4px;overflow:hidden">
          <div style="height:100%;width:${Math.round(n/topAlloc[0][1]*100)}%;background:var(--teal);border-radius:4px"></div>
        </div>
      </td>
    </tr>`
  ).join('');

  // Commitments by asset class
  const byAsset = {};
  comms.forEach(r => {
    const k = classifiedAsset(r);
    byAsset[k] = (byAsset[k] || 0) + 1;
  });
  renderBreakdownTable('asset-breakdown', byAsset, {
    total: comms.length,
    barColor: '#1a3a5c',
    label: k => assetTag(k)
  });

  const byFocus = {};
  comms.forEach(r => {
    const tags = focusTags(r);
    (tags.length ? tags : ['Unknown / Not Disclosed']).forEach(k => {
      byFocus[k] = (byFocus[k] || 0) + 1;
    });
  });
  renderBreakdownTable('focus-breakdown', byFocus, { total: Math.max(...Object.values(byFocus), 1), barColor: '#1a7fa8' });

  const byApproach = {};
  comms.forEach(r => {
    const k = approachLabel(investmentApproach(r)) || 'Unknown / Not Disclosed';
    byApproach[k] = (byApproach[k] || 0) + 1;
  });
  renderBreakdownTable('approach-breakdown', byApproach, { total: comms.length, barColor: '#7c3aed' });

  const byCountry = {};
  comms.forEach(r => {
    const k = r['Allocator country'] || 'Unknown / Not Disclosed';
    byCountry[k] = (byCountry[k] || 0) + 1;
  });
  renderBreakdownTable('country-breakdown', byCountry, { total: Math.max(...Object.values(byCountry), 1), barColor: '#d97706' });

  renderCharts();
}

function renderBreakdownTable(id, counts, options = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const max = Math.max(options.total || 0, ...entries.map(([, n]) => n), 1);
  const label = options.label || (k => escHtml(k));
  const barColor = options.barColor || '#1a3a5c';
  el.innerHTML = entries
    .map(([k, n]) => `<tr>
      <td>${label(k)}</td>
      <td class="num">${n}</td>
      <td style="width:120px">
        <div style="height:8px;background:#e4e8f0;border-radius:4px;overflow:hidden">
          <div style="height:100%;width:${Math.round(n/max*100)}%;background:${barColor};border-radius:4px"></div>
        </div>
      </td>
    </tr>`).join('');
}

// ─── INSTITUTIONS TAB ───────────────────────────────────────────────
let instSort = { col: 'AUM (USD m, approx)', dir: -1 };

function renderInstitutions() {
  const pfs  = D.pensions().map(r => ({ ...r, _entityType: 'PF' }));
  const swfs = D.swfs().map(r => ({ ...r, _entityType: 'SWF' }));
  const tier1Names = new Set(D.tier1().map(r => r['Institution']).filter(Boolean));

  let rows = [...pfs, ...swfs];

  // Filter
  const q   = (document.getElementById('inst-search')?.value || '').toLowerCase();
  const typ = document.getElementById('inst-type-filter')?.value || '';
  const ctry = document.getElementById('inst-country-filter')?.value || '';
  const t1Only = document.getElementById('inst-tier1')?.checked || false;

  rows = rows.filter(r => {
    if (q && !String(r['Institution'] || '').toLowerCase().includes(q) &&
             !String(r['Country'] || '').toLowerCase().includes(q)) return false;
    if (typ === 'PF' && r._entityType !== 'PF') return false;
    if (typ === 'SWF' && r._entityType !== 'SWF') return false;
    if (ctry && r['Country'] !== ctry) return false;
    if (t1Only && !tier1Names.has(r['Institution'])) return false;
    return true;
  });

  // Sort
  rows.sort((a, b) => {
    const col = instSort.col;
    let av = a[col], bv = b[col];
    if (col === 'AUM (USD m, approx)') { av = parseFloat(av) || 0; bv = parseFloat(bv) || 0; }
    else { av = String(av || '').toLowerCase(); bv = String(bv || '').toLowerCase(); }
    if (av < bv) return -instSort.dir;
    if (av > bv) return instSort.dir;
    return 0;
  });

  document.getElementById('inst-result-count').textContent = `${rows.length} institutions`;
  renderInstitutionMap(rows);

  const tbody = document.getElementById('inst-tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="icon">🔍</div>No institutions match your filters.</div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => {
    const isTier1 = tier1Names.has(r['Institution']);
    const institution = r['Institution'] || '—';
    return `<tr>
      <td><span class="tag ${r._entityType === 'SWF' ? 'tag-swf' : 'tag-pf'}">${r._entityType}</span></td>
      <td class="truncate" style="max-width:240px;font-weight:500" title="${escAttr(institution)}">${clickableEntityHtml(institution, 'allocator-commitments', institution)}${isTier1 ? ' <span class="tag" style="background:#fef9e7;color:#7d6608;font-size:10px">T1</span>' : ''}</td>
      <td>${escHtml(r['Country'] || '—')}</td>
      <td class="truncate" style="max-width:160px" title="${escHtml(r['Type'] || r['Mandate type'] || '')}">${escHtml(r['Type'] || r['Mandate type'] || '—')}</td>
      <td class="num">${fmtAUM(r['AUM (USD m, approx)'])}</td>
      <td>${escHtml(r['As-of year'] || '—')}</td>
    </tr>`;
  }).join('');
}

function renderInstitutionMap(rows) {
  const grouped = new Map();
  rows.forEach(r => {
    const country = r['Country'];
    if (!countryCoord(country)) return;
    if (!grouped.has(country)) grouped.set(country, { country, count: 0, pf: 0, swf: 0, aum: 0, items: [] });
    const g = grouped.get(country);
    g.count += 1;
    g.pf += r._entityType === 'PF' ? 1 : 0;
    g.swf += r._entityType === 'SWF' ? 1 : 0;
    g.aum += parseFloat(r['AUM (USD m, approx)']) || 0;
    g.items.push({ name: r['Institution'] || '—', type: r._entityType, aum: r['AUM (USD m, approx)'] });
  });
  const countries = [...grouped.values()].map(d => ({
    ...d,
    caption: `${d.pf} pension funds · ${d.swf} sovereign wealth funds`,
    items: d.items.sort((a, b) => (parseFloat(b.aum) || 0) - (parseFloat(a.aum) || 0))
  })).sort((a, b) => b.count - a.count);
  renderAfricaMap('inst-map', countries, 'institutions');
}

function initInstitutions() {
  // Populate country filter
  const countries = uniq([...D.pensions(), ...D.swfs()].map(r => r['Country']).filter(c => c && c !== 'nan'));
  const cf = document.getElementById('inst-country-filter');
  countries.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; cf.appendChild(o); });

  ['inst-search','inst-type-filter','inst-country-filter'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderInstitutions);
    document.getElementById(id)?.addEventListener('change', renderInstitutions);
  });
  document.getElementById('inst-tier1')?.addEventListener('change', renderInstitutions);
  document.getElementById('inst-tbody')?.addEventListener('click', handleEntityFilterClick);
  document.getElementById('inst-map')?.addEventListener('click', handleEntityFilterClick);
  document.getElementById('inst-clear')?.addEventListener('click', () => {
    document.getElementById('inst-search').value = '';
    document.getElementById('inst-type-filter').value = '';
    document.getElementById('inst-country-filter').value = '';
    document.getElementById('inst-tier1').checked = false;
    renderInstitutions();
  });

  // Sortable columns
  document.querySelectorAll('#inst-table th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (instSort.col === col) instSort.dir *= -1;
      else { instSort.col = col; instSort.dir = -1; }
      document.querySelectorAll('#inst-table th .sort-arrow').forEach(a => a.textContent = '');
      th.querySelector('.sort-arrow').textContent = instSort.dir > 0 ? '↑' : '↓';
      renderInstitutions();
    });
  });
  renderInstitutions();
}

// ─── COMMITMENTS TAB ────────────────────────────────────────────────
let commSort = { col: 'Vintage / Year', dir: -1 };

function csvCell(value) {
  let text = String(value ?? '');
  if (/^\s*[=+@-]/.test(text) && typeof value !== 'number') text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function setCsvDownload(id, rows, kind, filename) {
  const button = document.getElementById(id);
  button.disabled = !rows.length;
  button.onclick = () => {
    if (!rows.length) return;
    const records = rows.map(row => ({
      ...row,
      ...(kind === 'fund' ? { 'Vehicle / instrument type': vehicleInstrumentType(row) } : {}),
      'Source URLs': sourceLinksFor(row, kind).map(link => link.url).join('; ')
    }));
    const columns = Object.keys(records[0]);
    const lines = [columns, ...records.map(row => columns.map(col => row[col]))];
    const csv = lines.map(line => line.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}

function renderCommitments() {
  let rows = D.commitments();

  const q    = document.getElementById('comm-search')?.value || '';
  const asst = document.getElementById('comm-asset-filter')?.value || '';
  const focus = document.getElementById('comm-focus-filter')?.value || '';
  const approach = document.getElementById('comm-approach-filter')?.value || '';
  const country = document.getElementById('comm-country-filter')?.value || '';
  const geo  = document.getElementById('comm-geo-filter')?.value || '';
  const conf = document.getElementById('comm-conf-filter')?.value || '';
  const yr   = document.getElementById('comm-year-filter')?.value || '';

  rows = rows.filter(r => {
    if (!rowMatchesSearch(r, ['Allocator (institution)','Fund / Vehicle / Deal name','GP or counterparty','Allocator country'], q)) return false;
    if (asst && classifiedAsset(r) !== asst) return false;
    if (focus && !focusTags(r).includes(focus)) return false;
    if (approach && investmentApproach(r) !== approach) return false;
    if (country && r['Allocator country'] !== country) return false;
    if (geo && !String(r['Geographic focus']||'').toLowerCase().includes(geo.toLowerCase())) return false;
    if (conf && String(r['Confidence']||'').charAt(0).toUpperCase() !== conf) return false;
    if (yr) {
      const vy = String(r['Vintage / Year']||'');
      if (!vy.includes(yr)) return false;
    }
    return true;
  });

  rows.sort((a, b) => {
    const col = commSort.col;
    let av = a[col], bv = b[col];
    if (col === 'Vintage / Year') {
      av = parseInt(String(av||'0')) || 0;
      bv = parseInt(String(bv||'0')) || 0;
    } else {
      av = String(av||'').toLowerCase();
      bv = String(bv||'').toLowerCase();
    }
    if (av < bv) return -commSort.dir;
    if (av > bv) return commSort.dir;
    return 0;
  });

  document.getElementById('comm-result-count').textContent = `${rows.length} commitments`;
  renderCommitmentMap(rows);
  setCsvDownload('comm-csv', rows, 'commitment', 'commitments');

  const tbody = document.getElementById('comm-tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="11"><div class="empty-state"><div class="icon">🔍</div>No commitments match.</div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(r => `<tr>
    <td style="max-width:200px;font-weight:500;white-space:normal;overflow-wrap:break-word">${clickableEntityHtml(r['Allocator (institution)'] || '—', 'allocator-commitments', r['Allocator (institution)'] || '')}</td>
    <td>${escHtml(r['Allocator country']||'—')}</td>
    <td class="truncate" style="max-width:180px" title="${escHtml(r['Fund / Vehicle / Deal name'])}">${escHtml(r['Fund / Vehicle / Deal name']||'—')}</td>
    <td>${escHtml(r['GP or counterparty']||'—')}</td>
    <td>${assetTag(classifiedAsset(r))}</td>
    <td>${escHtml(r['Sector / thematic focus']||'—')}</td>
    <td>${escHtml(r['Investment approach']||'—')}</td>
    <td>${escHtml(r['Geographic focus']||'—')}</td>
    <td class="num">${escHtml(r['Vintage / Year']||'—')}</td>
    <td>${confBadge(r['Confidence'])}</td>
    <td><div class="source-link">${sourceLinksHtml(r, 'commitment')}</div></td>
  </tr>`).join('');
}

function renderCommitmentMap(rows) {
  const grouped = new Map();
  rows.forEach(r => {
    const country = r['Allocator country'];
    if (!countryCoord(country)) return;
    if (!grouped.has(country)) grouped.set(country, { country, count: 0, allocatorsSet: new Set(), items: [] });
    const g = grouped.get(country);
    g.count += 1;
    g.allocatorsSet.add(r['Allocator (institution)']);
    g.items.push({
      allocator: r['Allocator (institution)'] || '—',
      vehicle: r['Fund / Vehicle / Deal name'] || '—',
      asset: classifiedAsset(r),
      source: sourceLinksHtml(r, 'commitment')
    });
  });
  const countries = [...grouped.values()].map(d => ({
    ...d,
    allocators: d.allocatorsSet.size,
    caption: `${d.allocatorsSet.size} allocator${d.allocatorsSet.size === 1 ? '' : 's'} with confirmed rows`,
    items: d.items
  })).sort((a, b) => b.count - a.count);
  renderAfricaMap('comm-map', countries, 'commitments');
}

function renderFunds() {
  let rows = vehicleInstrumentRows();
  const q    = document.getElementById('fund-search')?.value || '';
  const asst = document.getElementById('fund-asset-filter')?.value || '';
  const focus = document.getElementById('fund-focus-filter')?.value || '';
  const approach = document.getElementById('fund-approach-filter')?.value || '';
  const geo  = document.getElementById('fund-geo-filter')?.value || '';

  rows = rows.filter(r => {
    if (!rowMatchesSearch(r, ['Fund / Vehicle','Manager / GP','Named African PF/SWF LPs','Named DFI LPs'], q)) return false;
    if (asst && classifiedAsset(r) !== asst) return false;
    if (focus && !focusTags(r).includes(focus)) return false;
    if (approach && vehicleInstrumentType(r) !== approach) return false;
    if (geo && !fundGeoTags(r['Geographic focus']).has(geo)) return false;
    return true;
  });

  document.getElementById('fund-result-count').textContent = `${rows.length} vehicles / instruments`;

  const container = document.getElementById('funds-list');
  setCsvDownload('fund-csv', rows, 'fund', 'vehicles-and-instruments');
  if (!rows.length) {
    container.innerHTML = `<div class="empty-state"><div class="icon">🔍</div>No vehicles or instruments match.</div>`;
    return;
  }
  const ac = r => assetClass(classifiedAsset(r));
  container.innerHTML = rows.map(r => {
    const lps = parseSemicolon(r['Named African PF/SWF LPs']);
    const dfis = parseSemicolon(r['Named DFI LPs']);
    const sources = sourceLinksHtml(r, 'fund');
    return `<div class="fund-card asset-${ac(r)}">
      <div class="fund-name">${escHtml(r['Fund / Vehicle']||'—')}</div>
      <div class="fund-meta">
        ${assetTag(classifiedAsset(r))} &nbsp;
        ${escHtml(r['Manager / GP']||'—')} &nbsp;·&nbsp;
        ${escHtml(r['Vintage']||'—')} &nbsp;·&nbsp;
        ${escHtml(r['Geographic focus']||'—')} &nbsp;·&nbsp;
        <strong>${fmtAUM(r['Fund size (USD m)'])}</strong>
      </div>
      <div class="fund-lps"><strong>Focus:</strong> ${escHtml(r['Sector / thematic focus']||'—')} &nbsp; <strong>Type:</strong> ${escHtml(vehicleInstrumentType(r))}</div>
      ${lps.length ? `<div class="fund-lps"><strong>African LPs:</strong> ${lps.map(l => clickableEntityHtml(l, 'allocator-commitments', canonicalAllocatorFilterName(l), 'pill entity-pill')).join(' ')}</div>` : ''}
      ${dfis.length ? `<div class="fund-lps"><strong>DFIs and Other LPs:</strong> ${dfis.map(d => clickableEntityHtml(d, 'dfi-vehicles', canonicalDfiFilterName(d), 'pill entity-pill dfi-pill')).join(' ')}</div>` : ''}
      <div class="source-link"><strong>Sources:</strong> ${sources}</div>
    </div>`;
  }).join('');
}

function initCommitments() {
  populateAssetFilter('comm-asset-filter', D.commitments().filter(r => String(r['Confidence'] || '').trim() !== 'L'));
  populateAssetFilter('fund-asset-filter', vehicleInstrumentRows());
  ['comm-focus-filter','fund-focus-filter'].forEach(id => populateTaxonomyFilter(id, FOCUS_TAXONOMY));
  populateTaxonomyFilter('comm-approach-filter', APPROACH_TAXONOMY);
  populateTaxonomyFilter('fund-approach-filter', VEHICLE_INSTRUMENT_TYPES);
  populateFundGeoFilter();
  populateCommitmentCountryFilter();

  ['comm-search','comm-asset-filter','comm-focus-filter','comm-approach-filter','comm-country-filter','comm-geo-filter','comm-conf-filter','comm-year-filter'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderCommitments);
    document.getElementById(id)?.addEventListener('change', renderCommitments);
  });
  document.getElementById('comm-tbody')?.addEventListener('click', handleEntityFilterClick);
  document.getElementById('comm-map')?.addEventListener('click', handleEntityFilterClick);
  document.getElementById('comm-clear')?.addEventListener('click', () => {
    ['comm-search','comm-asset-filter','comm-focus-filter','comm-approach-filter','comm-country-filter','comm-geo-filter','comm-conf-filter','comm-year-filter'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    renderCommitments();
  });

  ['fund-search','fund-asset-filter','fund-focus-filter','fund-approach-filter','fund-geo-filter'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderFunds);
    document.getElementById(id)?.addEventListener('change', renderFunds);
  });
  document.getElementById('funds-list')?.addEventListener('click', handleEntityFilterClick);
  document.getElementById('fund-clear')?.addEventListener('click', () => {
    ['fund-search','fund-asset-filter','fund-focus-filter','fund-approach-filter','fund-geo-filter'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    renderFunds();
  });

  // Sortable columns
  document.querySelectorAll('#comm-table th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (commSort.col === col) commSort.dir *= -1;
      else { commSort.col = col; commSort.dir = -1; }
      document.querySelectorAll('#comm-table th .sort-arrow').forEach(a => a.textContent = '');
      th.querySelector('.sort-arrow').textContent = commSort.dir > 0 ? '↑' : '↓';
      renderCommitments();
    });
  });
  renderCommitments();
  renderFunds();
}

// ─── PIPELINE & MANDATES TAB ────────────────────────────────────────
let pipeSort = { col: 'Status category', dir: 1 };

function statusTag(status) {
  const s = String(status || '').toLowerCase();
  let cls = 'tag-pipeline';
  if (s.includes('member')) cls = 'tag-member';
  else if (s.includes('planned')) cls = 'tag-planned';
  else if (s.includes('expected')) cls = 'tag-expected';
  else if (s.includes('target')) cls = 'tag-targeted';
  else if (s.includes('mou')) cls = 'tag-mou';
  return `<span class="tag ${cls}">${escHtml(status || 'Pipeline')}</span>`;
}

function pipelineCountries(row) {
  return String(row['Allocator country'] || '').split('/').map(s => s.trim()).filter(Boolean);
}

function renderPipelineStats(rows) {
  document.getElementById('pipe-total').textContent = rows.length;
  document.getElementById('pipe-countries').textContent = uniq(rows.flatMap(pipelineCountries)).length;
}

function renderPipeline() {
  let rows = D.pipeline();
  const q = document.getElementById('pipe-search')?.value || '';
  const status = document.getElementById('pipe-status-filter')?.value || '';
  const country = document.getElementById('pipe-country-filter')?.value || '';
  const asset = document.getElementById('pipe-asset-filter')?.value || '';
  const conf = document.getElementById('pipe-conf-filter')?.value || '';

  rows = rows.filter(r => {
    if (!rowMatchesSearch(r, [
      'Entity / prospective allocator',
      'Fund / Vehicle / Deal name',
      'GP or counterparty',
      'Next milestone',
      'Source (short)'
    ], q)) return false;
    if (status && r['Status category'] !== status) return false;
    if (country && !pipelineCountries(r).includes(country)) return false;
    if (asset && classifiedAsset(r) !== asset) return false;
    if (conf && String(r['Pipeline confidence'] || '').charAt(0).toUpperCase() !== conf) return false;
    return true;
  });

  rows.sort((a, b) => {
    const col = pipeSort.col;
    let av = String(a[col] || '').toLowerCase();
    let bv = String(b[col] || '').toLowerCase();
    if (av < bv) return -pipeSort.dir;
    if (av > bv) return pipeSort.dir;
    return 0;
  });

  renderPipelineStats(rows);
  document.getElementById('pipe-result-count').textContent = `${rows.length} rows`;

  const tbody = document.getElementById('pipe-tbody');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="icon">🔍</div>No pipeline rows match.</div></td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const url = r['Source URL'];
    const source = url ? `<a href="${escHtml(url)}" target="_blank" rel="noopener">source</a>` : escHtml(r['Source (short)'] || '—');
    return `<tr>
      <td class="truncate" style="max-width:190px;font-weight:500" title="${escHtml(r['Entity / prospective allocator'])}">${escHtml(r['Entity / prospective allocator'] || '—')}</td>
      <td>${statusTag(r['Status category'])}</td>
      <td>${escHtml(r['Allocator country'] || '—')}</td>
      <td class="truncate" style="max-width:210px" title="${escHtml(r['Fund / Vehicle / Deal name'])}">${escHtml(r['Fund / Vehicle / Deal name'] || '—')}</td>
      <td class="truncate" style="max-width:150px" title="${escHtml(r['GP or counterparty'])}">${escHtml(r['GP or counterparty'] || '—')}</td>
      <td>${assetTag(classifiedAsset(r))}</td>
      <td class="truncate" style="max-width:160px" title="${escHtml(r['Potential size / target'])}">${escHtml(r['Potential size / target'] || '—')}</td>
      <td>${confBadge(r['Pipeline confidence'])}</td>
      <td style="min-width:260px">${escHtml(r['Next milestone'] || '')}<div class="source-link">${source}</div></td>
    </tr>`;
  }).join('');
}

function initPipeline() {
  const rows = D.pipeline();
  const statusFilter = document.getElementById('pipe-status-filter');
  uniq(rows.map(r => r['Status category'])).forEach(v => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    statusFilter.appendChild(o);
  });

  const countryFilter = document.getElementById('pipe-country-filter');
  uniq(rows.flatMap(pipelineCountries)).forEach(v => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    countryFilter.appendChild(o);
  });

  const assetFilter = document.getElementById('pipe-asset-filter');
  uniq(rows.map(r => classifiedAsset(r))).forEach(v => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    assetFilter.appendChild(o);
  });

  ['pipe-search','pipe-status-filter','pipe-country-filter','pipe-asset-filter','pipe-conf-filter'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', renderPipeline);
    document.getElementById(id)?.addEventListener('change', renderPipeline);
  });
  document.getElementById('pipe-clear')?.addEventListener('click', () => {
    ['pipe-search','pipe-status-filter','pipe-country-filter','pipe-asset-filter','pipe-conf-filter'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    renderPipeline();
  });

  document.querySelectorAll('#pipe-table th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (pipeSort.col === col) pipeSort.dir *= -1;
      else { pipeSort.col = col; pipeSort.dir = 1; }
      document.querySelectorAll('#pipe-table th .sort-arrow').forEach(a => a.textContent = '');
      th.querySelector('.sort-arrow').textContent = pipeSort.dir > 0 ? '↑' : '↓';
      renderPipeline();
    });
  });

  renderPipeline();
}

// ─── CHARTS TAB ────────────────────────────────────────────────────
let chartsInitialized = false;
const chartInstances = {};

function renderCharts() {
  if (chartsInitialized) return;
  chartsInitialized = true;

  renderDFIChart();
}

function renderDFIChart() {
  const canvas = document.getElementById('chart-dfi');
  if (!canvas || typeof Chart === 'undefined') return;

  const dfis = D.dfis()
    .filter(r => isTrueDfiRow(r) && r['Co-investments in funds with African PF/SWF LP'])
    .sort((a, b) => (b['Co-investments in funds with African PF/SWF LP'] || 0) - (a['Co-investments in funds with African PF/SWF LP'] || 0))
    .slice(0, 20);

  const labels = dfis.map(r => String(r['DFI / Catalytic capital provider']).replace(' (Norway)','').replace(' (Netherlands)','').replace(' (UK)','').replace(' (France)','').replace(' (Germany)','').replace(' (US)',''));
  const vals   = dfis.map(r => r['Co-investments in funds with African PF/SWF LP']);

  const ctx = canvas.getContext('2d');
  chartInstances.dfi = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ data: vals, backgroundColor: '#1a7fa8', borderRadius: 4, borderSkipped: false }]
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const r = dfis[ctx.dataIndex];
              return [`Count: ${ctx.parsed.x}`, `Role: ${String(r['Strategic role']||'').slice(0,60)}...`];
            }
          }
        }
      },
      scales: {
        x: { title: { display: true, text: 'Funds with African PF/SWF LP co-invested' }, beginAtZero: true, ticks: { stepSize: 1 } },
        y: { ticks: { font: { size: 11 } } }
      },
      maintainAspectRatio: false
    }
  });
}

// ─── INIT ──────────────────────────────────────────────────────────
function initTableTextControls() {
  for (const table of document.querySelectorAll('table')) {
    if (!table.querySelector('td.truncate')) continue;
    const wrap = table.closest('.data-table-wrap');
    if (!wrap) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn-clear table-text-control';
    button.textContent = 'Expand long text';
    button.setAttribute('aria-expanded', 'false');
    if (!table.id) table.id = table.tBodies[0].id + '-table';
    button.setAttribute('aria-controls', table.id);
    wrap.before(button);
    button.addEventListener('click', () => {
      const expanded = table.classList.toggle('wrap-table-text');
      table.querySelectorAll('.wrap-cell-text').forEach(cell => cell.classList.remove('wrap-cell-text'));
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Collapse long text' : 'Expand long text';
    });
    table.addEventListener('click', event => {
      const cell = event.target.closest('td.truncate');
      if (!cell || event.target.closest('button, a') || table.classList.contains('wrap-table-text')) return;
      if (cell.classList.contains('wrap-cell-text') || cell.scrollWidth > cell.clientWidth) {
        cell.classList.toggle('wrap-cell-text');
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initViewToggles();
  renderOverview();
  initInstitutions();
  initCommitments();
  initPipeline();
  initTableTextControls();
  // Network init deferred to first click
});
