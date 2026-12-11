import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.domain.models import PiiType
from src.main import app

# Le test du popup (PopupMain.spec.tsx) lit le même fichier : les deux côtés doivent le respecter
CONTRACT_PATH = Path(__file__).resolve().parents[4] / "packages/shared-types/contracts/score.json"
CONTRACT = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))

client = TestClient(app)


def grade_for(*pii_types: PiiType) -> str:
    request = {**CONTRACT["request"], "tracker_count": 0, "pii_types": [t.value for t in pii_types]}
    response = client.post("/score", json=request)
    assert response.status_code == 200
    grade: str = response.json()["grade"]
    return grade


def test_la_route_score_respecte_le_contrat_du_popup() -> None:
    response = client.post("/score", json=CONTRACT["request"])

    assert response.status_code == 200
    assert response.json() == CONTRACT["response"]


@pytest.mark.parametrize("pii_type", [PiiType.EMAIL, PiiType.TEL, PiiType.LOC, PiiType.ID_PUB])
def test_une_donnee_qui_identifie_ou_permet_de_contacter_donne_au_mieux_c(pii_type: PiiType) -> None:
    assert grade_for(pii_type) == "C"


@pytest.mark.parametrize("pii_type", [PiiType.COMPORTEMENT, PiiType.DEVICE])
def test_un_detail_anodin_ne_fait_pas_baisser_la_note(pii_type: PiiType) -> None:
    assert grade_for(pii_type, pii_type, pii_type) == "A"
