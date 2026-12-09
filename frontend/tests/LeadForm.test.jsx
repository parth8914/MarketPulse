// @vitest-environment jsdom
import {describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import LeadForm from "../src/components/LeadForm.jsx";

describe("LeadForm",()=>{
 it("creates leads without allowing the client to choose a stage",async()=>{
  const onSubmit=vi.fn().mockResolvedValue(undefined);
  render(<LeadForm onSubmit={onSubmit} onCancel={()=>{}}/>);
  fireEvent.change(screen.getByLabelText("Lead / opportunity name"),{target:{value:"Rahul Sharma"}});
  fireEvent.change(screen.getByLabelText("Company ID"),{target:{value:"507f1f77bcf86cd799439011"}});
  fireEvent.click(screen.getByRole("button",{name:"Create lead"}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("stage");
 });
});
