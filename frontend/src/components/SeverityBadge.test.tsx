import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SeverityBadge } from "./SeverityBadge";

describe("SeverityBadge", () => {
  it("renders the supplied severity", () => {
    render(<SeverityBadge severity="critical" />);

    expect(screen.getByText("critical")).toBeInTheDocument();
  });
});
