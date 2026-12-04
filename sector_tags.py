"""Translate the source workbook's sector/focus labels for the dashboard export."""

# Each group maps existing workbook spellings to a sector, a focus, or both.
GROUPS = [
    ("Agriculture & food", "", "Agriculture / Food Security|Agribusiness / Food Security|Agribusiness / Food & Beverage"),
    ("Consumer goods & retail", "", "Consumer Products"),
    ("Consumer goods & retail", "Impact investing", "Impact / Retail"),
    ("Education", "", "Education"),
    ("Energy", "", "Energy"),
    ("Energy", "Renewable energy", "Renewable Energy|Renewable energy / distributed solar"),
    ("Energy", "Climate & environment", "Green hydrogen / energy transition / climate infrastructure|Energy Transition"),
    ("Financial services", "", "Financial Inclusion / Financial Services|Insurance"),
    ("Financial services", "Financial inclusion", "Financial inclusion"),
    ("Healthcare", "", "Healthcare"),
    ("Infrastructure", "", "Infrastructure|Multi-sector Infrastructure|Infrastructure Debt|Infrastructure Project Development|Infrastructure / Development Finance"),
    ("Manufacturing & materials", "", "Manufacturing|Construction Materials"),
    ("Mining & natural resources", "", "Mining|Mining / Natural Resources"),
    ("Real estate", "", "Property|Real estate|Real Estate / Housing|Urban development"),
    ("Real estate", "Commercial property", "Commercial real estate|Commercial Real Estate (Pan-African)"),
    ("Real estate", "Industrial & logistics property", "Industrial / Logistics"),
    ("Real estate", "Affordable housing", "Affordable Housing|Affordable / Workforce Housing"),
    ("Real estate", "Student housing", "Student Housing"),
    ("Technology & telecoms", "", "Digital / Technology|Digital Infrastructure|Technology|Telecoms"),
    ("Technology & telecoms", "SME & mid-market finance", "Technology-enabled SMEs"),
    ("Transport & logistics", "", "Logistics"),
    ("Water & environmental services", "", "Water Infrastructure|Water|Environmental Services"),
    ("Multi-sector", "", "Multi-sector|Generalist|Generalist (Pan-African PE)|Generalist (Sub-Saharan Africa PE)|Multi-Sector (Pan-African PE)"),
    ("Multi-sector", "SME & mid-market finance", "Multi-sector / SME"),
    ("", "SME & mid-market finance", "SME Finance|SME / Mid-market finance|Mid-market|Mid-market finance"),
    ("", "SME & mid-market finance; Impact investing", "SME Finance / Impact"),
    ("", "SME & mid-market finance; Growth companies", "SME / growth companies"),
    ("", "Growth companies", "Growth Equity|Moroccan growth companies / sectoral investment|Early-stage / growth companies"),
    ("", "Mezzanine finance", "Mezzanine"),
    ("", "Climate & environment", "Climate / Energy Transition|Clean-tech|Climate / Nature|Climate / Circular Economy"),
    ("", "Gender lens", "Gender Lens|Gender-lens / women fund managers"),
    ("", "", "Mixed / not disclosed"),
]

TAGS = {alias.casefold(): (sector, focus) for sector, focus, aliases in GROUPS
        for alias in aliases.split("|")}

for sector, focus, _ in GROUPS:
    if sector:
        TAGS.setdefault(sector.casefold(), (sector, ""))
    for theme in filter(None, focus.split("; ")):
        TAGS.setdefault(theme.casefold(), ("", theme))
TAGS["sector unspecified"] = ("", "")


def classify_sector_tags(value, vehicle):
    sectors, themes = set(), set()
    for raw in (value or "").split(";"):
        if not raw.strip():
            continue
        key = raw.strip().casefold()
        if key not in TAGS:
            raise ValueError(f"Unmapped sector or theme in workbook: {raw.strip()}")
        sector, focus = TAGS[key]
        if sector:
            sectors.add(sector)
        if focus:
            themes.update(focus.split("; "))
    # ALT Capital identifies the underlying investments as shopping centres.
    # https://altcapitalpartners.co.za/fund.html
    if vehicle == "Reimagine Social Impact Retail Fund":
        sectors = {"Real estate"}
        themes.update(["Commercial property", "Impact investing"])
    if len(sectors) > 1:
        sectors.discard("Multi-sector")
    return "; ".join(sorted(sectors)) or "Sector unspecified", "; ".join(sorted(themes)) or None
