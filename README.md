# 🏪 Sachdeva ERP + POS + E-commerce System

A comprehensive retail management system built with Next.js 14, featuring enterprise-grade ERP capabilities, offline-first POS system, and integrated e-commerce store.

## 🌟 Features

- **🏢 Complete ERP System** - Full business management capabilities
- **🛒 Offline-First POS** - Works without internet connection
- **🌐 E-commerce Integration** - Online store with real-time inventory
- **👥 Multi-Store Management** - Support for multiple locations and franchises
- **💳 Flexible Payments** - Multiple gateways and payment methods
- **📊 Real-Time Inventory** - Live stock tracking across all channels
- **🔐 Role-Based Security** - Granular permissions and access control
- **📱 Mobile Responsive** - Works on all devices

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes + Prisma ORM
- **Database**: PostgreSQL
- **Authentication**: NextAuth.js with RBAC
- **State Management**: Zustand
- **Offline Storage**: IndexedDB
- **Payments**: Multi-gateway support (Stripe, Razorpay, etc.)

## 🚀 Quick Start

1. **Setup Database**
   ```bash
   # Update DATABASE_URL in .env.local
   npm run db:push
   npm run db:seed
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```

3. **Access the System**
   - Open [http://localhost:3000](http://localhost:3000)
   - Admin login: `admin@sachdeva.com` / `admin123`

## 📋 Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema changes to database
npm run db:seed      # Seed database with initial data
npm run db:studio    # Open Prisma Studio
```

## 🎯 Core Modules

- **Master Data Management** - Items, categories, customers, vendors
- **Inventory Management** - Multi-store stock tracking
- **Purchase Management** - PO → GRN → Stock updates
- **Sales Management** - Multi-channel order processing
- **POS System** - Fast, offline-capable point of sale
- **E-commerce Store** - Customer-facing online store
- **CRM & Loyalty** - Customer relationship management
- **Reports & Analytics** - Business intelligence
- **Multi-Store & Franchise** - Enterprise scaling

## 🔧 Configuration

1. **Environment Variables** - Update `.env.local` with your settings
2. **Database Setup** - Configure PostgreSQL connection
3. **Payment Gateways** - Add API keys for payment providers
4. **Hardware Integration** - Configure POS hardware devices

## 📚 Documentation

Detailed implementation instructions and architectural details are available in `.github/copilot-instructions.md`.

## 🤝 Contributing

This is a comprehensive retail management system designed for scalability and extensibility. Follow the modular architecture when adding new features.

---

**Built with ❤️ for modern retail businesses**
