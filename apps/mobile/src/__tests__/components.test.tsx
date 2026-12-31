import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import type { Contact } from "@wishflow/shared";
import {
  AppButton, AppInput, CalendarComponent, ConfirmationModal, ContactCard, EmptyState, ErrorState, SegmentedControl, ChipGroup,
} from "@/components";
import { usePrefsStore } from "@/stores/prefs-store";
import { useNetworkStore } from "@/stores/network-store";
import { OfflineBanner } from "@/components";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const contact = (over: Partial<Contact> = {}): Contact => ({
  id: "c1", user_id: "u", client_id: null, name: "Priya Sharma", email: null, phone: null, birth_month: 2, birth_day: 29, birth_year: null,
  relationship: "friend", interests: [], personality: null, memories: null, language: "en", notes: null, preferred_channel: "in_app",
  allowed_channels: ["in_app"], timezone: null, reminder_days: [0], avatar_color: "violet", created_at: "", updated_at: "", ...over,
});

describe("UI components", () => {
  it("AppButton presses, and is inert while loading/disabled (TC070)", async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<AppButton title="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(<AppButton title="Save" onPress={onPress} loading />);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Save" }).props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  });

  it("AppInput shows errors and toggles password visibility", async () => {
    await render(<AppInput label="Password" secureTextEntry error="Too short" value="x" onChangeText={() => {}} />);
    expect(screen.getByText("Too short")).toBeTruthy();
    const input = screen.getByLabelText("Password");
    expect(input.props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(false);
  });

  it("TC072 ConfirmationModal confirm & cancel", async () => {
    const onConfirm = jest.fn(); const onCancel = jest.fn();
    await render(<ConfirmationModal visible title="Delete?" message="Gone forever" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} destructive />);
    await fireEvent.press(screen.getByRole("button", { name: "Delete" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalled();
  });

  it("EmptyState and ErrorState actions", async () => {
    const add = jest.fn(); const retry = jest.fn();
    await render(<><EmptyState title="Nothing" actionLabel="Add" onAction={add} /><ErrorState error={new Error("Boom")} onRetry={retry} /></>);
    await fireEvent.press(screen.getByRole("button", { name: "Add" }));
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    expect(add).toHaveBeenCalled(); expect(retry).toHaveBeenCalled();
    expect(screen.getByText("Boom")).toBeTruthy();
  });

  it("ContactCard announces the birthday countdown", async () => {
    await render(<ContactCard contact={contact()} daysUntil={1} onPress={() => {}} />);
    expect(screen.getByRole("button", { name: /Priya Sharma, Friend, birthday tomorrow/ })).toBeTruthy();
  });

  it("TC029 calendar navigation and selection (Feb 29 shows on Feb 28 in 2027)", async () => {
    const onSelect = jest.fn(); const onNavigate = jest.fn();
    const props = { anchor: { year: 2027, month: 2, day: 1 }, selected: { year: 2027, month: 2, day: 1 }, today: { year: 2027, month: 2, day: 1 },
      contacts: [contact()], onSelect, onNavigate };
    const { rerender } = await render(<CalendarComponent mode="month" {...props} />);
    expect(screen.getByText("February 2027")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "February 28, 1 birthday" }));
    expect(onSelect).toHaveBeenCalledWith({ year: 2027, month: 2, day: 28 });
    await fireEvent.press(screen.getByRole("button", { name: "Next month" }));
    await fireEvent.press(screen.getByRole("button", { name: "Previous month" }));
    expect(onNavigate.mock.calls).toEqual([[1], [-1]]);
    await rerender(<CalendarComponent mode="week" {...props} />);
    expect(screen.getByText(/Jan 31 – Feb 6/)).toBeTruthy();
  });

  it("SegmentedControl and ChipGroup selection", async () => {
    const onChange = jest.fn(); const onMulti = jest.fn();
    await render(<>
      <SegmentedControl value="a" onChange={onChange} options={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} />
      <ChipGroup multi value={["x"]} onChange={onMulti} options={[{ id: "x", label: "X" }, { id: "y", label: "Y" }]} />
    </>);
    await fireEvent.press(screen.getByRole("tab", { name: "B" }));
    await fireEvent.press(screen.getByRole("button", { name: "Y" }));
    await fireEvent.press(screen.getByRole("button", { name: "X" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(onMulti.mock.calls).toEqual([[["x", "y"]], [[]]]);
  });

  it("OfflineBanner appears only when offline and shows pending changes", async () => {
    const { rerender } = await render(<OfflineBanner />);
    expect(screen.queryByRole("alert")).toBeNull();
    useNetworkStore.setState({ isOnline: false, pendingChanges: 2 });
    await rerender(<OfflineBanner />);
    expect(screen.getByText(/2 changes waiting to sync/)).toBeTruthy();
    useNetworkStore.setState({ isOnline: true, pendingChanges: 0 });
  });

  it("TC073/TC074 dark and light themes use different surfaces", async () => {
    usePrefsStore.setState({ theme: "dark" });
    const { rerender } = await render(<EmptyState title="T" />);
    const darkBg = StyleSheet.flatten(screen.getByText("T").props.style).color;
    usePrefsStore.setState({ theme: "light" });
    await rerender(<EmptyState title="T" />);
    const lightBg = StyleSheet.flatten(screen.getByText("T").props.style).color;
    expect(darkBg).toBe("#F4F3FA");
    expect(lightBg).toBe("#14111F");
  });
});
