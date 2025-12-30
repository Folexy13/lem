package handlers

import (
	"net/http"
	"time"

	"github.com/elearning/backend/database"
	"github.com/elearning/backend/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetEnrolledCourses returns courses enrolled by a student
func GetEnrolledCourses(c *gin.Context) {
	userID, _ := c.Get("user_id")

	// Get student profile
	var studentProfile models.StudentProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&studentProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student profile not found"})
		return
	}

	var enrollments []models.Enrollment
	database.GetDB().
		Where("student_id = ?", studentProfile.ID).
		Preload("Course").
		Preload("Course.Tutor.User").
		Find(&enrollments)

	c.JSON(http.StatusOK, enrollments)
}

// EnrollCourse enrolls a student in a course
func EnrollCourse(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get student profile
	var studentProfile models.StudentProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&studentProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student profile not found"})
		return
	}

	// Parse course ID
	cID, err := uuid.Parse(courseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid course ID"})
		return
	}

	// Check if course exists and is published
	var course models.Course
	if err := database.GetDB().Where("id = ? AND status = ?", cID, models.CourseStatusPublished).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found or not available"})
		return
	}

	// Check if already enrolled
	var existingEnrollment models.Enrollment
	if err := database.GetDB().Where("student_id = ? AND course_id = ?", studentProfile.ID, cID).First(&existingEnrollment).Error; err == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Already enrolled in this course"})
		return
	}

	// Handle payment for paid courses (simplified - in production, integrate payment gateway)
	if course.Type == models.CourseTypePaid || course.Type == models.CourseTypeHybrid {
		// Payment logic would go here
		// For now, we'll assume payment is successful
	}

	// Create enrollment
	enrollment := models.Enrollment{
		StudentID:       studentProfile.ID,
		CourseID:        cID,
		Status:          models.EnrollmentStatusActive,
		ProgressPercent: 0,
	}

	if err := database.GetDB().Create(&enrollment).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to enroll in course"})
		return
	}

	// Update tutor's total students count
	database.GetDB().Model(&models.TutorProfile{}).
		Where("id = ?", course.TutorID).
		UpdateColumn("total_students", database.GetDB().Raw("total_students + 1"))

	c.JSON(http.StatusCreated, gin.H{
		"message":    "Successfully enrolled in course",
		"enrollment": enrollment,
	})
}

// GetCourseProgress returns student's progress in a course
func GetCourseProgress(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get student profile
	var studentProfile models.StudentProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&studentProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student profile not found"})
		return
	}

	// Parse course ID
	cID, err := uuid.Parse(courseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid course ID"})
		return
	}

	// Get enrollment
	var enrollment models.Enrollment
	if err := database.GetDB().
		Where("student_id = ? AND course_id = ?", studentProfile.ID, cID).
		Preload("Progress").
		First(&enrollment).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Enrollment not found"})
		return
	}

	// Get course structure with modules
	var course models.Course
	database.GetDB().
		Where("id = ?", cID).
		Preload("Modules").
		Preload("Modules.Sections").
		Preload("Modules.Sections.Lessons").
		First(&course)

	// Calculate module progress
	moduleProgress := make([]models.ModuleProgress, 0)

	for _, module := range course.Modules {
		mp := models.ModuleProgress{
			ModuleID:         module.ID,
			TotalLessons:     0,
			CompletedLessons: 0,
			AverageWatchTime: 0,
			IsUnlocked:       false,
			CanUnlock:        false,
		}

		// Count lessons in module
		for _, section := range module.Sections {
			mp.TotalLessons += len(section.Lessons)

			// Count completed lessons
			for _, lesson := range section.Lessons {
				for _, progress := range enrollment.Progress {
					if progress.LessonID == lesson.ID && progress.IsCompleted {
						mp.CompletedLessons++
						mp.AverageWatchTime += progress.WatchPercent
					}
				}
			}
		}

		if mp.TotalLessons > 0 {
			mp.AverageWatchTime = mp.AverageWatchTime / float32(mp.TotalLessons)
		}

		// Check if module is unlocked
		mp.IsUnlocked = checkModuleUnlock(module, enrollment, course.Modules)

		moduleProgress = append(moduleProgress, mp)
	}

	c.JSON(http.StatusOK, gin.H{
		"enrollment":      enrollment,
		"module_progress": moduleProgress,
	})
}

