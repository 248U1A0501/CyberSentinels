import csv
import io
from datetime import datetime, timezone
from typing import Any, Dict, List
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_csv_report(
    project: Dict[str, Any],
    findings: List[Dict[str, Any]],
    fixes: List[Dict[str, Any]],
    risk_analysis: Dict[str, Any],
    verification: Dict[str, Any],
) -> str:
    """Generates a CSV security report without ever including unredacted secrets."""
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["SecureCode AI - Security & Data Leak Prevention Report"])
    writer.writerow(["Project Name", project.get("name", "Unknown")])
    writer.writerow(["Scan Date", project.get("scanned_at") or project.get("uploaded_at")])
    writer.writerow(["Report Generated", datetime.now(timezone.utc).isoformat()])
    writer.writerow(["Security Score", f"{risk_analysis.get('security_score', project.get('security_score', 100))}/100"])
    writer.writerow(["Total Findings", len(findings)])
    writer.writerow(["Approved Fixes", sum(1 for fx in fixes if fx.get("status") == "approved")])
    if verification:
        writer.writerow(["Verification Status", verification.get("status", "pending")])
        writer.writerow(["Final Security Score", f"{verification.get('final_security_score', 100)}/100"])
    writer.writerow([])

    writer.writerow([
        "Finding ID",
        "File Path",
        "Line",
        "Category",
        "Severity",
        "Redacted Value",
        "Status",
        "Recommended Action",
    ])
    for f in findings:
        writer.writerow([
            f.get("id"),
            f.get("file_path"),
            f.get("line_number"),
            f.get("category"),
            f.get("severity"),
            f.get("redacted_value"),
            f.get("status"),
            f.get("recommended_action"),
        ])

    return output.getvalue()


def generate_pdf_report(
    project: Dict[str, Any],
    findings: List[Dict[str, Any]],
    fixes: List[Dict[str, Any]],
    risk_analysis: Dict[str, Any],
    verification: Dict[str, Any],
) -> bytes:
    """Generates a professional PDF report without ever including unredacted secrets."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "TitleCyber",
        parent=styles["Title"],
        fontSize=20,
        textColor=colors.HexColor("#080D1C"),
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        "H2Cyber",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#101B32"),
        spaceBefore=12,
        spaceAfter=6,
    )

    elements = []
    elements.append(Paragraph("SecureCode AI — Security Assessment Report", title_style))
    elements.append(Paragraph(
        f"<b>Project:</b> {project.get('name', 'Unknown')} &nbsp;&nbsp;|&nbsp;&nbsp; "
        f"<b>Scan Date:</b> {project.get('scanned_at') or project.get('uploaded_at', 'N/A')}",
        styles["Normal"],
    ))
    elements.append(Spacer(1, 10))

    sec_score = (
        verification.get("final_security_score")
        if verification
        else risk_analysis.get("security_score", project.get("security_score", 100))
    )
    sev_counts = risk_analysis.get("severity_counts", {"Critical": 0, "High": 0, "Medium": 0, "Low": 0})
    approved_count = sum(1 for fx in fixes if fx.get("status") == "approved")

    summary_data = [
        ["Metric", "Value"],
        ["Security Score", f"{sec_score} / 100"],
        ["Total Findings", str(len(findings))],
        ["Severity Distribution", f"Critical: {sev_counts.get('Critical', 0)}, High: {sev_counts.get('High', 0)}, Medium: {sev_counts.get('Medium', 0)}, Low: {sev_counts.get('Low', 0)}"],
        ["Approved Fixes", str(approved_count)],
        ["Verification Status", verification.get("status", "Not verified yet") if verification else "Not verified yet"],
    ]
    summary_table = Table(summary_data, colWidths=[160, 360])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#101B32")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 12))

    if risk_analysis.get("executive_summary"):
        elements.append(Paragraph("Executive Risk Summary", h2_style))
        elements.append(Paragraph(risk_analysis["executive_summary"], styles["Normal"]))

    recs = risk_analysis.get("recommendations", [])
    if recs:
        elements.append(Paragraph("Key Recommendations", h2_style))
        for r in recs:
            elements.append(Paragraph(f"• {r}", styles["Normal"]))

    elements.append(Paragraph("Detected Findings (Redacted)", h2_style))
    if not findings:
        elements.append(Paragraph("No exposed secrets or credentials detected.", styles["Normal"]))
    else:
        rows = [["File", "Line", "Category", "Severity", "Redacted", "Status"]]
        for f in findings[:40]:
            rows.append([
                f.get("file_path", "")[:32],
                str(f.get("line_number", "")),
                f.get("category", "")[:24],
                f.get("severity", ""),
                f.get("redacted_value", ""),
                f.get("status", ""),
            ])
        ftable = Table(rows, colWidths=[145, 35, 120, 60, 95, 65])
        ftable.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#101B32")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 4),
        ]))
        elements.append(ftable)

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
