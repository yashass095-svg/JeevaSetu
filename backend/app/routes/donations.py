from fastapi import APIRouter

router = APIRouter(prefix="/donations", tags=["donations"])


@router.get("")
def list_donations() -> dict[str, list]:
    return {"items": []}
