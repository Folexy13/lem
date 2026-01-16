package handlers

import (
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/elearning/backend/database"
	"github.com/elearning/backend/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetAdminDashboard returns admin dashboard statistics
func GetAdminDashboard(c *gin.Context) {
	var stats struct {
		TotalUsers       int64   `json:"total_users"`
		TotalStudents    int64   `json:"total_students"`
		TotalTutors      int64   `json:"total_tutors"`
		PendingTutors    int64   `json:"pending_tutors"`
		TotalCourses     int64   `json:"total_courses"`
		PublishedCourses int64   `json:"published_courses"`
		TotalEnrollments int64   `json:"total_enrollments"`
		TotalRevenue     float64 `json:"total_revenue"`
		ActiveAds        int64   `json:"active_ads"`
	}

	// User statistics
	database.GetDB().Model(&models.User{}).Count(&stats.TotalUsers)
	database.GetDB().Model(&models.User{}).Where("role = ?", models.RoleStudent).Count(&stats.TotalStudents)
	database.GetDB().Model(&models.User{}).Where("role = ?", models.RoleTutor).Count(&stats.TotalTutors)
	database.GetDB().Model(&models.TutorProfile{}).Where("is_approved = ?", false).Count(&stats.PendingTutors)

	// Course statistics
	database.GetDB().Model(&models.Course{}).Count(&stats.TotalCourses)
	database.GetDB().Model(&models.Course{}).Where("status = ?", models.CourseStatusPublished).Count(&stats.PublishedCourses)

	// Enrollment statistics
	database.GetDB().Model(&models.Enrollment{}).Count(&stats.TotalEnrollments)

	// Revenue calculation
	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Row().Scan(&stats.TotalRevenue)

	// Advertisement statistics
	database.GetDB().Model(&models.Advertisement{}).Where("is_active = ?", true).Count(&stats.ActiveAds)

	c.JSON(http.StatusOK, stats)
}

// GetAllUsers returns all users with pagination
func GetAllUsers(c *gin.Context) {
	page := 1
	limit := 20

	// Parse pagination parameters
	if p := c.Query("page"); p != "" {
		if parsed, err := strconv.Atoi(p); err == nil && parsed > 0 {
			page = parsed
		}
	}
	if l := c.Query("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 {
			limit = parsed
		}
	}

	role := c.Query("role")
	status := c.Query("status")
	tab := c.Query("tab")

	query := database.GetDB().Model(&models.User{})

	// Handle tab filtering
	if tab != "" && tab != "all" {
		switch tab {
		case "students":
			query = query.Where("role = ?", models.RoleStudent)
		case "tutors":
			query = query.Where("role = ?", models.RoleTutor)
		case "admins":
			query = query.Where("role = ?", models.RoleAdmin)
		}
	} else if role != "" && role != "all" {
		query = query.Where("role = ?", role)
	}

	switch status {
	case "active":
		query = query.Where("is_active = ?", true)
	case "inactive":
		query = query.Where("is_active = ?", false)
	}

	// Get total count
	var totalCount int64
	query.Count(&totalCount)

	var users []models.User
	query.Preload("StudentProfile").Preload("TutorProfile").Offset((page - 1) * limit).Limit(limit).Find(&users)

	// Transform to camelCase response
	type UserResponse struct {
		ID             string `json:"id"`
		Email          string `json:"email"`
		FirstName      string `json:"firstName"`
		LastName       string `json:"lastName"`
		Role           string `json:"role"`
		IsActive       bool   `json:"isActive"`
		EmailVerified  bool   `json:"emailVerified"`
		PhoneNumber    string `json:"phoneNumber,omitempty"`
		Country        string `json:"country,omitempty"`
		CreatedAt      string `json:"createdAt"`
		UpdatedAt      string `json:"updatedAt"`
		LastLoginAt    string `json:"lastLoginAt,omitempty"`
		StudentProfile *struct {
			PreferredLanguage string `json:"preferredLanguage"`
			TotalCourses      int    `json:"totalCourses"`
			CompletedCourses  int    `json:"completedCourses"`
		} `json:"studentProfile,omitempty"`
		TutorProfile *struct {
			IsApproved    bool    `json:"isApproved"`
			TotalCourses  int     `json:"totalCourses"`
			TotalStudents int     `json:"totalStudents"`
			Rating        float64 `json:"rating"`
		} `json:"tutorProfile,omitempty"`
	}

	var response []UserResponse
	for _, user := range users {
		userResp := UserResponse{
			ID:            user.ID.String(),
			Email:         user.Email,
			FirstName:     user.FirstName,
			LastName:      user.LastName,
			Role:          string(user.Role),
			IsActive:      user.IsActive,
			EmailVerified: false, // Add email verification field to model if needed
			CreatedAt:     user.CreatedAt.Format(time.RFC3339),
			UpdatedAt:     user.UpdatedAt.Format(time.RFC3339),
		}

		// Add student profile if exists
		if user.Role == models.RoleStudent && user.StudentProfile != nil {
			var enrollmentCount int64
			database.GetDB().Model(&models.Enrollment{}).Where("student_id = ?", user.StudentProfile.ID).Count(&enrollmentCount)

			var completedCount int64
			database.GetDB().Model(&models.Enrollment{}).
				Where("student_id = ? AND status = ?", user.StudentProfile.ID, models.EnrollmentStatusCompleted).
				Count(&completedCount)

			userResp.StudentProfile = &struct {
				PreferredLanguage string `json:"preferredLanguage"`
				TotalCourses      int    `json:"totalCourses"`
				CompletedCourses  int    `json:"completedCourses"`
			}{
				PreferredLanguage: user.StudentProfile.PreferredLanguage,
				TotalCourses:      int(enrollmentCount),
				CompletedCourses:  int(completedCount),
			}
		}

		// Add tutor profile if exists
		if user.Role == models.RoleTutor && user.TutorProfile != nil {
			var courseCount int64
			database.GetDB().Model(&models.Course{}).Where("tutor_id = ?", user.ID).Count(&courseCount)

			userResp.TutorProfile = &struct {
				IsApproved    bool    `json:"isApproved"`
				TotalCourses  int     `json:"totalCourses"`
				TotalStudents int     `json:"totalStudents"`
				Rating        float64 `json:"rating"`
			}{
				IsApproved:    user.TutorProfile.IsApproved,
				TotalCourses:  int(courseCount),
				TotalStudents: user.TutorProfile.TotalStudents,
				Rating:        4.5, // Placeholder - implement rating system
			}
		}

		response = append(response, userResp)
	}

	// Calculate total pages
	totalPages := int(totalCount) / limit
	if int(totalCount)%limit > 0 {
		totalPages++
	}

	c.JSON(http.StatusOK, gin.H{
		"users":      response,
		"totalPages": totalPages,
		"totalItems": totalCount,
		"page":       page,
		"limit":      limit,
	})
}

