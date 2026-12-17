import { pgEnum } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", [
  "student",
  "teacher",
  "judge",
  "coordinator",
]);

export const attendanceStatus = pgEnum("attendance_status", [
  "present",
  "absent",
  "not_recorded",
]);

export const resourceKind = pgEnum("resource_kind", ["note", "practice"]);

export const recommendationKind = pgEnum("recommendation_kind", [
  "low_exam",
  "low_extracurricular",
  "never_participated",
]);

export const recommendationStatus = pgEnum("recommendation_status", [
  "pending",
  "approved",
  "rejected",
]);

export const smsBatchStatus = pgEnum("sms_batch_status", ["open", "approved"]);

export const smsApprovalStatus = pgEnum("sms_approval_status", [
  "pending",
  "approved",
  "removed",
]);

export const smsSendState = pgEnum("sms_send_state", [
  "pending",
  "sent",
  "failed",
]);

export const smsDeliveryResult = pgEnum("sms_delivery_result", [
  "unknown",
  "delivered",
  "undelivered",
]);
