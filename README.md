
# Student Management System

## Run locally with Supabase

The Express API uses Supabase PostgreSQL. MongoDB is not required. Authentication
continues to use the Express API and JWT; passwords are stored as bcrypt hashes.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`server/supabase/schema.sql`](./server/supabase/schema.sql).
3. Copy `server/.env.example` to `server/.env` if it does not exist. If you
   already have `server/.env`, replace the MongoDB setting with these Supabase
   values, then set:
   - `SUPABASE_URL` to the project URL.
   - `SUPABASE_SERVICE_ROLE_KEY` to the project's service-role key. Keep this key
     private and only in the backend environment.
   - `JWT_SECRET` to a long, random secret.
   Remove the old `MONGO_URI` setting; it is no longer used.
4. Copy `client/.env.example` to `client/.env`. The default API URL is
   `http://localhost:5000/api`.
5. In one terminal, install and start the API:

   ```powershell
   cd server
   npm install
   npm run dev
   ```

6. In another terminal, install and start the React app:

   ```powershell
   cd client
   npm install
   npm start
   ```

The app is available at `http://localhost:3000`; the API health check is at
`http://localhost:5000/api/health`. Register an account through the app, or set
`SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `server/.env`
and run `npm run seed:admin` from the `server` directory to create an admin.

The schema creates new Supabase tables; existing MongoDB records are not imported
automatically.