// GetUserStats returns user statistics
func GetUserStats(c *gin.Context) {
	var stats struct {
		TotalUsers        int64 `json:"totalUsers"`
		ActiveUsers       int64 `json:"activeUsers"`
		NewUsersThisMonth int64 `json:"newUsersThisMonth"`
		UsersByRole       struct {
			Students int64 `json:"students"`
			Tutors   int64 `json:"tutors"`
			Admins   int64 `json:"admins"`
		} `json:"usersByRole"`
	}

	// Total users
	database.GetDB().Model(&models.User{}).Count(&stats.TotalUsers)

	// Active users
	database.GetDB().Model(&models.User{}).Where("is_active = ?", true).Count(&stats.ActiveUsers)

	// New users this month
	firstDayOfMonth := time.Now().AddDate(0, 0, -time.Now().Day()+1)
	database.GetDB().Model(&models.User{}).Where("created_at >= ?", firstDayOfMonth).Count(&stats.NewUsersThisMonth)

	// Users by role
	database.GetDB().Model(&models.User{}).Where("role = ?", models.RoleStudent).Count(&stats.UsersByRole.Students)
	database.GetDB().Model(&models.User{}).Where("role = ?", models.RoleTutor).Count(&stats.UsersByRole.Tutors)
	database.GetDB().Model(&models.User{}).Where("role = ?", models.RoleAdmin).Count(&stats.UsersByRole.Admins)

	c.JSON(http.StatusOK, stats)
}

// GetUserDetails returns detailed user information
func GetUserDetails(c *gin.Context) {
	userID := c.Param("id")

	var user models.User
	query := database.GetDB().Where("id = ?", userID)

	// Load profile based on role
	query = query.Preload("StudentProfile").Preload("TutorProfile")

	if err := query.First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	user.PasswordHash = ""
	c.JSON(http.StatusOK, user)
}

