package database

import (
	"github.com/elearning/backend/logger"
	"github.com/elearning/backend/models"
)

func Migrate() error {
	logger.Info("Running database migrations...")

	err := DB.AutoMigrate(
		// User related tables
		&models.User{},
		&models.StudentProfile{},
		&models.TutorProfile{},

		// Course related tables
		&models.Course{},
		&models.Module{},
		&models.Section{},
		&models.Lesson{},

		// Enrollment and progress
		&models.Enrollment{},
		&models.Progress{},

		// Advertisement and system
		&models.Advertisement{},
		&models.AuditLog{},
		&models.Announcement{},
	)

	if err != nil {
		return err
	}

	logger.Info("Database migrations completed successfully")
	return nil
}
