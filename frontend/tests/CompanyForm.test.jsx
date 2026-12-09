// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import CompanyForm from "../src/components/CompanyForm.jsx";

afterEach(() => cleanup());

describe("CompanyForm", () => {
  it("submits company details without any intent score field", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CompanyForm onSubmit={onSubmit} onCancel={() => {}} />);
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "ABC Technologies" } });
    fireEvent.change(screen.getByLabelText("Industry"), { target: { value: "Technology" } });
    fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Vadodara" } });
    fireEvent.click(screen.getByRole("button", { name: "Save company" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("intentScore");
  });

  it("shows server validation errors", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Duplicate company"));
    render(<CompanyForm onSubmit={onSubmit} onCancel={() => {}} />);
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "ABC Technologies" } });
    fireEvent.change(screen.getByLabelText("Industry"), { target: { value: "Technology" } });
    fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Vadodara" } });
    fireEvent.click(screen.getByRole("button", { name: "Save company" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Duplicate company");
  });
});
