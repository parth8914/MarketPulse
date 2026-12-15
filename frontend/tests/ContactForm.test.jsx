
// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ContactForm from "../src/components/ContactForm.jsx";

describe("ContactForm", () => {
  it("submits contact details with a selected company relationship", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    const companies = [
      {
        _id: "507f1f77bcf86cd799439011",
        name: "Acme Technologies"
      }
    ];

    render(
      <ContactForm
        onSubmit={onSubmit}
        onCancel={() => {}}
        companies={companies}
      />
    );

    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Rahul" }
    });

    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Sharma" }
    });

    fireEvent.change(screen.getByLabelText("Company"), {
      target: { value: "507f1f77bcf86cd799439011" }
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Save contact" })
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    expect(onSubmit.mock.calls[0][0].company).toBe(
      "507f1f77bcf86cd799439011"
    );
  });
});
