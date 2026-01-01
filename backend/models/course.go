package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type CourseStatus string
type CourseType string
type LessonType string

const (
	CourseStatusDraft     CourseStatus = "draft"
	CourseStatusPublished CourseStatus = "published"
	CourseStatusArchived  CourseStatus = "archived"

	CourseTypeFree   CourseType = "free"
	CourseTypePaid   CourseType = "paid"
	CourseTypeHybrid CourseType = "hybrid"

	LessonTypeVideo    LessonType = "video"
	LessonTypeText     LessonType = "text"
	LessonTypeDocument LessonType = "document"
)

type Course struct {
	ID          uuid.UUID    `gorm:"type:uuid;primary_key" json:"id"`
	TutorID     uuid.UUID    `gorm:"type:uuid;not null;index" json:"tutor_id"`
	Title       string       `gorm:"not null" json:"title"`
	Description string       `gorm:"type:text" json:"description"`
	Language    string       `gorm:"type:varchar(10);not null" json:"language"`
	Type        CourseType   `gorm:"type:varchar(20);not null" json:"type"`
	Price       float64      `json:"price"`
	Status      CourseStatus `gorm:"type:varchar(20);not null;default:'draft'" json:"status"`
	Thumbnail   string       `json:"thumbnail"`
	Duration    int          `json:"duration"` // Total duration in minutes
	CreatedAt   time.Time    `json:"created_at"`
	UpdatedAt   time.Time    `json:"updated_at"`
	PublishedAt *time.Time   `json:"published_at"`

	// Relations
	Tutor       User         `gorm:"foreignKey:TutorID" json:"tutor,omitempty"`
	Modules     []Module     `gorm:"foreignKey:CourseID" json:"modules,omitempty"`
	Enrollments []Enrollment `gorm:"foreignKey:CourseID" json:"enrollments,omitempty"`
}

func (c *Course) BeforeCreate(tx *gorm.DB) error {
	c.ID = uuid.New()
	return nil
}

type Module struct {
	ID                  uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	CourseID            uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	Title               string     `gorm:"not null" json:"title"`
	Description         string     `gorm:"type:text" json:"description"`
	Order               int        `gorm:"column:order_index;not null" json:"order"`
	IsLocked            bool       `gorm:"default:true" json:"is_locked"`
	RequiredWatchTime   int        `gorm:"default:80" json:"required_watch_time"` // Percentage
	RequiresQuizPass    bool       `gorm:"default:false" json:"requires_quiz_pass"`
	MinQuizScore        int        `gorm:"default:70" json:"min_quiz_score"` // Percentage
	UnlockAfterModuleID *uuid.UUID `gorm:"type:uuid" json:"unlock_after_module_id"`
	CreatedAt           time.Time  `json:"created_at"`
	UpdatedAt           time.Time  `json:"updated_at"`

	// Relations
	Course   Course    `gorm:"foreignKey:CourseID" json:"-"`
	Sections []Section `gorm:"foreignKey:ModuleID" json:"sections,omitempty"`
}

func (m *Module) BeforeCreate(tx *gorm.DB) error {
	m.ID = uuid.New()
	return nil
}

type Section struct {
	ID          uuid.UUID `gorm:"type:uuid;primary_key" json:"id"`
	ModuleID    uuid.UUID `gorm:"type:uuid;not null;index" json:"module_id"`
	Title       string    `gorm:"not null" json:"title"`
	Description string    `gorm:"type:text" json:"description"`
	Order       int       `gorm:"column:order_index;not null" json:"order"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	// Relations
	Module  Module   `gorm:"foreignKey:ModuleID" json:"-"`
	Lessons []Lesson `gorm:"foreignKey:SectionID" json:"lessons,omitempty"`
}

func (s *Section) BeforeCreate(tx *gorm.DB) error {
	s.ID = uuid.New()
	return nil
}

type Lesson struct {
	ID          uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	SectionID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"section_id"`
	Title       string     `gorm:"not null" json:"title"`
	Description string     `gorm:"type:text" json:"description"`
	Type        LessonType `gorm:"type:varchar(20);not null" json:"type"`
	Content     string     `gorm:"type:text" json:"content"` // For text lessons
	VideoURL    string     `json:"video_url"`                // For video lessons
	DocumentURL string     `json:"document_url"`             // For document lessons
	Duration    int        `json:"duration"`                 // Duration in minutes
	Order       int        `gorm:"column:order_index;not null" json:"order"`
	IsFree      bool       `gorm:"default:false" json:"is_free"`    // For hybrid courses
	IsPreview   bool       `gorm:"default:false" json:"is_preview"` // Preview lesson
	AllowAds    bool       `gorm:"default:true" json:"allow_ads"`   // Allow ads on this lesson
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	// Relations
	Section  Section    `gorm:"foreignKey:SectionID" json:"-"`
	Progress []Progress `gorm:"foreignKey:LessonID" json:"progress,omitempty"`
}

func (l *Lesson) BeforeCreate(tx *gorm.DB) error {
	l.ID = uuid.New()
	return nil
}
