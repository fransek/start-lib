// @vitest-environment happy-dom
import type { FieldState, Validation } from "@fransek/form";
import { createFieldState, Form } from "@fransek/form";
import { Checkbox } from "@fransek/ui/checkbox";
import { Radio } from "@fransek/ui/radio";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  FormAutocomplete,
  FormCheckbox,
  FormCheckboxGroup,
  FormCombobox,
  FormInput,
  FormNumberField,
  FormOTPField,
  FormRadioGroup,
  FormSelect,
  FormSlider,
  FormSwitch,
  FormTextarea,
} from ".";

afterEach(cleanup);

interface Bound<TValue> {
  state: FieldState<TValue>;
  onChange: (state: FieldState<TValue>) => void;
  validation?: Validation<TValue>;
}

/** Renders one control in a form and returns a reader of its field's state. */
function setup<TValue>(
  initial: TValue,
  control: (field: Bound<TValue>) => ReactNode,
  {
    validation,
    onSubmit = () => {},
  }: {
    validation?: Validation<TValue>;
    onSubmit?: () => void | Promise<void>;
  } = {},
) {
  let current = createFieldState(initial);
  function Example() {
    const [state, setState] = useState(current);
    current = state;
    return (
      <Form noValidate onSubmit={onSubmit}>
        {control({ state, onChange: setState, validation })}
        <button type="submit">Send</button>
      </Form>
    );
  }
  render(<Example />);
  return () => current;
}

const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
/**
 * Clicks the input behind a checkbox or switch, as a click on what is shown
 * does in a browser: happy-dom toggles twice through the label around both.
 */
const toggle = (control: Element) =>
  fireEvent.click(control.parentElement!.querySelector("input")!);
/** A real click starts with the pointer going down, which `Select` checks. */
async function pick(name: string) {
  const option = await screen.findByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
}
const fails = { onSubmit: () => "Wrong" };
const items = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];
const boxes = (
  <>
    <Checkbox value="a" label="Apple" />
    <Checkbox value="b" label="Banana" />
  </>
);
const radios = (
  <>
    <Radio value="a" label="Apple" />
    <Radio value="b" label="Banana" />
  </>
);

describe("every form component", () => {
  // Each with the element a failed submit should focus.
  const controls: [
    string,
    () => () => { isTouched: boolean },
    () => Element,
  ][] = [
    [
      "FormInput",
      () =>
        setup("", (f) => <FormInput label="L" {...f} />, { validation: fails }),
      () => screen.getByLabelText("L"),
    ],
    [
      "FormTextarea",
      () =>
        setup("", (f) => <FormTextarea label="L" {...f} />, {
          validation: fails,
        }),
      () => screen.getByLabelText("L"),
    ],
    [
      "FormNumberField",
      () =>
        setup<number | null>(
          null,
          (f) => <FormNumberField label="L" {...f} />,
          {
            validation: fails,
          },
        ),
      () => screen.getByLabelText("L"),
    ],
    [
      "FormOTPField",
      () =>
        setup("", (f) => <FormOTPField length={4} label="L" {...f} />, {
          validation: fails,
        }),
      () => screen.getAllByRole("textbox")[0],
    ],
    [
      "FormCheckbox",
      () =>
        setup(false, (f) => <FormCheckbox label="L" {...f} />, {
          validation: fails,
        }),
      () => screen.getByRole("checkbox"),
    ],
    [
      "FormSwitch",
      () =>
        setup(false, (f) => <FormSwitch label="L" {...f} />, {
          validation: fails,
        }),
      () => screen.getByRole("switch"),
    ],
    [
      "FormCheckboxGroup",
      () =>
        setup<string[]>(
          [],
          (f) => (
            <FormCheckboxGroup label="L" {...f}>
              {boxes}
            </FormCheckboxGroup>
          ),
          { validation: fails },
        ),
      () => screen.getByRole("checkbox", { name: "Apple" }),
    ],
    [
      "FormRadioGroup",
      () =>
        setup<string | null>(
          null,
          (f) => (
            <FormRadioGroup label="L" {...f}>
              {radios}
            </FormRadioGroup>
          ),
          { validation: fails },
        ),
      () => screen.getByRole("radio", { name: "Apple" }),
    ],
    [
      "FormSlider",
      () =>
        setup(5, (f) => <FormSlider label="L" {...f} />, { validation: fails }),
      () => screen.getByRole("slider"),
    ],
    [
      "FormSelect",
      () =>
        setup<string | null>(
          null,
          (f) => <FormSelect items={items} label="L" {...f} />,
          { validation: fails },
        ),
      () => screen.getByRole("combobox"),
    ],
    [
      "FormCombobox",
      () =>
        setup<string | null>(
          null,
          (f) => <FormCombobox items={["Apple"]} label="L" {...f} />,
          { validation: fails },
        ),
      () => screen.getByRole("combobox"),
    ],
    [
      "FormAutocomplete",
      () =>
        setup(
          "",
          (f) => <FormAutocomplete items={["Apple"]} label="L" {...f} />,
          {
            validation: fails,
          },
        ),
      () => screen.getByRole("combobox"),
    ],
  ];

  it.each(controls)(
    "%s shows its error and takes focus when a submit fails",
    async (_name, mount, target) => {
      mount();

      submit();

      expect(await screen.findByText("Wrong")).toBeTruthy();
      await waitFor(() => expect(document.activeElement).toBe(target()));
    },
  );

  it.each(controls)(
    "%s is touched once it is left",
    async (_name, mount, target) => {
      const state = mount();
      expect(state().isTouched).toBe(false);

      act(() => (target() as HTMLElement).focus());
      act(() => screen.getByRole("button", { name: "Send" }).focus());

      await waitFor(() => expect(state().isTouched).toBe(true));
    },
  );
});

