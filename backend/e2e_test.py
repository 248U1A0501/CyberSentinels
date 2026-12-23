import io
import zipfile
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def create_dummy_zip() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(
            "config.py",
            'AWS_KEY = "AKIA9X8C7V6B5N4M3L2K"\nDB_PASSWORD = "LabSecretValue#9942"\n',
        )
        zf.writestr(
            "payments.js",
            'const stripeKey = "sk_test_99LabKeyValue12345678";\n',
        )
    return buf.getvalue()

def run_e2e():
    # 1. Health
    r = client.get("/api/health")
    assert r.status_code == 200, r.text
    print("[PASS] /api/health:", r.json()["status"])

    # 2. Auth Login
    r = client.post("/api/auth/login", json={"email": "demo@securecode.ai", "password": "demo1234", "remember_me": True})
    assert r.status_code == 200, r.text
    print("[PASS] /api/auth/login")

    # 3. Upload dummy ZIP
    zip_bytes = create_dummy_zip()
    r = client.post(
        "/api/projects/upload",
        files={"file": ("dummy-app.zip", zip_bytes, "application/zip")},
        data={"authorized": "true"},
    )
    assert r.status_code == 200, r.text
    project_id = r.json()["project"]["id"]
    print("[PASS] /api/projects/upload ->", project_id)

    # 4. Scan project (Scanner -> Risk -> Fix)
    r = client.post(f"/api/projects/{project_id}/scan")
    assert r.status_code == 200, r.text
    scan_data = r.json()
    assert scan_data["findings_count"] >= 2, scan_data
    print("[PASS] /api/projects/{id}/scan -> findings:", scan_data["findings_count"])

    # 5. Check findings are redacted
    r = client.get(f"/api/projects/{project_id}/findings")
    assert r.status_code == 200, r.text
    findings = r.json()["findings"]
    for f in findings:
        assert "AKIA9X8C7V6B5N4M3L2K" not in f["redacted_value"]
        assert "LabSecretValue#9942" not in f["redacted_value"]
        assert "sk_test_99LabKeyValue12345678" not in f["redacted_value"]
    print("[PASS] /api/projects/{id}/findings (all secrets redacted)")

    # 6. Risk analysis
    r = client.get(f"/api/projects/{project_id}/risk-analysis")
    assert r.status_code == 200, r.text
    print("[PASS] /api/projects/{id}/risk-analysis -> score:", r.json()["analysis"]["security_score"])

    # 7. Fixes: approve first, reject second
    r = client.get(f"/api/projects/{project_id}/fixes")
    assert r.status_code == 200, r.text
    fixes = r.json()["fixes"]
    assert len(fixes) >= 2
    r_app = client.post(f"/api/projects/{project_id}/fixes/{fixes[0]['id']}/approve")
    assert r_app.status_code == 200, r_app.text
    r_rej = client.post(f"/api/projects/{project_id}/fixes/{fixes[1]['id']}/reject")
    assert r_rej.status_code == 200, r_rej.text
    print("[PASS] /api/projects/{id}/fixes approve & reject")

    # 8. Agent activity
    r = client.get("/api/agents/activity")
    assert r.status_code == 200, r.text
    assert len(r.json()["agents"]) == 4
    print("[PASS] /api/agents/activity (4 agents)")

    # 9. Verification
    r = client.post(f"/api/projects/{project_id}/verify")
    assert r.status_code == 200, r.text
    ver = r.json()["verification"]
    assert ver["resolved_count"] >= 1
    print("[PASS] /api/projects/{id}/verify -> resolved:", ver["resolved_count"], "final score:", ver["final_security_score"])

    # 10. Reports PDF & CSV
    r_pdf = client.get(f"/api/projects/{project_id}/report/pdf")
    assert r_pdf.status_code == 200 and r_pdf.content.startswith(b"%PDF")
    r_csv = client.get(f"/api/projects/{project_id}/report/csv")
    assert r_csv.status_code == 200
    assert "AKIA9X8C7V6B5N4M3L2K" not in r_csv.text
    assert "LabSecretValue#9942" not in r_csv.text
    print("[PASS] /api/projects/{id}/report/pdf & /csv")

    # 11. Cleanup test project
    r_del = client.delete(f"/api/projects/{project_id}")
    assert r_del.status_code == 200
    print("[PASS] Cleanup complete. ALL E2E TESTS PASSED!")

if __name__ == "__main__":
    run_e2e()
