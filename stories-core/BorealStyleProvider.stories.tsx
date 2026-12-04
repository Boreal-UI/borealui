import type { Meta, StoryObj } from "@storybook/react-vite";
import { BorealStyleProvider, Button } from "../src/index.core";

const meta = {
  title: "Configuration/BorealStyleProvider",
  component: BorealStyleProvider,
} satisfies Meta<typeof BorealStyleProvider>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NestedDefaults: Story = {
  args: { config: { defaultTheme: "secondary", defaultSize: "large" }, children: null },
  render: (args) => <BorealStyleProvider {...args}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
      <Button>Outer defaults</Button>
      <BorealStyleProvider config={{ defaultVariant: "outline", defaultSize: "small" }}>
        <Button>Nested defaults</Button>
        <Button theme="tertiary" size="large">Explicit overrides</Button>
      </BorealStyleProvider>
    </div>
  </BorealStyleProvider>,
};
