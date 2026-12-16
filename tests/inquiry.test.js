"use strict";

const assert = require("assert");
const net = require("net");
const { createServer } = require("../server");
const { getTodayLocalISO } = require("../lib/inquiry");

/**
 * Minimal local RFC-5321 SMTP server for testing real Nodemailer SMTP transactions
 * without needing external credentials or network access.
 */
function createTestSmtpServer() {
  let mode = "accept"; // "accept" | "reject"
  const receivedEmails = [];

  const server = net.createServer((socket) => {
    let buffer = "";
    let inData = false;
    let dataLines = [];
    let currentMailFrom = "";
    let currentRcptTo = [];

    socket.write("220 localhost ESMTP TestServer\r\n");

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");

      while (true) {
        const idx = buffer.indexOf("\n");
        if (idx === -1) break;

        const rawLine = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 1);
        const line = rawLine.replace(/\r$/, "");

        if (inData) {
          if (line === ".") {
            inData = false;
            if (mode === "reject") {
              socket.write("550 5.7.1 Simulated SMTP rejection\r\n");
            } else {
              receivedEmails.push({
                mailFrom: currentMailFrom,
                rcptTo: currentRcptTo.slice(),
                rawData: dataLines.join("\n")
              });
              socket.write("250 2.0.0 OK queued as test-msg-1\r\n");
            }
            dataLines = [];
          } else {
            dataLines.push(line.startsWith("..") ? line.slice(1) : line);
          }
          continue;
        }

        const upper = line.toUpperCase();
        if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
          socket.write("250-localhost\r\n250 AUTH PLAIN LOGIN\r\n");
        } else if (upper.startsWith("AUTH PLAIN")) {
          socket.write("235 2.7.0 Authentication successful\r\n");
        } else if (upper.startsWith("AUTH LOGIN")) {
          socket.write("334 VXNlcm5hbWU6\r\n");
        } else if (upper.startsWith("MAIL FROM:")) {
          currentMailFrom = line.slice(10).trim();
          currentRcptTo = [];
          socket.write("250 2.1.0 Ok\r\n");
        } else if (upper.startsWith("RCPT TO:")) {
          currentRcptTo.push(line.slice(8).trim());
          socket.write("250 2.1.5 Ok\r\n");
        } else if (upper === "DATA") {
          inData = true;
          dataLines = [];
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
        } else if (upper === "QUIT") {
          socket.write("221 2.0.0 Bye\r\n");
          socket.end();
        } else if (upper === "NOOP") {
          socket.write("250 2.0.0 Ok\r\n");
        } else {
          // Base64 username/password steps for AUTH LOGIN
          socket.write("235 2.7.0 Ok\r\n");
        }
      }
    });
  });

  return {
    server,
    setMode(nextMode) {
      mode = nextMode;
    },
    getReceivedEmails() {
      return receivedEmails;
    },
    listen() {
      return new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => {
          resolve(server.address().port);
        });
      });
    },
    close() {
      return new Promise((resolve) => server.close(resolve));
    }
  };
}

