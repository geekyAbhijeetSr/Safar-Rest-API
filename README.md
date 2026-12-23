<div id="top" align="center">
  <h1>Safar REST API</h1>

  <p>
    <strong>REST API backend for Safar</strong> — a location-tagged photo-sharing social media application.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22.x" />
    <img src="https://img.shields.io/badge/Express-4.18-0C1739?style=flat-square&logo=express&logoColor=white" alt="Express 4.18" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_6-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB with Mongoose 6" />
    <img src="https://img.shields.io/badge/Cloudinary-Media-0071d8?style=flat-square&logo=cloudinary&logoColor=white" alt="Cloudinary" />
    <img src="https://img.shields.io/badge/Brevo-HTTPS_v3-0B996E?style=flat-square" alt="Brevo HTTPS v3" />
    <img src="https://img.shields.io/badge/License-ISC-66b5ff?style=flat-square" alt="ISC License" />
  </p>

  <p>
    <a href="#features">Features</a> &bull;
    <a href="#tech-stack">Tech Stack</a> &bull;
    <a href="#architecture">Architecture</a> &bull;
    <a href="#getting-started">Getting Started</a> &bull;
    <a href="#api-reference">API Reference</a> &bull;
    <a href="#data-models">Data Models</a> &bull;
    <a href="https://github.com/geekyAbhijeetSr/Safar-Client">Frontend Repo &rarr;</a>
  </p>
</div>

<br />

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Auth &amp; Sessions</strong><br />
      Sign up, log in with username or email, log out, and renew 30-day sessions via HTTP-only <code>jwt</code> cookies.
    </td>
    <td width="50%" valign="top">
      <strong>Password Reset via HTTPS</strong><br />
      Authenticated password change plus 10-minute reset links delivered through Brevo's HTTPS v3 API (works when SMTP ports are blocked).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>AVIF Media Pipeline</strong><br />
      Multer upload validation (up to 5 MB), <code>sharp</code> resizing and AVIF compression, Cloudinary hosting, square thumbnails, and asset cleanup on edit/delete.
    </td>
    <td width="50%" valign="top">
      <strong>Feeds &amp; Pagination</strong><br />
      Paginated global, following, user profile, and saved-post feeds with configurable <code>page</code> and <code>limit</code> parameters (defaulting to <code>1</code> and <code>10</code>).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Social Graph &amp; Search</strong><br />
      Case-insensitive profile lookup, follow/unfollow relationships, profile editing (avatar &amp; banner), and multi-word case-insensitive user search.
    </td>
    <td width="50%" valign="top">
      <strong>Security &amp; Housekeeping</strong><br />
      <code>helmet</code> headers, credentialed CORS, <code>express-validator</code> rules, optional <code>DEMO_USER_ID</code> protection, and 5-minute temp upload cleanup.
    </td>
  </tr>
</table>

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Runtime** | Node.js `22.x` (required for native `fetch` and `AbortSignal.timeout`) |
| **Framework & Data** | Express 4, MongoDB, Mongoose 6 |
| **Auth & Security** | `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-validator` |
| **Media Processing** | `multer`, `sharp`, `cloudinary`, `nanoid` |
| **Transactional Email** | Brevo HTTPS v3 API (`https://api.brevo.com/v3/smtp/email`) |
| **Dev Tooling** | `nodemon`, `dotenv` |

---

## Architecture

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#0C1739', 'primaryTextColor': '#ffffff', 'primaryBorderColor': '#66b5ff', 'lineColor': '#0071d8', 'secondaryColor': '#eef0f4', 'secondaryTextColor': '#0C1739', 'tertiaryColor': '#f6f8fb', 'tertiaryBorderColor': '#c5d6eb', 'tertiaryTextColor': '#0C1739', 'fontFamily': 'Segoe UI, -apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, sans-serif' }}}%%
flowchart LR
    subgraph ClientTier ["Client"]
        Client["Safar-Client (React)"]
    end

    subgraph ApiTier ["Safar REST API"]
        Express["Express API<br/>(/auth · /post · /user)"]
        Multer["Multer<br/>(temp upload, <=5 MB)"]
        Sharp["sharp<br/>(width 1080, AVIF q=80)"]
    end

    subgraph Services ["Data & External Services"]
        Mongo["MongoDB<br/>(Mongoose)"]
        Cloudinary["Cloudinary<br/>(Safar folder)"]
        Brevo["Brevo HTTPS v3 API<br/>(reset emails)"]
    end

    Client -->|"Cookie JWT + CORS"| Express
    Express --> Mongo
    Express --> Multer --> Sharp --> Cloudinary
    Express --> Brevo
