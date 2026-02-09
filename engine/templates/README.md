# PowerPoint Templates Directory

This directory should contain `.pptx` template files with named placeholders.

## Expected Templates

- `ma_template.pptx` - Main M&A Sell-Side template

## Placeholder Format

Use double curly braces for placeholders in text boxes:

- `{{COMPANY_NAME}}` - Company name
- `{{SECTOR}}` - Company sector
- `{{EXECUTIVE_SUMMARY}}` - AI-generated executive summary
- `{{INVESTMENT_THESIS}}` - AI-generated investment thesis
- `{{MARKET_OVERVIEW}}` - AI-generated market overview
- `{{DATE}}` - Current date (formatted as "Month Year")
- `{{LATEST_REVENUE}}` - Latest revenue figure
- `{{LATEST_EBITDA}}` - Latest EBITDA figure
- `{{EV_EBITDA}}` - EV/EBITDA multiple
- `{{ENTERPRISE_VALUE}}` - Enterprise value

## Template Creation Instructions

1. Create a new PowerPoint presentation in Microsoft PowerPoint
2. Design slides with Itau BBA branding (colors, fonts, logos)
3. Insert text boxes with placeholder text using the format above
4. Save as `.pptx` format
5. Place in this directory

## Notes

- If no template is found, the engine will generate a basic deck programmatically
- Charts must be updated separately using python-pptx chart APIs
- For best results, use the **same placeholder text** exactly as listed above
