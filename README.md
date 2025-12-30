# 🎓 LEM - E-Learning Management Platform

A modern, multilingual e-learning platform with progression-based learning, built with React, Go, and PostgreSQL.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Go Version](https://img.shields.io/badge/go-1.21-00ADD8.svg)
![React Version](https://img.shields.io/badge/react-18.2-61DAFB.svg)
![TypeScript](https://img.shields.io/badge/typescript-5.3-3178C6.svg)
![Docker](https://img.shields.io/badge/docker-ready-2496ED.svg)

## ✨ Features

### 🎯 Core Features
- **Role-based Access**: Student, Tutor, and Admin interfaces
- **Progression-based Learning**: Module locking with 80% video watch time requirement
- **Multi-language Support**: English, French, Spanish, German
- **Course Types**: Free, Paid, and Hybrid courses
- **Dark/Light Mode**: Beautiful UI with theme switching
- **Responsive Design**: Mobile-first approach

### 👨‍🎓 Student Features
- Browse and enroll in courses
- Track learning progress
- Video player with progress tracking
- Module unlocking system
- Course reviews and ratings
- Personal dashboard with statistics

### 👨‍🏫 Tutor Features
- Create and manage courses
- Module/Section/Lesson organization
- Earnings tracking and analytics
- Student enrollment management
- Course performance metrics
- Payout management

### 👨‍💼 Admin Features
- User management (Students & Tutors)
- Course approval system
- Advertisement management
- Platform analytics
- Audit logs
- System configuration

## 🚀 Quick Start with Docker

### Prerequisites
- Docker & Docker Compose
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/LEM.git
cd LEM
```

### 2. Environment Setup
Create `.env` files for each service:

```bash
# Copy example environment files
cp backend/.env.example backend/.env
```

### 3. Run with Docker Compose
```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

This will start:
- **PostgreSQL Database**: `localhost:5432`
- **Backend API**: `http://localhost:8080`
- **Student/Tutor Frontend**: `http://localhost:3001`
- **Admin Frontend**: `http://localhost:3002`

### 4. Access the Application

#### Default Credentials:
| Role | Email | Password |
|------|-------|----------|
| Student | student@demo.com | student123 |
| Tutor | tutor@demo.com | tutor123 |
| Admin | admin@elearning.com | admin123 |

## 🛠️ Development Setup

### Backend (Go)
```bash
cd backend
go mod download
go run main.go
```

### Frontend (React + TypeScript)
```bash
cd tutor-frontend
npm install
npm run dev
```

### Database Setup (PostgreSQL)
```bash
# Run PostgreSQL with Docker
docker run -d \
  --name lem-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=elearning_db \
  -p 5432:5432 \
  postgres:15-alpine

# Initialize database
psql -U postgres -d elearning_db -f backend/database/init.sql
```

## 📁 Project Structure

```
LEM/
├── backend/                 # Go backend API
│   ├── config/             # Configuration management
│   ├── database/           # Database connection & migrations
│   ├── handlers/           # HTTP request handlers
│   ├── middleware/         # JWT auth & CORS middleware
│   ├── models/            # Data models
│   ├── router/            # API routes
│   └── utils/             # Utility functions
│
├── tutor-frontend/         # React frontend (Student + Tutor)
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── contexts/      # React contexts (Theme, etc.)
│   │   ├── pages/         # Page components
│   │   │   ├── student/   # Student pages
│   │   │   └── tutor/     # Tutor pages
│   │   ├── services/      # API services
│   │   └── stores/        # State management (Zustand)
│   │
│   └── public/            # Static assets
│
├── admin-frontend/         # React frontend (Admin)
│   └── src/              # Similar structure to tutor-frontend
│
├── docker-compose.yml      # Docker orchestration
└── README.md              # This file
```

## 🔧 Configuration

### Backend Configuration
Edit `backend/.env`:
```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_DB_NAME=elearning_db

# JWT
JWT_ACCESS_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
JWT_ACCESS_EXPIRY=15  # minutes
JWT_REFRESH_EXPIRY=7  # days

# Application
APP_PORT=8080
APP_ENVIRONMENT=development
```

### Frontend Configuration
Edit `tutor-frontend/.env`:
```env
VITE_API_URL=http://localhost:8080/api/v1
```

## 🎨 UI Features

### Theme System
- **Dark Mode**: Automatic dark mode support with toggle
- **Gradient Backgrounds**: Beautiful gradient effects
- **Glassmorphism**: Modern glass-like UI elements
- **Animations**: Smooth transitions and micro-interactions
- **Custom Colors**: Extended color palette with semantic naming

### Component Library
- Password input with visibility toggle
- Loading spinners and skeletons
- Toast notifications
- Modal dialogs
- Dropdown menus
- Data tables with sorting/filtering

## 📊 Database Schema

The platform uses PostgreSQL with the following main entities:
- **Users**: Authentication and role management
- **Courses**: Course content and metadata
- **Modules/Sections/Lessons**: Hierarchical content structure
- **Enrollments**: Student course registrations
- **Progress**: Learning progress tracking
- **Transactions**: Payment and earnings
- **Reviews**: Course ratings and feedback

## 🔒 Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- CORS configuration
- Input validation and sanitization
- SQL injection prevention
- XSS protection

## 📈 API Documentation

### Authentication
```http
POST /api/v1/auth/login
POST /api/v1/auth/register
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
```

### Courses
```http
GET    /api/v1/courses
GET    /api/v1/courses/:id
POST   /api/v1/courses/:id/enroll
GET    /api/v1/courses/:id/progress
```

### Tutor
```http
GET    /api/v1/tutor/dashboard
GET    /api/v1/tutor/courses
POST   /api/v1/tutor/courses
PUT    /api/v1/tutor/courses/:id
DELETE /api/v1/tutor/courses/:id
GET    /api/v1/tutor/earnings
```

### Student
```http
GET    /api/v1/student/dashboard
GET    /api/v1/student/courses
GET    /api/v1/student/progress
POST   /api/v1/lessons/:id/progress
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
go test ./...
```

### Frontend Tests
```bash
cd tutor-frontend
npm test
```

## 📦 Deployment

### Using Docker
```bash
# Production build
docker-compose -f docker-compose.prod.yml up --build
```

### Manual Deployment
1. Build backend:
```bash
cd backend
CGO_ENABLED=0 GOOS=linux go build -o main .
```

2. Build frontend:
```bash
cd tutor-frontend
npm run build
```

3. Deploy to your server (AWS, GCP, Azure, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React Team for the amazing framework
- Go Team for the powerful backend language
- Tailwind CSS for the utility-first CSS framework
- All contributors and supporters

## 📞 Support

For support, email support@elearning.com or open an issue in the GitHub repository.

---

**Made with ❤️ by the LEM Team**