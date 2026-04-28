from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, field_validator


class SourceType(str, Enum):
    sonicwall = "sonicwall"
    fortinet = "fortinet"
    cisco = "cisco"
    windows = "windows"
    linux = "linux"
    generic = "generic"


class Severity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class IncidentAnalyzeRequest(BaseModel):
    raw_log: str = Field(..., min_length=10, max_length=1_000_000)
    title: str | None = Field(default=None, max_length=120)
    source_type: SourceType = SourceType.generic

    @field_validator("raw_log")
    @classmethod
    def raw_log_must_have_content(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise ValueError("Log content must contain at least 10 non-whitespace characters.")
        return cleaned

    @field_validator("title")
    @classmethod
    def title_must_have_content(cls, value: str | None) -> str | None:
        if value is None:
            return value
        cleaned = value.strip()
        return cleaned or None


class TimelineEvent(BaseModel):
    timestamp: str
    message: str


class IncidentAnalysis(BaseModel):
    id: int
    title: str
    source_type: SourceType
    category: str
    severity: Severity
    confidence_score: int = Field(..., ge=0, le=100)
    evidence: list[str]
    likely_root_cause: str
    troubleshooting_commands: list[str]
    remediation_steps: list[str]
    prevention_recommendations: list[str]
    timeline: list[TimelineEvent]
    signals: dict[str, Any]
    created_at: datetime


class IncidentSummary(BaseModel):
    id: int
    title: str
    source_type: SourceType
    category: str
    severity: Severity
    confidence_score: int = Field(..., ge=0, le=100)
    created_at: datetime


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
