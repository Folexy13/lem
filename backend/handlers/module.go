package handlers

import (
	"net/http"

	"github.com/elearning/backend/database"
	"github.com/elearning/backend/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// CreateModule creates a new module for a course
func CreateModule(c *gin.Context) {
	courseID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse course ID
	cID, err := uuid.Parse(courseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid course ID"})
		return
	}

	// Check course ownership
	var course models.Course
	if err := database.GetDB().Where("id = ? AND tutor_id = ?", cID, tutorProfile.ID).First(&course).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Course not found"})
		return
	}

	var req struct {
		Title               string     `json:"title" binding:"required"`
		Description         string     `json:"description"`
		Order               int        `json:"order" binding:"required"`
		IsLocked            bool       `json:"is_locked"`
		RequiredWatchTime   int        `json:"required_watch_time"`
		RequiresQuizPass    bool       `json:"requires_quiz_pass"`
		MinQuizScore        int        `json:"min_quiz_score"`
		UnlockAfterModuleID *uuid.UUID `json:"unlock_after_module_id"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	module := models.Module{
		CourseID:            cID,
		Title:               req.Title,
		Description:         req.Description,
		Order:               req.Order,
		IsLocked:            req.IsLocked,
		RequiredWatchTime:   req.RequiredWatchTime,
		RequiresQuizPass:    req.RequiresQuizPass,
		MinQuizScore:        req.MinQuizScore,
		UnlockAfterModuleID: req.UnlockAfterModuleID,
	}

	if err := database.GetDB().Create(&module).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create module"})
		return
	}

	c.JSON(http.StatusCreated, module)
}

// UpdateModule updates a module
func UpdateModule(c *gin.Context) {
	moduleID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse module ID
	mID, err := uuid.Parse(moduleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid module ID"})
		return
	}

	// Check module ownership through course
	var module models.Module
	if err := database.GetDB().
		Preload("Course").
		Where("id = ?", mID).
		First(&module).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Module not found"})
		return
	}

	if module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to update this module"})
		return
	}

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&module).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update module"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Module updated successfully"})
}

// DeleteModule deletes a module
func DeleteModule(c *gin.Context) {
	moduleID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse module ID
	mID, err := uuid.Parse(moduleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid module ID"})
		return
	}

	// Check module ownership through course
	var module models.Module
	if err := database.GetDB().
		Preload("Course").
		Where("id = ?", mID).
		First(&module).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Module not found"})
		return
	}

	if module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to delete this module"})
		return
	}

	// Check if course is published
	if module.Course.Status == models.CourseStatusPublished {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete module from published course"})
		return
	}

	if err := database.GetDB().Delete(&module).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete module"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Module deleted successfully"})
}

// CreateSection creates a new section in a module
func CreateSection(c *gin.Context) {
	moduleID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse module ID
	mID, err := uuid.Parse(moduleID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid module ID"})
		return
	}

	// Check module ownership through course
	var module models.Module
	if err := database.GetDB().
		Preload("Course").
		Where("id = ?", mID).
		First(&module).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Module not found"})
		return
	}

	if module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to add section to this module"})
		return
	}

	var req struct {
		Title       string `json:"title" binding:"required"`
		Description string `json:"description"`
		Order       int    `json:"order" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	section := models.Section{
		ModuleID:    mID,
		Title:       req.Title,
		Description: req.Description,
		Order:       req.Order,
	}

	if err := database.GetDB().Create(&section).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create section"})
		return
	}

	c.JSON(http.StatusCreated, section)
}

// UpdateSection updates a section
func UpdateSection(c *gin.Context) {
	sectionID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse section ID
	sID, err := uuid.Parse(sectionID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid section ID"})
		return
	}

	// Check section ownership through module and course
	var section models.Section
	if err := database.GetDB().
		Preload("Module.Course").
		Where("id = ?", sID).
		First(&section).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Section not found"})
		return
	}

	if section.Module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to update this section"})
		return
	}

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&section).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update section"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Section updated successfully"})
}

// DeleteSection deletes a section
func DeleteSection(c *gin.Context) {
	sectionID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse section ID
	sID, err := uuid.Parse(sectionID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid section ID"})
		return
	}

	// Check section ownership through module and course
	var section models.Section
	if err := database.GetDB().
		Preload("Module.Course").
		Where("id = ?", sID).
		First(&section).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Section not found"})
		return
	}

	if section.Module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to delete this section"})
		return
	}

	// Check if course is published
	if section.Module.Course.Status == models.CourseStatusPublished {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete section from published course"})
		return
	}

	if err := database.GetDB().Delete(&section).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete section"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Section deleted successfully"})
}

