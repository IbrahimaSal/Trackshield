import json
from pathlib import Path

from fastapi.testclient import TestClient

from src.main import app

# Le test du popup (ReportView.spec.tsx) lit le même fichier : les deux côtés doivent le respecter
CONTRACT_PATH = Path(__file__).resolve().parents[4] / "packages/shared-types/contracts/report.json"
CONTRACT = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))


def test_la_route_report_respecte_le_contrat_du_popup() -> None:
    response = TestClient(app).post("/report", json=CONTRACT["request"])

    assert response.status_code == 200
    body = response.json()
    expected = CONTRACT["response"]
    assert body.keys() == expected.keys()
    # La note et les textes dépendent du barème : seuls les champs repris de la demande sont comparés
    assert body["url"] == expected["url"]
    assert body["trackers"] == expected["trackers"]
    assert body["piis"] == expected["piis"]
