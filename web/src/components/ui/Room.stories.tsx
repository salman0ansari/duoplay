import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "./Skeleton";
import { Celebration } from "./Celebration";
import { Answer } from "../shared/Answer";
import { Picker } from "../shared/Picker";
import { Sheet } from "./Sheet";
const meta = {
  title: "DuoPlay/Room",
  parameters: { layout: "centered" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Loading: Story = {
  render: () => (
    <div style={{ width: 340 }}>
      <Skeleton />
    </div>
  ),
};
export const PrivateAnswer: Story = {
  render: () => <Answer label="Your guess" submit={() => {}} />,
};
export const Switching: Story = {
  render: () => (
    <Sheet close={() => {}}>
      <h2>Switch games</h2>
      <Picker ignore="chess" pick={() => {}} />
    </Sheet>
  ),
};
export const Win: Story = {
  render: () => (
    <>
      <h2>You won!</h2>
      <Celebration />
    </>
  ),
};
