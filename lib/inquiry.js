"use strict";

const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_RECIPIENT_EMAIL = "bawingtravels@gmail.com";

/**
 * Loads key=value pairs from a local .env file into process.env
 * without overwriting variables already provided by the host environment.
 */
function loadEnvFile(envPath = path.join(process.cwd(), ".env")) {
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, "utf8");
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getTodayLocalISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function cleanString(value, maxLen = 500) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value, maxItems = 25, maxLen = 100) {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const item of value) {
    const cleaned = cleanString(String(item || ""), maxLen);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
      if (result.length >= maxItems) {
        break;
      }
    }
  }
  return result;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidIsoCalendarDate(dateStr) {
  if (!ISO_DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

function resolveMinimumAllowedDate(clientTodayRaw) {
  const serverToday = getTodayLocalISO();
  if (!isValidIsoCalendarDate(clientTodayRaw)) {
    return serverToday;
  }

  // Allow up to 1 calendar day behind server date only to accommodate west-of-server timezones
  const serverMs = Date.parse(`${serverToday}T00:00:00Z`);
  const clientMs = Date.parse(`${clientTodayRaw}T00:00:00Z`);
  const diffDays = Math.round((serverMs - clientMs) / 86400000);

  return diffDays >= 0 && diffDays <= 1 ? clientTodayRaw : serverToday;
}

function validateInquiryPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, error: "Invalid request payload.", fieldErrors: {} };
  }

  const formType = payload.formType === "contact" ? "contact" : "trip";
  const fieldErrors = {};

  if (formType === "contact") {
    const fullName = cleanString(payload.fullName, 120);
    const email = cleanString(payload.email || payload.emailAddress, 254);
    const phone = cleanString(payload.phone, 50);
    const destination = cleanString(payload.destination, 120);
    const subject = cleanString(payload.subject, 200);
    const message = cleanString(payload.message, 4000);
    const pageUrl = cleanString(payload.pageUrl, 300);

    if (!fullName) {
      fieldErrors.contactFullName = "Please enter your full name.";
    }
    if (!email) {
      fieldErrors.contactEmail = "Please enter your email address.";
    } else if (!EMAIL_REGEX.test(email)) {
      fieldErrors.contactEmail = "Please enter a valid email address (e.g., name@example.com).";
    }
    if (!subject) {
      fieldErrors.contactSubject = "Please enter a subject for your message.";
    }
    if (!destination) {
      fieldErrors.contactDestination = "Please select a travel destination.";
    }
    if (!message) {
      fieldErrors.contactMessage = "Please enter your message.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        valid: false,
        error: "Please fix the highlighted fields before submitting.",
        fieldErrors
      };
    }

    return {
      valid: true,
      data: {
        formType: "contact",
        fullName,
        email,
        phone,
        destination,
        subject,
        message,
        pageUrl
      }
    };
  }

  // Custom Trip Inquiry Form (#tripInquiryForm)
  const fullName = cleanString(payload.fullName, 120);
  const emailAddress = cleanString(payload.emailAddress || payload.email, 254);
  const country = cleanString(payload.country, 100);
  const travelers = cleanString(payload.travelers, 20);
  const travelDate = cleanString(payload.travelDate, 20);
  const tripDaysRaw =
    payload.tripDays === undefined || payload.tripDays === null
      ? ""
      : cleanString(String(payload.tripDays), 10);
  const tripDuration = cleanString(payload.tripDuration, 60);
  const destinations = cleanStringArray(payload.destinations);
  const interests = cleanStringArray(payload.interests);
  const specialRequests = cleanString(payload.specialRequests, 4000);
  const pageUrl = cleanString(payload.pageUrl, 300);
  const clientToday = cleanString(payload.clientToday, 20);

  if (!fullName) {
    fieldErrors.fullName = "Please enter your full name.";
  }
  if (!emailAddress) {
    fieldErrors.emailAddress = "Please enter your email address.";
  } else if (!EMAIL_REGEX.test(emailAddress)) {
    fieldErrors.emailAddress = "Please enter a valid email address (e.g., name@example.com).";
  }
  if (!country) {
    fieldErrors.country = "Please select your country.";
  }
  if (!travelers) {
    fieldErrors.travelers = "Please select the number of travelers.";
  }

  if (travelDate) {
    if (!isValidIsoCalendarDate(travelDate)) {
      fieldErrors.travelDate = "Please enter a valid travel start date.";
    } else {
      const minDate = resolveMinimumAllowedDate(clientToday);
      if (travelDate < minDate) {
        fieldErrors.travelDate = "Please select today or a future travel start date.";
      }
    }
  }

  let tripDays = "";
  if (tripDaysRaw) {
    if (!/^\d+$/.test(tripDaysRaw)) {
      fieldErrors.tripDays = "Please enter a whole number of days between 1 and 60.";
    } else {
      const parsedDays = Number(tripDaysRaw);
      if (parsedDays < 1 || parsedDays > 60) {
        fieldErrors.tripDays = "Please enter a number of days between 1 and 60.";
      } else {
        tripDays = String(parsedDays);
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      error: "Please review the highlighted fields before submitting.",
      fieldErrors
    };
  }

  return {
    valid: true,
    data: {
      formType: "trip",
      fullName,
      email: emailAddress,
      emailAddress,
      country,
      travelers,
      travelDate,
      tripDays,
      tripDuration,
      destinations,
      interests,
      specialRequests,
      pageUrl
    }
  };
}

