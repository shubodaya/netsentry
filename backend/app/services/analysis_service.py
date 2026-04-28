from dataclasses import dataclass

from app.services.incident_classifier import classify_incident
from app.services.log_parser import parse_log
from app.services.rca_engine import build_root_cause
from app.services.remediation_engine import (
    get_prevention_recommendations,
    get_remediation_steps,
    get_troubleshooting_commands,
)


@dataclass(frozen=True)
class IncidentAnalysisDraft:
    category: str
    severity: str
    confidence_score: int
    evidence: list[str]
    likely_root_cause: str
    troubleshooting_commands: list[str]
    remediation_steps: list[str]
    prevention_recommendations: list[str]
    timeline: list[dict[str, str]]
    signals: dict[str, object]


def analyse_raw_log(raw_log: str, source_type: str) -> IncidentAnalysisDraft:
    signals = parse_log(raw_log)
    classification = classify_incident(raw_log, signals)
    root_cause = build_root_cause(classification.category, classification.evidence, source_type, signals)

    return IncidentAnalysisDraft(
        category=classification.category,
        severity=classification.severity,
        confidence_score=classification.confidence_score,
        evidence=classification.evidence,
        likely_root_cause=root_cause,
        troubleshooting_commands=get_troubleshooting_commands(classification.category),
        remediation_steps=get_remediation_steps(classification.category),
        prevention_recommendations=get_prevention_recommendations(classification.category),
        timeline=signals.timeline,
        signals=signals.to_dict(),
    )
