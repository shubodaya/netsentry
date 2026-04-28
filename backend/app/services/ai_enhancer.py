import os

import httpx


def maybe_enhance_root_cause(category: str, base_root_cause: str, evidence: list[str]) -> str:
    """Optionally refine RCA wording when explicitly configured.

    NetSentry is offline-first. The live enhancement path is opt-in so tests,
    local demos, and portfolio reviews never depend on paid services.
    """

    api_key = os.getenv("OPENAI_API_KEY")
    ai_mode = os.getenv("NETSENTRY_AI_MODE", "offline").lower()
    if not api_key or ai_mode != "live":
        return base_root_cause

    model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
    prompt = (
        "Improve this network incident root cause analysis. Keep it concise, "
        "technical, and deterministic. Do not invent facts.\n\n"
        f"Category: {category}\n"
        f"RCA: {base_root_cause}\n"
        f"Evidence: {evidence[:5]}"
    )

    try:
        response = httpx.post(
            "https://api.openai.com/v1/responses",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "input": prompt,
                "max_output_tokens": 220,
            },
            timeout=8.0,
        )
        response.raise_for_status()
        payload = response.json()
        output = payload.get("output_text")
        if isinstance(output, str) and output.strip():
            return output.strip()
    except Exception:
        return base_root_cause

    return base_root_cause
