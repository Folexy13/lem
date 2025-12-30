# E-Learning Platform Backend

Production-ready backend API for the multilingual e-learning platform built with Go, Gin, and PostgreSQL.

## Features

- **Clean Architecture**: Organized with handlers, services, repositories pattern
- **Role-Based Access Control**: Student, Tutor, and Admin roles with strict permissions
- **JWT Authentication**: Secure access and refresh token system
- **Course Management**: Full CRUD operations with module/section/lesson hierarchy
- **Learning Progression**: Enforced module locking with watch time and quiz requirements
- **Advertisement System**: Managed ad placements with restrictions on paid content
- **Audit Logging**: Complete audit trail for administrative actions
- **Swagger Documentation**: Auto-generated API documentation

## Tech Stack

- **Language**: Go 1.21+
- **Framework**: Gin
- **Database**: PostgreSQL with GORM
- **Authentication**: JWT (access + refresh tokens)
- **Documentation**: Swagger
- **Configuration**: Viper
- **Logging**: Zap

## Project Structure

```
backend/
├── config/          # Configuration management
├── database/        # Database connection and migrations
├── docs/            # Swagger documentation
├── handlers/        # HTTP request handlers
├── middleware/      # Authentication and RBAC middleware
├── models/          # Database models
├── router/          # Route definitions
├── utils/           # Utility functions
├── .env.example     # Environment variables template
├── go.mod           # Go module dependencies
└── main.go          # Application entry point
```

## Setup Instructions

### Prerequisites

- Go 1.21 or higher
- PostgreSQL 14 or higher
- Git

### Installation

1. **Clone the repository**
```bash
cd backend
```

2. **Install dependencies**
```bash
go mod download
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your database credentials and secrets
```

4. **Create PostgreSQL database**
```sql
CREATE DATABASE elearning_db;
```

5. **Run the application**
```bash
go run main.go
```

The server will start on `http://localhost:8080`

### Database Migrations

Migrations run automatically on startup. The system will create all necessary tables and relationships.

## API Documentation

Once the server is running, access the Swagger documentation at:
```
http://localhost:8080/swagger/index.html
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - User logout

### Student Routes
- `GET /api/v1/my-courses` - Get enrolled courses
- `POST /api/v1/courses/:id/enroll` - Enroll in a course
- `GET /api/v1/courses/:id/progress` - Get course progress
- `POST /api/v1/lessons/:id/progress` - Update lesson progress
- `GET /api/v1/modules/:id/check-unlock` - Check module unlock status

### Tutor Routes
- `GET /api/v1/tutor/dashboard` - Tutor dashboard
- `GET /api/v1/tutor/courses` - Get tutor's courses
- `POST /api/v1/tutor/courses` - Create new course
- `PUT /api/v1/tutor/courses/:id` - Update course
- `DELETE /api/v1/tutor/courses/:id` - Delete course
- `POST /api/v1/tutor/courses/:id/publish` - Publish course

### Admin Routes
- `GET /api/v1/admin/dashboard` - Admin dashboard
- `GET /api/v1/admin/users` - Get all users
- `PUT /api/v1/admin/users/:id/status` - Update user status
- `POST /api/v1/admin/tutors/:id/approve` - Approve tutor
- `GET /api/v1/admin/advertisements` - Manage advertisements
- `GET /api/v1/admin/analytics/overview` - Platform analytics

## Business Rules

### Course Structure
- Hierarchy: Course → Modules → Sections → Lessons
- Lessons can be video, text, or document type

### Learning Progression
- Modules are locked by default
- Unlock requirements:
  - 80% video watch time
  - Quiz completion (if enabled)
- Backend enforces all locking logic

### Access Control
- Students cannot bypass module locks
- Tutors can only manage their own courses
- Admins can override locks and access all content

### Advertisement Rules
- Ads allowed on public pages and free lessons
- No ads on locked or paid lesson content
- Admin-managed placement and priority

## Development

### Running Tests
```bash
go test ./...
```

### Building for Production
```bash
go build -o elearning-api main.go
```

### Generate Swagger Documentation
```bash
swag init
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_PORT` | Server port | 8080 |
| `APP_ENVIRONMENT` | Environment (development/production) | development |
| `DATABASE_HOST` | PostgreSQL host | localhost |
| `DATABASE_PORT` | PostgreSQL port | 5432 |
| `DATABASE_USER` | Database user | - |
| `DATABASE_PASSWORD` | Database password | - |
| `DATABASE_DB_NAME` | Database name | elearning_db |
| `JWT_ACCESS_SECRET` | JWT access token secret | - |
| `JWT_REFRESH_SECRET` | JWT refresh token secret | - |
| `JWT_ACCESS_EXPIRY` | Access token expiry (minutes) | 15 |
| `JWT_REFRESH_EXPIRY` | Refresh token expiry (days) | 7 |

## Security Considerations

- All passwords are hashed using bcrypt
- JWT tokens for authentication
- Role-based access control on all endpoints
- Audit logging for administrative actions
- Input validation on all requests
- SQL injection prevention through GORM

## License

MIT