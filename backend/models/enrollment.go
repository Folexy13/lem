package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type EnrollmentStatus string

const (
	EnrollmentStatusActive    EnrollmentStatus = "active"
	EnrollmentStatusCompleted EnrollmentStatus = "completed"
	EnrollmentStatusSuspended EnrollmentStatus = "suspended"
)

type Enrollment struct {
	ID              uuid.UUID        `gorm:"type:uuid;primary_key" json:"id"`
	StudentID       uuid.UUID        `gorm:"type:uuid;not null;index" json:"student_id"`
	CourseID        uuid.UUID        `gorm:"type:uuid;not null;index" json:"course_id"`
	Status          EnrollmentStatus `gorm:"type:varchar(20);not null;default:'active'" json:"status"`
	EnrolledAt      time.Time        `json:"enrolled_at"`
	CompletedAt     *time.Time       `json:"completed_at"`
	ProgressPercent float32          `gorm:"default:0" json:"progress_percent"`
	LastAccessedAt  *time.Time       `json:"last_accessed_at"`
	CertificateURL  string           `json:"certificate_url"`
	PaymentID       *uuid.UUID       `gorm:"type:uuid" json:"payment_id"`
	CreatedAt       time.Time        `json:"created_at"`
	UpdatedAt       time.Time        `json:"updated_at"`

	// Relations
	Student  StudentProfile `gorm:"foreignKey:StudentID" json:"student,omitempty"`
	Course   Course         `gorm:"foreignKey:CourseID" json:"course,omitempty"`
	Progress []Progress     `gorm:"foreignKey:EnrollmentID" json:"progress,omitempty"`
}

func (e *Enrollment) BeforeCreate(tx *gorm.DB) error {
	e.ID = uuid.New()
	e.EnrolledAt = time.Now()
	return nil
}

type Progress struct {
	ID             uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	EnrollmentID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"enrollment_id"`
	LessonID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"lesson_id"`
	ModuleID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"module_id"`
	WatchedSeconds int        `gorm:"default:0" json:"watched_seconds"`
	WatchPercent   float32    `gorm:"default:0" json:"watch_percent"`
	IsCompleted    bool       `gorm:"default:false" json:"is_completed"`
	CompletedAt    *time.Time `json:"completed_at"`
	QuizScore      *float32   `json:"quiz_score"`
	QuizPassed     bool       `gorm:"default:false" json:"quiz_passed"`
	LastWatchedAt  *time.Time `json:"last_watched_at"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`

	// Relations
	Enrollment Enrollment `gorm:"foreignKey:EnrollmentID" json:"-"`
	Lesson     Lesson     `gorm:"foreignKey:LessonID" json:"lesson,omitempty"`
	Module     Module     `gorm:"foreignKey:ModuleID" json:"module,omitempty"`
}

func (p *Progress) BeforeCreate(tx *gorm.DB) error {
	p.ID = uuid.New()
	return nil
}

// ModuleProgress aggregates progress for a module
type ModuleProgress struct {
	ModuleID         uuid.UUID `json:"module_id"`
	TotalLessons     int       `json:"total_lessons"`
	CompletedLessons int       `json:"completed_lessons"`
	AverageWatchTime float32   `json:"average_watch_time"`
	IsUnlocked       bool      `json:"is_unlocked"`
	CanUnlock        bool      `json:"can_unlock"`
	UnlockReason     string    `json:"unlock_reason,omitempty"`
}
