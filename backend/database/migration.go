package database

import (
	"time"
	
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
		
		// Platform settings
		&models.PlatformSettings{},
		&models.AdminUser{},
		&models.NotificationSettings{},
	)

	if err != nil {
		return err
	}

	logger.Info("Database migrations completed successfully")
	
	// Seed default admin user
	if err := SeedDefaultAdmin(); err != nil {
		logger.Error("Failed to seed default admin: " + err.Error())
	}
	
	// Seed sample courses for testing
	if err := SeedSampleCourses(); err != nil {
		logger.Error("Failed to seed sample courses: " + err.Error())
	}
	
	return nil
}

func SeedDefaultAdmin() error {
	logger.Info("Checking for default admin user...")
	
	// Check if admin already exists
	var existingAdmin models.User
	if err := DB.Where("email = ?", "admin@gmail.com").First(&existingAdmin).Error; err == nil {
		logger.Info("Default admin user already exists")
		return nil
	}
	
	// Create admin user
	admin := models.User{
		Email:     "admin@gmail.com",
		FirstName: "Super",
		LastName:  "Admin",
		Role:      models.RoleAdmin,
		IsActive:  true,
	}
	
	// Set password
	if err := admin.SetPassword("admin123"); err != nil {
		return err
	}
	
	if err := DB.Create(&admin).Error; err != nil {
		return err
	}
	
	logger.Info("Default admin user created successfully (admin@gmail.com / admin123)")
	return nil
}

