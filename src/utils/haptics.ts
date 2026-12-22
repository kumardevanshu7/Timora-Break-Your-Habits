import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export async function hapticTap() {
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Web / unsupported device
  }
}

export async function hapticSuccess() {
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Web / unsupported device
  }
}

export async function hapticLevelUp() {
  try {
    await Haptics.impact({ style: ImpactStyle.Heavy });
  } catch {
    // Web / unsupported device
  }
}
