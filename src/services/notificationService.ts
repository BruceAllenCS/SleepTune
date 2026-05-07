import * as Notifications from 'expo-notifications';

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleMorningFeedbackReminder(sessionId: string): Promise<void> {
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return;

    const trigger = new Date();
    trigger.setDate(trigger.getDate() + 1);
    trigger.setHours(9, 0, 0, 0);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '补充昨晚反馈',
        body: '用 3 个选择帮 SleepTune 调整今晚推荐。',
        data: { sessionId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
      },
    });
  } catch {
    // Notifications are optional for the MVP.
  }
}

export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore notification cleanup failures.
  }
}
