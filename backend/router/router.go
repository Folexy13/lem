package router

import (
	"github.com/elearning/backend/handlers"
	"github.com/elearning/backend/middleware"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func Setup() *gin.Engine {
	r := gin.New()

	// Middleware
	r.Use(gin.Logger())
	r.Use(gin.Recovery())
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:3001", "http://localhost:3002"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "healthy"})
	})

	// API v1 routes
	v1 := r.Group("/api/v1")
	{
		// Public routes
		public := v1.Group("")
		{
			public.POST("/auth/register", handlers.Register)
			public.POST("/auth/login", handlers.Login)
			public.POST("/auth/refresh", handlers.RefreshToken)
			public.GET("/courses", handlers.GetPublicCourses)
			public.GET("/courses/:id", handlers.GetCourseDetails)
		}

		// Protected routes
		protected := v1.Group("")
		protected.Use(middleware.AuthRequired())
		{
			// User routes
			protected.GET("/profile", handlers.GetProfile)
			protected.PUT("/profile", handlers.UpdateProfile)
			protected.POST("/profile/change-password", handlers.ChangePassword)
			protected.DELETE("/profile", handlers.DeleteAccount)
			protected.POST("/auth/logout", handlers.Logout)

			// Student routes
			student := protected.Group("")
			student.Use(middleware.StudentOnly())
			{
				student.GET("/my-courses", handlers.GetEnrolledCourses)
				student.POST("/courses/:id/enroll", handlers.EnrollCourse)
				student.GET("/courses/:id/progress", handlers.GetCourseProgress)
				student.POST("/lessons/:id/progress", handlers.UpdateLessonProgress)
				student.GET("/modules/:id/check-unlock", handlers.CheckModuleUnlock)
			}

			// Tutor routes
			tutor := protected.Group("/tutor")
			tutor.Use(middleware.TutorOnly())
			{
				tutor.GET("/dashboard", handlers.GetTutorDashboard)
				tutor.GET("/courses", handlers.GetTutorCourses)
				tutor.POST("/courses", handlers.CreateCourse)
				tutor.PUT("/courses/:id", handlers.UpdateCourse)
				tutor.DELETE("/courses/:id", handlers.DeleteCourse)
				tutor.POST("/courses/:id/publish", handlers.PublishCourse)

				// Module management
				tutor.POST("/courses/:id/modules", handlers.CreateModule)
				tutor.PUT("/modules/:id", handlers.UpdateModule)
				tutor.DELETE("/modules/:id", handlers.DeleteModule)

				// Section management
				tutor.POST("/modules/:id/sections", handlers.CreateSection)
				tutor.PUT("/sections/:id", handlers.UpdateSection)
				tutor.DELETE("/sections/:id", handlers.DeleteSection)

				// Lesson management
				tutor.POST("/sections/:id/lessons", handlers.CreateLesson)
				tutor.PUT("/lessons/:id", handlers.UpdateLesson)
				tutor.DELETE("/lessons/:id", handlers.DeleteLesson)

				// Analytics
				tutor.GET("/courses/:id/analytics", handlers.GetCourseAnalytics)
				tutor.GET("/earnings", handlers.GetTutorEarnings)
			}

			// Admin routes
			admin := protected.Group("/admin")
			admin.Use(middleware.AdminOnly())
			{
				admin.GET("/dashboard", handlers.GetAdminDashboard)

				// User management
				admin.GET("/users", handlers.GetAllUsers)
				admin.GET("/users/stats", handlers.GetUserStats)
				admin.GET("/users/:id", handlers.GetUserDetails)
				admin.PUT("/users/:id", handlers.UpdateUser)
				admin.PUT("/users/:id/status", handlers.UpdateUserStatus)
				admin.DELETE("/users/:id", handlers.DeleteUser)

				// Tutor management
				admin.GET("/tutors/pending", handlers.GetPendingTutors)
				admin.GET("/tutors", handlers.GetAllTutors)
				admin.POST("/tutors/:id/approve", handlers.ApproveTutor)
				admin.POST("/tutors/:id/reject", handlers.RejectTutor)

				// Course management
				admin.GET("/courses", handlers.GetAllCourses)
				admin.GET("/courses/stats", handlers.GetCourseStats)
				admin.PUT("/courses/:id/status", handlers.UpdateCourseStatus)
				admin.DELETE("/courses/:id", handlers.AdminDeleteCourse)

				// Advertisement management
				admin.GET("/advertisements", handlers.GetAdvertisements)
				admin.GET("/advertisements/stats", handlers.GetAdvertisementStats)
				admin.POST("/advertisements", handlers.CreateAdvertisement)
				admin.PUT("/advertisements/:id", handlers.UpdateAdvertisement)
				admin.DELETE("/advertisements/:id", handlers.DeleteAdvertisement)

				// Announcement management
				admin.GET("/announcements", handlers.GetAnnouncements)
				admin.GET("/announcements/stats", handlers.GetAnnouncementStats)
				admin.GET("/announcements/templates", handlers.GetAnnouncementTemplates)
				admin.POST("/announcements", handlers.CreateAnnouncement)
				admin.PUT("/announcements/:id", handlers.UpdateAnnouncement)
				admin.DELETE("/announcements/:id", handlers.DeleteAnnouncement)

				// Platform analytics
				admin.GET("/analytics/overview", handlers.GetPlatformAnalytics)
				admin.GET("/analytics/revenue", handlers.GetRevenueAnalytics)
				admin.GET("/audit-logs", handlers.GetAuditLogs)

				// Platform settings
				admin.GET("/settings", handlers.GetPlatformSettings)
				admin.PUT("/settings", handlers.UpdatePlatformSettings)

				// Admin user management
				admin.GET("/admins", handlers.GetAllAdmins)
				admin.POST("/admins", handlers.CreateAdmin)
				admin.PUT("/admins/:id/status", handlers.UpdateAdminStatus)
				admin.DELETE("/admins/:id", handlers.DeleteAdmin)

				// Notification settings
				admin.GET("/settings/notifications", handlers.GetNotificationSettings)
				admin.PUT("/settings/notifications", handlers.UpdateNotificationSettings)
			}
		}
	}

	return r
}