// UpdateUser updates user information
func UpdateUser(c *gin.Context) {
	userID := c.Param("id")

	var req struct {
		FirstName   string `json:"firstName"`
		LastName    string `json:"lastName"`
		Email       string `json:"email"`
		PhoneNumber string `json:"phoneNumber"`
		Country     string `json:"country"`
		IsActive    bool   `json:"isActive"`
		Role        string `json:"role"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if email is already taken by another user
	if req.Email != "" {
		var existingUser models.User
		if err := database.GetDB().Where("email = ? AND id != ?", req.Email, userID).First(&existingUser).Error; err == nil {
			c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
			return
		}
	}

	// Prepare updates
	updates := map[string]interface{}{}
	if req.FirstName != "" {
		updates["first_name"] = req.FirstName
	}
	if req.LastName != "" {
		updates["last_name"] = req.LastName
	}
	if req.Email != "" {
		updates["email"] = req.Email
	}
	if req.PhoneNumber != "" {
		updates["phone_number"] = req.PhoneNumber
	}
	if req.Country != "" {
		updates["country"] = req.Country
	}
	updates["is_active"] = req.IsActive
	if req.Role != "" {
		updates["role"] = req.Role
	}

	// Update user
	if err := database.GetDB().Model(&models.User{}).Where("id = ?", userID).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "UPDATE_USER",
		EntityType: "user",
		EntityID:   uuid.MustParse(userID),
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "User updated successfully"})
}

// UpdateUserStatus activates or deactivates a user
func UpdateUserStatus(c *gin.Context) {
	userID := c.Param("id")

	var req struct {
		IsActive bool   `json:"is_active"`
		Reason   string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Update user status
	if err := database.GetDB().Model(&models.User{}).Where("id = ?", userID).Update("is_active", req.IsActive).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update user status"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "UPDATE_USER_STATUS",
		EntityType: "user",
		EntityID:   uuid.MustParse(userID),
		NewData:    fmt.Sprintf(`{"is_active": %v, "reason": "%s"}`, req.IsActive, req.Reason),
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "User status updated successfully"})
}

// DeleteUser deletes a user account
func DeleteUser(c *gin.Context) {
	userID := c.Param("id")

	// Soft delete the user
	if err := database.GetDB().Model(&models.User{}).Where("id = ?", userID).Update("deleted_at", time.Now()).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete user"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "DELETE_USER",
		EntityType: "user",
		EntityID:   uuid.MustParse(userID),
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "User deleted successfully"})
}

// GetPendingTutors returns tutors awaiting approval
func GetPendingTutors(c *gin.Context) {
	var tutors []models.TutorProfile
	database.GetDB().
		Where("is_approved = ?", false).
		Preload("User").
		Find(&tutors)

	// Clear passwords
	for i := range tutors {
		tutors[i].User.PasswordHash = ""
	}

	c.JSON(http.StatusOK, tutors)
}

// GetAllTutors returns all tutors (approved and pending)
func GetAllTutors(c *gin.Context) {
	status := c.Query("status")

	query := database.GetDB().Model(&models.TutorProfile{})

	if status == "approved" {
		query = query.Where("is_approved = ?", true)
	} else if status == "pending" {
		query = query.Where("is_approved = ?", false)
	}

	var tutors []models.TutorProfile
	query.Preload("User").Find(&tutors)

	// Clear passwords
	for i := range tutors {
		tutors[i].User.PasswordHash = ""
	}

	c.JSON(http.StatusOK, tutors)
}

// ApproveTutor approves a tutor account
func ApproveTutor(c *gin.Context) {
	tutorID := c.Param("id")
	adminIDStr, _ := c.Get("user_id")
	adminUUID, err := uuid.Parse(adminIDStr.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid admin ID"})
		return
	}

	now := time.Now()

	updates := map[string]interface{}{
		"is_approved": true,
		"approved_at": now,
		"approved_by": adminUUID,
	}

	if err := database.GetDB().Model(&models.TutorProfile{}).Where("id = ?", tutorID).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to approve tutor"})
		return
	}

	// Log the action
	auditLog := models.AuditLog{
		UserID:     adminUUID,
		Action:     "APPROVE_TUTOR",
		EntityType: "tutor_profile",
		EntityID:   uuid.MustParse(tutorID),
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Tutor approved successfully"})
}

// RejectTutor rejects a tutor application
func RejectTutor(c *gin.Context) {
	tutorID := c.Param("id")

	var req struct {
		Reason string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Delete the tutor profile
	if err := database.GetDB().Delete(&models.TutorProfile{}, "id = ?", tutorID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reject tutor"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "REJECT_TUTOR",
		EntityType: "tutor_profile",
		EntityID:   uuid.MustParse(tutorID),
		NewData:    `{"reason": "` + req.Reason + `"}`,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Tutor application rejected"})
}

// GetAllCourses returns all courses for admin
func GetAllCourses(c *gin.Context) {
	status := c.Query("status")
	courseType := c.Query("type")

	query := database.GetDB().Model(&models.Course{})

	if status != "" {
		query = query.Where("status = ?", status)
	}

	if courseType != "" {
		query = query.Where("type = ?", courseType)
	}

	var courses []models.Course
	query.Preload("Tutor").
		Preload("Modules").
		Preload("Modules.Sections").
		Preload("Modules.Sections.Lessons").
		Find(&courses)

	// Transform courses to include computed fields
	type CourseResponse struct {
		ID               string  `json:"id"`
		Title            string  `json:"title"`
		Description      string  `json:"description"`
		TutorID          string  `json:"tutorId"`
		TutorName        string  `json:"tutorName"`
		TutorEmail       string  `json:"tutorEmail"`
		Category         string  `json:"category"`
		Level            string  `json:"level"`
		Language         string  `json:"language"`
		Price            float64 `json:"price"`
		Currency         string  `json:"currency"`
		Status           string  `json:"status"`
		Type             string  `json:"type"`
		IsApproved       bool    `json:"isApproved"`
		IsFeatured       bool    `json:"isFeatured"`
		Thumbnail        string  `json:"thumbnail"`
		Duration         int     `json:"duration"`
		TotalModules     int     `json:"totalModules"`
		TotalLessons     int     `json:"totalLessons"`
		TotalEnrollments int     `json:"totalEnrollments"`
		AverageRating    float64 `json:"averageRating"`
		TotalRevenue     float64 `json:"totalRevenue"`
		CompletionRate   float64 `json:"completionRate"`
		CreatedAt        string  `json:"createdAt"`
		UpdatedAt        string  `json:"updatedAt"`
		PublishedAt      *string `json:"publishedAt"`
	}

	var response []CourseResponse
	for _, course := range courses {
		// Count total lessons
		totalLessons := 0
		for _, module := range course.Modules {
			for _, section := range module.Sections {
				totalLessons += len(section.Lessons)
			}
		}

		// Get enrollment count
		var enrollmentCount int64
		database.GetDB().Model(&models.Enrollment{}).Where("course_id = ?", course.ID).Count(&enrollmentCount)

		// Calculate total revenue
		var revenue float64
		database.GetDB().
			Table("enrollments").
			Select("COUNT(*) * ?", course.Price).
			Where("course_id = ?", course.ID).
			Row().Scan(&revenue)

		// Get average rating (placeholder - implement when reviews are added)
		averageRating := 4.5

		// Get completion rate (placeholder)
		completionRate := 75.0

		var publishedAt *string
		if course.PublishedAt != nil {
			pubTime := course.PublishedAt.Format(time.RFC3339)
			publishedAt = &pubTime
		}

		courseResp := CourseResponse{
			ID:               course.ID.String(),
			Title:            course.Title,
			Description:      course.Description,
			TutorID:          course.TutorID.String(),
			TutorName:        course.Tutor.FirstName + " " + course.Tutor.LastName,
			TutorEmail:       course.Tutor.Email,
			Category:         "programming",  // Default category - add to model if needed
			Level:            "intermediate", // Default level - add to model if needed
			Language:         course.Language,
			Price:            course.Price,
			Currency:         "USD", // Default currency - add to model if needed
			Status:           string(course.Status),
			Type:             string(course.Type),
			IsApproved:       true,  // Default - add to model if needed
			IsFeatured:       false, // Default - add to model if needed
			Thumbnail:        course.Thumbnail,
			Duration:         course.Duration,
			TotalModules:     len(course.Modules),
			TotalLessons:     totalLessons,
			TotalEnrollments: int(enrollmentCount),
			AverageRating:    averageRating,
			TotalRevenue:     revenue,
			CompletionRate:   completionRate,
			CreatedAt:        course.CreatedAt.Format(time.RFC3339),
			UpdatedAt:        course.UpdatedAt.Format(time.RFC3339),
			PublishedAt:      publishedAt,
		}

		response = append(response, courseResp)
	}

	// Return with pagination metadata
	c.JSON(http.StatusOK, gin.H{
		"courses":    response,
		"totalPages": 1,
		"totalItems": len(response),
	})
}

// GetCourseStats returns course statistics for admin dashboard
func GetCourseStats(c *gin.Context) {
	var stats struct {
		TotalCourses         int64   `json:"totalCourses"`
		PublishedCourses     int64   `json:"publishedCourses"`
		DraftCourses         int64   `json:"draftCourses"`
		SuspendedCourses     int64   `json:"suspendedCourses"`
		TotalEnrollments     int64   `json:"totalEnrollments"`
		TotalRevenue         float64 `json:"totalRevenue"`
		AverageRating        float64 `json:"averageRating"`
		CoursesNeedingReview int64   `json:"coursesNeedingReview"`
	}

	// Course counts
	database.GetDB().Model(&models.Course{}).Count(&stats.TotalCourses)
	database.GetDB().Model(&models.Course{}).Where("status = ?", models.CourseStatusPublished).Count(&stats.PublishedCourses)
	database.GetDB().Model(&models.Course{}).Where("status = ?", models.CourseStatusDraft).Count(&stats.DraftCourses)
	database.GetDB().Model(&models.Course{}).Where("status = ?", "suspended").Count(&stats.SuspendedCourses)

	// Enrollment count
	database.GetDB().Model(&models.Enrollment{}).Count(&stats.TotalEnrollments)

	// Total revenue
	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Row().Scan(&stats.TotalRevenue)

	// Average rating (placeholder - implement when reviews are added)
	stats.AverageRating = 4.5

	// Courses needing review (placeholder - add approval field to model if needed)
	stats.CoursesNeedingReview = 0

	c.JSON(http.StatusOK, stats)
}

// UpdateCourseStatus updates course status (admin override)
func UpdateCourseStatus(c *gin.Context) {
	courseID := c.Param("id")

	var req struct {
		Status string `json:"status" binding:"required,oneof=draft published archived"`
		Reason string `json:"reason"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := map[string]interface{}{
		"status": req.Status,
	}

	if req.Status == "published" {
		updates["published_at"] = time.Now()
	}

	if err := database.GetDB().Model(&models.Course{}).Where("id = ?", courseID).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update course status"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "UPDATE_COURSE_STATUS",
		EntityType: "course",
		EntityID:   uuid.MustParse(courseID),
		NewData:    `{"status": "` + req.Status + `", "reason": "` + req.Reason + `"}`,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Course status updated successfully"})
}

// AdminDeleteCourse deletes a course (admin override)
func AdminDeleteCourse(c *gin.Context) {
	courseID := c.Param("id")

	var req struct {
		Reason string `json:"reason" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if course has active enrollments
	var enrollmentCount int64
	database.GetDB().Model(&models.Enrollment{}).Where("course_id = ? AND status = ?", courseID, models.EnrollmentStatusActive).Count(&enrollmentCount)

	if enrollmentCount > 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot delete course with active enrollments"})
		return
	}

	if err := database.GetDB().Delete(&models.Course{}, "id = ?", courseID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete course"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "DELETE_COURSE",
		EntityType: "course",
		EntityID:   uuid.MustParse(courseID),
		NewData:    `{"reason": "` + req.Reason + `"}`,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Course deleted successfully"})
}

// GetAdvertisements returns all advertisements
func GetAdvertisements(c *gin.Context) {
	placement := c.Query("placement")
	isActive := c.Query("active")

	query := database.GetDB().Model(&models.Advertisement{})

	if placement != "" {
		query = query.Where("placement = ?", placement)
	}

	if isActive == "true" {
		query = query.Where("is_active = ?", true)
	} else if isActive == "false" {
		query = query.Where("is_active = ?", false)
	}

	var ads []models.Advertisement
	query.Preload("Creator").Order("priority DESC").Find(&ads)

	// Clear passwords from creator data
	for i := range ads {
		if ads[i].Creator.ID != uuid.Nil {
			ads[i].Creator.PasswordHash = ""
		}
	}

	c.JSON(http.StatusOK, ads)
}

// CreateAdvertisement creates a new advertisement
func CreateAdvertisement(c *gin.Context) {
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))

	var req struct {
		Title       string `json:"title" binding:"required"`
		Description string `json:"description"`
		Type        string `json:"type" binding:"required,oneof=image video text html"`
		Placement   string `json:"placement" binding:"required,oneof=homepage course_listing lesson sidebar banner"`
		ImageURL    string `json:"imageUrl"`
		LinkURL     string `json:"linkUrl"`
		Priority    int    `json:"priority"`
		StartDate   string `json:"startDate"`
		EndDate     string `json:"endDate"`
		Status      string `json:"status"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		// Log the error for debugging
		fmt.Printf("Validation error: %v\n", err)
		fmt.Printf("Request body: %+v\n", req)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Log successful binding for debugging
	fmt.Printf("Successfully bound request: %+v\n", req)

	// Parse dates
	var startDate, endDate *time.Time
	if req.StartDate != "" {
		if t, err := time.Parse(time.RFC3339, req.StartDate); err == nil {
			startDate = &t
		} else if t, err := time.Parse("2006-01-02", req.StartDate); err == nil {
			startDate = &t
		}
	}
	if req.EndDate != "" {
		if t, err := time.Parse(time.RFC3339, req.EndDate); err == nil {
			endDate = &t
		} else if t, err := time.Parse("2006-01-02", req.EndDate); err == nil {
			endDate = &t
		}
	}

	// Determine if active based on status
	isActive := req.Status == "active"

	ad := models.Advertisement{
		Title:       req.Title,
		Description: req.Description,
		Type:        models.AdType(req.Type),
		Placement:   models.AdPlacement(req.Placement),
		ImageURL:    req.ImageURL,
		ClickURL:    req.LinkURL,
		IsActive:    isActive,
		Priority:    req.Priority,
		StartDate:   startDate,
		EndDate:     endDate,
		CreatedBy:   adminID,
	}

	if err := database.GetDB().Create(&ad).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create advertisement"})
		return
	}

	c.JSON(http.StatusCreated, ad)
}

// UpdateAdvertisement updates an advertisement
func UpdateAdvertisement(c *gin.Context) {
	adID := c.Param("id")

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&models.Advertisement{}).Where("id = ?", adID).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update advertisement"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Advertisement updated successfully"})
}

