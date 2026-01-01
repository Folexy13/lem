package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// PlatformSettings represents global platform configuration
type PlatformSettings struct {
	ID                       uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	SiteName                 string    `gorm:"type:varchar(255);not null" json:"site_name"`
	SiteURL                  string    `gorm:"type:varchar(255)" json:"site_url"`
	SupportEmail             string    `gorm:"type:varchar(255)" json:"support_email"`
	DefaultCurrency          string    `gorm:"type:varchar(10);default:'USD'" json:"default_currency"`
	DefaultLanguage          string    `gorm:"type:varchar(10);default:'en'" json:"default_language"`
	Timezone                 string    `gorm:"type:varchar(50);default:'UTC'" json:"timezone"`
	MaintenanceMode          bool      `gorm:"default:false" json:"maintenance_mode"`
	MaintenanceMessage       string    `gorm:"type:text" json:"maintenance_message"`
	AllowRegistration        bool      `gorm:"default:true" json:"allow_registration"`
	RequireEmailVerification bool      `gorm:"default:true" json:"require_email_verification"`
	MaxUploadSize            int       `gorm:"default:10" json:"max_upload_size"` // in MB
	SessionTimeout           int       `gorm:"default:30" json:"session_timeout"` // in minutes
	EnableNotifications      bool      `gorm:"default:true" json:"enable_notifications"`
	EnableAnalytics          bool      `gorm:"default:true" json:"enable_analytics"`
	CreatedAt                time.Time `json:"created_at"`
	UpdatedAt                time.Time `json:"updated_at"`
}

// AdminUser represents an administrator account
type AdminUser struct {
	ID           uuid.UUID      `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	Name         string         `gorm:"type:varchar(255);not null" json:"name"`
	Email        string         `gorm:"type:varchar(255);unique;not null" json:"email"`
	PasswordHash string         `gorm:"type:varchar(255);not null" json:"-"`
	Role         string         `gorm:"type:varchar(50);default:'admin'" json:"role"` // admin, super_admin
	Status       string         `gorm:"type:varchar(50);default:'active'" json:"status"` // active, inactive
	LastLogin    *time.Time     `json:"last_login"`
	CreatedBy    uuid.UUID      `gorm:"type:uuid" json:"created_by"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

// NotificationSettings represents notification preferences
type NotificationSettings struct {
	ID                      uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()" json:"id"`
	NewUserRegistration     bool      `gorm:"default:true" json:"new_user_registration"`
	CourseSubmissions       bool      `gorm:"default:true" json:"course_submissions"`
	PaymentNotifications    bool      `gorm:"default:true" json:"payment_notifications"`
	TutorApplications       bool      `gorm:"default:true" json:"tutor_applications"`
	SystemAlerts            bool      `gorm:"default:true" json:"system_alerts"`
	EmailNotifications      bool      `gorm:"default:true" json:"email_notifications"`
	PushNotifications       bool      `gorm:"default:false" json:"push_notifications"`
	CreatedAt               time.Time `json:"created_at"`
	UpdatedAt               time.Time `json:"updated_at"`
}

// BeforeCreate hook for PlatformSettings
func (s *PlatformSettings) BeforeCreate(tx *gorm.DB) error {
	if s.ID == uuid.Nil {
		s.ID = uuid.New()
	}
	return nil
}

// BeforeCreate hook for AdminUser
func (a *AdminUser) BeforeCreate(tx *gorm.DB) error {
	if a.ID == uuid.Nil {
		a.ID = uuid.New()
	}
	return nil
}

// BeforeCreate hook for NotificationSettings
func (n *NotificationSettings) BeforeCreate(tx *gorm.DB) error {
	if n.ID == uuid.Nil {
		n.ID = uuid.New()
	}
	return nil
}