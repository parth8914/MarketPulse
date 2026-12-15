
import { useEffect, useState } from "react";

export default function ContactForm({
  initialValue,
  onSubmit,
  onCancel,
  companies = [],
  companiesLoading = false,
  busy = false
}) {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "",
    company: ""
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (initialValue) {
      setForm({
        firstName: initialValue.firstName || "",
        lastName: initialValue.lastName || "",
        email: initialValue.email || "",
        phone: initialValue.phone || "",
        designation: initialValue.designation || "",
        company:
          initialValue.company?._id ||
          initialValue.company ||
          ""
      });
    }
  }, [initialValue]);

  function change(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      ...form,
      email: form.email || undefined,
      phone: form.phone || null,
      designation: form.designation || null
    };

    // Company cannot be changed through contact editing
    if (initialValue) {
      delete payload.company;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "Unable to save contact");
    }
  }

  return (
    <form className="crm-form" onSubmit={submit}>

      <label>
        First name
        <input
          name="firstName"
          value={form.firstName}
          onChange={change}
          required
          maxLength="80"
        />
      </label>

      <label>
        Last name
        <input
          name="lastName"
          value={form.lastName}
          onChange={change}
          required
          maxLength="80"
        />
      </label>

      <label>
        Email
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={change}
        />
      </label>

      <label>
        Phone
        <input
          name="phone"
          value={form.phone}
          onChange={change}
          maxLength="32"
        />
      </label>

      <label>
        Designation
        <input
          name="designation"
          value={form.designation}
          onChange={change}
          maxLength="120"
        />
      </label>

      {!initialValue && (
        <label>
          Company

          <select
            name="company"
            value={form.company}
            onChange={change}
            required
            disabled={companiesLoading || companies.length === 0}
          >
            <option value="">
              {companiesLoading
                ? "Loading companies..."
                : companies.length === 0
                  ? "No companies available"
                  : "Select a company"}
            </option>

            {companies.map((company) => (
              <option
                key={company._id}
                value={company._id}
              >
                {company.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      <div className="form-actions wide-field">
        <button disabled={busy}>
          {busy
            ? "Saving…"
            : initialValue
              ? "Update contact"
              : "Save contact"}
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

    </form>
  );
}