// DeleteAdvertisement deletes an advertisement
func DeleteAdvertisement(c *gin.Context) {
	adID := c.Param("id")

	if err := database.GetDB().Delete(&models.Advertisement{}, "id = ?", adID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete advertisement"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Advertisement deleted successfully"})
}

// GetAdvertisementStats returns advertisement statistics
func GetAdvertisementStats(c *gin.Context) {
	var stats struct {
		TotalAds    int64 `json:"totalAds"`
		ActiveAds   int64 `json:"activeAds"`
		InactiveAds int64 `json:"inactiveAds"`
		AdsByType   struct {
			Image int64 `json:"image"`
			Video int64 `json:"video"`
			Text  int64 `json:"text"`
			HTML  int64 `json:"html"`
		} `json:"adsByType"`
		AdsByPlacement struct {
			Homepage      int64 `json:"homepage"`
			CourseListing int64 `json:"courseListing"`
			Lesson        int64 `json:"lesson"`
			Sidebar       int64 `json:"sidebar"`
			Banner        int64 `json:"banner"`
		} `json:"adsByPlacement"`
	}

	// Total and active/inactive counts
	database.GetDB().Model(&models.Advertisement{}).Count(&stats.TotalAds)
	database.GetDB().Model(&models.Advertisement{}).Where("is_active = ?", true).Count(&stats.ActiveAds)
	database.GetDB().Model(&models.Advertisement{}).Where("is_active = ?", false).Count(&stats.InactiveAds)

	// Ads by type
	database.GetDB().Model(&models.Advertisement{}).Where("type = ?", models.AdTypeImage).Count(&stats.AdsByType.Image)
	database.GetDB().Model(&models.Advertisement{}).Where("type = ?", models.AdTypeVideo).Count(&stats.AdsByType.Video)
	database.GetDB().Model(&models.Advertisement{}).Where("type = ?", models.AdTypeText).Count(&stats.AdsByType.Text)
	database.GetDB().Model(&models.Advertisement{}).Where("type = ?", models.AdTypeHTML).Count(&stats.AdsByType.HTML)

	// Ads by placement
	database.GetDB().Model(&models.Advertisement{}).Where("placement = ?", models.AdPlacementHomepage).Count(&stats.AdsByPlacement.Homepage)
	database.GetDB().Model(&models.Advertisement{}).Where("placement = ?", models.AdPlacementCourseListing).Count(&stats.AdsByPlacement.CourseListing)
	database.GetDB().Model(&models.Advertisement{}).Where("placement = ?", models.AdPlacementLesson).Count(&stats.AdsByPlacement.Lesson)
	database.GetDB().Model(&models.Advertisement{}).Where("placement = ?", models.AdPlacementSidebar).Count(&stats.AdsByPlacement.Sidebar)
	database.GetDB().Model(&models.Advertisement{}).Where("placement = ?", models.AdPlacementBanner).Count(&stats.AdsByPlacement.Banner)

	c.JSON(http.StatusOK, stats)
}

