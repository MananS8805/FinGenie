import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const NotificationService = {
  async requestPermission(): Promise<boolean> {
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === "granted") return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  },

  async scheduleLocal(
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    const granted = await NotificationService.requestPermission();
    if (!granted) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("fingenie", {
        name: "FinGenie Alerts",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: data ?? {} },
      trigger: null,
    });
  },

  async notifyBudgetWarning(category: string, pct: number): Promise<void> {
    await NotificationService.scheduleLocal(
      `${category} budget at ${Math.round(pct)}%`,
      `You have used ${Math.round(pct)}% of your ${category} budget this month.`,
      { type: "budget_warning", category }
    );
  },

  async notifyBudgetExceeded(
    category: string,
    spent: number,
    limit: number
  ): Promise<void> {
    await NotificationService.scheduleLocal(
      `${category} budget exceeded`,
      `Spent ₹${spent.toLocaleString("en-IN")} of ₹${limit.toLocaleString("en-IN")} limit.`,
      { type: "budget_exceeded", category }
    );
  },
};
