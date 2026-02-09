#!/usr/bin/env python3
"""
Pitchbook PowerPoint Generation Engine

Reads a JSON payload from stdin, generates a PowerPoint deck using python-pptx,
and outputs the path to the generated file via stdout.
"""

import sys
import json
import os
from datetime import datetime
from pathlib import Path

# Debug logging - print to stderr so it doesn't interfere with JSON output
def debug_log(msg):
    print(f"[DEBUG] {msg}", file=sys.stderr)

debug_log(f"Python executable: {sys.executable}")
debug_log(f"Python version: {sys.version}")
debug_log(f"Current working directory: {os.getcwd()}")
debug_log(f"sys.path: {sys.path[:3]}...")  # First 3 paths

try:
    debug_log("Attempting to import pptx...")
    from pptx import Presentation
    from pptx.util import Inches, Pt
    from pptx.enum.text import PP_ALIGN
    # RGBColor moved to pptx.util in newer versions
    try:
        from pptx.util import RGBColor
    except ImportError:
        from pptx.dml.color import RGBColor
    debug_log("Successfully imported python-pptx!")
except ImportError as e:
    debug_log(f"Import failed: {e}")
    print(json.dumps({"error": f"python-pptx not installed. Run: pip install python-pptx. Details: {e}"}), file=sys.stderr)
    sys.exit(1)


def get_template_path(template_name: str) -> Path:
    """Get the path to a template file."""
    engine_dir = Path(__file__).parent
    template_path = engine_dir / "templates" / f"{template_name}.pptx"
    return template_path


def get_output_path(filename: str) -> Path:
    """Get the output path for generated files."""
    output_dir = Path(__file__).parent.parent / "output"
    output_dir.mkdir(exist_ok=True)
    return output_dir / filename


def create_basic_deck(payload: dict) -> str:
    """
    Create a basic PowerPoint deck when no template is available.
    This is a fallback for demonstration purposes.
    """
    prs = Presentation()
    prs.slide_width = Inches(13.333)  # 16:9 aspect ratio
    prs.slide_height = Inches(7.5)

    company = payload.get("company", {})
    narratives = payload.get("narratives", {})
    branding = payload.get("branding", {})

    # Color scheme based on branding
    if branding.get("profile") == "itau_internal":
        primary_color = RGBColor(0x00, 0x33, 0x99)  # Itau Blue
        accent_color = RGBColor(0xF5, 0x82, 0x1F)   # Itau Orange
    else:
        primary_color = RGBColor(0x1A, 0x1A, 0x2E)  # Dark Navy
        accent_color = RGBColor(0x16, 0x21, 0x3E)   # Dark Blue

    # Slide 1: Title Slide
    slide_layout = prs.slide_layouts[6]  # Blank layout
    slide = prs.slides.add_slide(slide_layout)
    
    # Title
    title_box = slide.shapes.add_textbox(Inches(0.5), Inches(2.5), Inches(12), Inches(1))
    tf = title_box.text_frame
    p = tf.paragraphs[0]
    p.text = f"{company.get('name', 'Company')} - M&A Pitchbook"
    p.font.size = Pt(44)
    p.font.bold = True
    p.alignment = PP_ALIGN.CENTER

    # Subtitle
    subtitle_box = slide.shapes.add_textbox(Inches(0.5), Inches(3.8), Inches(12), Inches(0.5))
    tf = subtitle_box.text_frame
    p = tf.paragraphs[0]
    p.text = f"{company.get('sector', 'Sector')} | {datetime.now().strftime('%B %Y')}"
    p.font.size = Pt(24)
    p.alignment = PP_ALIGN.CENTER

    # Slide 2: Executive Summary
    slide = prs.slides.add_slide(slide_layout)
    
    header = slide.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(12), Inches(0.6))
    tf = header.text_frame
    p = tf.paragraphs[0]
    p.text = "Executive Summary"
    p.font.size = Pt(28)
    p.font.bold = True

    content = slide.shapes.add_textbox(Inches(0.5), Inches(1.3), Inches(12), Inches(5.5))
    tf = content.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = narratives.get("executive_summary", "Executive summary content goes here.")
    p.font.size = Pt(14)

    # Slide 3: Investment Thesis
    slide = prs.slides.add_slide(slide_layout)
    
    header = slide.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(12), Inches(0.6))
    tf = header.text_frame
    p = tf.paragraphs[0]
    p.text = "Investment Thesis"
    p.font.size = Pt(28)
    p.font.bold = True

    content = slide.shapes.add_textbox(Inches(0.5), Inches(1.3), Inches(12), Inches(5.5))
    tf = content.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = narratives.get("investment_thesis", "Investment thesis content goes here.")
    p.font.size = Pt(14)

    # Slide 4: Key Financials
    slide = prs.slides.add_slide(slide_layout)
    
    header = slide.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(12), Inches(0.6))
    tf = header.text_frame
    p = tf.paragraphs[0]
    p.text = "Key Financials"
    p.font.size = Pt(28)
    p.font.bold = True

    financials = company.get("financials", {})
    valuation = company.get("valuation", {})
    
    # Format financial data
    revenue_data = financials.get("revenue", [])
    ebitda_data = financials.get("ebitda", [])
    currency = financials.get("currency", "BRL")
    
    financial_text = f"""
Revenue ({currency} millions):
{chr(10).join([f"  • {r['year']}: {r['value']:,}" for r in revenue_data])}

EBITDA ({currency} millions):
{chr(10).join([f"  • {e['year']}: {e['value']:,}" for e in ebitda_data])}

Valuation Metrics:
  • EV/EBITDA: {valuation.get('evEbitda', 'N/A')}x
  • Enterprise Value: {currency} {valuation.get('enterpriseValue', 'N/A'):,}M
  • Equity Value: {currency} {valuation.get('equityValue', 'N/A'):,}M
"""
    
    content = slide.shapes.add_textbox(Inches(0.5), Inches(1.3), Inches(12), Inches(5.5))
    tf = content.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = financial_text.strip()
    p.font.size = Pt(14)

    # Slide 5: Market Overview
    slide = prs.slides.add_slide(slide_layout)
    
    header = slide.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(12), Inches(0.6))
    tf = header.text_frame
    p = tf.paragraphs[0]
    p.text = "Market Overview"
    p.font.size = Pt(28)
    p.font.bold = True

    content = slide.shapes.add_textbox(Inches(0.5), Inches(1.3), Inches(12), Inches(5.5))
    tf = content.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = narratives.get("market_overview", "Market overview content goes here.")
    p.font.size = Pt(14)

    # Save the presentation
    output_path = get_output_path(payload.get("outputFilename", "output.pptx"))
    prs.save(str(output_path))
    
    return str(output_path)


