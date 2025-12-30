package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type AdPlacement string
type AdType string

const (
	AdPlacementHomepage      AdPlacement = "homepage"
	AdPlacementCourseListing AdPlacement = "course_listing"
	AdPlacementLesson        AdPlacement = "lesson"
	AdPlacementSidebar       AdPlacement = "sidebar"
	AdPlacementBanner        AdPlacement = "banner"

	AdTypeImage AdType = "image"
	AdTypeVideo AdType = "video"
	AdTypeText  AdType = "text"
	AdTypeHTML  AdType = "html"
)

type Advertisement struct {
	ID            uuid.UUID   `gorm:"type:uuid;primary_key" json:"id"`
	Title         string      `gorm:"not null" json:"title"`
	Description   string      `gorm:"type:text" json:"description"`
	Type          AdType      `gorm:"type:varchar(20);not null" json:"type"`
	Placement     AdPlacement `gorm:"type:varchar(30);not null" json:"placement"`
	Content       string      `gorm:"type:text" json:"content"`
	ImageURL      string      `json:"image_url"`
	VideoURL      string      `json:"video_url"`
	ClickURL      string      `json:"click_url"`
	IsActive      bool        `gorm:"default:true" json:"is_active"`
	Priority      int         `gorm:"default:0" json:"priority"`
	StartDate     *time.Time  `json:"start_date"`
	EndDate       *time.Time  `json:"end_date"`
	MaxViews      int         `gorm:"default:0" json:"max_views"`
	CurrentViews  int         `gorm:"default:0" json:"current_views"`
	MaxClicks     int         `gorm:"default:0" json:"max_clicks"`
	CurrentClicks int         `gorm:"default:0" json:"current_clicks"`
	CreatedBy     uuid.UUID   `gorm:"type:uuid;not null" json:"created_by"`
	CreatedAt     time.Time   `json:"created_at"`
	UpdatedAt     time.Time   `json:"updated_at"`

	// Relations
	Creator User `gorm:"foreignKey:CreatedBy" json:"creator,omitempty"`
}

func (a *Advertisement) BeforeCreate(tx *gorm.DB) error {
	a.ID = uuid.New()
	return nil
}

type AuditLog struct {
	ID         uuid.UUID `gorm:"type:uuid;primary_key" json:"id"`
	UserID     uuid.UUID `gorm:"type:uuid;not null;index" json:"user_id"`
	Action     string    `gorm:"not null" json:"action"`
	EntityType string    `gorm:"not null" json:"entity_type"`
	EntityID   uuid.UUID `gorm:"type:uuid" json:"entity_id"`
	OldData    string    `gorm:"type:jsonb" json:"old_data"`
	NewData    string    `gorm:"type:jsonb" json:"new_data"`
	IPAddress  string    `json:"ip_address"`
	UserAgent  string    `json:"user_agent"`
	CreatedAt  time.Time `json:"created_at"`

	// Relations
	User User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

func (a *AuditLog) BeforeCreate(tx *gorm.DB) error {
	a.ID = uuid.New()
	return nil
}

type Announcement struct {
	ID        uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	Title     string     `gorm:"not null" json:"title"`
	Content   string     `gorm:"type:text;not null" json:"content"`
	Type      string     `gorm:"type:varchar(20);not null" json:"type"`   // info, warning, success, error
	Target    string     `gorm:"type:varchar(20);not null" json:"target"` // all, students, tutors
	IsActive  bool       `gorm:"default:true" json:"is_active"`
	StartDate *time.Time `json:"start_date"`
	EndDate   *time.Time `json:"end_date"`
	CreatedBy uuid.UUID  `gorm:"type:uuid;not null" json:"created_by"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`

	// Relations
	Creator User `gorm:"foreignKey:CreatedBy" json:"creator,omitempty"`
}

func (a *Announcement) BeforeCreate(tx *gorm.DB) error {
	a.ID = uuid.New()
	return nil
}