// GetAnnouncements returns all announcements
func GetAnnouncements(c *gin.Context) {
	target := c.Query("target")
	isActive := c.Query("active")

	query := database.GetDB().Model(&models.Announcement{})

	if target != "" {
		query = query.Where("target = ?", target)
	}

	if isActive == "true" {
		query = query.Where("is_active = ?", true)
	} else if isActive == "false" {
		query = query.Where("is_active = ?", false)
	}

	var announcements []models.Announcement
	query.Order("created_at DESC").Find(&announcements)

	c.JSON(http.StatusOK, announcements)
}

// CreateAnnouncement creates a new announcement
func CreateAnnouncement(c *gin.Context) {
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))

	var req struct {
		Title     string    `json:"title" binding:"required"`
		Content   string    `json:"content" binding:"required"`
		Type      string    `json:"type" binding:"required,oneof=info warning success error"`
		Target    string    `json:"target" binding:"required,oneof=all students tutors"`
		StartDate time.Time `json:"start_date"`
		EndDate   time.Time `json:"end_date"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	announcement := models.Announcement{
		Title:     req.Title,
		Content:   req.Content,
		Type:      req.Type,
		Target:    req.Target,
		IsActive:  true,
		StartDate: &req.StartDate,
		EndDate:   &req.EndDate,
		CreatedBy: adminID,
	}

	if err := database.GetDB().Create(&announcement).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create announcement"})
		return
	}

	c.JSON(http.StatusCreated, announcement)
}

// UpdateAnnouncement updates an announcement
func UpdateAnnouncement(c *gin.Context) {
	announcementID := c.Param("id")

	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&models.Announcement{}).Where("id = ?", announcementID).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update announcement"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Announcement updated successfully"})
}

// DeleteAnnouncement deletes an announcement
func DeleteAnnouncement(c *gin.Context) {
	announcementID := c.Param("id")

	if err := database.GetDB().Delete(&models.Announcement{}, "id = ?", announcementID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete announcement"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Announcement deleted successfully"})
}

// GetAnnouncementStats returns announcement statistics
func GetAnnouncementStats(c *gin.Context) {
	var stats struct {
		TotalAnnouncements  int64 `json:"total_announcements"`
		ActiveAnnouncements int64 `json:"active_announcements"`
		DraftAnnouncements  int64 `json:"draft_announcements"`
	}

	database.GetDB().Model(&models.Announcement{}).Count(&stats.TotalAnnouncements)
	database.GetDB().Model(&models.Announcement{}).Where("is_active = ?", true).Count(&stats.ActiveAnnouncements)
	database.GetDB().Model(&models.Announcement{}).Where("is_active = ?", false).Count(&stats.DraftAnnouncements)

	c.JSON(http.StatusOK, stats)
}

// GetAnnouncementTemplates returns predefined announcement templates
func GetAnnouncementTemplates(c *gin.Context) {
	templates := []gin.H{
		{
			"id":      "welcome",
			"title":   "Welcome to the Platform",
			"content": "Welcome to our e-learning platform! We're excited to have you here.",
			"type":    "info",
		},
		{
			"id":      "maintenance",
			"title":   "Scheduled Maintenance",
			"content": "We will be performing scheduled maintenance on [DATE] from [TIME] to [TIME].",
			"type":    "warning",
		},
		{
			"id":      "new_feature",
			"title":   "New Feature Announcement",
			"content": "We're excited to announce a new feature: [FEATURE NAME]",
			"type":    "success",
		},
		{
			"id":      "policy_update",
			"title":   "Policy Update",
			"content": "Our terms of service have been updated. Please review the changes.",
			"type":    "info",
		},
	}

	c.JSON(http.StatusOK, gin.H{"templates": templates})
}

// GetPlatformAnalytics returns platform-wide analytics
func GetPlatformAnalytics(c *gin.Context) {
	// Time-based analytics
	now := time.Now()
	lastMonth := now.AddDate(0, -1, 0)
	lastWeek := now.AddDate(0, 0, -7)

	var analytics struct {
		NewUsersToday      int64   `json:"new_users_today"`
		NewUsersThisWeek   int64   `json:"new_users_this_week"`
		NewUsersThisMonth  int64   `json:"new_users_this_month"`
		NewCoursesThisWeek int64   `json:"new_courses_this_week"`
		ActiveEnrollments  int64   `json:"active_enrollments"`
		CompletionRate     float64 `json:"completion_rate"`
	}

	// User growth
	database.GetDB().Model(&models.User{}).Where("created_at >= ?", now.Truncate(24*time.Hour)).Count(&analytics.NewUsersToday)
	database.GetDB().Model(&models.User{}).Where("created_at >= ?", lastWeek).Count(&analytics.NewUsersThisWeek)
	database.GetDB().Model(&models.User{}).Where("created_at >= ?", lastMonth).Count(&analytics.NewUsersThisMonth)

	// Course growth
	database.GetDB().Model(&models.Course{}).Where("created_at >= ?", lastWeek).Count(&analytics.NewCoursesThisWeek)

	// Enrollment statistics
	database.GetDB().Model(&models.Enrollment{}).Where("status = ?", models.EnrollmentStatusActive).Count(&analytics.ActiveEnrollments)

	// Completion rate
	var totalEnrollments, completedEnrollments int64
	database.GetDB().Model(&models.Enrollment{}).Count(&totalEnrollments)
	database.GetDB().Model(&models.Enrollment{}).Where("status = ?", models.EnrollmentStatusCompleted).Count(&completedEnrollments)

	if totalEnrollments > 0 {
		analytics.CompletionRate = float64(completedEnrollments) / float64(totalEnrollments) * 100
	}

	c.JSON(http.StatusOK, analytics)
}

// GetRevenueAnalytics returns revenue analytics
func GetRevenueAnalytics(c *gin.Context) {
	type RevenueData struct {
		TotalRevenue   float64 `json:"total_revenue"`
		MonthlyRevenue float64 `json:"monthly_revenue"`
		TopCourses     []gin.H `json:"top_courses"`
		RevenueByType  gin.H   `json:"revenue_by_type"`
	}

	var revenue RevenueData

	// Total revenue
	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Row().Scan(&revenue.TotalRevenue)

	// Monthly revenue
	lastMonth := time.Now().AddDate(0, -1, 0)
	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Where("enrollments.created_at >= ?", lastMonth).
		Row().Scan(&revenue.MonthlyRevenue)

	// Top revenue-generating courses
	database.GetDB().
		Table("courses").
		Select("courses.id, courses.title, COUNT(enrollments.id) as enrollments, COUNT(enrollments.id) * courses.price as revenue").
		Joins("LEFT JOIN enrollments ON enrollments.course_id = courses.id").
		Group("courses.id, courses.title, courses.price").
		Order("revenue DESC").
		Limit(5).
		Scan(&revenue.TopCourses)

	// Revenue by course type
	var paidRevenue, hybridRevenue float64
	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Where("courses.type = ?", models.CourseTypePaid).
		Row().Scan(&paidRevenue)

	database.GetDB().
		Table("enrollments").
		Select("SUM(courses.price)").
		Joins("JOIN courses ON enrollments.course_id = courses.id").
		Where("courses.type = ?", models.CourseTypeHybrid).
		Row().Scan(&hybridRevenue)

	revenue.RevenueByType = gin.H{
		"paid":   paidRevenue,
		"hybrid": hybridRevenue,
		"free":   0,
	}

	c.JSON(http.StatusOK, revenue)
}

// GetAuditLogs returns audit logs
func GetAuditLogs(c *gin.Context) {
	userID := c.Query("user_id")
	action := c.Query("action")
	entityType := c.Query("entity_type")

	query := database.GetDB().Model(&models.AuditLog{})

	if userID != "" {
		query = query.Where("user_id = ?", userID)
	}

	if action != "" {
		query = query.Where("action = ?", action)
	}

	if entityType != "" {
		query = query.Where("entity_type = ?", entityType)
	}

	var logs []models.AuditLog
	query.Order("created_at DESC").Limit(100).Preload("User").Find(&logs)

	// Clear passwords
	for i := range logs {
		logs[i].User.PasswordHash = ""
	}

	c.JSON(http.StatusOK, logs)
}

// GetPlatformSettings returns current platform settings
func GetPlatformSettings(c *gin.Context) {
	var settings models.PlatformSettings

	// Get or create default settings
	if err := database.GetDB().First(&settings).Error; err != nil {
		// Create default settings if none exist
		settings = models.PlatformSettings{
			SiteName:                 "LEM Platform",
			SiteURL:                  "https://lem-platform.com",
			SupportEmail:             "support@lem-platform.com",
			DefaultCurrency:          "USD",
			DefaultLanguage:          "en",
			Timezone:                 "UTC",
			MaintenanceMode:          false,
			AllowRegistration:        true,
			RequireEmailVerification: true,
			MaxUploadSize:            10,
			SessionTimeout:           30,
			EnableNotifications:      true,
			EnableAnalytics:          true,
		}
		database.GetDB().Create(&settings)
	}

	c.JSON(http.StatusOK, settings)
}

// UpdatePlatformSettings updates platform settings
func UpdatePlatformSettings(c *gin.Context) {
	var req models.PlatformSettings

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var settings models.PlatformSettings
	if err := database.GetDB().First(&settings).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Settings not found"})
		return
	}

	// Update settings
	updates := map[string]interface{}{
		"site_name":                  req.SiteName,
		"site_url":                   req.SiteURL,
		"support_email":              req.SupportEmail,
		"default_currency":           req.DefaultCurrency,
		"default_language":           req.DefaultLanguage,
		"timezone":                   req.Timezone,
		"maintenance_mode":           req.MaintenanceMode,
		"maintenance_message":        req.MaintenanceMessage,
		"allow_registration":         req.AllowRegistration,
		"require_email_verification": req.RequireEmailVerification,
		"max_upload_size":            req.MaxUploadSize,
		"session_timeout":            req.SessionTimeout,
		"enable_notifications":       req.EnableNotifications,
		"enable_analytics":           req.EnableAnalytics,
	}

	if err := database.GetDB().Model(&settings).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update settings"})
		return
	}

	// Log the action
	adminIDStr, _ := c.Get("user_id")
	adminID, _ := uuid.Parse(adminIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     adminID,
		Action:     "UPDATE_PLATFORM_SETTINGS",
		EntityType: "settings",
		EntityID:   settings.ID,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Settings updated successfully", "settings": settings})
}

// GetAllAdmins returns all admin users
func GetAllAdmins(c *gin.Context) {
	var admins []models.AdminUser
	database.GetDB().Where("deleted_at IS NULL").Find(&admins)

	c.JSON(http.StatusOK, admins)
}

// CreateAdmin creates a new admin user
func CreateAdmin(c *gin.Context) {
	var req struct {
		Name     string `json:"name" binding:"required"`
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required,min=8"`
		Role     string `json:"role" binding:"required,oneof=admin super_admin"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if email already exists
	var existingAdmin models.AdminUser
	if err := database.GetDB().Where("email = ?", req.Email).First(&existingAdmin).Error; err == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
		return
	}

	// Hash password
	hashedPassword, err := hashPassword(req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// Get creator ID
	creatorIDStr, _ := c.Get("user_id")
	creatorID, _ := uuid.Parse(creatorIDStr.(string))

	admin := models.AdminUser{
		Name:         req.Name,
		Email:        req.Email,
		PasswordHash: hashedPassword,
		Role:         req.Role,
		Status:       "active",
		CreatedBy:    creatorID,
	}

	if err := database.GetDB().Create(&admin).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create admin"})
		return
	}

	// Log the action
	auditLog := models.AuditLog{
		UserID:     creatorID,
		Action:     "CREATE_ADMIN",
		EntityType: "admin_user",
		EntityID:   admin.ID,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusCreated, gin.H{"message": "Admin created successfully", "admin": admin})
}

// UpdateAdminStatus updates admin status (activate/deactivate)
func UpdateAdminStatus(c *gin.Context) {
	adminID := c.Param("id")

	var req struct {
		Status string `json:"status" binding:"required,oneof=active inactive"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := database.GetDB().Model(&models.AdminUser{}).Where("id = ?", adminID).Update("status", req.Status).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update admin status"})
		return
	}

	// Log the action
	updaterIDStr, _ := c.Get("user_id")
	updaterID, _ := uuid.Parse(updaterIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     updaterID,
		Action:     "UPDATE_ADMIN_STATUS",
		EntityType: "admin_user",
		EntityID:   uuid.MustParse(adminID),
		NewData:    `{"status": "` + req.Status + `"}`,
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Admin status updated successfully"})
}

