# Bawing Travels

Website for **Bawing Travels**, a Sri Lankan travel business serving international visitors, featuring a server-side inquiry email backend and optional customer-initiated WhatsApp follow-up.

## Tech Stack

- **Frontend:** HTML5, CSS3 (`css/style.css`, `css/tours.css`, `css/destinations.css`), Vanilla JavaScript (`js/main.js`, `js/tours.js`, `js/form.js`), Bootstrap 5.3.3 & Bootstrap Icons 1.11.3 (CDN)
- **Backend API:** Node.js (`server.js`, `api/submit-inquiry.js`, `lib/inquiry.js`) using **Nodemailer** over SMTP

## Folder Structure

```text
bawing-travels/
├── api/
│   └── submit-inquiry.js        # Serverless / HTTP POST handler (/api/submit-inquiry)
├── lib/
│   └── inquiry.js               # Validation, email builder, and Nodemailer SMTP transport
├── tests/
│   └── inquiry.test.js          # Automated backend + local SMTP protocol tests
├── pages/
│   ├── tours/                   # Tour detail pages
│   ├── destinations/            # Destination detail pages
│   ├── about.html
│   ├── contact.html
│   ├── destinations.html
│   ├── plan-your-trip.html
│   └── tours.html
├── css/
├── js/
├── images/
├── server.js                    # Local / Node HTTP server (static site + /api/submit-inquiry)
├── .env.example                 # Environment variable template (never commit .env)
├── .gitignore
├── package.json
└── README.md
```

## Inquiry Submission Flow

1. User submits `#tripInquiryForm` (`pages/plan-your-trip.html` or `index.html`) or `#contactForm` (`pages/contact.html`).
2. `js/form.js` validates all fields (including dynamic future/today date and `1–60` day limits) and sends a `POST /api/submit-inquiry` request while displaying a loading spinner and locking duplicate submissions.
3. The backend validates the payload again, sends the formatted inquiry email via Nodemailer to `INQUIRY_TO_EMAIL` (default `bawingtravels@gmail.com`) with `Reply-To` set to the customer's email, and only returns `200 OK` after the SMTP server confirms acceptance.
4. On confirmed delivery, the form resets, the success alert appears, and an optional **Send via WhatsApp** button (`https://wa.me/94775957830?text=...`) is shown. WhatsApp never opens automatically—only when the customer clicks the button.
5. If email delivery fails, the page shows a clear error alert, preserves all entered form values, and lets the customer retry.

## Environment Variables Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Configure your SMTP credentials in `.env`:

| Variable | Required | Example | Description |
| --- | --- | --- | --- |
| `SMTP_HOST` | Yes | `smtp.gmail.com` | SMTP server hostname (Gmail, Brevo, Resend SMTP, SendGrid, etc.) |
| `SMTP_PORT` | Yes | `465` | `465` for SSL/TLS (`SMTP_SECURE=true`) or `587` for STARTTLS (`SMTP_SECURE=false`) |
| `SMTP_SECURE` | Yes | `true` | `true` for port `465`, `false` for port `587` |
| `SMTP_USER` | Yes | `bawingtravels@gmail.com` | SMTP account username |
| `SMTP_PASS` | Yes | `xxxx xxxx xxxx xxxx` | SMTP password or 16-character Google App Password |
| `INQUIRY_TO_EMAIL` | No | `bawingtravels@gmail.com` | Destination inbox (defaults to `bawingtravels@gmail.com`) |
| `INQUIRY_FROM_EMAIL` | No | `"Bawing Travels <bawingtravels@gmail.com>"` | Sender header (defaults to `SMTP_USER`) |
| `PORT` | No | `3000` | Port used by `node server.js` |

### Using Gmail SMTP (Recommended for `bawingtravels@gmail.com`)

1. Enable **2-Step Verification** on the `bawingtravels@gmail.com` Google account.
2. Go to **Google Account → Security → App passwords** and create a new App Password (e.g., named `Bawing Travels Website`).
3. Put that 16-character App Password into `SMTP_PASS` inside `.env` (never commit `.env`).

## Running Locally

```bash
npm start
```

Open `http://127.0.0.1:3000/pages/plan-your-trip.html`.

Run the automated test suite (uses an isolated local test SMTP server):

```bash
npm test
```

## Deployment

### Option A: Vercel (Recommended for Static + `/api/submit-inquiry`)

`api/submit-inquiry.js` follows the standard Node.js serverless function signature `(req, res)` used by Vercel:

1. Push the repository to GitHub (`.gitignore` excludes `.env` and `node_modules/`).
2. Import the repository in **Vercel** (Framework Preset: **Other**, no build step required).
3. In **Project Settings → Environment Variables**, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `INQUIRY_TO_EMAIL`, and `INQUIRY_FROM_EMAIL`.
4. Deploy—Vercel serves all HTML/CSS/JS files and automatically routes `POST /api/submit-inquiry` to `api/submit-inquiry.js`.

### Option B: Node.js Hosting (Render, Railway, VPS)

1. Set the environment variables above in your hosting provider's dashboard.
2. Start command: `npm start` (ensure `HOST=0.0.0.0` if required by your host, e.g., Render/Railway).
