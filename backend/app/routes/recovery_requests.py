from fastapi import APIRouter

router = APIRouter(prefix="/recovery-requests", tags=["recovery requests"])


@router.get("")
def list_recovery_requests() -> dict[str, list]:
    return {"items": []}
