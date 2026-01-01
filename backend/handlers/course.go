package handlers

import (
	"net/http"
	"time"

	"github.com/elearning/backend/database"
	"github.com/elearning/backend/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// GetPublicCourses returns all published courses
func GetPublicCourses(c *gin.Context) {
	var courses []models.Course
	query := database.GetDB().Where("status = ?", models.CourseStatusPublished)

	// Apply filters
	if language := c.Query("language"); language != "" {
		query = query.Where("language = ?", language)
	}
	if courseType := c.Query("type"); courseType != "" {
		query = query.Where("type = ?", courseType)
	}

	// Pagination
	page := 1
	limit := 20
	if p := c.Query("page"); p != "" {
		// Parse page number
	}

	query = query.Preload("Tutor.User").
		Offset((page - 1) * limit).
		Limit(limit).
		Find(&courses)

	c.JSON(http.StatusOK, courses)
}

// GetCourseDetails returns detailed course information
func GetCourseDetails(c *gin.Context) {
	courseID := c.Param("id")

	var course models.Course
	err := database.GetDB().
		Preload("Tutor").
		Preload("Modules", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_index ASC")
		}).
		Preload("Modules.Sections", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_index ASC")
		}).
		Preload("Modules.Sections.Lessons", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_index ASC")
		}).
		Where("id = ?", courseID).
		First(&course).Error

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	// Hide locked content for non-enrolled users
	userID, exists := c.Get("user_id")
	if !exists {
		// Public view - hide locked lessons
		for i := range course.Modules {
			if course.Modules[i].IsLocked {
				for j := range course.Modules[i].Sections {
					for k := range course.Modules[i].Sections[j].Lessons {
						if !course.Modules[i].Sections[j].Lessons[k].IsFree {
							// Hide content for locked lessons
							course.Modules[i].Sections[j].Lessons[k].Content = ""
							course.Modules[i].Sections[j].Lessons[k].VideoURL = ""
							course.Modules[i].Sections[j].Lessons[k].DocumentURL = ""
						}
					}
				}
			}
		}
	} else {
		// Check enrollment
		var enrollment models.Enrollment
		database.GetDB().Where("student_id = ? AND course_id = ?", userID, courseID).First(&enrollment)

		if enrollment.ID == uuid.Nil {
			// Not enrolled - hide locked content
			for i := range course.Modules {
				if course.Modules[i].IsLocked {
					for j := range course.Modules[i].Sections {
						for k := range course.Modules[i].Sections[j].Lessons {
							if !course.Modules[i].Sections[j].Lessons[k].IsFree {
								course.Modules[i].Sections[j].Lessons[k].Content = ""
								course.Modules[i].Sections[j].Lessons[k].VideoURL = ""
								course.Modules[i].Sections[j].Lessons[k].DocumentURL = ""
							}
						}
					}
				}
			}
		}
	}

	c.JSON(http.StatusOK, course)
}

// GetTutorCourses returns courses for a tutor
func GetTutorCourses(c *gin.Context) {
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	var courses []models.Course
	database.GetDB().
		Where("tutor_id = ?", userID).
		Preload("Modules").
		Find(&courses)

	c.JSON(http.StatusOK, courses)
}