// UpdateLessonProgress updates progress for a lesson
func UpdateLessonProgress(c *gin.Context) {
	lessonID := c.Param("id")
	userID, _ := c.Get("user_id")

	var req struct {
		WatchedSeconds int     `json:"watched_seconds"`
		TotalSeconds   int     `json:"total_seconds"`
		QuizScore      float32 `json:"quiz_score,omitempty"`
		QuizPassed     bool    `json:"quiz_passed,omitempty"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get student profile
	var studentProfile models.StudentProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&studentProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student profile not found"})
		return
	}

	// Parse lesson ID
	lID, err := uuid.Parse(lessonID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid lesson ID"})
		return
	}

	// Get lesson with course info
	var lesson models.Lesson
	if err := database.GetDB().
		Where("id = ?", lID).
		Preload("Section.Module.Course").
		First(&lesson).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Lesson not found"})
		return
	}

	// Get enrollment
	var enrollment models.Enrollment
	if err := database.GetDB().
		Where("student_id = ? AND course_id = ?", studentProfile.ID, lesson.Section.Module.Course.ID).
		First(&enrollment).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not enrolled in this course"})
		return
	}

	// Check if module is unlocked
	if !checkModuleUnlock(lesson.Section.Module, enrollment, nil) {
		c.JSON(http.StatusForbidden, gin.H{"error": "Module is locked"})
		return
	}

	// Calculate watch percentage
	watchPercent := float32(0)
	if req.TotalSeconds > 0 {
		watchPercent = float32(req.WatchedSeconds) / float32(req.TotalSeconds) * 100
	}

	// Find or create progress record
	var progress models.Progress
	err = database.GetDB().
		Where("enrollment_id = ? AND lesson_id = ?", enrollment.ID, lID).
		First(&progress).Error

	if err != nil {
		// Create new progress
		progress = models.Progress{
			EnrollmentID:   enrollment.ID,
			LessonID:       lID,
			ModuleID:       lesson.Section.Module.ID,
			WatchedSeconds: req.WatchedSeconds,
			WatchPercent:   watchPercent,
			IsCompleted:    watchPercent >= 80, // 80% completion threshold
			QuizScore:      &req.QuizScore,
			QuizPassed:     req.QuizPassed,
		}

		now := time.Now()
		progress.LastWatchedAt = &now
		if progress.IsCompleted {
			progress.CompletedAt = &now
		}

		database.GetDB().Create(&progress)
	} else {
		// Update existing progress
		updates := map[string]interface{}{
			"watched_seconds": req.WatchedSeconds,
			"watch_percent":   watchPercent,
			"is_completed":    watchPercent >= 80,
			"last_watched_at": time.Now(),
		}

		if req.QuizScore > 0 {
			updates["quiz_score"] = req.QuizScore
			updates["quiz_passed"] = req.QuizPassed
		}

		if watchPercent >= 80 && progress.CompletedAt == nil {
			now := time.Now()
			updates["completed_at"] = now
		}

		database.GetDB().Model(&progress).Updates(updates)
	}

	// Update enrollment progress
	updateEnrollmentProgress(enrollment.ID)

	// Update last accessed time
	database.GetDB().Model(&enrollment).Update("last_accessed_at", time.Now())

	c.JSON(http.StatusOK, gin.H{
		"message":  "Progress updated successfully",
		"progress": progress,
	})
}

// CheckModuleUnlock checks if a module can be unlocked
func CheckModuleUnlock(c *gin.Context) {
	moduleID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get student profile
	var studentProfile models.StudentProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&studentProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Student profile not found"})
		return
	}

	// Parse module ID
	mID, err := uuid.Parse(moduleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid module ID"})
		return
	}

	// Get module with course
	var module models.Module
	if err := database.GetDB().
		Where("id = ?", mID).
		Preload("Course").
		First(&module).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Module not found"})
		return
	}

	// Get enrollment
	var enrollment models.Enrollment
	if err := database.GetDB().
		Where("student_id = ? AND course_id = ?", studentProfile.ID, module.CourseID).
		Preload("Progress").
		First(&enrollment).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not enrolled in this course"})
		return
	}

	// Get all modules for the course
	var allModules []models.Module
	database.GetDB().
		Where("course_id = ?", module.CourseID).
		Order("\"order\" ASC").
		Find(&allModules)

	isUnlocked := checkModuleUnlock(module, enrollment, allModules)

	unlockReason := ""
	if !isUnlocked {
		if module.UnlockAfterModuleID != nil {
			unlockReason = "Complete previous module first"
		} else if module.RequiresQuizPass {
			unlockReason = "Pass the quiz with minimum score"
		} else {
			unlockReason = "Watch at least 80% of videos in previous modules"
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"is_unlocked":   isUnlocked,
		"unlock_reason": unlockReason,
	})
}

// Helper function to check if a module is unlocked
func checkModuleUnlock(module models.Module, enrollment models.Enrollment, allModules []models.Module) bool {
	// First module is always unlocked
	if module.Order == 1 {
		return true
	}

	// Check if previous module requirements are met
	if module.UnlockAfterModuleID != nil {
		// Check if the specified module is completed
		var requiredProgress []models.Progress
		database.GetDB().
			Where("enrollment_id = ? AND module_id = ?", enrollment.ID, *module.UnlockAfterModuleID).
			Find(&requiredProgress)

		totalLessons := 0
		completedLessons := 0
		totalWatchTime := float32(0)

		for _, p := range requiredProgress {
			totalLessons++
			if p.IsCompleted {
				completedLessons++
			}
			totalWatchTime += p.WatchPercent
		}

		if totalLessons == 0 {
			return false
		}

		avgWatchTime := totalWatchTime / float32(totalLessons)

		// Check watch time requirement
		if avgWatchTime < float32(module.RequiredWatchTime) {
			return false
		}

		// Check quiz requirement
		if module.RequiresQuizPass {
			quizPassed := true
			for _, p := range requiredProgress {
				if p.QuizScore != nil && *p.QuizScore < float32(module.MinQuizScore) {
					quizPassed = false
					break
				}
			}
			if !quizPassed {
				return false
			}
		}
	}

	return true
}

// Helper function to update enrollment progress
func updateEnrollmentProgress(enrollmentID uuid.UUID) {
	var enrollment models.Enrollment
	database.GetDB().First(&enrollment, enrollmentID)

	// Get all progress for this enrollment
	var allProgress []models.Progress
	database.GetDB().Where("enrollment_id = ?", enrollmentID).Find(&allProgress)

	// Get total lessons in course
	var totalLessons int64
	database.GetDB().
		Table("lessons").
		Joins("JOIN sections ON lessons.section_id = sections.id").
		Joins("JOIN modules ON sections.module_id = modules.id").
		Where("modules.course_id = ?", enrollment.CourseID).
		Count(&totalLessons)

	// Calculate completion percentage
	completedLessons := 0
	for _, p := range allProgress {
		if p.IsCompleted {
			completedLessons++
		}
	}

	progressPercent := float32(0)
	if totalLessons > 0 {
		progressPercent = float32(completedLessons) / float32(totalLessons) * 100
	}

	// Update enrollment
	updates := map[string]interface{}{
		"progress_percent": progressPercent,
	}

	if progressPercent >= 100 {
		now := time.Now()
		updates["status"] = models.EnrollmentStatusCompleted
		updates["completed_at"] = now
	}

	database.GetDB().Model(&enrollment).Updates(updates)
}