```

<details>
<summary><strong>View Password-Reset Sequence Diagram</strong></summary>

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#0C1739', 'primaryTextColor': '#ffffff', 'primaryBorderColor': '#66b5ff', 'lineColor': '#0071d8', 'actorBkg': '#0C1739', 'actorTextColor': '#ffffff', 'actorBorder': '#66b5ff', 'signalColor': '#0071d8', 'signalTextColor': '#0C1739', 'noteBkgColor': '#eef0f4', 'noteTextColor': '#0C1739', 'noteBorderColor': '#0071d8', 'fontFamily': 'Segoe UI, -apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, sans-serif' }}}%%
sequenceDiagram
    actor User
    participant Client as Safar-Client
    participant API as Safar-Rest-API
    participant Mongo as MongoDB
    participant Brevo as Brevo v3 API

    User->>Client: Submit email on /forgot-password
    Client->>API: POST /auth/forgot-password
    API->>Mongo: Find user by email
    API->>Brevo: Send 10-min reset JWT link
    Brevo-->>User: Email with /reset-password?token=...
    User->>Client: Open reset link
    Client->>API: POST /auth/verify-token/:token
    API-->>Client: 200 Verified (unused & unexpired)
    User->>Client: Submit new password
    Client->>API: POST /auth/reset-password/:token
    API->>Mongo: Hash & save new password
    API-->>Client: 200 Password changed
```

</details>

<details>
<summary><strong>View Project Structure</strong></summary>

```text
Safar-Rest-API/
├── package.json
└── src/
    ├── server.js
    ├── config/
    │   ├── cloudinaryConfig.js      # Cloudinary config, sharp AVIF compression, URL transforms
    │   ├── connectDB.js             # Mongoose connection helper
    │   ├── mailTransporter.js       # Brevo HTTPS v3 email sender
    │   └── multerConfig.js          # Disk storage, MIME/extension filter, 5 MB limit, cleanup
    └── api/
        ├── controllers/
        │   ├── auth-controllers.js
        │   ├── post-controllers.js
        │   └── user-controllers.js
        ├── error/
        │   ├── error-handler.js
        │   ├── http-error.js
        │   └── unknown-routes-handler.js
        ├── helper/
        │   └── utils.js             # Upload paths, file cleanup, email check, nanoid, default avatar
        ├── middleware/
        │   ├── authentication.js    # JWT generation and cookie verification
        │   ├── pagination.js        # Generic Mongoose pagination helper
        │   └── permissions.js       # Unused ownership helper
        ├── models/
        │   ├── like-post-model.js
        │   ├── post-model.js
        │   ├── save-post-model.js
        │   └── user-model.js
        ├── routes/
        │   ├── auth-routes.js
        │   ├── post-routes.js
        │   └── user-routes.js
        └── validations/
            ├── auth-validation.js
            ├── edit-profile-validation.js
            ├── post-validation.js
            └── validate.js
```

</details>

---

## Getting Started

### Prerequisites

- **Node.js `22.x`** and npm
- A **MongoDB** database (local or Atlas)
- A **Cloudinary** account
- A **Brevo** account with a verified sender email (required for `/auth/forgot-password`)

### Installation

```bash
git clone https://github.com/geekyAbhijeetSr/Safar-Rest-API.git
cd Safar-Rest-API
npm install
```

### Environment Variables

Create a `.env.local` file in the project root for local development (loaded by `npm run server`).

| Variable | Status | Default / Behavior | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | **Required** | None | HTTP port the Express server listens on. |
| `ENV` | Optional | Non-production | When set to `production`, issues cookies with `secure: true` and `sameSite: 'none'`, and stores temp uploads in `os.tmpdir()/safar-uploads`. Otherwise uses `sameSite: 'lax'` and `./uploads`. |
| `ALLOWED_ORIGIN` | **Required** | None | Allowed frontend origin for CORS (`credentials: true`) and base URL for password-reset links. |
| `MONGODB_URI` | **Required** | None | MongoDB connection string. |
| `JWT_SECRET` | **Required** | None | Secret key used to sign and verify session and password-reset JWTs. |
| `CLOUDINARY_CLOUD_NAME` | **Required** | None | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | **Required** | None | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | **Required** | None | Cloudinary API secret. |
| `BREVO_API_KEY` | Reset emails | None | Brevo API v3 key for sending password-reset emails. |
| `MAIL_FROM_EMAIL` | Reset emails | None | Verified sender email address in Brevo. |
| `MAIL_FROM_NAME` | Optional | `Safar` | Display name for outgoing emails. |
| `DEMO_USER_ID` | Optional | None | MongoDB `_id` of the demo account whose profile edits and password changes are blocked. |

