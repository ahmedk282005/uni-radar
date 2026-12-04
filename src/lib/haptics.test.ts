import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import { haptic } from "./haptics";

jest.mock("expo-haptics", () => {
  const actual = jest.requireActual("expo-haptics");
  return {
    ...actual,
    performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
    impactAsync: jest.fn(() => Promise.resolve()),
    notificationAsync: jest.fn(() => Promise.resolve()),
    selectionAsync: jest.fn(() => Promise.resolve()),
  };
});

const mocked = jest.mocked(Haptics);

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, "OS", { value: os, configurable: true });
}

describe("haptic", () => {
  const originalOs = Platform.OS;
  afterEach(() => {
    setPlatform(originalOs);
    jest.clearAllMocks();
  });

  it("uses Android's own haptic feedback, which follows the phone's touch-feedback setting", () => {
    setPlatform("android");
    haptic("tap");
    haptic("success");
    expect(mocked.performAndroidHapticsAsync).toHaveBeenNthCalledWith(1, Haptics.AndroidHaptics.Virtual_Key);
    expect(mocked.performAndroidHapticsAsync).toHaveBeenNthCalledWith(2, Haptics.AndroidHaptics.Confirm);
    expect(mocked.impactAsync).not.toHaveBeenCalled();
  });

  it("uses the iPhone's feedback styles", () => {
    setPlatform("ios");
    haptic("tap");
    haptic("error");
    expect(mocked.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    expect(mocked.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  });

  it("stays silent on the web", () => {
    setPlatform("web");
    haptic("tap");
    expect(mocked.performAndroidHapticsAsync).not.toHaveBeenCalled();
    expect(mocked.impactAsync).not.toHaveBeenCalled();
  });

  it("never throws, even when the native side fails", async () => {
    setPlatform("android");
    mocked.performAndroidHapticsAsync.mockImplementationOnce(() => {
      throw new Error("module missing");
    });
    expect(() => haptic("tap")).not.toThrow();
    mocked.performAndroidHapticsAsync.mockImplementationOnce(() => Promise.reject(new Error("no motor")));
    expect(() => haptic("tap")).not.toThrow();
    await Promise.resolve();
  });
});