describe("the field's value", () => {
  it("follows text controls", () => {
    const state = setup("", (f) => <FormInput label="L" {...f} />);
    fireEvent.change(screen.getByLabelText("L"), { target: { value: "Ada" } });
    expect(state()).toMatchObject({ value: "Ada", isDirty: true });
  });

  it("is a boolean for a checkbox and a switch", () => {
    const checkbox = setup(false, (f) => <FormCheckbox label="L" {...f} />);
    toggle(screen.getByRole("checkbox"));
    expect(checkbox().value).toBe(true);
    cleanup();

    const onOff = setup(true, (f) => <FormSwitch label="L" {...f} />);
    toggle(screen.getByRole("switch"));
    expect(onOff().value).toBe(false);
  });

  it("is the ticked values for a checkbox group", () => {
    const state = setup(["a"], (f) => (
      <FormCheckboxGroup label="L" {...f}>
        {boxes}
      </FormCheckboxGroup>
    ));
    toggle(screen.getByRole("checkbox", { name: "Banana" }));
    expect(state().value).toEqual(["a", "b"]);
  });

  it("is the picked value for a radio group", () => {
    const state = setup<string | null>(null, (f) => (
      <FormRadioGroup label="L" {...f}>
        {radios}
      </FormRadioGroup>
    ));
    fireEvent.click(screen.getByRole("radio", { name: "Banana" }));
    expect(state().value).toBe("b");
  });

  it("is the picked value for a select, and an array with `multiple`", async () => {
    const single = setup<string | null>(null, (f) => (
      <FormSelect items={items} label="L" {...f} />
    ));
    fireEvent.click(screen.getByRole("combobox"));
    await pick("Banana");
    expect(single().value).toBe("b");
    cleanup();

    const multiple = setup<string[]>(["a"], (f) => (
      <FormSelect multiple items={items} label="L" {...f} />
    ));
    fireEvent.click(screen.getByRole("combobox"));
    await pick("Banana");
    expect(multiple().value).toEqual(["a", "b"]);
  });

  it("is the picked item for a combobox", async () => {
    const state = setup<string | null>(null, (f) => (
      <FormCombobox items={["Apple", "Banana"]} label="L" {...f} />
    ));
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    await pick("Banana");
    expect(state().value).toBe("Banana");
  });

  it("is a number for a slider", () => {
    const state = setup(5, (f) => <FormSlider label="L" {...f} />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "7" } });
    expect(state().value).toBe(7);
  });

  it("keeps the number that leaving the field rounds to", async () => {
    const state = setup<number | null>(1.6, (f) => (
      <FormNumberField format={{ maximumFractionDigits: 0 }} label="L" {...f} />
    ));
    const input = screen.getByLabelText("L");
    act(() => input.focus());

    act(() => screen.getByRole("button", { name: "Send" }).focus());

    await waitFor(() => expect(state().isTouched).toBe(true));
    expect(state().value).toBe(2);
  });
});