func SeedSampleCourses() error {
	logger.Info("Checking for sample courses...")
	
	// Check if courses already exist
	var existingCourse models.Course
	if err := DB.First(&existingCourse).Error; err == nil {
		logger.Info("Sample courses already exist")
		return nil
	}
	
	// Create sample tutors
	tutors := []models.User{
		{
			Email:     "tutor1@example.com",
			FirstName: "John",
			LastName:  "Smith",
			Role:      models.RoleTutor,
			IsActive:  true,
		},
		{
			Email:     "tutor2@example.com",
			FirstName: "Sarah",
			LastName:  "Johnson",
			Role:      models.RoleTutor,
			IsActive:  true,
		},
		{
			Email:     "tutor3@example.com",
			FirstName: "Michael",
			LastName:  "Brown",
			Role:      models.RoleTutor,
			IsActive:  true,
		},
	}
	
	for i := range tutors {
		tutors[i].SetPassword("tutor123")
		if err := DB.Create(&tutors[i]).Error; err != nil {
			return err
		}
		
		// Create tutor profile
		tutorProfile := models.TutorProfile{
			UserID:      tutors[i].ID,
			Bio:         "Experienced instructor with years of teaching experience",
			Expertise:   "Programming, Web Development, Data Science",
			IsApproved:  true,
			ApprovedAt:  &[]time.Time{time.Now()}[0],
		}
		if err := DB.Create(&tutorProfile).Error; err != nil {
			return err
		}
		tutors[i].TutorProfile = &tutorProfile
	}
	
	// Create sample student
	student := models.User{
		Email:     "student@example.com",
		FirstName: "Alice",
		LastName:  "Williams",
		Role:      models.RoleStudent,
		IsActive:  true,
	}
	student.SetPassword("student123")
	if err := DB.Create(&student).Error; err != nil {
		return err
	}
	
	studentProfile := models.StudentProfile{
		UserID: student.ID,
	}
	if err := DB.Create(&studentProfile).Error; err != nil {
		return err
	}
	
	// Sample courses data
	coursesData := []struct {
		Title       string
		Description string
		Language    string
		Type        models.CourseType
		Price       float64
		TutorIndex  int
		Modules     []struct {
			Title       string
			Description string
			Order       int
			Sections    []struct {
				Title    string
				Order    int
				Lessons  []struct {
					Title      string
					Type       models.LessonType
					Content    string
					Duration   int
					IsFree     bool
					Order      int
					VideoURL   string
				}
			}
		}
	}{
		{
			Title:       "Complete Web Development Bootcamp",
			Description: "Learn HTML, CSS, JavaScript, React, Node.js and more",
			Language:    "en",
			Type:        models.CourseTypeHybrid,
			Price:       49.99,
			TutorIndex:  0,
			Modules: []struct {
				Title       string
				Description string
				Order       int
				Sections    []struct {
					Title    string
					Order    int
					Lessons  []struct {
						Title      string
						Type       models.LessonType
						Content    string
						Duration   int
						IsFree     bool
						Order      int
						VideoURL   string
					}
				}
			}{
				{
					Title:       "Introduction to Web Development",
					Description: "Get started with web development basics",
					Order:       1,
					Sections: []struct {
						Title    string
						Order    int
						Lessons  []struct {
							Title      string
							Type       models.LessonType
							Content    string
							Duration   int
							IsFree     bool
							Order      int
							VideoURL   string
						}
					}{
						{
							Title: "Welcome & Course Overview",
							Order: 1,
							Lessons: []struct {
								Title      string
								Type       models.LessonType
								Content    string
								Duration   int
								IsFree     bool
								Order      int
								VideoURL   string
							}{
								{
									Title:      "Welcome to the Course",
									Type:       models.LessonTypeVideo,
									Content:    "Introduction to the course and what you'll learn",
									Duration:   10,
									IsFree:     true,
									Order:      1,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
								},
								{
									Title:      "Setting Up Your Environment",
									Type:       models.LessonTypeVideo,
									Content:    "Install VS Code, Node.js, and other tools",
									Duration:   12,
									IsFree:     true,
									Order:      2,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
								},
							},
						},
					},
				},
				{
					Title:       "HTML & CSS Fundamentals",
					Description: "Master the building blocks of web pages",
					Order:       2,
					Sections: []struct {
						Title    string
						Order    int
						Lessons  []struct {
							Title      string
							Type       models.LessonType
							Content    string
							Duration   int
							IsFree     bool
							Order      int
							VideoURL   string
						}
					}{
						{
							Title: "HTML Basics",
							Order: 1,
							Lessons: []struct {
								Title      string
								Type       models.LessonType
								Content    string
								Duration   int
								IsFree     bool
								Order      int
								VideoURL   string
							}{
								{
									Title:      "HTML Structure & Tags",
									Type:       models.LessonTypeVideo,
									Content:    "Learn about HTML elements and structure",
									Duration:   15,
									IsFree:     false,
									Order:      1,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
								},
								{
									Title:      "Forms and Input Elements",
									Type:       models.LessonTypeVideo,
									Content:    "Create interactive forms",
									Duration:   9,
									IsFree:     false,
									Order:      2,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
								},
							},
						},
					},
				},
			},
		},
		{
			Title:       "Python for Data Science",
			Description: "Master Python programming for data analysis and machine learning",
			Language:    "en",
			Type:        models.CourseTypePaid,
			Price:       79.99,
			TutorIndex:  1,
			Modules: []struct {
				Title       string
				Description string
				Order       int
				Sections    []struct {
					Title    string
					Order    int
					Lessons  []struct {
						Title      string
						Type       models.LessonType
						Content    string
						Duration   int
						IsFree     bool
						Order      int
						VideoURL   string
					}
				}
			}{
				{
					Title:       "Python Basics",
					Description: "Learn Python fundamentals",
					Order:       1,
					Sections: []struct {
						Title    string
						Order    int
						Lessons  []struct {
							Title      string
							Type       models.LessonType
							Content    string
							Duration   int
							IsFree     bool
							Order      int
							VideoURL   string
						}
					}{
						{
							Title: "Getting Started",
							Order: 1,
							Lessons: []struct {
								Title      string
								Type       models.LessonType
								Content    string
								Duration   int
								IsFree     bool
								Order      int
								VideoURL   string
							}{
								{
									Title:      "Python Installation",
									Type:       models.LessonTypeVideo,
									Content:    "Install Python and Jupyter Notebook",
									Duration:   15,
									IsFree:     false,
									Order:      1,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
								},
							},
						},
					},
				},
			},
		},
		{
			Title:       "Digital Marketing Masterclass",
			Description: "Learn SEO, Social Media Marketing, Email Marketing and more",
			Language:    "en",
			Type:        models.CourseTypeFree,
			Price:       0,
			TutorIndex:  2,
			Modules: []struct {
				Title       string
				Description string
				Order       int
				Sections    []struct {
					Title    string
					Order    int
					Lessons  []struct {
						Title      string
						Type       models.LessonType
						Content    string
						Duration   int
						IsFree     bool
						Order      int
						VideoURL   string
					}
				}
			}{
				{
					Title:       "Introduction to Digital Marketing",
					Description: "Understand the digital marketing landscape",
					Order:       1,
					Sections: []struct {
						Title    string
						Order    int
						Lessons  []struct {
							Title      string
							Type       models.LessonType
							Content    string
							Duration   int
							IsFree     bool
							Order      int
							VideoURL   string
						}
					}{
						{
							Title: "Marketing Fundamentals",
							Order: 1,
							Lessons: []struct {
								Title      string
								Type       models.LessonType
								Content    string
								Duration   int
								IsFree     bool
								Order      int
								VideoURL   string
							}{
								{
									Title:      "What is Digital Marketing?",
									Type:       models.LessonTypeVideo,
									Content:    "Overview of digital marketing channels",
									Duration:   15,
									IsFree:     true,
									Order:      1,
									VideoURL:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
								},
							},
						},
					},
				},
			},
		},
	}
	
	// Create courses with modules, sections, and lessons
	for _, courseData := range coursesData {
		course := models.Course{
			TutorID:     tutors[courseData.TutorIndex].ID,
			Title:       courseData.Title,
			Description: courseData.Description,
			Language:    courseData.Language,
			Type:        courseData.Type,
			Price:       courseData.Price,
			Status:      models.CourseStatusPublished,
			PublishedAt: &[]time.Time{time.Now()}[0],
		}
		
		if err := DB.Create(&course).Error; err != nil {
			return err
		}
		
		// Create modules
		for _, moduleData := range courseData.Modules {
			module := models.Module{
				CourseID:    course.ID,
				Title:       moduleData.Title,
				Description: moduleData.Description,
				Order:       moduleData.Order,
			}
			
			if err := DB.Create(&module).Error; err != nil {
				return err
			}
			
			// Create sections
			for _, sectionData := range moduleData.Sections {
				section := models.Section{
					ModuleID: module.ID,
					Title:    sectionData.Title,
					Order:    sectionData.Order,
				}
				
				if err := DB.Create(&section).Error; err != nil {
					return err
				}
				
				// Create lessons
				for _, lessonData := range sectionData.Lessons {
					lesson := models.Lesson{
						SectionID:   section.ID,
						Title:       lessonData.Title,
						Type:        lessonData.Type,
						Content:     lessonData.Content,
						Duration:    lessonData.Duration,
						IsFree:      lessonData.IsFree,
						Order:       lessonData.Order,
						VideoURL:    lessonData.VideoURL,
					}
					
					if err := DB.Create(&lesson).Error; err != nil {
						return err
					}
				}
			}
		}
	}
	
	logger.Info("Sample courses created successfully:")
	logger.Info("- Tutors: tutor1@example.com, tutor2@example.com, tutor3@example.com (password: tutor123)")
	logger.Info("- Student: student@example.com (password: student123)")
	logger.Info("- 3 courses with modules, sections, and lessons")
	logger.Info("- Course types: Free, Paid, and Hybrid")
	
	return nil
}
