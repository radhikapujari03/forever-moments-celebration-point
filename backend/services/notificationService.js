import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { Notification } from '../models/index.js';

export function isSmtpConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

function formatBookingDateShort(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const EVENT_BY_STATUS = {
  Pending: 'booking_submitted',
  Confirmed: 'booking_confirmed',
  Rejected: 'booking_rejected',
  Cancelled: 'booking_cancelled',
  Completed: 'booking_completed',
};

export function eventTypeForBookingStatus(status) {
  return EVENT_BY_STATUS[status] || null;
}

function buildNotificationCopy(booking, eventType) {
  const dateText = formatBookingDateShort(booking.bookingDate);
  const slotText = `${booking.startTime}–${booking.endTime}`;
  const pkgName = booking.selectedPackageName || 'Celebration Package';
  const ref = booking.bookingId;

  switch (eventType) {
    case 'booking_submitted':
      return {
        title: 'Booking Request Submitted',
        message: `Your enquiry ${ref} for ${pkgName} on ${dateText} (${slotText}) has been received and is pending confirmation.`,
      };
    case 'booking_confirmed':
      return {
        title: 'Celebration Confirmed',
        message: `Great news! Booking ${ref} for ${pkgName} on ${dateText} (${slotText}) has been confirmed by our team.`,
      };
    case 'booking_rejected':
      return {
        title: 'Booking Request Declined',
        message: `We could not accommodate booking ${ref} for ${pkgName} on ${dateText} (${slotText}). Please choose another slot or contact us.`,
      };
    case 'booking_cancelled':
      return {
        title: 'Booking Cancelled',
        message: `Booking ${ref} for ${pkgName} on ${dateText} (${slotText}) has been cancelled.`,
      };
    case 'booking_completed':
      return {
        title: 'Celebration Completed',
        message: `Thank you for celebrating with Forever Moments! Booking ${ref} is marked completed.`,
      };
    default:
      return {
        title: 'Booking Update',
        message: `Booking ${ref} status updated to ${booking.bookingStatus}.`,
      };
  }
}

export async function sendBookingEmail({ to, subject, text }) {
  if (!to) {
    return { status: 'not_applicable', delivered: false, error: '' };
  }
  if (!isSmtpConfigured()) {
    return { status: 'skipped_unconfigured', delivered: false, error: '' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });

    const info = await transporter.sendMail({
      from: env.smtp.from || env.smtp.user,
      to,
      subject,
      text,
    });

    const accepted = Array.isArray(info?.accepted) && info.accepted.length > 0;
    return {
      status: accepted ? 'sent' : 'failed',
      delivered: accepted,
      error: accepted ? '' : 'SMTP server did not accept the recipient address',
    };
  } catch (error) {
    return {
      status: 'failed',
      delivered: false,
      error: error?.message || 'Failed to send email',
    };
  }
}

export async function notifyBookingEvent({ booking, eventType }) {
  if (!booking || !eventType) {
    return { notification: null, emailStatus: 'not_applicable', emailError: '' };
  }

  const { title, message } = buildNotificationCopy(booking, eventType);

  const emailResult = await sendBookingEmail({
    to: booking.email,
    subject: `${title} (${booking.bookingId}) — Forever Moments Celebration Point`,
    text: `${title}\n\nHello ${booking.customerName},\n\n${message}\n\nReference ID: ${booking.bookingId}\nStatus: ${booking.bookingStatus}\nAmount: ₹${booking.totalAmount}\n\nForever Moments Celebration Point`,
  });

  let notification = null;
  if (booking.customer) {
    notification = await Notification.create({
      recipient: booking.customer,
      bookingRef: booking._id,
      bookingId: booking.bookingId,
      eventType,
      title,
      message,
      emailStatus: emailResult.status,
      emailError: emailResult.error,
    });
  }

  return {
    notification,
    emailStatus: emailResult.status,
    emailError: emailResult.error,
  };
}

export async function backfillNotificationsForClaimedBooking(booking, userId) {
  if (!booking || !userId) return null;
  const existing = await Notification.exists({
    recipient: userId,
    bookingRef: booking._id,
  });
  if (existing) return null;

  const eventType = eventTypeForBookingStatus(booking.bookingStatus) || 'booking_submitted';
  const { title, message } = buildNotificationCopy(booking, eventType);

  return Notification.create({
    recipient: userId,
    bookingRef: booking._id,
    bookingId: booking.bookingId,
    eventType,
    title,
    message,
    emailStatus: 'not_applicable',
  });
}
