# Node.js E-Commerce Store & Admin Portal

A modern, fully-featured e-commerce platform built with Node.js, Express, and Tailwind CSS. It features a complete MVC architecture, a custom JSON-based database engine, dual user/admin authentication, and a dedicated admin portal for inventory management.

## Features

- **Storefront**: Browse products, search, and filter by category. View dynamic "Out of Stock" badges.
- **Shopping Cart**: Add items, adjust quantities, and experience cart persistence across sessions (supports guest and logged-in users).
- **Authentication**: Secure bcrypt-hashed registration and login system with Role-Based Access Control (Admin vs. User).
- **Admin Dashboard**: Dedicated back-office overview with active product/user metrics.
- **Inventory Management**: Create, edit, and delete products. Manage explicit stock quantities and upload multiple images (Primary & Gallery).
- **Responsive UI**: Sleek, modern design built entirely with Tailwind CSS, featuring interactive SweetAlert2 toast notifications.
- **Database**: Custom local JSON file-based database mimicking the standard Sequelize ORM API.

## Requirements

- [Node.js](https://nodejs.org/) (v16 or higher)

*(Note: Node.js projects manage dependencies using `package.json`. A Python-style `requirements.txt` is not needed.)*

## Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-directory>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Create a `.env` file in the root directory and add the following:
   ```env
   PORT=3000
   SESSION_SECRET=your_super_secret_session_key_here
   ```

## Usage

Start the server natively:
```bash
npm start
```
*Or, for development with auto-restarts:*
```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

### Navigation Paths
- **Storefront**: `/`
- **Login / Register**: `/login` and `/register` 
- **Admin Portal**: `/admin/dashboard` (Requires an Admin-level account)

## Project Structure
- `/controllers` - Main execution and business logic.
- `/data` - Local persistence layer holding generated `.json` database files.
- `/middlewares` - System checks (Authentication Guards, Multer uploads).
- `/models` - Custom data mapper mimicking relational models.
- `/public` - Static assets, uploaded product imagery, and client-side styles.
- `/routes` - Express HTTP routing rules.
- `/views` - EJS interface templates (categorized into UI components and Admin portals).