<details>
<summary><strong>Example <code>.env.local</code></strong></summary>

```env
PORT=5000
ENV=development
ALLOWED_ORIGIN=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/safar
JWT_SECRET=replace-with-a-strong-random-secret

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

BREVO_API_KEY=your-brevo-api-key
MAIL_FROM_EMAIL=verified-sender@example.com
MAIL_FROM_NAME=Safar

DEMO_USER_ID=
```

</details>

### Running Locally

| Script | Command | Notes |
| :--- | :--- | :--- |
| `npm run server` | `nodemon -r dotenv/config ./src/server.js dotenv_config_path=.env.local` | Development mode with auto-reload; loads `.env.local`. |
| `npm start` | `node ./src/server.js` | Production mode; expects environment variables from the host/shell. |

> [!IMPORTANT]
> `npm start` does **not** load `.env.local`. Use `npm run server` for local development, or inject environment variables directly in production.

---

## API Reference

Protected routes require the HTTP-only `jwt` cookie issued by `/auth/signup` or `/auth/login`.

### Auth Routes (`/auth`)

| Method | Endpoint | Auth | Payload / Params | Success |
| :---: | :--- | :--- | :--- | :--- |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/signup` | Public | JSON: `{ username, name, email, password }` (`password` min 8 chars) | `201` — sets `jwt` cookie (30d); `{ msg, user, exp, ok: true }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/login` | Public | JSON: `{ username_or_email, password }` | `200` — sets `jwt` cookie (30d); `{ msg, user, exp, ok: true }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/logout` | Public | None | `200` — clears `jwt` cookie; `{ message }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/renew-token/:usrId` | Cookie JWT | Param: `usrId` (must match token `userId`) | `200` — rotates `jwt` cookie (30d); `{ msg, exp, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/auth/change-password` | Cookie JWT | JSON: `{ old_password, new_password }` (`new_password` min 8 chars). Blocked for `DEMO_USER_ID`. | `200` — `{ message, ok: true }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/forgot-password` | Public | JSON: `{ email }` | `200` — sends 10-min reset link via Brevo; `{ message, ok: true }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/verify-token/:token` | Public | Param: `token` | `200` — `{ message, ok: true }` |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/auth/reset-password/:token` | Public | Param: `token`; JSON: `{ new_password }` (`new_password` min 8 chars) | `200` — `{ message, ok: true }` |

### Post Routes (`/post`)

> [!NOTE]
> Accepted image uploads: **JPEG, PJPEG, PNG, GIF, SVG, or WebP** with a file extension, up to **5 MB**.

| Method | Endpoint | Auth | Payload / Query | Success |
| :---: | :--- | :--- | :--- | :--- |
| ![POST](https://img.shields.io/badge/POST-2E7D32?style=flat-square) | `/post/create` | Cookie JWT | `multipart/form-data`: `postimage` (required image), `location` (required), `caption` (required) | `200` — `{ post, ok: true }` |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/post/userposts/:userId` | Public | Query: `page` (`1`), `limit` (`10`) | `200` — paginated posts |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/post/globalposts` | Public | Query: `page` (`1`), `limit` (`10`) | `200` — paginated posts |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/post/followingposts` | Cookie JWT | Query: `page` (`1`), `limit` (`10`) | `200` — paginated posts |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/post/savedposts` | Cookie JWT | Query: `page` (`1`), `limit` (`10`) | `200` — paginated saved posts (deleted posts filtered out) |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/post/likepost/:postId` | Cookie JWT | Param: `postId` | `201` — toggles like; `{ post, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/post/savepost/:postId` | Cookie JWT | Param: `postId` | `201` — toggles save; `{ post, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/post/edit/:postId` | Cookie JWT (author) | JSON: `{ location, caption }` (both required) | `200` — `{ post, ok: true }` |
| ![DELETE](https://img.shields.io/badge/DELETE-C62828?style=flat-square) | `/post/delete/:postId` | Cookie JWT (author) | Param: `postId` | `200` — removes Cloudinary asset & post; `{ postId, ok: true }` |

### User Routes (`/user`)

| Method | Endpoint | Auth | Payload / Query | Success |
| :---: | :--- | :--- | :--- | :--- |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/user/search-users` | Public | Query: `search_query` (required), `page` (`1`), `limit` (`10`) | `200` — paginated users |
| ![GET](https://img.shields.io/badge/GET-0071d8?style=flat-square) | `/user/:username` | Public | Param: `username` (case-insensitive exact match) | `200` — `{ user, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/user/follow/:userId` | Cookie JWT | Param: `userId` (cannot follow self or already-followed user) | `200` — `{ user, following, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/user/unfollow/:userId` | Cookie JWT | Param: `userId` (cannot unfollow self or non-followed user) | `200` — `{ user, unfollowing, ok: true }` |
| ![PUT](https://img.shields.io/badge/PUT-B26A00?style=flat-square) | `/user/edit/:userId` | Cookie JWT | `multipart/form-data`: `username` (required), `name` (required), `email` (valid email), `bio` (optional), `avatar` (optional image), `banner` (optional image). Blocked for `DEMO_USER_ID`. | `200` — `{ user, ok: true }` |

<details>
<summary><strong>View Standard Pagination &amp; Error Response Shapes</strong></summary>

Paginated endpoints (`previousPage` and `nextPage` are omitted when not applicable):

```json
{
  "docs": [],
  "totalDocs": 25,
  "limit": 10,
  "previousPage": 1,
  "nextPage": 3,
  "ok": true
}
```

Error responses returned via `error-handler.js`:

```json
{
  "errorMsg": "Error message",
  "ok": false
}
```

</details>

---

## Data Models

| Model | File | Key Fields |
| :--- | :--- | :--- |
| **`User`** | `src/api/models/user-model.js` | `username`, `name`, `email`, hashed `password` (`select: false`, bcrypt salt rounds `10`), `avatar` & `banner` (`{ image, imageId }`), `bio`, refs & counters for `followers`, `following`, `posts`, `likedPosts`, `savedPosts`, timestamps. New accounts get a DiceBear placeholder avatar and default banner. |
| **`Post`** | `src/api/models/post-model.js` | `author` (`User` ref), `caption`, `location`, `image` (`{ thumbnail, original, imageId }`), `likedBy` / `noOfLikes`, `savedBy` / `noOfSaves`, timestamps. |
| **`LikePost`** | `src/api/models/like-post-model.js` | `post` (`Post` ref), `createdAt`. |
| **`SavePost`** | `src/api/models/save-post-model.js` | `post` (`Post` ref), `createdAt`. |

---

## Deployment

> [!IMPORTANT]
> Set `ENV=production` and `ALLOWED_ORIGIN` to the exact deployed HTTPS frontend origin so cross-origin cookies are issued with `secure: true` and `sameSite: 'none'`, and temporary uploads write to `os.tmpdir()/safar-uploads`.

> [!TIP]
> Password-reset emails call Brevo's HTTPS v3 API over port `443`, avoiding outbound SMTP blocks on free-tier hosting providers.

- Provide all required environment variables in your host's configuration dashboard (`npm start` does not read `.env.local`).

---

<details>
<summary><strong>Notes &amp; Known Limitations</strong></summary>

- Consumed password-reset tokens are stored in an in-memory array (`alreadyUsedToken` in `auth-controllers.js`), so the list resets on server restart.
- `POST /auth/logout` calls `res.clearCookie('jwt')` without matching the `secure` / `sameSite` attributes used when setting the cookie.
- On `PUT /post/edit/:postId`, body validation runs before `verifyToken`.
- `npm start` does not load `.env.local`; use `npm run server` locally or inject environment variables directly.
- Temporary uploads are swept every 5 minutes for files older than 5 minutes.
- `src/api/middleware/permissions.js` exists in the repository but is not currently wired to any route.
- No automated test script is currently configured in `package.json`.

</details>

---

<div align="center">
  <p>
    <strong>Safar</strong> &bull;
    <a href="https://github.com/geekyAbhijeetSr/Safar-Client">Safar-Client</a> &bull;
    ISC License &bull;
    Authored by Abhijeet Singh
  </p>
  <p>
    <a href="#top">&uarr; Back to top</a>
  </p>
</div>
