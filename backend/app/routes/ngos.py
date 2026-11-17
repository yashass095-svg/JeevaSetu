from fastapi import APIRouter

router = APIRouter(prefix="/ngos", tags=["NGOs"])


@router.get("")
def list_ngos() -> dict[str, list]:
    return {"items": []}
