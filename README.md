# Flex Living Reviews Dashboard

A comprehensive reviews management system for Flex Living properties, enabling managers to monitor performance, analyze guest feedback, and curate reviews for public display.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ LTS
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone [repository-url]
cd flex-living-reviews
```

2. Install backend dependencies
```bash
cd backend
npm install
```

3. Set up environment variables
```bash
# Copy the example env file (create .env manually)
# Add your API keys and configuration
```

4. Initialize database
```bash
npm run prisma:generate
npm run prisma:migrate
```

5. Install frontend dependencies
```bash
cd ../frontend
npm install
```

### Running the Application

1. Start the backend server
```bash
cd backend
npm run dev
```
The backend will run on http://localhost:3001

2. Start the frontend development server
```bash
cd frontend
npm run dev
```
The frontend will run on http://localhost:3000

## 📁 Project Structure

```
flex-living-reviews/
├── backend/              # Node.js/Express backend
│   ├── src/
│   │   ├── controllers/  # Route controllers
│   │   ├── models/       # Data models
│   │   ├── routes/       # API routes
│   │   ├── middleware/   # Custom middleware
│   │   ├── services/     # Business logic
│   │   └── utils/        # Helper functions
│   └── prisma/          # Database schema
├── frontend/            # React/Vite frontend
│   └── src/
│       ├── components/  # Reusable components
│       ├── pages/       # Page components
│       ├── hooks/       # Custom hooks
│       ├── services/    # API services
│       ├── types/       # TypeScript types
│       └── utils/       # Helper functions
└── docs/               # Documentation
```

## 🛠️ Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** SQLite (dev) / PostgreSQL (prod)
- **ORM:** Prisma
- **Authentication:** JWT

### Frontend
- **Framework:** React 18
- **Build Tool:** Vite
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **State Management:** Zustand
- **Data Fetching:** TanStack Query
- **Forms:** React Hook Form + Zod
- **Charts:** Chart.js

## 📚 API Documentation

### Core Endpoints

- `GET /api/reviews/hostaway` - Fetch and normalize Hostaway reviews
- `GET /api/properties` - List all properties
- `GET /api/reviews/:propertyId` - Get reviews for a property
- `PATCH /api/reviews/:id/display` - Toggle review display status
- `GET /api/reviews/public/:propertyId` - Get approved reviews only

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev         # Start development server
npm run build       # Build for production
npm run start       # Start production server
```

### Frontend Development
```bash
cd frontend
npm run dev         # Start development server
npm run build       # Build for production
npm run preview     # Preview production build
```

## 📄 License

ISC License
