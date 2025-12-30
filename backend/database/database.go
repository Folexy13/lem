package database

import (
	"fmt"

	"github.com/elearning/backend/config"
	"github.com/elearning/backend/logger"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

var DB *gorm.DB

func Init() error {
	cfg := config.Get()

	dsn := cfg.Database.DSN()

	gormConfig := &gorm.Config{}
	if cfg.App.Environment == "development" {
		gormConfig.Logger = gormlogger.Default.LogMode(gormlogger.Info)
	} else {
		gormConfig.Logger = gormlogger.Default.LogMode(gormlogger.Error)
	}

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), gormConfig)
	if err != nil {
		return fmt.Errorf("failed to connect to database: %w", err)
	}

	logger.Info("Database connected successfully")
	return nil
}

func GetDB() *gorm.DB {
	if DB == nil {
		panic("Database not initialized")
	}
	return DB
}

func Close() error {
	sqlDB, err := DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}
