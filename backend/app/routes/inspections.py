from fastapi import APIRouter

router = APIRouter(prefix="/inspections", tags=["inspections"])


@router.get("")
def list_inspections() -> dict[str, list]:
    return {"items": []}