def generate_from_template(payload: dict, template_path: Path) -> str:
    """
    Generate a deck using an existing template.
    Replaces placeholders with actual data.
    """
    prs = Presentation(str(template_path))
    
    company = payload.get("company", {})
    narratives = payload.get("narratives", {})
    
    # Define placeholder mappings
    replacements = {
        "{{COMPANY_NAME}}": company.get("name", ""),
        "{{SECTOR}}": company.get("sector", ""),
        "{{EXECUTIVE_SUMMARY}}": narratives.get("executive_summary", ""),
        "{{INVESTMENT_THESIS}}": narratives.get("investment_thesis", ""),
        "{{MARKET_OVERVIEW}}": narratives.get("market_overview", ""),
        "{{DATE}}": datetime.now().strftime("%B %Y"),
    }
    
    # Add financial data replacements
    financials = company.get("financials", {})
    if financials.get("revenue"):
        latest_revenue = financials["revenue"][-1]
        replacements["{{LATEST_REVENUE}}"] = f"{latest_revenue['value']:,}"
        replacements["{{REVENUE_YEAR}}"] = str(latest_revenue["year"])
    
    if financials.get("ebitda"):
        latest_ebitda = financials["ebitda"][-1]
        replacements["{{LATEST_EBITDA}}"] = f"{latest_ebitda['value']:,}"
    
    valuation = company.get("valuation", {})
    replacements["{{EV_EBITDA}}"] = str(valuation.get("evEbitda", "N/A"))
    replacements["{{ENTERPRISE_VALUE}}"] = f"{valuation.get('enterpriseValue', 0):,}"
    
    # Replace placeholders in all slides
    for slide in prs.slides:
        for shape in slide.shapes:
            if shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    for run in paragraph.runs:
                        for placeholder, value in replacements.items():
                            if placeholder in run.text:
                                run.text = run.text.replace(placeholder, value)
    
    # Save the presentation
    output_path = get_output_path(payload.get("outputFilename", "output.pptx"))
    prs.save(str(output_path))
    
    return str(output_path)


def main():
    """Main entry point - reads JSON from stdin, generates deck, outputs path."""
    try:
        # Read payload from stdin
        input_data = sys.stdin.read()
        payload = json.loads(input_data)
        
        template_name = payload.get("template", "ma_template")
        template_path = get_template_path(template_name)
        
        if template_path.exists():
            # Use template-based generation
            output_path = generate_from_template(payload, template_path)
        else:
            # Fall back to basic deck creation
            output_path = create_basic_deck(payload)
        
        # Output result as JSON
        result = {"outputPath": output_path, "success": True}
        print(json.dumps(result))
        
    except json.JSONDecodeError as e:
        print(json.dumps({"error": f"Invalid JSON input: {str(e)}"}), file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
