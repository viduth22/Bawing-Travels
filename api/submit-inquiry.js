"use strict";

const {
  loadEnvFile,
  validateInquiryPayload,
  sendInquiryEmail
} = require("../lib/inquiry");

const MAX_BODY_BYTES = 64 * 1024;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      try {
        return Promise.resolve(JSON.parse(req.body));
      } catch {
        const err = new Error("Invalid JSON body.");
        err.statusCode = 400;
        return Promise.reject(err);
      }
    }
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error("Request body too large.");
        err.statusCode = 413;
        req.destroy(err);
        reject(err);
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error("Invalid JSON body.");
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on("error", (err) => {
      reject(err);
    });
  });
}

module.exports = async function handler(req, res) {
  loadEnvFile();

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, {
      ok: false,
      error: "Method not allowed. Use POST."
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const status = err.statusCode || 400;
    return sendJson(res, status, {
      ok: false,
      error: status === 413 ? "Request payload is too large." : "Invalid JSON request body."
    });
  }

  const validation = validateInquiryPayload(body);
  if (!validation.valid) {
    return sendJson(res, 400, {
      ok: false,
      error: validation.error,
      fieldErrors: validation.fieldErrors
    });
  }

  try {
    const result = await sendInquiryEmail(validation.data);
    return sendJson(res, 200, {
      ok: true,
      message: "Your inquiry email has been delivered.",
      messageId: result.messageId
    });
  } catch (err) {
    console.error("[submit-inquiry] Email delivery error:", err.code || err.message);

    if (err.code === "EMAIL_NOT_CONFIGURED") {
      return sendJson(res, 503, {
        ok: false,
        error:
          "Email delivery is not configured on the server yet. Please try again later or reach us directly via WhatsApp or Email below."
      });
    }

    return sendJson(res, 502, {
      ok: false,
      error:
        "We could not send your inquiry email right now. Please try again, or contact us directly via WhatsApp or Email below."
    });
  }
};
