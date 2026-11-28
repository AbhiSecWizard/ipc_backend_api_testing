import { Types } from "mongoose";
import { SystemSetting } from "../../database/models/system-setting.model.js";
import { AppError } from "../../shared/errors/app-error.js";

const SETTINGS_KEY = "default";

const defaultSettings = {
  key: SETTINGS_KEY,
  company: {},
  general: {
    timezone: "Asia/Kolkata",
    currency: "INR",
    dateFormat: "DD-MM-YYYY",
    financialYearStartMonth: 4,
  },
  invoice: {
    prefix: "INV-",
    nextNumber: 1,
    defaultDueDays: 7,
    defaultTerms: "",
    defaultNotes: "",
  },
  attendance: {
    workStartTime: "09:00",
    workEndTime: "18:00",
    lateAfter: "09:15",
    halfDayHours: 4,
    fullDayHours: 8,
  },
  notifications: {
    emailEnabled: true,
    inAppEnabled: true,
    bookingNotifications: true,
    paymentNotifications: true,
    complaintNotifications: true,
    hrNotifications: true,
  },
};

export class SettingService {
  static async get() {
    let settings = await SystemSetting.findOne({
      key: SETTINGS_KEY,
    });

    if (!settings) {
      settings = await SystemSetting.create(defaultSettings);
    }

    return settings;
  }

  static async update(data: any, userId: string) {
    const settings = await this.get();

    for (const section of Object.keys(data)) {
      const incoming = data[section];

      if (
        incoming &&
        typeof incoming === "object" &&
        !Array.isArray(incoming)
      ) {
        const current = (settings as any).get(section) ?? {};

        (settings as any).set(section, {
          ...(current.toObject?.() ?? current),
          ...incoming,
          ...(section === "company" && incoming.address
            ? {
                address: {
                  ...(current.address?.toObject?.() ??
                    current.address ??
                    {}),
                  ...incoming.address,
                },
              }
            : {}),
        });
      }
    }

    settings.updatedBy = new Types.ObjectId(userId);

    await settings.save();

    return settings;
  }
}
