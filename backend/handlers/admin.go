package handlers

import (
	"fmt"
	"net/http"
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
	role := c.Query("role")
	status := c.Query("status")

	query := database.GetDB().Model(&models.User{})

	if role != "" {
		query = query.Where("role = ?", role)
	}

	switch status {
	case "active":
		query = query.Where("is_active = ?", true)
	case "inactive":
		query = query.Where("is_active = ?", false)
	}

	var users []models.User
	query.Offset((page - 1) * limit).Limit(limit).Find(&users)

	// Clear passwords
	for i := range users {
		users[i].PasswordHash = ""
	}

	c.JSON(http.StatusOK, users)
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
	adminID, _ := c.Get("user_id")
	auditLog := models.AuditLog{
		UserID:     adminID.(uuid.UUID),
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
	adminID, _ := c.Get("user_id")
	auditLog := models.AuditLog{
		UserID:     adminID.(uuid.UUID),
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

// ApproveTutor approves a tutor account
func ApproveTutor(c *gin.Context) {
	tutorID := c.Param("id")
	adminID, _ := c.Get("user_id")

	now := time.Now()
	adminUUID := adminID.(uuid.UUID)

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
	adminID, _ := c.Get("user_id")
	auditLog := models.AuditLog{
		UserID:     adminID.(uuid.UUID),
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
	query.Preload("Tutor.User").Find(&courses)

	c.JSON(http.StatusOK, courses)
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
	adminID, _ := c.Get("user_id")
	auditLog := models.AuditLog{
		UserID:     adminID.(uuid.UUID),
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
	adminID, _ := c.Get("user_id")
	auditLog := models.AuditLog{
		UserID:     adminID.(uuid.UUID),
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
	query.Order("priority DESC").Find(&ads)

	c.JSON(http.StatusOK, ads)
}

// CreateAdvertisement creates a new advertisement
func CreateAdvertisement(c *gin.Context) {
	adminID, _ := c.Get("user_id")

	var req struct {
		Title       string    `json:"title" binding:"required"`
		Description string    `json:"description"`
		Type        string    `json:"type" binding:"required,oneof=image video text html"`
		Placement   string    `json:"placement" binding:"required,oneof=homepage course_listing lesson sidebar banner"`
		Content     string    `json:"content"`
		ImageURL    string    `json:"image_url"`
		VideoURL    string    `json:"video_url"`
		ClickURL    string    `json:"click_url"`
		Priority    int       `json:"priority"`
		StartDate   time.Time `json:"start_date"`
		EndDate     time.Time `json:"end_date"`
		MaxViews    int       `json:"max_views"`
		MaxClicks   int       `json:"max_clicks"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ad := models.Advertisement{
		Title:       req.Title,
		Description: req.Description,
		Type:        models.AdType(req.Type),
		Placement:   models.AdPlacement(req.Placement),
		Content:     req.Content,
		ImageURL:    req.ImageURL,
		VideoURL:    req.VideoURL,
		ClickURL:    req.ClickURL,
		IsActive:    true,
		Priority:    req.Priority,
		StartDate:   &req.StartDate,
		EndDate:     &req.EndDate,
		MaxViews:    req.MaxViews,
		MaxClicks:   req.MaxClicks,
		CreatedBy:   adminID.(uuid.UUID),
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
	adminID, _ := c.Get("user_id")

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
		CreatedBy: adminID.(uuid.UUID),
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