describe("leaving a field", () => {
  it("is not moving between the elements of a group", () => {
    const state = setup<string[]>([], (f) => (
      <FormCheckboxGroup label="L" {...f}>
        {boxes}
      </FormCheckboxGroup>
    ));
    act(() => screen.getByRole("checkbox", { name: "Apple" }).focus());
    act(() => screen.getByRole("checkbox", { name: "Banana" }).focus());
    expect(state().isTouched).toBe(false);
  });

  it("is not opening a select's list", async () => {
    const state = setup<string | null>(null, (f) => (
      <FormSelect items={items} label="L" {...f} />
    ));
    const trigger = screen.getByRole("combobox");
    act(() => trigger.focus());
    fireEvent.click(trigger);
    await waitFor(() => expect(document.activeElement).not.toBe(trigger));
    expect(state().isTouched).toBe(false);
  });

  it("still calls the control's own onBlur", () => {
    const onBlur = vi.fn();
    const state = setup("", (f) => (
      <FormInput label="L" onBlur={onBlur} {...f} />
    ));
    fireEvent.blur(screen.getByLabelText("L"));
    expect(onBlur).toHaveBeenCalledOnce();
    expect(state().isTouched).toBe(true);
  });
});

describe("while the form submits", () => {
  function pending() {
    let finish = () => {};
    const onSubmit = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    return { onSubmit, finish: () => act(async () => finish()) };
  }

  it("makes the control read-only, not disabled", async () => {
    const { onSubmit, finish } = pending();
    setup("Ada", (f) => <FormInput label="L" {...f} />, { onSubmit });
    const input = screen.getByLabelText("L");

    submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(input.hasAttribute("readonly")).toBe(true);
    expect(input.hasAttribute("disabled")).toBe(false);

    await finish();
    expect(input.hasAttribute("readonly")).toBe(false);
  });

  it("holds the value of a control that cannot be read-only", async () => {
    const { onSubmit, finish } = pending();
    const state = setup(
      ["a"],
      (f) => (
        <FormCheckboxGroup label="L" {...f}>
          {boxes}
        </FormCheckboxGroup>
      ),
      { onSubmit },
    );
    const banana = screen.getByRole("checkbox", { name: "Banana" });

    submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    toggle(banana);
    expect(state().value).toEqual(["a"]);

    await finish();
    toggle(banana);
    expect(state().value).toEqual(["a", "b"]);
  });
});

it("types a field by the value its control holds", () => {
  const field = <TValue,>(value: TValue): Bound<TValue> => ({
    state: createFieldState(value),
    onChange: () => {},
  });

  void (<FormSelect items={items} {...field<"a" | "b">("a")} />);
  void (<FormSlider {...field([1, 2])} />);
  void (<FormCombobox multiple items={["a"]} {...field<string[]>([])} />);
  // @ts-expect-error An array needs `multiple`.
  void (<FormSelect items={items} {...field<string[]>([])} />);
  // @ts-expect-error A combobox can be cleared, which sets `null`.
  void (<FormCombobox items={["a"]} {...field("a")} />);
  // @ts-expect-error The field sets the control's value.
  void (<FormInput value="a" {...field("")} />);
  expectTypeOf(FormInput).parameter(0).not.toHaveProperty("invalid");
});