async function runTests() {
  const smtp = createTestSmtpServer();
  const smtpPort = await smtp.listen();

  // Save & clear env first to test missing config behavior
  const savedEnv = { ...process.env };
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_SECURE;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.INQUIRY_TO_EMAIL;

  const appServer = createServer();
  await new Promise((resolve) => appServer.listen(0, "127.0.0.1", resolve));
  const appPort = appServer.address().port;
  const baseUrl = `http://127.0.0.1:${appPort}`;

  const validTripPayload = {
    formType: "trip",
    fullName: "Alice Fernando",
    emailAddress: "alice@example.com",
    country: "United Kingdom",
    travelers: "4",
    travelDate: getTodayLocalISO(),
    tripDays: "10",
    destinations: ["Sigiriya", "Ella", "Mirissa"],
    interests: ["Culture", "Wildlife"],
    specialRequests: "Prefer boutique eco-lodges and scenic train seats.",
    clientToday: getTodayLocalISO(),
    pageUrl: "/pages/plan-your-trip.html"
  };

  try {
    // 1. Static files & sensitive file blocking
    const pageRes = await fetch(`${baseUrl}/pages/plan-your-trip.html`);
    assert.strictEqual(pageRes.status, 200, "plan-your-trip.html should return 200");

    for (const blockedPath of ["/.env.example", "/server.js", "/package.json", "/lib/inquiry.js", "/api/submit-inquiry.js"]) {
      const blockedRes = await fetch(`${baseUrl}${blockedPath}`);
      assert.strictEqual(blockedRes.status, 404, `${blockedPath} must not be served publicly`);
    }

    // 2. Method guard
    const getApiRes = await fetch(`${baseUrl}/api/submit-inquiry`);
    assert.strictEqual(getApiRes.status, 405, "GET /api/submit-inquiry should return 405");

    // 3. Server-side validation checks
    const pastDateRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...validTripPayload, travelDate: "2020-01-01" })
    });
    assert.strictEqual(pastDateRes.status, 400, "Past travelDate must return 400");
    const pastDateJson = await pastDateRes.json();
    assert.strictEqual(pastDateJson.ok, false);
    assert.ok(pastDateJson.fieldErrors.travelDate);

    for (const badDays of ["0", "-5", "61", "999"]) {
      const badDaysRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...validTripPayload, tripDays: badDays })
      });
      assert.strictEqual(badDaysRes.status, 400, `tripDays=${badDays} must return 400`);
    }

    // 4. Missing SMTP credentials must return 503 and NOT pretend success
    const unconfiguredRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validTripPayload)
    });
    assert.strictEqual(unconfiguredRes.status, 503, "Unconfigured SMTP must return 503");
    const unconfiguredJson = await unconfiguredRes.json();
    assert.strictEqual(unconfiguredJson.ok, false);

    // Configure local test SMTP env vars
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(smtpPort);
    process.env.SMTP_SECURE = "false";
    process.env.SMTP_USER = "test@bawingtravels.local";
    process.env.SMTP_PASS = "test-pass";
    process.env.INQUIRY_TO_EMAIL = "bawingtravels@gmail.com";
    process.env.INQUIRY_FROM_EMAIL = "Bawing Travels <test@bawingtravels.local>";

    // 5. SMTP rejection must return 502 and NOT pretend success
    smtp.setMode("reject");
    const failedRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validTripPayload)
    });
    assert.strictEqual(failedRes.status, 502, "SMTP failure must return 502");
    const failedJson = await failedRes.json();
    assert.strictEqual(failedJson.ok, false);
    assert.strictEqual(smtp.getReceivedEmails().length, 0);

    // 6. Successful retry delivers full email to bawingtravels@gmail.com
    smtp.setMode("accept");
    const successRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validTripPayload)
    });
    assert.strictEqual(successRes.status, 200, "Valid retry must return 200");
    const successJson = await successRes.json();
    assert.strictEqual(successJson.ok, true);
    assert.strictEqual(smtp.getReceivedEmails().length, 1);

    const delivered = smtp.getReceivedEmails()[0];
    assert.ok(
      delivered.rcptTo.some((addr) => addr.includes("bawingtravels@gmail.com")),
      "Recipient must be bawingtravels@gmail.com"
    );
    const decodedBody = delivered.rawData.replace(/=\r?\n/g, "");
    for (const expectedText of [
      "Alice Fernando",
      "alice@example.com",
      "United Kingdom",
      "10 days",
      "Sigiriya",
      "Ella",
      "Mirissa",
      "Culture",
      "Wildlife",
      "Prefer boutique eco-lodges and scenic train seats."
    ]) {
      assert.ok(
        decodedBody.includes(expectedText),
        `Delivered email must contain "${expectedText}"`
      );
    }

    // 7. Contact form submission
    const contactRes = await fetch(`${baseUrl}/api/submit-inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        formType: "contact",
        fullName: "John Silva",
        email: "john@example.com",
        phone: "+94771234567",
        destination: "Kandy",
        subject: "Day tour availability",
        message: "Are private cars available in January?"
      })
    });
    assert.strictEqual(contactRes.status, 200, "Valid contact submission must return 200");
    assert.strictEqual(smtp.getReceivedEmails().length, 2);

    console.log("All 7 backend & SMTP protocol test groups passed.");
  } finally {
    process.env = savedEnv;
    await new Promise((resolve) => appServer.close(resolve));
    await smtp.close();
  }
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
