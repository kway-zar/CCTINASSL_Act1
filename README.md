# React + Vite

## Store and admin setup

Copy `.env.example` to `.env` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a unique random `SESSION_SECRET` of at least 32 characters. Keep `.env` private; it is ignored by Git. Set `MONGODB_URI` if MongoDB is not available at `mongodb://localhost:27017/Kopi_Ko`.

Run the API and frontend in separate terminals with `npm run server` and `npm run dev`. Open `/admin/login` to sign in; the dashboard at `/admin` manages orders, products, journal articles, and team members. Public storefront reads and customer order placement remain available without admin sign-in, while all content mutations and admin order operations require a valid admin session.

Seed the catalog and public content with `npm run db:seed`. Orders are stored in the `orders` MongoDB collection, created automatically when the first order is submitted. The API looks up current product prices when saving an order. Admin accounts are configured through environment variables, so no database migration is required.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