function buildEmailContent(data) {
  const submittedAt = new Date().toISOString();

  if (data.formType === "contact") {
    const subject = `Bawing Travels Contact Inquiry: ${data.subject} — ${data.fullName}`;
    const rows = [
      ["Full Name", data.fullName],
      ["Email Address", data.email],
      ["Phone Number", data.phone || "Not provided"],
      ["Travel Destination", data.destination],
      ["Subject", data.subject],
      ["Message", data.message],
      ["Submitted From", data.pageUrl || "Contact Page"],
      ["Submitted At (UTC)", submittedAt]
    ];

    const text = [
      "New Contact Inquiry — Bawing Travels",
      "======================================",
      ...rows.map(([label, val]) => `${label}: ${val}`)
    ].join("\n");

    const htmlRows = rows
      .map(
        ([label, val]) =>
          `<tr><td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;font-weight:600;color:#0f3d2e;width:200px;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;color:#1e2923;white-space:pre-wrap;">${escapeHtml(val)}</td></tr>`
      )
      .join("");

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#faf7f2;padding:24px;border-radius:12px;border:1px solid #e7e2d8;">
        <div style="background:#0f3d2e;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;">
          <h2 style="margin:0;font-size:20px;color:#ffffff;">New Contact Message — Bawing Travels</h2>
          <p style="margin:6px 0 0;font-size:13px;color:#d4a24c;">Direct website inquiry</p>
        </div>
        <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:0 0 10px 10px;">
          ${htmlRows}
        </table>
      </div>
    `.trim();

    return { subject, text, html };
  }

  const daysDisplay = data.tripDays
    ? `${data.tripDays} ${data.tripDays === "1" ? "day" : "days"}`
    : data.tripDuration || "Not specified";

  const destinationsDisplay =
    data.destinations.length > 0 ? data.destinations.join(", ") : "None selected";
  const interestsDisplay =
    data.interests.length > 0 ? data.interests.join(", ") : "None selected";

  const subject = `New Sri Lanka Trip Inquiry from ${data.fullName} (${data.country})`;
  const rows = [
    ["Full Name", data.fullName],
    ["Email Address", data.emailAddress],
    ["Country", data.country],
    ["Number of Travelers", data.travelers],
    ["Travel Start Date", data.travelDate || "Not specified"],
    ["Number of Days", daysDisplay],
    ["Selected Destinations", destinationsDisplay],
    ["Selected Travel Interests", interestsDisplay],
    ["Special Requests", data.specialRequests || "None provided"],
    ["Submitted From", data.pageUrl || "Plan Your Trip Page"],
    ["Submitted At (UTC)", submittedAt]
  ];

  const text = [
    "New Custom Trip Inquiry — Bawing Travels",
    "=========================================",
    ...rows.map(([label, val]) => `${label}: ${val}`)
  ].join("\n");

  const htmlRows = rows
    .map(
      ([label, val]) =>
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;font-weight:600;color:#0f3d2e;width:220px;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;color:#1e2923;white-space:pre-wrap;">${escapeHtml(val)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;background:#faf7f2;padding:24px;border-radius:12px;border:1px solid #e7e2d8;">
      <div style="background:#0f3d2e;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;">
        <h2 style="margin:0;font-size:20px;color:#ffffff;">New Custom Trip Inquiry — Bawing Travels</h2>
        <p style="margin:6px 0 0;font-size:13px;color:#d4a24c;">Reply directly to respond to ${escapeHtml(data.fullName)}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:0 0 10px 10px;">
        ${htmlRows}
      </table>
    </div>
  `.trim();

  return { subject, text, html };
}

function getEmailConfig(env = process.env) {
  const host = cleanString(env.SMTP_HOST, 255);
  const port = Number(env.SMTP_PORT || 465);
  const secure =
    env.SMTP_SECURE !== undefined
      ? String(env.SMTP_SECURE).toLowerCase() === "true"
      : port === 465;
  const user = cleanString(env.SMTP_USER, 255);
  const pass = typeof env.SMTP_PASS === "string" ? env.SMTP_PASS : "";
  const toEmail = cleanString(env.INQUIRY_TO_EMAIL, 254) || DEFAULT_RECIPIENT_EMAIL;
  const fromEmail =
    cleanString(env.INQUIRY_FROM_EMAIL, 255) || (user ? `Bawing Travels <${user}>` : "");

  const missing = [];
  if (!host) missing.push("SMTP_HOST");
  if (!Number.isInteger(port) || port <= 0) missing.push("SMTP_PORT");
  if (!user) missing.push("SMTP_USER");
  if (!pass) missing.push("SMTP_PASS");

  return {
    configured: missing.length === 0,
    missing,
    host,
    port,
    secure,
    user,
    pass,
    toEmail,
    fromEmail
  };
}

async function sendInquiryEmail(data, env = process.env) {
  const config = getEmailConfig(env);
  if (!config.configured) {
    const err = new Error(
      `Email delivery service is not configured (missing: ${config.missing.join(", ")}).`
    );
    err.code = "EMAIL_NOT_CONFIGURED";
    throw err;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });

  const { subject, text, html } = buildEmailContent(data);
  const info = await transporter.sendMail({
    from: config.fromEmail,
    to: config.toEmail,
    replyTo: data.email,
    subject,
    text,
    html
  });

  if (!info || !Array.isArray(info.accepted) || info.accepted.length === 0) {
    const err = new Error("Email provider did not confirm recipient acceptance.");
    err.code = "EMAIL_NOT_ACCEPTED";
    throw err;
  }

  return {
    messageId: info.messageId || "",
    accepted: info.accepted,
    recipient: config.toEmail
  };
}

module.exports = {
  DEFAULT_RECIPIENT_EMAIL,
  loadEnvFile,
  getTodayLocalISO,
  validateInquiryPayload,
  buildEmailContent,
  getEmailConfig,
  sendInquiryEmail
};