// CreateCourse creates a new course
func CreateCourse(c *gin.Context) {
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	var req struct {
		Title       string  `json:"title" binding:"required"`
		Description string  `json:"description" binding:"required"`
		Language    string  `json:"language" binding:"required"`
		Type        string  `json:"type" binding:"required,oneof=free paid hybrid"`
		Price       float64 `json:"price"`
		Thumbnail   string  `json:"thumbnail"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	course := models.Course{
		TutorID:     userID.(uuid.UUID),
		Title:       req.Title,
		Description: req.Description,
		Language:    req.Language,
		Type:        models.CourseType(req.Type),
		Price:       req.Price,
		Thumbnail:   req.Thumbnail,
		Status:      models.CourseStatusDraft,
	}

	if err := database.GetDB().Create(&course).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create course"})
		return
	}

	c.JSON(http.StatusCreated, course)
}

// UpdateCourse updates a course
func UpdateCourse(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Check ownership
	var course models.Course
	if err := database.GetDB().Where("id = ? AND tutor_id = ?", courseID, userID).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&course).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update course"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Course updated successfully"})
}

// DeleteCourse deletes a course
func DeleteCourse(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Check ownership
	var course models.Course
	if err := database.GetDB().Where("id = ? AND tutor_id = ?", courseID, userID).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	// Only allow deletion of draft courses
	if course.Status != models.CourseStatusDraft {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only delete draft courses"})
		return
	}

	if err := database.GetDB().Delete(&course).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete course"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Course deleted successfully"})
}

// PublishCourse publishes a course
func PublishCourse(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Check if tutor is approved
	if !tutorProfile.IsApproved {
		c.JSON(http.StatusForbidden, gin.H{
			"error":  "Your tutor account must be approved by an administrator before you can publish courses",
			"status": "pending_approval",
		})
		return
	}

	// Check ownership
	var course models.Course
	if err := database.GetDB().Where("id = ? AND tutor_id = ?", courseID, userID).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	// Check if course has content
	var moduleCount int64
	database.GetDB().Model(&models.Module{}).Where("course_id = ?", courseID).Count(&moduleCount)
	if moduleCount == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Course must have at least one module"})
		return
	}

	now := time.Now()
	updates := map[string]interface{}{
		"status":       models.CourseStatusPublished,
		"published_at": now,
	}

	if err := database.GetDB().Model(&course).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to publish course"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Course published successfully"})
}

// GetTutorDashboard returns tutor dashboard data
func GetTutorDashboard(c *gin.Context) {
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Get statistics
	var courseCount int64
	database.GetDB().Model(&models.Course{}).Where("tutor_id = ?", userID).Count(&courseCount)

	var enrollmentCount int64
	database.GetDB().
		Table("enrollments").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Where("courses.tutor_id = ?", userID).
		Count(&enrollmentCount)

	dashboard := gin.H{
		"profile":        tutorProfile,
		"total_courses":  courseCount,
		"total_students": enrollmentCount,
		"total_earnings": tutorProfile.TotalEarnings,
		"average_rating": tutorProfile.Rating,
	}

	c.JSON(http.StatusOK, dashboard)
}

// GetCourseAnalytics returns analytics for a course
func GetCourseAnalytics(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Check ownership
	var course models.Course
	if err := database.GetDB().Where("id = ? AND tutor_id = ?", courseID, userID).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	// Get enrollment statistics
	var totalEnrollments int64
	var activeEnrollments int64
	var completedEnrollments int64

	database.GetDB().Model(&models.Enrollment{}).Where("course_id = ?", courseID).Count(&totalEnrollments)
	database.GetDB().Model(&models.Enrollment{}).Where("course_id = ? AND status = ?", courseID, models.EnrollmentStatusActive).Count(&activeEnrollments)
	database.GetDB().Model(&models.Enrollment{}).Where("course_id = ? AND status = ?", courseID, models.EnrollmentStatusCompleted).Count(&completedEnrollments)

	analytics := gin.H{
		"total_enrollments":     totalEnrollments,
		"active_enrollments":    activeEnrollments,
		"completed_enrollments": completedEnrollments,
		"completion_rate":       float64(completedEnrollments) / float64(totalEnrollments) * 100,
		"revenue":               float64(totalEnrollments) * course.Price,
	}

	c.JSON(http.StatusOK, analytics)
}

// GetTutorEarnings returns tutor earnings
func GetTutorEarnings(c *gin.Context) {
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Calculate earnings by course
	type CourseEarning struct {
		CourseID    uuid.UUID `json:"course_id"`
		CourseTitle string    `json:"course_title"`
		Enrollments int64     `json:"enrollments"`
		Revenue     float64   `json:"revenue"`
	}

	var earnings []CourseEarning
	database.GetDB().
		Table("courses").
		Select("courses.id as course_id, courses.title as course_title, COUNT(enrollments.id) as enrollments, COUNT(enrollments.id) * courses.price as revenue").
		Joins("LEFT JOIN enrollments ON enrollments.course_id = courses.id").
		Where("courses.tutor_id = ?", userID).
		Group("courses.id, courses.title, courses.price").
		Scan(&earnings)

	c.JSON(http.StatusOK, gin.H{
		"total_earnings": tutorProfile.TotalEarnings,
		"courses":        earnings,
	})
}
