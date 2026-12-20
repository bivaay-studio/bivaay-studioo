# shop

Copy `.env.example` to `.env.local`, fill it in, then `npm install` and `npm run dev`.
`npm test` runs the checkout tests (payments, failures, duplicates, emails, PIN lookup) against a simulated Razorpay and mail server.

## How an order works

1. Customer fills the form. Email, mobile and PIN are checked instantly and again on the server (`shared/validate.js`).
2. PIN code fills state and city from free India Post data through `/api/pincode`. Everything stays editable, so a new or missing PIN just means typing it.
3. With Razorpay keys set, the order is created at Razorpay and the full order is stored inside it (its `notes`). Nothing is emailed yet.
4. After a successful payment the server checks the signature, asks Razorpay if the order is `paid`, then emails the shop owner and the customer **once**.
5. Razorpay also calls `/api/razorpay-webhook` (`order.paid`, `payment.failed`). That is the safety net if the customer closes the tab, and it sends the "payment failed" emails.

## Razorpay setup (Dashboard, Test Mode)

1. Account & Settings > API Keys > Generate Test Key. Put `Key Id` and `Key Secret` in `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.
2. Account & Settings > Webhooks > Add. URL: `https://YOUR-SITE.vercel.app/api/razorpay-webhook`. Secret: any long random text, the same value goes in `RAZORPAY_WEBHOOK_SECRET`. Tick **order.paid** and **payment.failed**.
3. Add all the variables in Vercel > Project > Settings > Environment Variables, then redeploy.
4. Going live later: generate Live keys, create the webhook again in Live Mode (webhooks do not carry over), replace the three values.

## Emails

`npm run email:preview` writes sample order emails to `email-preview/`. Open the .html files in a browser.

Product pictures in emails come from `/api/product-image?id=<product id>`, which works for Cloudinary links, site paths and pictures stored inside Firestore.

### Keeping emails out of Spam

* The emails have a plain-text version, a clear sender, a Reply-To, no tracking links and no all-caps subject lines.
* Gmail sending works, but a mail service on your own domain is better. Create a free account with a service such as Brevo or Resend, add the DNS records it shows (SPF, DKIM, and a DMARC record) in your domain's DNS, and fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `ORDER_TO_EMAIL` in Vercel.
* Test any change with https://www.mail-tester.com : send one order email to the address it shows and read the score.
