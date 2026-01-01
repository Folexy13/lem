package models

import (
	"time"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type UserRole string

const (
	RoleStudent UserRole = "student"
	RoleTutor   UserRole = "tutor"
	RoleAdmin   UserRole = "admin"
)

type User struct {
	ID           uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	Email        string     `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string     `gorm:"column:password_hash;not null" json:"-"`
	FirstName    string     `gorm:"not null" json:"first_name"`
	LastName     string     `gorm:"not null" json:"last_name"`
	Role         UserRole   `gorm:"type:varchar(20);not null" json:"role"`
	IsActive     bool       `gorm:"default:true" json:"is_active"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
	DeletedAt    *time.Time `gorm:"index" json:"-"`

	// Relations
	StudentProfile *StudentProfile `gorm:"foreignKey:UserID" json:"student_profile,omitempty"`
	TutorProfile   *TutorProfile   `gorm:"foreignKey:UserID" json:"tutor_profile,omitempty"`
}

func (u *User) BeforeCreate(tx *gorm.DB) error {
	u.ID = uuid.New()
	return nil
}

func (u *User) SetPassword(password string) error {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	u.PasswordHash = string(hashedPassword)
	return nil
}

func (u *User) ComparePassword(password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password))
	return err == nil
}

type StudentProfile struct {
	ID                uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	UserID            uuid.UUID  `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	PreferredLanguage string     `gorm:"type:varchar(10);default:'en'" json:"preferred_language"`
	PhoneNumber       string     `json:"phone_number"`
	DateOfBirth       *time.Time `json:"date_of_birth"`
	Country           string     `json:"country"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`

	// Relations
	User        User         `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Enrollments []Enrollment `gorm:"foreignKey:StudentID" json:"enrollments,omitempty"`
}

func (s *StudentProfile) BeforeCreate(tx *gorm.DB) error {
	s.ID = uuid.New()
	return nil
}

type TutorProfile struct {
	ID                uuid.UUID  `gorm:"type:uuid;primary_key" json:"id"`
	UserID            uuid.UUID  `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	Bio               string     `gorm:"type:text" json:"bio"`
	Expertise         string     `gorm:"type:text" json:"expertise"`
	YearsOfExperience int        `json:"years_of_experience"`
	IsApproved        bool       `gorm:"default:false" json:"is_approved"`
	ApprovedAt        *time.Time `json:"approved_at"`
	ApprovedBy        *uuid.UUID `gorm:"type:uuid" json:"approved_by"`
	Rating            float32    `gorm:"default:0" json:"rating"`
	TotalStudents     int        `gorm:"default:0" json:"total_students"`
	TotalEarnings     float64    `gorm:"default:0" json:"total_earnings"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`

	// Relations
	User User `gorm:"foreignKey:UserID" json:"user,omitempty"`
	// Note: Courses relationship is defined in Course model with foreignKey to User.ID
}

func (t *TutorProfile) BeforeCreate(tx *gorm.DB) error {
	t.ID = uuid.New()
	return nil
}
