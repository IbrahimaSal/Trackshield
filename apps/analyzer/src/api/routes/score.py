from fastapi import APIRouter
from src.api.schemas import ScoreRequest, ScoreResponse, ScoreBreakdownSchema
from src.domain.rgpd_scorer import compute_score, count_scored_piis

router = APIRouter()


@router.post("")
async def score(req: ScoreRequest) -> ScoreResponse:
    result = compute_score(
        tracker_count=req.tracker_count,
        pii_count=count_scored_piis(req.pii_types),
        cookie_count=req.cookie_count,
        non_eu_destination_ratio=req.non_eu_destination_ratio,
    )
    return ScoreResponse(
        grade=result.grade,
        score=result.score,
        breakdown=ScoreBreakdownSchema(
            trackers=result.breakdown.trackers,
            pii=result.breakdown.pii,
            cookies=result.breakdown.cookies,
            destinations=result.breakdown.destinations,
        ),
    )
