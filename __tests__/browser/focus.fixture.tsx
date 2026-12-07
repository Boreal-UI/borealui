import React from "react";
import CoreTextInput from "../../src/core/TextInput";
import NextTextInput from "../../src/next/TextInput";
import CoreTextArea from "../../src/core/TextArea";
import NextTextArea from "../../src/next/TextArea";
import CoreSelect from "../../src/core/Select";
import NextSelect from "../../src/next/Select";
import CoreSearch from "../../src/core/SearchInput";
import NextSearch from "../../src/next/SearchInput";
import CoreNumber from "../../src/core/NumberInput";
import NextNumber from "../../src/next/NumberInput";
import CoreTime from "../../src/core/TimePicker";
import NextTime from "../../src/next/TimePicker";
import CoreMulti from "../../src/core/MultiSelect";
import NextMulti from "../../src/next/MultiSelect";
import CoreGroup from "../../src/core/InputGroup";
import NextGroup from "../../src/next/InputGroup";
import CoreForm from "../../src/core/FormGroup";
import NextForm from "../../src/next/FormGroup";
import CoreCard from "../../src/core/Card";
import NextCard from "../../src/next/Card";
import CoreDate from "../../src/core/DatePicker";
import NextDate from "../../src/next/DatePicker";
import CoreDateTime from "../../src/core/DateTimePicker";
import NextDateTime from "../../src/next/DateTimePicker";
import CoreCombo from "../../src/core/ComboBox";
import NextCombo from "../../src/next/ComboBox";
import CoreUpload from "../../src/core/FileUpload";
import NextUpload from "../../src/next/FileUpload";
import CoreTimeline from "../../src/core/Timeline";
import NextTimeline from "../../src/next/Timeline";
import { defaultColorSchemes } from "../../src/styles/Themes";
import { buildThemeVariables } from "../../src/context/themeRuntime";

export function FocusFixture() {
  const next = new URLSearchParams(location.search).get("variant") === "next";
  const TextInput = next ? NextTextInput : CoreTextInput;
  const TextArea = next ? NextTextArea : CoreTextArea;
  const Select = next ? NextSelect : CoreSelect;
  const Search = next ? NextSearch : CoreSearch;
  const NumberInput = next ? NextNumber : CoreNumber;
  const Time = next ? NextTime : CoreTime;
  const Multi = next ? NextMulti : CoreMulti;
  const Group = next ? NextGroup : CoreGroup;
  const Form = next ? NextForm : CoreForm;
  const Card = next ? NextCard : CoreCard;
  const DatePicker = next ? NextDate : CoreDate;
  const DateTime = next ? NextDateTime : CoreDateTime;
  const Combo = next ? NextCombo : CoreCombo;
  const Upload = next ? NextUpload : CoreUpload;
  const Timeline = next ? NextTimeline : CoreTimeline;
  const options = [{ label: "One", value: "one" }, { label: "Two", value: "two" }];
  return <main style={{ ...buildThemeVariables(defaultColorSchemes[0]), padding: 32 }}>
    <button data-testid="focus-start">Start</button>
    <Card testId="nested-card"><Form label="Email address" required><TextInput type="email" /></Form></Card>
    <TextInput label="Password" password />
    <TextArea label="Notes" />
    <Select label="Choice" options={options} />
    <Search label="Search" defaultValue="Query" />
    <NumberInput label="Quantity" defaultValue={2} />
    <Time label="Time" />
    <DatePicker label="Date" />
    <DateTime label="Date and time" />
    <Combo label="Combo" options={options} />
    <Upload label="Upload" onSubmit={() => {}} />
    <Timeline items={[{ title: "Event", description: "Details" }]} />
    <Multi label="Multiple" options={options} defaultValue={["one"]} searchable />
    <Group label="Raw input" endAddon={<button>Addon action</button>}><input /></Group>
    <Group label="Nested input"><TextInput aria-label="Nested text" /></Group>
    <Card selectable title="Focusable card" />
    <button data-testid="focus-end">End</button>
  </main>;
}