// DeleteAdmin deletes an admin user
func DeleteAdmin(c *gin.Context) {
	adminID := c.Param("id")

	// Prevent deleting super admins
	var admin models.AdminUser
	if err := database.GetDB().Where("id = ?", adminID).First(&admin).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Admin not found"})
		return
	}

	if admin.Role == "super_admin" {
		c.JSON(http.StatusForbidden, gin.H{"error": "Cannot delete super admin"})
		return
	}

	if err := database.GetDB().Delete(&admin).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete admin"})
		return
	}

	// Log the action
	deleterIDStr, _ := c.Get("user_id")
	deleterID, _ := uuid.Parse(deleterIDStr.(string))
	auditLog := models.AuditLog{
		UserID:     deleterID,
		Action:     "DELETE_ADMIN",
		EntityType: "admin_user",
		EntityID:   uuid.MustParse(adminID),
		IPAddress:  c.ClientIP(),
		UserAgent:  c.GetHeader("User-Agent"),
	}
	database.GetDB().Create(&auditLog)

	c.JSON(http.StatusOK, gin.H{"message": "Admin deleted successfully"})
}

// GetNotificationSettings returns notification settings
func GetNotificationSettings(c *gin.Context) {
	var settings models.NotificationSettings

	if err := database.GetDB().First(&settings).Error; err != nil {
		// Create default settings if none exist
		settings = models.NotificationSettings{
			NewUserRegistration:  true,
			CourseSubmissions:    true,
			PaymentNotifications: true,
			TutorApplications:    true,
			SystemAlerts:         true,
			EmailNotifications:   true,
			PushNotifications:    false,
		}
		database.GetDB().Create(&settings)
	}

	c.JSON(http.StatusOK, settings)
}

// UpdateNotificationSettings updates notification settings
func UpdateNotificationSettings(c *gin.Context) {
	var req models.NotificationSettings

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var settings models.NotificationSettings
	if err := database.GetDB().First(&settings).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Settings not found"})
		return
	}

	updates := map[string]interface{}{
		"new_user_registration": req.NewUserRegistration,
		"course_submissions":    req.CourseSubmissions,
		"payment_notifications": req.PaymentNotifications,
		"tutor_applications":    req.TutorApplications,
		"system_alerts":         req.SystemAlerts,
		"email_notifications":   req.EmailNotifications,
		"push_notifications":    req.PushNotifications,
	}

	if err := database.GetDB().Model(&settings).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update notification settings"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Notification settings updated successfully"})
}

// Helper function to hash passwords
func hashPassword(password string) (string, error) {
	// In production, use bcrypt or similar
	// For now, return a simple hash (REPLACE WITH PROPER HASHING)
	return password, nil // TODO: Implement proper password hashing
}
