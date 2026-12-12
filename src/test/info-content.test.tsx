import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AboutContent, PoliciesContent } from "@/components/store/info-content";

describe("published informational content", () => {
  it("uses the legacy policies as shipping text while separate policies are edited", () => {
    render(
      <PoliciesContent
        settings={{ policies: "Existing shipping details", returns_policy: "Returns are accepted." }}
      />,
    );

    expect(screen.getByText("Existing shipping details")).toBeInTheDocument();
    expect(screen.getByText("Returns are accepted.")).toBeInTheDocument();
  });

  it("renders the editable brand story and description", () => {
    render(<AboutContent settings={{ brand_story: "Our story", brand_description: "Our brand" }} />);

    expect(screen.getByRole("heading", { name: "Our story" })).toBeInTheDocument();
    expect(screen.getByText("Our brand", { selector: "p" })).toBeInTheDocument();
  });
});
