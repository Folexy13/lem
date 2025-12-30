package main

import (
	"log"

	"github.com/elearning/backend/config"
	"github.com/elearning/backend/database"

	// "github.com/elearning/backend/docs"
	"github.com/elearning/backend/logger"
	"github.com/elearning/backend/router"
	"github.com/gin-gonic/gin"
	// swaggerFiles "github.com/swaggo/files"
	// ginSwagger "github.com/swaggo/gin-swagger"
)

// @title E-Learning Platform API
// @version 1.0
// @description Backend API for multilingual e-learning platform with progression-based learning
// @termsOfService http://swagger.io/terms/

// @contact.name API Support
// @contact.email support@elearning.com

// @license.name MIT
// @license.url https://opensource.org/licenses/MIT

// @host localhost:8080
// @BasePath /api/v1

// @securityDefinitions.apikey Bearer
// @in header
// @name Authorization
// @description Type "Bearer" followed by a space and JWT token.

func main() {
	// Initialize configuration
	if err := config.Init(); err != nil {
		log.Fatal("Failed to initialize config:", err)
	}

	// Initialize logger
	logger.Init()
	defer logger.Sync()

	// Initialize database
	if err := database.Init(); err != nil {
		logger.Fatal("Failed to initialize database", "error", err)
	}

	// Run migrations
	if err := database.Migrate(); err != nil {
		logger.Fatal("Failed to run migrations", "error", err)
	}

	// Set Gin mode
	if config.Get().App.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Initialize router
	r := router.Setup()

	// Swagger documentation (commented out for now - docs package needs to be generated)
	// docs.SwaggerInfo.BasePath = "/api/v1"
	// r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	// Start server
	port := config.Get().App.Port
	logger.Info("Starting server", "port", port)

	if err := r.Run(":" + port); err != nil {
		logger.Fatal("Failed to start server", "error", err)
	}
}
