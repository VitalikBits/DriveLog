# DriveLog T-1.3 — Auth API

This package extends the previous T-0.5/T-1.2 backend; no schema changes or new migrations are needed.

## Install and configure

1. Copy the files from `backend/` into the existing repository `backend/` (replace matching source files; do not overwrite your `.env` or migrations).
2. From `backend/`: `npm install`.
3. Add the four new variables from `.env.example` to your existing `.env`. Generate **different** random secrets, e.g. with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` twice. Do not commit `.env`.
4. `npm run dev`.

## Verify with VS Code REST Client, Postman or curl

1. `POST http://localhost:3000/api/auth/register` JSON `{"name":"Test","email":"test@example.com","password":"StrongPass123"}` => 201 with `user` and `tokens`, and Set-Cookie refresh.
2. Repeat register => 409.
3. `POST /api/auth/login` with email/password => 200, cookie.
4. `GET /api/auth/me` with `Authorization: Bearer <access_token>` => 200.
5. `PATCH /api/auth/me` with Bearer and JSON `{"name":"New name"}` => 200.
6. `POST /api/auth/refresh` with the cookie => 200, new access token and rotated cookie.
7. `POST /api/auth/logout` with the cookie => 204 and cookie cleared.
8. `POST /api/auth/refresh` after logout with the revoked cookie => 401.

## Browser integration

Frontend must use `credentials: 'include'` on register/login/refresh/logout. The access JWT goes into `Authorization: Bearer ...` for /me and future protected routes. Access tokens expire after 15 minutes by default. For browser cookie mutations, the Origin must match FRONTEND_ORIGIN. For production, deploy frontend and backend in the same site over HTTPS; SameSite=Lax cookies do not work for cross-site frontend/backend deployments. Do not store access JWT in localStorage.

## Notes

- Existing Prisma schema already has User and RefreshToken. No new migration.
- `PATCH /me` supports name, email, avatar_url (URL or null); it does not upload image bytes.
- `POST /logout` is idempotent (204 even without a cookie).
- Rate limiting and automated integration tests are recommended before production deployment.
