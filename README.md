# Dawat Co API

The REST API of **Dawat Co**, a catering booking platform for Bangladesh (built for the CaterPro brief).
Customers find a catering package, book it for an event and pay after the event. Caterers manage their packages and bookings, and an admin looks after the platform.

| | |
|---|---|
| Live API | `https://dawat-server.vercel.app/api/v1` ([health check](https://dawat-server.vercel.app/api/v1/health)) |
| Live website | https://dawat-client.vercel.app |
| Website code | https://github.com/bappycode/dawat-client |

## Key features

- **Secure by role.** Every protected route checks a JWT from the website, then reads the user's role and status from the database. A suspended account is refused at once.
- **Packages.** Search, category filter, price range, sorting and pagination all run in the database query. Menu items live inside the package.
- **Bookings.** The server works out the total (`price per person x guests`) and never trusts a number from the browser. Status flow: pending, accepted or rejected, preparation, in progress, completed.
- **Payments.** Stripe Checkout (test mode). The payment is confirmed by Stripe's signed webhook, a booking cannot be paid twice, and every attempt is kept as a transaction.
- **AI assistant.** `/ai/chat` recommends only real, public packages. Names, prices and totals come from the database, not from the model. Limited to 10 messages a minute per visitor.
- **Admin.** Make managers, suspend or activate people, hide or restore packages, manage categories, see every booking and payment.
- **Reviews.** One review per completed and paid booking.

## Built with

Node.js 24, TypeScript, Express 5, MongoDB Atlas with Mongoose 9, deployed on Vercel.

## npm packages

| Package | Used for |
|---|---|
| `express` | Web server and routing |
| `mongoose` | MongoDB models and queries |
| `zod` | Checking request input and environment variables |
| `jose` | Verifying JWTs against the website's public keys |
| `stripe` | Checkout sessions and webhook signatures |
| `@google/genai` | Google Gemini, for the assistant |
| `cors` | Allows only the website's address |
| `helmet` | Security headers |
| `morgan` | Request logs while developing |
| `dotenv` | Reads `.env` |

Development: `typescript`, `tsx`, `@types/express`, `@types/cors`, `@types/morgan`, `@types/node`.

## Endpoints

All paths start with `/api/v1`. "Public" needs no login; the others need `Authorization: Bearer <jwt>`.

| Method and path | Who | What it does |
|---|---|---|
| `GET /health` | Public | Server and database status |
| `GET /categories` | Public | Active categories |
| `GET /packages` | Public | Search, filter, sort, paginate |
| `GET /packages/:id`, `GET /packages/:id/reviews` | Public | Package details and reviews |
| `POST /ai/chat` | Public (rate limited) | Ask the assistant |
| `POST /contact` | Public (rate limited) | Send a message to the team |
| `GET /reviews/latest` | Public | Newest reviews for the home page |
| `GET /me` | Signed in | Your own account |
| `GET /notifications`, `PATCH /notifications/:id/read`, `/notifications/read-all` | Signed in | Your notifications |
| `GET /analytics/overview` | Signed in | Dashboard numbers and charts for your role (MongoDB aggregation) |
| `POST /bookings` | Customer | Book a package |
| `GET /bookings` | Customer, manager, admin | Your bookings. The admin sees all, and can also search by customer name and filter by caterer, payment status and event dates |
| `GET /bookings/:id` | Customer, manager, admin | One booking (the admin sees both the customer and the caterer) |
| `PATCH /bookings/:id/cancel` | Customer | Cancel a pending booking |
| `PATCH /bookings/:id/decision`, `/progress` | Manager | Accept, reject, move forward |
| `PATCH /bookings/:id/admin-cancel` | Admin | Stop an inappropriate or fraudulent booking, with a reason |
| `POST /payments/checkout`, `/payments/confirm` | Customer | Pay with Stripe |
| `GET /payments` | Customer, manager, admin | Payment history |
| `GET /payments/:id` | Admin, Manager | One transaction with all its details (a manager only their own) |
| `POST /payments/webhook` | Stripe | Signed payment events |
| `POST /reviews` | Customer | Review a paid booking |
| `GET /manager-profile`, `PATCH /manager-profile` | Manager | Business profile |
| `POST /packages`, `DELETE /packages/:id` | Manager | Add or delete your packages |
| `PATCH /packages/:id` | Manager, admin | Edit a package (a manager only their own) |
| `GET /packages/manage/list`, `PATCH /packages/:id/status` | Manager, admin | List, publish or hide |
| `GET /packages/manage/:id` | Manager, admin | One package with everything, for editing |
| `GET /users`, `PATCH /users/:id/status`, `PATCH /users/:id/role`, `POST /users/managers` | Admin | People: suspend or activate, make a customer a manager or admin |
| `GET /users/managers/:id` | Admin | One manager and their business profile |
| `GET /users/customers/:id` | Admin | One customer |
| `POST /bookings/:id/issue` | Customer | Report a problem with a booking |
| `PATCH /bookings/:id/issue/resolve` | Admin | Answer a reported problem |
| `GET /categories/manage`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` | Admin | Categories |

## Environment variables

| Name | What it is |
|---|---|
| `MONGODB_URI` | MongoDB connection string (same database as the website) |
| `CLIENT_URL` | Website address, allowed by CORS |
| `AUTH_JWKS_URL`, `AUTH_ISSUER`, `AUTH_AUDIENCE` | How to check the website's JWTs |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe test keys |
| `GEMINI_API_KEY` | Google AI Studio key for the assistant |
| `NODE_ENV`, `PORT` | Environment and local port |

Secrets live only in `.env` and in the host's settings. They are never committed.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Runs the server and restarts it when files change |
| `npm run build` | Compiles TypeScript into `dist/` |
| `npm start` | Runs the compiled server |
| `npm run typecheck` | Checks types |
