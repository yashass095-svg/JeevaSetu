import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import donations, inspections, ngos, recovery_requests, users

app = FastAPI(
    title="JeevaSetu API",
    description="Week 1 API foundation for the ATME College campus pilot.",
    version="0.1.0",
)

allowed_origins = os.getenv(
    "JEEVASETU_CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router, prefix="/api")
app.include_router(donations.router, prefix="/api")
app.include_router(inspections.router, prefix="/api")
app.include_router(ngos.router, prefix="/api")
app.include_router(recovery_requests.router, prefix="/api")


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "healthy", "project": "JeevaSetu"}
