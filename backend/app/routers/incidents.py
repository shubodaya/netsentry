import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Incident
from app.schemas import IncidentAnalysis, IncidentAnalyzeRequest, IncidentSummary, SourceType
from app.services.analysis_service import analyse_raw_log
from app.services.report_generator import generate_markdown_report


router = APIRouter(prefix="/api/incidents", tags=["incidents"])
MAX_UPLOAD_BYTES = 1_000_000


def _load_json(value: str, fallback: Any) -> Any:
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return fallback


def _incident_to_analysis(incident: Incident) -> IncidentAnalysis:
    return IncidentAnalysis(
        id=incident.id,
        title=incident.title,
        source_type=SourceType(incident.source_type),
        category=incident.category,
        severity=incident.severity,
        confidence_score=incident.confidence_score,
        evidence=_load_json(incident.evidence_json, []),
        likely_root_cause=incident.likely_root_cause,
        troubleshooting_commands=_load_json(incident.troubleshooting_commands_json, []),
        remediation_steps=_load_json(incident.remediation_steps_json, []),
        prevention_recommendations=_load_json(incident.prevention_recommendations_json, []),
        timeline=_load_json(incident.timeline_json, []),
        signals=_load_json(incident.signals_json, {}),
        created_at=incident.created_at,
    )


def _incident_to_summary(incident: Incident) -> IncidentSummary:
    return IncidentSummary(
        id=incident.id,
        title=incident.title,
        source_type=SourceType(incident.source_type),
        category=incident.category,
        severity=incident.severity,
        confidence_score=incident.confidence_score,
        created_at=incident.created_at,
    )


async def _parse_analyse_request(request: Request) -> IncidentAnalyzeRequest:
    content_type = request.headers.get("content-type", "")

    try:
        if content_type.startswith("multipart/form-data"):
            form = await request.form()
            raw_log = str(form.get("raw_log") or form.get("log_text") or "")
            uploaded_file = form.get("file")
            if uploaded_file is not None and hasattr(uploaded_file, "read"):
                content = await uploaded_file.read()
                if len(content) > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail="Uploaded log file exceeds the 1 MB limit.",
                    )
                file_text = content.decode("utf-8", errors="replace")
                raw_log = f"{raw_log}\n{file_text}".strip()

            payload = {
                "raw_log": raw_log,
                "title": form.get("title"),
                "source_type": form.get("source_type") or "generic",
            }
        else:
            payload = await request.json()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid request payload.") from exc

    try:
        return IncidentAnalyzeRequest.model_validate(payload)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=exc.errors()) from exc


@router.post("/analyse", response_model=IncidentAnalysis, status_code=status.HTTP_201_CREATED)
async def analyse_incident(request: Request, db: Session = Depends(get_db)) -> IncidentAnalysis:
    payload = await _parse_analyse_request(request)
    draft = analyse_raw_log(payload.raw_log, payload.source_type.value)
    title = payload.title or draft.category

    incident = Incident(
        title=title,
        source_type=payload.source_type.value,
        raw_log=payload.raw_log,
        category=draft.category,
        severity=draft.severity,
        confidence_score=draft.confidence_score,
        evidence_json=json.dumps(draft.evidence),
        likely_root_cause=draft.likely_root_cause,
        troubleshooting_commands_json=json.dumps(draft.troubleshooting_commands),
        remediation_steps_json=json.dumps(draft.remediation_steps),
        prevention_recommendations_json=json.dumps(draft.prevention_recommendations),
        timeline_json=json.dumps(draft.timeline),
        signals_json=json.dumps(draft.signals),
    )
    db.add(incident)
    db.commit()
    db.refresh(incident)

    return _incident_to_analysis(incident)


@router.get("", response_model=list[IncidentSummary])
def list_incidents(db: Session = Depends(get_db)) -> list[IncidentSummary]:
    incidents = db.query(Incident).order_by(Incident.created_at.desc()).limit(100).all()
    return [_incident_to_summary(incident) for incident in incidents]


@router.get("/{incident_id}/report")
def get_incident_report(incident_id: int, db: Session = Depends(get_db)) -> Response:
    incident = db.get(Incident, incident_id)
    if incident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    report = generate_markdown_report(incident)
    filename = f"netsentry-incident-{incident.id}.md"
    return Response(
        content=report,
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{incident_id}", response_model=IncidentAnalysis)
def get_incident(incident_id: int, db: Session = Depends(get_db)) -> IncidentAnalysis:
    incident = db.get(Incident, incident_id)
    if incident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    return _incident_to_analysis(incident)