// CreateLesson creates a new lesson in a section
func CreateLesson(c *gin.Context) {
	sectionID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse section ID
	sID, err := uuid.Parse(sectionID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid section ID"})
		return
	}

	// Check section ownership through module and course
	var section models.Section
	if err := database.GetDB().
		Preload("Module.Course").
		Where("id = ?", sID).
		First(&section).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Section not found"})
		return
	}

	if section.Module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to add lesson to this section"})
		return
	}

	var req struct {
		Title       string `json:"title" binding:"required"`
		Description string `json:"description"`
		Type        string `json:"type" binding:"required,oneof=video text document"`
		Content     string `json:"content"`
		VideoURL    string `json:"video_url"`
		DocumentURL string `json:"document_url"`
		Duration    int    `json:"duration"`
		Order       int    `json:"order" binding:"required"`
		IsFree      bool   `json:"is_free"`
		IsPreview   bool   `json:"is_preview"`
		AllowAds    bool   `json:"allow_ads"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate based on lesson type
	if req.Type == "video" && req.VideoURL == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Video URL is required for video lessons"})
		return
	}
	if req.Type == "text" && req.Content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Content is required for text lessons"})
		return
	}
	if req.Type == "document" && req.DocumentURL == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Document URL is required for document lessons"})
		return
	}

	// Enforce ad rules: no ads on paid content
	if section.Module.Course.Type == models.CourseTypePaid {
		req.AllowAds = false
	}

	lesson := models.Lesson{
		SectionID:   sID,
		Title:       req.Title,
		Description: req.Description,
		Type:        models.LessonType(req.Type),
		Content:     req.Content,
		VideoURL:    req.VideoURL,
		DocumentURL: req.DocumentURL,
		Duration:    req.Duration,
		Order:       req.Order,
		IsFree:      req.IsFree,
		IsPreview:   req.IsPreview,
		AllowAds:    req.AllowAds,
	}

	if err := database.GetDB().Create(&lesson).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create lesson"})
		return
	}

	// Update course duration
	database.GetDB().Model(&models.Course{}).
		Where("id = ?", section.Module.CourseID).
		UpdateColumn("duration", database.GetDB().Raw("duration + ?", req.Duration))

	c.JSON(http.StatusCreated, lesson)
}

// UpdateLesson updates a lesson
func UpdateLesson(c *gin.Context) {
	lessonID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse lesson ID
	lID, err := uuid.Parse(lessonID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid lesson ID"})
		return
	}

	// Check lesson ownership through section, module and course
	var lesson models.Lesson
	if err := database.GetDB().
		Preload("Section.Module.Course").
		Where("id = ?", lID).
		First(&lesson).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Lesson not found"})
		return
	}

	if lesson.Section.Module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to update this lesson"})
		return
	}

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Enforce ad rules
	if lesson.Section.Module.Course.Type == models.CourseTypePaid {
		updates["allow_ads"] = false
	}

	if err := database.GetDB().Model(&lesson).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update lesson"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Lesson updated successfully"})
}

// DeleteLesson deletes a lesson
func DeleteLesson(c *gin.Context) {
	lessonID := c.Param("id")
	userID, _ := c.Get("user_id")

	// Get tutor profile
	var tutorProfile models.TutorProfile
	if err := database.GetDB().Where("user_id = ?", userID).First(&tutorProfile).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tutor profile not found"})
		return
	}

	// Parse lesson ID
	lID, err := uuid.Parse(lessonID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid lesson ID"})
		return
	}

	// Check lesson ownership through section, module and course
	var lesson models.Lesson
	if err := database.GetDB().
		Preload("Section.Module.Course").
		Where("id = ?", lID).
		First(&lesson).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Lesson not found"})
		return
	}

	if lesson.Section.Module.Course.TutorID != tutorProfile.ID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Not authorized to delete this lesson"})
		return
	}

	// Check if course is published
	if lesson.Section.Module.Course.Status == models.CourseStatusPublished {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete lesson from published course"})
		return
	}

	// Update course duration
	database.GetDB().Model(&models.Course{}).
		Where("id = ?", lesson.Section.Module.CourseID).
		UpdateColumn("duration", database.GetDB().Raw("duration - ?", lesson.Duration))

	if err := database.GetDB().Delete(&lesson).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete lesson"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Lesson deleted successfully"})
}
